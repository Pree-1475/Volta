import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'

export function Categories() {
  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<{ items: Array<{ id: string; slug: string; name: string; status: string; sortOrder: number }> }>('/categories'),
  })
  return (
    <div>
      <div className="adm-head"><h1>Categories</h1></div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Name</th><th>Slug</th><th>Status</th><th>Order</th></tr></thead>
          <tbody>
            {(data?.items || []).map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong></td>
                <td>/{c.slug}</td>
                <td><span className={`adm-badge adm-badge--${c.status}`}>{c.status}</span></td>
                <td>{c.sortOrder}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Collections() {
  const { data } = useQuery({
    queryKey: ['collections'],
    queryFn: () => api<{ items: Array<{ id: string; slug: string; title: string; type: string; status: string; filterable: boolean }> }>('/collections'),
  })
  return (
    <div>
      <div className="adm-head"><h1>Collections</h1></div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Title</th><th>Slug</th><th>Type</th><th>Filterable</th><th>Status</th></tr></thead>
          <tbody>
            {(data?.items || []).map((c) => (
              <tr key={c.id}>
                <td><strong>{c.title}</strong></td>
                <td>/{c.slug}</td>
                <td>{c.type}</td>
                <td>{c.filterable ? 'Yes' : 'No'}</td>
                <td><span className={`adm-badge adm-badge--${c.status}`}>{c.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Filters() {
  const { data } = useQuery({
    queryKey: ['filters'],
    queryFn: () => api<{ items: Array<{ key: string; title: string; options: string[] }> }>('/filters'),
  })
  return (
    <div>
      <div className="adm-head"><h1>Filters</h1></div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Key</th><th>Title</th><th>Options</th></tr></thead>
          <tbody>
            {(data?.items || []).map((f) => (
              <tr key={f.key}>
                <td><strong>{f.key}</strong></td>
                <td>{f.title}</td>
                <td>{f.options.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
