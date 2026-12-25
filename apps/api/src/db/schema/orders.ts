import { index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { createdAt, id, updatedAt } from './columns'
import { products } from './catalogue'

/** Customer orders placed through dynamic UPI QR checkout. */
export const orders = pgTable(
  'orders',
  {
    id: id(),
    orderNumber: text('order_number').notNull().unique(),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    customerEmail: text('customer_email').notNull().default(''),
    shippingAddress: text('shipping_address').notNull(),
    city: text('city').notNull(),
    state: text('state').notNull(),
    pincode: text('pincode').notNull(),
    notes: text('notes').notNull().default(''),
    subtotalPaise: integer('subtotal_paise').notNull(),
    totalPaise: integer('total_paise').notNull(),
    upiVpa: text('upi_vpa').notNull(),
    upiPayeeName: text('upi_payee_name').notNull(),
    upiUri: text('upi_uri').notNull(),
    upiTransactionId: text('upi_transaction_id').unique(),
    status: text('status', { enum: ['pending_payment', 'payment_submitted', 'confirmed', 'shipped', 'cancelled'] }).notNull().default('pending_payment'),
    adminNote: text('admin_note').notNull().default(''),
    paymentSubmittedAt: timestamp('payment_submitted_at', { withTimezone: true }),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('orders_status_created_idx').on(t.status, t.createdAt)],
)

export const orderItems = pgTable(
  'order_items',
  {
    id: id(),
    orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
    productSlug: text('product_slug').notNull(),
    productName: text('product_name').notNull(),
    variantLabel: text('variant_label'),
    options: jsonb('options').$type<Record<string, string>>().notNull().default({}),
    unitPricePaise: integer('unit_price_paise').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalPaise: integer('line_total_paise').notNull(),
    imageUrl: text('image_url').notNull().default(''),
  },
  (t) => [index('order_items_order_idx').on(t.orderId)],
)
