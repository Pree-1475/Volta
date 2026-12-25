import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from './helpers'

let t: TestApp
beforeAll(async () => {
  t = await startTestApp({ port: 54351, withStorefront: true })
  await t.login()
})
afterAll(async () => {
  await t.close()
})

const customer = {
  customerName: 'Aarav Mehta',
  customerPhone: '+91 98765 11223',
  customerEmail: 'aarav@example.com',
  shippingAddress: '42 Residency Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
  notes: 'Call before delivery',
}

describe('UPI QR orders', () => {
  it('stays disabled until the admin configures a UPI ID, then creates and confirms an order', async () => {
    const prod = (await t.app.inject({ method: 'GET', url: '/api/public/products/vesenti-twist-ring' })).json()

    // Before UPI ID is configured
    const siteBefore = (await t.app.inject({ method: 'GET', url: '/api/public/site' })).json()
    expect(siteBefore.settings.payments.enabled).toBe(false)

    const blocked = await t.app.inject({
      method: 'POST',
      url: '/api/public/orders',
      payload: { ...customer, items: [{ productId: prod.id, quantity: 1 }] },
    })
    expect(blocked.statusCode).toBe(400)

    // Email is mandatory
    const noEmail = await t.app.inject({
      method: 'POST',
      url: '/api/public/orders',
      payload: { ...customer, customerEmail: '', items: [{ productId: prod.id, quantity: 1 }] },
    })
    expect(noEmail.statusCode).toBe(400)

    // Admin configures UPI ID and store contact email
    const currentSettings = (await t.admin('GET', '/settings')).json()
    const saved = await t.admin('PUT', '/settings', {
      ...currentSettings,
      contact: { ...currentSettings.contact, email: 'orders@vesenti.in' },
      payments: { enableQrCheckout: true, upiId: 'vesenti@okaxis', upiPayeeName: 'Vesenti Jewels', upiNotePrefix: 'Vesenti' },
    })
    expect(saved.statusCode).toBe(200)

    const siteAfter = (await t.app.inject({ method: 'GET', url: '/api/public/site' })).json()
    expect(siteAfter.settings.payments).toMatchObject({ enabled: true, payeeName: 'Vesenti Jewels' })

    // Create order (qty 2 * 799 = 1598)
    const createdRes = await t.app.inject({
      method: 'POST',
      url: '/api/public/orders',
      payload: { ...customer, items: [{ productId: prod.id, options: { Size: '16' }, quantity: 2 }] },
    })
    expect(createdRes.statusCode).toBe(200)
    const { order, orderToken } = createdRes.json()
    expect(order.status).toBe('pending_payment')
    expect(order.total).toBe(1598)
    expect(order.upiVpa).toBe('vesenti@okaxis')
    expect(order.upiUri).toContain('pa=vesenti%40okaxis')
    expect(order.upiUri).toContain('am=1598.00')
    expect(order.upiUri).toContain(`tr=${encodeURIComponent(order.orderNumber)}`)

    // Wrong token cannot read or confirm the order
    const badView = await t.app.inject({ method: 'GET', url: `/api/public/orders/${order.orderNumber}?token=invalid-token-123` })
    expect(badView.statusCode).toBe(403)

    // Customer submits Transaction ID / UTR -> customer receipt + store alert emails are sent
    const confirmedRes = await t.app.inject({
      method: 'POST',
      url: `/api/public/orders/${order.orderNumber}/confirm`,
      payload: { token: orderToken, transactionId: 'utr436012345678' },
    })
    expect(confirmedRes.statusCode).toBe(200)
    expect(confirmedRes.json()).toMatchObject({
      orderNumber: order.orderNumber,
      status: 'payment_submitted',
      upiTransactionId: 'UTR436012345678',
    })
    expect(t.sentEmails).toHaveLength(2)
    expect(t.sentEmails[0]).toMatchObject({
      to: 'aarav@example.com',
      subject: expect.stringContaining(`Order Received — ${order.orderNumber}`),
    })
    expect(t.sentEmails[0]!.html).toContain('UTR436012345678')
    expect(t.sentEmails[0]!.text).toContain(`/track-order?order=${order.orderNumber}`)
    expect(t.sentEmails[1]).toMatchObject({
      to: 'orders@vesenti.in',
      subject: expect.stringContaining(`New Order ${order.orderNumber}`),
    })

    // Idempotent retry with same UTR does not send duplicate emails
    const retryRes = await t.app.inject({
      method: 'POST',
      url: `/api/public/orders/${order.orderNumber}/confirm`,
      payload: { token: orderToken, transactionId: 'UTR436012345678' },
    })
    expect(retryRes.statusCode).toBe(200)
    expect(t.sentEmails).toHaveLength(2)

    // Duplicate UTR on a second order is rejected
    const secondRes = await t.app.inject({
      method: 'POST',
      url: '/api/public/orders',
      payload: { ...customer, items: [{ productId: prod.id, quantity: 1 }] },
    })
    const second = secondRes.json()
    const dupRes = await t.app.inject({
      method: 'POST',
      url: `/api/public/orders/${second.order.orderNumber}/confirm`,
      payload: { token: second.orderToken, transactionId: 'UTR436012345678' },
    })
    expect(dupRes.statusCode).toBe(409)

    // Dashboard & Admin order verification flow
    const dash = (await t.admin('GET', '/dashboard')).json()
    expect(dash.counts.pendingVerificationOrders).toBe(1)

    const list = (await t.admin('GET', '/orders?status=payment_submitted')).json()
    expect(list.items).toHaveLength(1)
    expect(list.items[0].orderNumber).toBe(order.orderNumber)

    const verified = await t.admin('PATCH', `/orders/${order.id}`, { status: 'confirmed', adminNote: 'Matched in ICICI' })
    expect(verified.statusCode).toBe(200)
    expect(verified.json().status).toBe('confirmed')
    expect(verified.json().confirmedAt).toBeTruthy()
    expect(t.sentEmails.at(-1)).toMatchObject({
      to: 'aarav@example.com',
      subject: expect.stringContaining(`Order Confirmed — ${order.orderNumber}`),
    })
    expect(t.sentEmails.at(-1)!.text).toContain('Matched in ICICI')

    const shipped = await t.admin('PATCH', `/orders/${order.id}`, { status: 'shipped', adminNote: 'AWB12345' })
    expect(shipped.statusCode).toBe(200)
    expect(shipped.json().status).toBe('shipped')
    expect(t.sentEmails.at(-1)).toMatchObject({
      to: 'aarav@example.com',
      subject: expect.stringContaining(`Order Shipped — ${order.orderNumber}`),
    })
    expect(t.sentEmails.at(-1)!.text).toContain('AWB12345')

    // Updating adminNote without changing status does not re-send status email
    const countBeforeNoteOnly = t.sentEmails.length
    const noteOnly = await t.admin('PATCH', `/orders/${order.id}`, { status: 'shipped', adminNote: 'AWB12345' })
    expect(noteOnly.statusCode).toBe(200)
    expect(t.sentEmails).toHaveLength(countBeforeNoteOnly)

    // Cancelling the second order sends a cancellation email
    const cancelled = await t.admin('PATCH', `/orders/${second.order.id}`, { status: 'cancelled', adminNote: 'Out of stock' })
    expect(cancelled.statusCode).toBe(200)
    expect(t.sentEmails.at(-1)).toMatchObject({
      to: 'aarav@example.com',
      subject: expect.stringContaining(`Order Cancelled — ${second.order.orderNumber}`),
    })
    expect(t.sentEmails.at(-1)!.text).toContain('Out of stock')

    // Track order lookup by Order ID + email or phone (with/without country code)
    const byEmail = await t.app.inject({
      method: 'POST',
      url: '/api/public/orders/track',
      payload: { orderNumber: order.orderNumber.toLowerCase(), contact: 'AARAV@EXAMPLE.COM' },
    })
    expect(byEmail.statusCode).toBe(200)
    expect(byEmail.json().order).toMatchObject({ orderNumber: order.orderNumber, status: 'shipped', adminNote: 'AWB12345' })
    expect(byEmail.json().orderToken).toBeTruthy()

    const byPhone = await t.app.inject({
      method: 'POST',
      url: '/api/public/orders/track',
      payload: { orderNumber: order.orderNumber, contact: '9876511223' },
    })
    expect(byPhone.statusCode).toBe(200)
    expect(byPhone.json().order.orderNumber).toBe(order.orderNumber)

    const wrongContact = await t.app.inject({
      method: 'POST',
      url: '/api/public/orders/track',
      payload: { orderNumber: order.orderNumber, contact: 'other@example.com' },
    })
    expect(wrongContact.statusCode).toBe(404)

    // Storefront checkout, order confirmation, and track-order routes resolve with 200
    expect((await t.app.inject({ method: 'GET', url: '/checkout' })).statusCode).toBe(200)
    expect((await t.app.inject({ method: 'GET', url: `/order/${order.orderNumber}` })).statusCode).toBe(200)
    expect((await t.app.inject({ method: 'GET', url: '/track-order' })).statusCode).toBe(200)
  })

  it('still completes order confirmation and admin updates if SMTP delivery fails', async () => {
    const failingApp = await startTestApp({
      port: 54352,
      mailer: {
        enabled: true,
        async send() {
          throw new Error('SMTP connection timed out')
        },
      },
    })
    try {
      await failingApp.login()
      const settings = (await failingApp.admin('GET', '/settings')).json()
      await failingApp.admin('PUT', '/settings', {
        ...settings,
        payments: { enableQrCheckout: true, upiId: 'vesenti@okaxis', upiPayeeName: 'Vesenti Jewels', upiNotePrefix: 'Vesenti' },
      })
      const prod = (await failingApp.app.inject({ method: 'GET', url: '/api/public/products/vesenti-twist-ring' })).json()
      const created = (
        await failingApp.app.inject({
          method: 'POST',
          url: '/api/public/orders',
          payload: { ...customer, items: [{ productId: prod.id, quantity: 1 }] },
        })
      ).json()

      const confirmed = await failingApp.app.inject({
        method: 'POST',
        url: `/api/public/orders/${created.order.orderNumber}/confirm`,
        payload: { token: created.orderToken, transactionId: 'UTR999888777666' },
      })
      expect(confirmed.statusCode).toBe(200)
      expect(confirmed.json().status).toBe('payment_submitted')

      const verified = await failingApp.admin('PATCH', `/orders/${created.order.id}`, {
        status: 'confirmed',
        adminNote: 'Verified manually',
      })
      expect(verified.statusCode).toBe(200)
      expect(verified.json().status).toBe('confirmed')
    } finally {
      await failingApp.close()
    }
  })
})
