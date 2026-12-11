import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { globalDefinitions } from '@volta/shared'
import { api } from '../api/client'
import { FieldRenderer } from '../ui/FieldRenderer'

interface GlobalRow {
  key: string
  published: Record<string, unknown> | null
  draft: Record<string, unknown> | null
  hasDraft: boolean
}

export function Site() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<'header' | 'announcement' | 'trust' | 'footer' | 'settings'>('header')
  const [draftVal, setDraftVal] = useState<Record<string, unknown>>({})
  const [settingsVal, setSettingsVal] = useState<Record<string, unknown>>({})
  const [msg, setMsg] = useState('')

  const { data: globalsData } = useQuery({
    queryKey: ['globals'],
    queryFn: () => api<{ items: GlobalRow[] }>('/globals'),
  })
  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api<Record<string, unknown>>('/settings'),
  })

  useEffect(() => {
    if (tab === 'settings') {
      if (settingsData) setSettingsVal(settingsData)
    } else {
      const row = globalsData?.items.find((g) => g.key === tab)
      if (row) setDraftVal((row.draft || row.published || {}) as Record<string, unknown>)
    }
  }, [tab, globalsData, settingsData])

  const saveDraft = async () => {
    setMsg('')
    await api(`/globals/${tab}/draft`, { method: 'PUT', body: JSON.stringify(draftVal) })
    await qc.invalidateQueries({ queryKey: ['globals'] })
    setMsg('Draft saved')
  }

  const publish = async () => {
    setMsg('')
    await api(`/globals/${tab}/draft`, { method: 'PUT', body: JSON.stringify(draftVal) })
    await api(`/globals/${tab}/publish`, { method: 'POST' })
    await qc.invalidateQueries({ queryKey: ['globals'] })
    setMsg('Published')
  }

  const saveSettings = async () => {
    setMsg('')
    await api('/settings', { method: 'PUT', body: JSON.stringify(settingsVal) })
    await qc.invalidateQueries({ queryKey: ['settings'] })
    setMsg('Settings saved')
  }

  const def = tab !== 'settings' ? globalDefinitions[tab] : null

  return (
    <div>
      <div className="adm-head">
        <h1>Site & Globals</h1>
        {msg && <span className="adm-badge adm-badge--active">{msg}</span>}
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {(['header', 'announcement', 'trust', 'footer', 'settings'] as const).map((k) => (
          <button key={k} type="button" className={`adm-btn ${tab === k ? 'adm-btn--primary' : ''}`} onClick={() => setTab(k)}>
            {k.charAt(0).toUpperCase() + k.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'settings' ? (
        <div className="adm-card">
          <div className="adm-field">
            <label>Brand Name</label>
            <input
              className="adm-input"
              value={String((settingsVal.brand as Record<string, unknown> | undefined)?.name ?? '')}
              onChange={(e) => setSettingsVal({ ...settingsVal, brand: { ...(settingsVal.brand as object), name: e.target.value } })}
            />
          </div>
          <div className="adm-field">
            <label>WhatsApp Number (for Enquiry Mode)</label>
            <input
              className="adm-input"
              value={String((settingsVal.contact as Record<string, unknown> | undefined)?.whatsapp ?? '')}
              onChange={(e) => setSettingsVal({ ...settingsVal, contact: { ...(settingsVal.contact as object), whatsapp: e.target.value } })}
            />
          </div>
          <div className="adm-field">
            <label>Shipping Text</label>
            <textarea
              className="adm-textarea"
              value={String((settingsVal.delivery as Record<string, unknown> | undefined)?.shippingText ?? '')}
              onChange={(e) => setSettingsVal({ ...settingsVal, delivery: { ...(settingsVal.delivery as object), shippingText: e.target.value } })}
            />
          </div>
          <button type="button" className="adm-btn adm-btn--primary" onClick={saveSettings}>Save Settings</button>
        </div>
      ) : def ? (
        <div className="adm-card">
          <FieldRenderer fields={def.fields} value={draftVal} onChange={setDraftVal} />
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button type="button" className="adm-btn" onClick={saveDraft}>Save Draft</button>
            <button type="button" className="adm-btn adm-btn--primary" onClick={publish}>Publish</button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
