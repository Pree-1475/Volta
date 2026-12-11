import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { globalDefinitions, labelsDefinition, settingsDefinition } from '@volta/shared'
import { api } from '../api/client'
import { FieldRenderer } from '../ui/FieldRenderer'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/Toast'

interface GlobalRow {
  key: string
  published: Record<string, unknown> | null
  draft: Record<string, unknown> | null
}

const TABS = [
  { key: 'settings', ...settingsDefinition },
  { key: 'labels', ...labelsDefinition },
  ...(['header', 'announcement', 'trust', 'footer'] as const).map((key) => ({ key, ...globalDefinitions[key] })),
]

export function Site() {
  const qc = useQueryClient()
  const toast = useToast()
  const [tab, setTab] = useState('settings')
  const [value, setValue] = useState<Record<string, unknown>>({})
  const [problem, setProblem] = useState('')
  const isSettings = tab === 'settings' || tab === 'labels'
  const def = TABS.find((t) => t.key === tab)!

  const { data: globals } = useQuery({ queryKey: ['globals'], queryFn: () => api<{ items: GlobalRow[] }>('/globals') })
  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: () => api<Record<string, unknown>>('/settings') })

  useEffect(() => {
    setProblem('')
    if (isSettings) return settings && setValue(settings)
    const row = globals?.items.find((g) => g.key === tab)
    if (row) setValue(row.draft || row.published || {})
  }, [tab, isSettings, globals, settings])

  /** Runs a save and reports the outcome, including the server's validation message when it refuses. */
  const run = async (action: () => Promise<unknown>, done: string) => {
    setProblem('')
    try {
      await action()
      await qc.invalidateQueries()
      toast(done)
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'Could not save')
    }
  }
  const body = JSON.stringify(value)
  const saveDraft = () => api(`/globals/${tab}/draft`, { method: 'PUT', body })
  const publish = async () => { await saveDraft(); await api(`/globals/${tab}/publish`, { method: 'POST' }) }

  return (
    <div>
      <PageHeader title="Site & globals" lede="Things that appear across the whole shop: header, footer, announcements, business details and wording." />
      <div className="adm-tabs" role="tablist" aria-label="Site settings">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>
      <p className="adm-lede" style={{ marginBottom: 16 }}>{def.description}</p>
      {problem && <p role="alert" className="adm-error">{problem}</p>}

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
