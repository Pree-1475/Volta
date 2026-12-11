import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { globalDefinitions, settingsDefinition } from '@volta/shared'
import { api } from '../api/client'
import { FieldRenderer } from '../ui/FieldRenderer'

interface GlobalRow {
  key: string
  published: Record<string, unknown> | null
  draft: Record<string, unknown> | null
}

const TABS = [
  { key: 'settings', ...settingsDefinition },
  ...(['header', 'announcement', 'trust', 'footer'] as const).map((key) => ({ key, ...globalDefinitions[key] })),
]

export function Site() {
  const qc = useQueryClient()
  const [tab, setTab] = useState('settings')
  const [value, setValue] = useState<Record<string, unknown>>({})
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const isSettings = tab === 'settings'
  const def = TABS.find((t) => t.key === tab)!

  const { data: globals } = useQuery({ queryKey: ['globals'], queryFn: () => api<{ items: GlobalRow[] }>('/globals') })
  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: () => api<Record<string, unknown>>('/settings') })

  useEffect(() => {
    setMsg(null)
    if (isSettings) return settings && setValue(settings)
    const row = globals?.items.find((g) => g.key === tab)
    if (row) setValue(row.draft || row.published || {})
  }, [tab, isSettings, globals, settings])

  /** Runs a save and reports the outcome, including the server's validation message when it refuses. */
  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action()
      await qc.invalidateQueries()
      setMsg({ text: done, ok: true })
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : 'Could not save', ok: false })
    }
  }
  const body = JSON.stringify(value)
  const saveDraft = () => api(`/globals/${tab}/draft`, { method: 'PUT', body })
  const publish = async () => { await saveDraft(); await api(`/globals/${tab}/publish`, { method: 'POST' }) }

  return (
    <div>
      <div className="adm-head">
        <h1>Site & Globals</h1>
        {msg && <span className={`adm-badge ${msg.ok ? 'adm-badge--active' : ''}`} role="status" style={msg.ok ? undefined : { background: '#fdf3f2', color: '#8c1d18' }}>{msg.text}</span>}
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        {TABS.map((t) => (
          <button key={t.key} type="button" className={`adm-btn ${tab === t.key ? 'adm-btn--primary' : ''}`} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>
      <p className="adm-help" style={{ marginBottom: 16 }}>{def.description}</p>

      <div className="adm-card">
        <FieldRenderer fields={def.fields} value={value} onChange={setValue} />
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          {isSettings ? (
            <button type="button" className="adm-btn adm-btn--primary" onClick={() => run(() => api('/settings', { method: 'PUT', body }), 'Saved')}>Save</button>
          ) : (
            <>
              <button type="button" className="adm-btn" onClick={() => run(saveDraft, 'Draft saved')}>Save Draft</button>
              <button type="button" className="adm-btn adm-btn--primary" onClick={() => run(publish, 'Published')}>Publish</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
