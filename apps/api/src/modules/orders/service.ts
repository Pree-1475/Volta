import { randomBytes } from 'node:crypto'
import { and, asc, count, desc, eq, ilike, inArray, or } from 'drizzle-orm'
import {
  adminOrderUpdateInput,
  buildUpiUri,
  checkoutCreateInput,
  orderConfirmUpiInput,
  orderTrackInput,
  siteSettings,
  toRupees,
  type OrderStatus,
} from '@volta/shared'
import type { Db, Executor } from '../../db/client'
import { globals, orderItems, orders, productMedia, productVariants, products } from '../../db/schema'
import { badRequest, conflict, forbidden, notFound, rethrowUnique } from '../../lib/http'
import type { Mailer, MailMessage } from '../../lib/mailer'
import { likePattern } from '../../lib/sql'
import type { Storage } from '../../lib/storage'
import { signOrderToken, verifyOrderToken } from '../../lib/tokens'
import { loadMedia, toResolvedImage } from '../media/service'
import { buildOrderReceivedEmail, buildOrderStatusEmail, buildStoreOrderAlertEmail } from './emails'

export interface OrderEmailContext {
  mailer?: Mailer
  siteUrl?: string
  log?: { error(obj: unknown, msg: string): void }
}

function generateOrderNumber() {
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '')
  const suffix = randomBytes(3).toString('hex').toUpperCase()
  return `VES-${date}-${suffix}`
}

function serializeOrder(order: typeof orders.$inferSelect, items: Array<typeof orderItems.$inferSelect>) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    shippingAddress: order.shippingAddress,
    city: order.city,
    state: order.state,
    pincode: order.pincode,
    notes: order.notes,
    subtotal: toRupees(order.subtotalPaise),
    total: toRupees(order.totalPaise),
    upiVpa: order.upiVpa,
    upiPayeeName: order.upiPayeeName,
    upiUri: order.upiUri,
    upiTransactionId: order.upiTransactionId,
    adminNote: order.adminNote,
    paymentSubmittedAt: order.paymentSubmittedAt,
    confirmedAt: order.confirmedAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productSlug: item.productSlug,
      productName: item.productName,
      variantLabel: item.variantLabel,
      options: item.options,
      unitPrice: toRupees(item.unitPricePaise),
      quantity: item.quantity,
      lineTotal: toRupees(item.lineTotalPaise),
      imageUrl: item.imageUrl,
    })),
  }
}

async function getSettingsRow(db: Executor) {
  const [row] = await db.select().from(globals).where(eq(globals.key, 'settings')).limit(1)
  return siteSettings.parse(row?.published ?? {})
}

// Await delivery before responding (Cloud Run freezes CPU after reply), but never fail an order if SMTP errors.
async function deliverOrderEmail(ctx: OrderEmailContext | undefined, msg: MailMessage | null, label: string) {
  if (!msg || !msg.to || !ctx?.mailer?.enabled) return
  try {
    await ctx.mailer.send(msg)
  } catch (err) {
    ctx.log?.error({ err, to: msg.to, label }, 'Failed to send order email')
  }
}

