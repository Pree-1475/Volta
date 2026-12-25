import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { OrderStatus } from '@volta/shared'
import { api } from '../api/client'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/Toast'
import { message } from './Resource'

interface OrderItem {
  id: string
  productSlug: string
  productName: string
  variantLabel: string | null
  options: Record<string, string>
  unitPrice: number
  quantity: number
  lineTotal: number
  imageUrl: string
}

interface OrderRecord {
  id: string
  orderNumber: string
  status: OrderStatus
  customerName: string
  customerPhone: string
  customerEmail: string
  shippingAddress: string
  city: string
  state: string
  pincode: string
  notes: string
  subtotal: number
  total: number
  upiVpa: string
  upiPayeeName: string
  upiTransactionId: string | null
  adminNote: string
  paymentSubmittedAt: string | null
  confirmedAt: string | null
  createdAt: string
  items: OrderItem[]
}

interface OrdersResponse {
  items: OrderRecord[]
  counts: Record<'all' | OrderStatus, number>
}

const STATUS_META: Record<OrderStatus, { label: string; badgeClass: string }> = {
  pending_payment: { label: 'Pending Payment', badgeClass: 'adm-badge' },
  payment_submitted: { label: 'Awaiting Verification', badgeClass: 'adm-badge adm-badge--draft' },
  confirmed: { label: 'Confirmed', badgeClass: 'adm-badge adm-badge--active' },
  shipped: { label: 'Shipped', badgeClass: 'adm-badge adm-badge--active' },
  cancelled: { label: 'Cancelled', badgeClass: 'adm-badge' },
}

const TABS: Array<{ key: 'all' | OrderStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'payment_submitted', label: 'Awaiting Verification' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'pending_payment', label: 'Pending Payment' },
  { key: 'cancelled', label: 'Cancelled' },
]

const formatINR = (amount: number) => `₹${Number(amount || 0).toLocaleString('en-IN')}`

