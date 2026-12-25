import { publicContact, type SiteSettings } from '@volta/shared'
import type { MailMessage } from '../../lib/mailer'

export interface OrderEmailItem {
  productName: string
  variantLabel: string | null
  options: Record<string, string>
  quantity: number
  lineTotal: number
}

export interface OrderEmailOrder {
  orderNumber: string
  status: string
  customerName: string
  customerPhone: string
  customerEmail: string
  shippingAddress: string
  city: string
  state: string
  pincode: string
  notes: string
  total: number
  upiTransactionId: string | null
  adminNote: string
  items: OrderEmailItem[]
}

const formatINR = (amount: number) => `₹${Number(amount || 0).toLocaleString('en-IN')}`

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function itemSpecs(item: OrderEmailItem) {
  return [item.variantLabel, ...Object.entries(item.options || {}).map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join(' · ')
}

function renderOrderLayout(params: {
  brandName: string
  eyebrow: string
  title: string
  intro: string
  order: OrderEmailOrder
  noteTitle?: string
  noteBody?: string
  ctaLabel?: string
  ctaUrl?: string
  contactEmail?: string
  contactPhone?: string
}) {
  const { brandName, eyebrow, title, intro, order, noteTitle, noteBody, ctaLabel, ctaUrl, contactEmail, contactPhone } = params
  const address = `${order.shippingAddress}, ${order.city}, ${order.state} — ${order.pincode}`

  const textLines = [
    `${brandName}`,
    `${eyebrow}: ${title}`,
    '',
    intro,
    '',
    `Order Number: ${order.orderNumber}`,
    ...(order.upiTransactionId ? [`UPI Transaction ID / UTR: ${order.upiTransactionId}`] : []),
    `Total Amount: ${formatINR(order.total)}`,
    `Delivery Address: ${address}`,
    ...(noteBody ? ['', `${noteTitle || 'Update'}: ${noteBody}`] : []),
    '',
    'Items:',
    ...order.items.map((item) => {
      const specs = itemSpecs(item)
      return `- ${item.productName}${specs ? ` (${specs})` : ''} x ${item.quantity} — ${formatINR(item.lineTotal)}`
    }),
    ...(ctaUrl ? ['', `${ctaLabel || 'View order'}: ${ctaUrl}`] : []),
    ...(contactEmail || contactPhone
      ? ['', `Questions? ${[contactEmail, contactPhone].filter(Boolean).join(' · ')}`]
      : []),
  ]

  const itemRowsHtml = order.items
    .map((item) => {
      const specs = itemSpecs(item)
      return `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #ece7df;vertical-align:top;">
          <div style="font-size:14px;color:#141210;font-weight:500;">${escapeHtml(item.productName)}</div>
          ${specs ? `<div style="font-size:12px;color:#6f6b65;margin-top:2px;">${escapeHtml(specs)}</div>` : ''}
          <div style="font-size:12px;color:#6f6b65;margin-top:2px;">Qty: ${item.quantity}</div>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #ece7df;text-align:right;vertical-align:top;font-size:14px;color:#141210;white-space:nowrap;">
          ${escapeHtml(formatINR(item.lineTotal))}
        </td>
      </tr>`
    })
    .join('')

  const html = `<!doctype html>
<html>
<body style="margin:0;padding:0;background:#f8f6f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141210;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8f6f2;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border:1px solid #e5e0d8;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #ece7df;">
              <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#6f6b65;">${escapeHtml(brandName)}</div>
              <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#8c734b;margin-top:14px;font-weight:600;">${escapeHtml(eyebrow)}</div>
              <h1 style="margin:6px 0 0;font-size:22px;line-height:1.3;font-weight:600;color:#141210;">${escapeHtml(title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;">
              <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#2e2a25;">${escapeHtml(intro)}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8f6f2;border:1px solid #ece7df;border-radius:6px;margin-bottom:20px;">
                <tr>
                  <td style="padding:14px 16px;font-size:13px;line-height:1.6;color:#2e2a25;">
                    <div><strong>Order Number:</strong> ${escapeHtml(order.orderNumber)}</div>
                    ${order.upiTransactionId ? `<div><strong>UPI Transaction ID / UTR:</strong> ${escapeHtml(order.upiTransactionId)}</div>` : ''}
                    <div><strong>Amount:</strong> ${escapeHtml(formatINR(order.total))}</div>
                    <div><strong>Delivery Address:</strong> ${escapeHtml(address)}</div>
                  </td>
                </tr>
              </table>
              ${noteBody ? `<div style="margin:0 0 20px;padding:12px 16px;background:#faf7f0;border-left:3px solid #8c734b;font-size:13px;line-height:1.5;color:#2e2a25;">
                <strong>${escapeHtml(noteTitle || 'Store Note')}:</strong> ${escapeHtml(noteBody)}
              </div>` : ''}
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:16px;">
                <thead>
                  <tr>
                    <th align="left" style="padding-bottom:8px;border-bottom:1px solid #d9d5ce;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#6f6b65;">Items</th>
                    <th align="right" style="padding-bottom:8px;border-bottom:1px solid #d9d5ce;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#6f6b65;">Total</th>
                  </tr>
                </thead>
                <tbody>${itemRowsHtml}</tbody>
                <tfoot>
                  <tr>
                    <td style="padding-top:12px;font-size:14px;font-weight:600;color:#141210;">Total</td>
                    <td style="padding-top:12px;text-align:right;font-size:15px;font-weight:600;color:#141210;">${escapeHtml(formatINR(order.total))}</td>
                  </tr>
                </tfoot>
              </table>
              ${ctaUrl ? `<div style="margin-top:24px;">
                <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#141210;color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:0.06em;text-transform:uppercase;padding:12px 20px;border-radius:4px;font-weight:600;">${escapeHtml(ctaLabel || 'Track Your Order')}</a>
              </div>` : ''}
            </td>
          </tr>
          ${contactEmail || contactPhone ? `<tr>
            <td style="padding:16px 28px;background:#faf8f5;border-top:1px solid #ece7df;font-size:12px;color:#6f6b65;line-height:1.5;">
              Need help with your order? Contact us${contactEmail ? ` at ${escapeHtml(contactEmail)}` : ''}${contactEmail && contactPhone ? ' or ' : ''}${contactPhone ? ` on ${escapeHtml(contactPhone)}` : ''}.
            </td>
          </tr>` : ''}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  return { text: textLines.join('\n'), html }
}

function trackUrlFor(siteUrl: string, orderNumber: string) {
  return `${siteUrl.replace(/\/$/, '')}/track-order?order=${encodeURIComponent(orderNumber)}`
}

export function buildOrderReceivedEmail(order: OrderEmailOrder, settings: SiteSettings, siteUrl: string): MailMessage {
  const brandName = settings.brand.name
  const contact = publicContact(settings.contact)
  const { text, html } = renderOrderLayout({
    brandName,
    eyebrow: 'Payment Under Verification',
    title: `Order ${order.orderNumber} Received`,
    intro: `Thank you, ${order.customerName}. We have received your order and UPI payment reference. Our team will verify the transaction and confirm dispatch shortly.`,
    order,
    noteTitle: order.notes ? 'Your Note' : undefined,
    noteBody: order.notes || undefined,
    ctaLabel: 'Track Your Order',
    ctaUrl: trackUrlFor(siteUrl, order.orderNumber),
    contactEmail: contact.email,
    contactPhone: contact.phone,
  })
  return {
    to: order.customerEmail,
    fromName: brandName,
    replyTo: contact.email || undefined,
    subject: `Order Received — ${order.orderNumber} (${brandName})`,
    text,
    html,
  }
}

export function buildStoreOrderAlertEmail(order: OrderEmailOrder, settings: SiteSettings, siteUrl: string): MailMessage | null {
  const contact = publicContact(settings.contact)
  if (!contact.email) return null
  const brandName = settings.brand.name
  const adminUrl = `${siteUrl.replace(/\/$/, '')}/admin/orders`
  const { text, html } = renderOrderLayout({
    brandName,
    eyebrow: 'New UPI Order',
    title: `Verify Payment for ${order.orderNumber}`,
    intro: `${order.customerName} (${order.customerPhone}, ${order.customerEmail}) submitted UPI payment reference ${order.upiTransactionId || '—'}. Verify the UTR in your UPI app and confirm the order in admin.`,
    order,
    noteTitle: order.notes ? 'Customer Note' : undefined,
    noteBody: order.notes || undefined,
    ctaLabel: 'Open Orders in Admin',
    ctaUrl: adminUrl,
  })
  return {
    to: contact.email,
    fromName: brandName,
    replyTo: order.customerEmail || undefined,
    subject: `New Order ${order.orderNumber} — ${formatINR(order.total)} (UTR ${order.upiTransactionId || 'pending'})`,
    text,
    html,
  }
}

export function buildOrderStatusEmail(
  order: OrderEmailOrder,
  status: 'confirmed' | 'shipped' | 'cancelled',
  settings: SiteSettings,
  siteUrl: string,
): MailMessage {
  const brandName = settings.brand.name
  const contact = publicContact(settings.contact)
  const eta = `${settings.delivery.etaMinDays}–${settings.delivery.etaMaxDays} business days`

  const copy: Record<'confirmed' | 'shipped' | 'cancelled', { eyebrow: string; title: string; intro: string; subject: string }> = {
    confirmed: {
      eyebrow: 'Order Confirmed',
      title: `Payment Verified for ${order.orderNumber}`,
      intro: `Good news, ${order.customerName} — your UPI payment has been verified and your order is confirmed. Estimated delivery is ${eta}.`,
      subject: `Order Confirmed — ${order.orderNumber} (${brandName})`,
    },
    shipped: {
      eyebrow: 'Order Shipped',
      title: `Your Order ${order.orderNumber} Is On Its Way`,
      intro: `Hi ${order.customerName}, your order has been dispatched to your delivery address below.`,
      subject: `Order Shipped — ${order.orderNumber} (${brandName})`,
    },
    cancelled: {
      eyebrow: 'Order Cancelled',
      title: `Order ${order.orderNumber} Has Been Cancelled`,
      intro: `Hi ${order.customerName}, your order ${order.orderNumber} has been cancelled. Please reach out to us if you have any questions.`,
      subject: `Order Cancelled — ${order.orderNumber} (${brandName})`,
    },
  }

  const meta = copy[status]
  const { text, html } = renderOrderLayout({
    brandName,
    eyebrow: meta.eyebrow,
    title: meta.title,
    intro: meta.intro,
    order,
    noteTitle: status === 'shipped' ? 'Tracking / Dispatch Note' : 'Update from Store',
    noteBody: order.adminNote || undefined,
    ctaLabel: 'Track Your Order',
    ctaUrl: trackUrlFor(siteUrl, order.orderNumber),
    contactEmail: contact.email,
    contactPhone: contact.phone,
  })

  return {
    to: order.customerEmail,
    fromName: brandName,
    replyTo: contact.email || undefined,
    subject: meta.subject,
    text,
    html,
  }
}