export async function createOrder(db: Db, storage: Storage, body: unknown, secret: string) {
  const input = checkoutCreateInput.parse(body)
  const settings = await getSettingsRow(db)

  if (!settings.payments.enableQrCheckout || !settings.payments.upiId) {
    throw badRequest('UPI QR checkout is not enabled right now.')
  }

  if (settings.delivery.mode === 'list' && !settings.delivery.pincodes.includes(input.pincode)) {
    throw badRequest('Sorry, we do not deliver to this pincode yet.', {
      pincode: 'Sorry, we do not deliver to this pincode yet.',
    })
  }

  const productIds = [...new Set(input.items.map((item) => item.productId))]
  const [activeProducts, variants, mediaLinks] = await Promise.all([
    db.select().from(products).where(and(inArray(products.id, productIds), eq(products.status, 'active'))),
    db.select().from(productVariants).where(inArray(productVariants.productId, productIds)).orderBy(asc(productVariants.sortOrder)),
    db.select().from(productMedia).where(inArray(productMedia.productId, productIds)).orderBy(asc(productMedia.sortOrder)),
  ])

  const productMap = new Map(activeProducts.map((p) => [p.id, p]))
  const mediaMap = await loadMedia(db, mediaLinks.map((m) => m.mediaId))

  const resolvedLines: Array<{
    productId: string
    productSlug: string
    productName: string
    variantLabel: string | null
    options: Record<string, string>
    unitPricePaise: number
    quantity: number
    lineTotalPaise: number
    imageUrl: string
  }> = []

  let subtotalPaise = 0

  // Server computes every unit price and line total from the catalogue so client totals cannot be tampered with.
  for (const line of input.items) {
    const product = productMap.get(line.productId)
    if (!product) {
      throw badRequest('One or more items in your basket are no longer available.')
    }

    const pVariants = variants.filter((v) => v.productId === product.id)
    if (!pVariants.length) {
      throw badRequest(`${product.name} has no purchasable price option.`)
    }

    let chosen = line.variantId ? pVariants.find((v) => v.id === line.variantId) : undefined
    if (!chosen && line.variantLabel) {
      const target = line.variantLabel.trim().toLowerCase()
      chosen = pVariants.find((v) => v.label.trim().toLowerCase() === target)
      if (!chosen) {
        throw badRequest(`Selected option "${line.variantLabel}" for ${product.name} is no longer available.`)
      }
    }
    if (!chosen) {
      chosen = pVariants.reduce((min, v) => (v.pricePaise < min.pricePaise ? v : min), pVariants[0]!)
    }

    const firstMedia = mediaLinks.find((m) => m.productId === product.id)
    const mediaRow = firstMedia ? mediaMap.get(firstMedia.mediaId) : undefined
    const imageUrl = mediaRow ? toResolvedImage(storage, mediaRow, product.name).src : ''

    const lineTotalPaise = chosen.pricePaise * line.quantity
    subtotalPaise += lineTotalPaise

    resolvedLines.push({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantLabel: line.variantLabel || (pVariants.length > 1 ? chosen.label : null),
      options: line.options,
      unitPricePaise: chosen.pricePaise,
      quantity: line.quantity,
      lineTotalPaise,
      imageUrl,
    })
  }

  if (subtotalPaise <= 0) {
    throw badRequest('Order total must be greater than zero.')
  }

  const orderNumber = generateOrderNumber()
  const payeeName = settings.payments.upiPayeeName || settings.brand.name
  const notePrefix = settings.payments.upiNotePrefix || 'Order'
  const upiUri = buildUpiUri({
    vpa: settings.payments.upiId,
    payeeName,
    amountRupees: toRupees(subtotalPaise),
    orderNumber,
    note: `${notePrefix} ${orderNumber}`,
  })

  const created = await db.transaction(async (tx) => {
    const [order] = await tx
      .insert(orders)
      .values({
        orderNumber,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        shippingAddress: input.shippingAddress,
        city: input.city,
        state: input.state,
        pincode: input.pincode,
        notes: input.notes,
        subtotalPaise,
        totalPaise: subtotalPaise,
        upiVpa: settings.payments.upiId,
        upiPayeeName: payeeName,
        upiUri,
        status: 'pending_payment',
      })
      .returning()

    const insertedItems = await tx
      .insert(orderItems)
      .values(resolvedLines.map((line) => ({ ...line, orderId: order!.id })))
      .returning()

    return serializeOrder(order!, insertedItems)
  })

  return {
    order: created,
    orderToken: signOrderToken(secret, orderNumber),
  }
}

export async function confirmOrderUpi(db: Executor, orderNumber: string, body: unknown, secret: string, emailCtx?: OrderEmailContext) {
  const input = orderConfirmUpiInput.parse(body)
  if (verifyOrderToken(secret, input.token) !== orderNumber) {
    throw forbidden('Invalid or expired order session')
  }

  const [existing] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1)
  if (!existing) throw notFound('Order')

  const transactionId = input.transactionId.trim().toUpperCase()
  if (existing.status === 'cancelled') {
    throw conflict('This order has been cancelled.')
  }
  if (existing.status !== 'pending_payment') {
    if (existing.upiTransactionId === transactionId) {
      const items = await db.select().from(orderItems).where(eq(orderItems.orderId, existing.id))
      return serializeOrder(existing, items)
    }
    throw conflict('A payment reference has already been submitted for this order.')
  }

  let updatedOrder: typeof orders.$inferSelect
  try {
    const [updated] = await db
      .update(orders)
      .set({
        upiTransactionId: transactionId,
        status: 'payment_submitted',
        paymentSubmittedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, existing.id))
      .returning()
    updatedOrder = updated!
  } catch (err) {
    rethrowUnique(err, 'transactionId', 'This UPI Transaction ID has already been used for another order.')
  }

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, existing.id))
  const serialized = serializeOrder(updatedOrder, items)

  if (emailCtx?.mailer?.enabled) {
    const settings = await getSettingsRow(db)
    const siteUrl = emailCtx.siteUrl || ''
    await Promise.all([
      deliverOrderEmail(emailCtx, buildOrderReceivedEmail(serialized, settings, siteUrl), 'order_received'),
      deliverOrderEmail(emailCtx, buildStoreOrderAlertEmail(serialized, settings, siteUrl), 'store_order_alert'),
    ])
  }

  return serialized
}