export function Orders() {
  const qc = useQueryClient()
  const toast = useToast()
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<OrderRecord | null>(null)
  const [adminNote, setAdminNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const qs = new URLSearchParams()
  if (statusFilter !== 'all') qs.set('status', statusFilter)
  if (search.trim()) qs.set('q', search.trim())
  const queryString = qs.toString() ? `?${qs.toString()}` : ''

  const { data, isLoading } = useQuery({
    queryKey: ['orders', statusFilter, search.trim()],
    queryFn: () => api<OrdersResponse>(`/orders${queryString}`),
  })

  const openOrder = (order: OrderRecord) => {
    setSelected(order)
    setAdminNote(order.adminNote || '')
    setError('')
  }

  const updateStatus = async (status: 'confirmed' | 'shipped' | 'cancelled') => {
    if (!selected) return
    if (status === 'cancelled' && !window.confirm(`Cancel order ${selected.orderNumber}?`)) return
    setSaving(true)
    setError('')
    try {
      const updated = await api<OrderRecord>(`/orders/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, adminNote }),
      })
      setSelected(updated)
      await qc.invalidateQueries({ queryKey: ['orders'] })
      await qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast(`Order ${updated.orderNumber} updated`)
    } catch (err) {
      setError(message(err))
    } finally {
      setSaving(false)
    }
  }

  const counts = data?.counts

  return (
    <div>
      <PageHeader
        title="Orders"
        lede="Orders placed via UPI QR checkout. Verify the Transaction ID (UTR) in your UPI app before confirming."
      />

      <div className="adm-tabs" role="tablist" aria-label="Order status filter">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={statusFilter === t.key}
            onClick={() => setStatusFilter(t.key)}
          >
            {t.label}
            {counts ? ` (${counts[t.key] ?? 0})` : ''}
          </button>
        ))}
      </div>

      <div className="adm-card">
        <div className="adm-field" style={{ maxWidth: 360 }}>
          <label htmlFor="order-search">Search orders</label>
          <input
            id="order-search"
            type="search"
            className="adm-input"
            placeholder="Order #, customer name, phone, or UTR…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {isLoading ? (
          <p className="adm-help">Loading orders…</p>
        ) : !data?.items.length ? (
          <p className="adm-help">No orders match this filter yet.</p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Placed</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>UPI Transaction ID</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((o) => {
                const meta = STATUS_META[o.status]
                const itemCount = o.items.reduce((sum, i) => sum + i.quantity, 0)
                return (
                  <tr key={o.id}>
                    <td><strong>{o.orderNumber}</strong></td>
                    <td>{new Date(o.createdAt).toLocaleString()}</td>
                    <td>
                      <div>{o.customerName}</div>
                      <div className="adm-help">{o.customerPhone} · {o.pincode}</div>
                    </td>
                    <td>{itemCount} {itemCount === 1 ? 'item' : 'items'}</td>
                    <td><strong>{formatINR(o.total)}</strong></td>
                    <td>
                      {o.upiTransactionId ? (
                        <code style={{ fontSize: 12 }}>{o.upiTransactionId}</code>
                      ) : (
                        <span className="adm-help">—</span>
                      )}
                    </td>
                    <td><span className={meta.badgeClass}>{meta.label}</span></td>
                    <td className="adm-end">
                      <button type="button" className="adm-btn" onClick={() => openOrder(o)}>Manage</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <div className="adm-modal-backdrop" onClick={() => setSelected(null)}>
          <div className="adm-modal" role="dialog" aria-modal="true" aria-label={`Order ${selected.orderNumber}`} onClick={(e) => e.stopPropagation()}>
            <div className="adm-head" style={{ marginBottom: 16 }}>
              <div>
                <h2 style={{ marginBottom: 4 }}>{selected.orderNumber}</h2>
                <span className={STATUS_META[selected.status].badgeClass}>{STATUS_META[selected.status].label}</span>
              </div>
              <button type="button" className="adm-btn" onClick={() => setSelected(null)}>Close</button>
            </div>

            {error && <p role="alert" className="adm-error">{error}</p>}

            <div className="adm-split" style={{ marginBottom: 16 }}>
              <div>
                <p className="adm-help" style={{ marginBottom: 4 }}>CUSTOMER & DELIVERY</p>
                <p style={{ margin: '0 0 4px' }}><strong>{selected.customerName}</strong></p>
                <p style={{ margin: '0 0 4px' }}>{selected.customerPhone}{selected.customerEmail ? ` · ${selected.customerEmail}` : ''}</p>
                <p style={{ margin: '0 0 4px' }}>{selected.shippingAddress}</p>
                <p style={{ margin: 0 }}>{selected.city}, {selected.state} — {selected.pincode}</p>
                {selected.notes && <p className="adm-help" style={{ marginTop: 6 }}>Customer note: {selected.notes}</p>}
              </div>
              <div>
                <p className="adm-help" style={{ marginBottom: 4 }}>UPI PAYMENT</p>
                <p style={{ margin: '0 0 4px' }}>Amount: <strong>{formatINR(selected.total)}</strong></p>
                <p style={{ margin: '0 0 4px' }}>Paid to VPA: <code>{selected.upiVpa}</code></p>
                <p style={{ margin: '0 0 4px' }}>
                  Transaction ID / UTR:{' '}
                  {selected.upiTransactionId ? <code><strong>{selected.upiTransactionId}</strong></code> : 'Not submitted yet'}
                </p>
                {selected.paymentSubmittedAt && (
                  <p className="adm-help" style={{ margin: 0 }}>UTR submitted: {new Date(selected.paymentSubmittedAt).toLocaleString()}</p>
                )}
                {selected.confirmedAt && (
                  <p className="adm-help" style={{ margin: 0 }}>Confirmed: {new Date(selected.confirmedAt).toLocaleString()}</p>
                )}
              </div>
            </div>

            <table className="adm-table" style={{ marginBottom: 16 }}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Options</th>
                  <th>Qty</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {selected.items.map((item) => {
                  const optText = [item.variantLabel, ...Object.entries(item.options || {}).map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join(' · ')
                  return (
                    <tr key={item.id}>
                      <td>{item.productName}</td>
                      <td>{optText || '—'}</td>
                      <td>{item.quantity}</td>
                      <td style={{ textAlign: 'right' }}>{formatINR(item.lineTotal)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            <div className="adm-field">
              <label htmlFor="order-admin-note">Internal / tracking note</label>
              <textarea
                id="order-admin-note"
                className="adm-textarea"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Optional note or courier tracking reference…"
              />
            </div>

            <div className="adm-actions">
              {(selected.status === 'payment_submitted' || selected.status === 'pending_payment') && (
                <button type="button" className="adm-btn adm-btn--primary" disabled={saving} onClick={() => void updateStatus('confirmed')}>
                  Confirm Payment & Order
                </button>
              )}
              {selected.status === 'confirmed' && (
                <button type="button" className="adm-btn adm-btn--primary" disabled={saving} onClick={() => void updateStatus('shipped')}>
                  Mark as Shipped
                </button>
              )}
              {selected.status !== 'shipped' && selected.status !== 'cancelled' && (
                <button type="button" className="adm-btn adm-btn--danger" disabled={saving} onClick={() => void updateStatus('cancelled')}>
                  Cancel Order
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