export async function getPublicOrder(db: Executor, rawOrderNumber: string, token: string, secret: string) {
  const orderNumber = rawOrderNumber.trim().toUpperCase()
  if (!token || verifyOrderToken(secret, token) !== orderNumber) {
    throw forbidden('Invalid or expired order session')
  }
  const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1)
  if (!order) throw notFound('Order')
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id))
  return serializeOrder(order, items)
}

function phoneMatches(storedPhone: string, queryPhone: string) {
  const a = storedPhone.replace(/\D/g, '')
  const b = queryPhone.replace(/\D/g, '')
  if (b.length < 7 || a.length < 7) return false
  if (a === b) return true
  // Allow matching with or without +91 / leading 0 when 10+ digits are provided.
  return a.length >= 10 && b.length >= 10 && a.slice(-10) === b.slice(-10)
}

export async function trackPublicOrder(db: Executor, body: unknown, secret: string) {
  const input = orderTrackInput.parse(body)
  const orderNumber = input.orderNumber.trim().toUpperCase()
  const contact = input.contact.trim()

  const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1)
  if (!order) throw notFound('Order matching those details')

  const matched = contact.includes('@')
    ? order.customerEmail.trim().toLowerCase() === contact.toLowerCase()
    : phoneMatches(order.customerPhone, contact)

  if (!matched) throw notFound('Order matching those details')

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id))
  return {
    order: serializeOrder(order, items),
    orderToken: signOrderToken(secret, order.orderNumber),
  }
}

export async function listAdminOrders(db: Executor, query: { status?: OrderStatus; q?: string }) {
  const filters = []
  if (query.status) filters.push(eq(orders.status, query.status))
  if (query.q) {
    const pattern = likePattern(query.q)
    filters.push(
      or(
        ilike(orders.orderNumber, pattern),
        ilike(orders.customerName, pattern),
        ilike(orders.customerPhone, pattern),
        ilike(orders.upiTransactionId, pattern),
      ),
    )
  }

  const where = filters.length ? and(...filters) : undefined
  const [rows, statusCounts] = await Promise.all([
    db.select().from(orders).where(where).orderBy(desc(orders.createdAt)).limit(200),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
  ])

  const orderIds = rows.map((r) => r.id)
  const items = orderIds.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)) : []

  const counts = {
    all: 0,
    pending_payment: 0,
    payment_submitted: 0,
    confirmed: 0,
    shipped: 0,
    cancelled: 0,
  }
  for (const row of statusCounts) {
    const n = Number(row.n)
    counts.all += n
    counts[row.status] = n
  }

  return {
    items: rows.map((o) => serializeOrder(o, items.filter((i) => i.orderId === o.id))),
    counts,
  }
}

export async function getAdminOrder(db: Executor, id: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1)
  if (!order) throw notFound('Order')
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id))
  return serializeOrder(order, items)
}

export async function updateAdminOrder(db: Executor, id: string, body: unknown, emailCtx?: OrderEmailContext) {
  const input = adminOrderUpdateInput.parse(body)
  const [existing] = await db.select().from(orders).where(eq(orders.id, id)).limit(1)
  if (!existing) throw notFound('Order')

  if (existing.status === 'cancelled' && input.status !== 'cancelled') {
    throw conflict('Cancelled orders cannot be reopened.')
  }
  if (existing.status === 'shipped' && input.status === 'confirmed') {
    throw conflict('Shipped orders cannot be moved back to confirmed.')
  }

  const confirmedAt = input.status === 'confirmed' || input.status === 'shipped' ? (existing.confirmedAt ?? new Date()) : existing.confirmedAt

  const [updated] = await db
    .update(orders)
    .set({
      status: input.status,
      adminNote: input.adminNote,
      confirmedAt,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id))
    .returning()

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id))
  const serialized = serializeOrder(updated!, items)

  if (emailCtx?.mailer?.enabled && existing.status !== input.status) {
    const settings = await getSettingsRow(db)
    const msg = buildOrderStatusEmail(serialized, input.status, settings, emailCtx.siteUrl || '')
    await deliverOrderEmail(emailCtx, msg, `order_${input.status}`)
  }

  return serialized
}
