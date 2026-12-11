import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { blockDefinitions, type Block, type PageTemplate } from '@volta/shared'
import { api } from '../api/client'
import { FieldRenderer } from '../ui/FieldRenderer'
import { PageHeader } from '../ui/PageHeader'
import { message } from './Resource'

interface PageSummary {
  id: string
  slug: string
  title: string
  template: PageTemplate
  publishedVersionId: string | null
}

interface PageDetail extends PageSummary {
  draftBlocks: Block[]
  hasUnpublishedChanges: boolean
  versions: Array<{ id: string; number: number; note: string; createdAt: string }>
}

function SortableBlockRow({
  block,
  selected,
  onSelect,
  onToggle,
  onDelete,
}: {
  block: Block
  selected: boolean
  onSelect: () => void
  onToggle: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: block.id })
  const style = { transform: CSS.Transform.toString(transform), transition }
  const def = blockDefinitions.find((d) => d.type === block.type)

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 10px',
        borderRadius: 6,
        border: selected ? '1px solid var(--color-ink)' : '1px solid var(--color-hairline)',
        background: selected ? 'var(--color-surface-alt)' : '#fff',
        marginBottom: 6,
      }}
    >
      <span {...attributes} {...listeners} style={{ cursor: 'grab', color: 'var(--color-muted)' }}>⠿</span>
      <button type="button" onClick={onSelect} style={{ flex: 1, textAlign: 'left', background: 'none', border: 0, cursor: 'pointer', fontSize: 13 }}>
        {def?.label || block.type}
      </button>
      <button type="button" onClick={onToggle} title={block.visible ? 'Hide' : 'Show'} style={{ background: 'none', border: 0, cursor: 'pointer' }}>
        {block.visible ? '👁' : '🚫'}
      </button>
      <button type="button" onClick={onDelete} title="Delete" style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--color-danger)' }}>
        ×
      </button>
    </div>
  )
}

const RESERVED = ['home', 'collections']
const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export function Pages() {
  const qc = useQueryClient()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [blocks, setBlocks] = useState<Block[]>([])
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [addOpen, setAddOpen] = useState(false)
  const [error, setError] = useState('')
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const [newPage, setNewPage] = useState<{ title: string; slug: string; template: PageTemplate } | null>(null)

  const createPage = async (e: FormEvent) => {
    e.preventDefault()
    if (!newPage) return
    setError('')
    try {
      const row = await api<{ id: string }>('/pages', { method: 'POST', body: JSON.stringify(newPage) })
      await qc.invalidateQueries({ queryKey: ['pages'] })
      setNewPage(null)
      setEditingId(row.id)
    } catch (err) {
      setError(message(err))
    }
  }

  const removePage = async (page: PageSummary) => {
    if (!window.confirm(`Delete the page "${page.title}" (/${page.slug})? This cannot be undone.`)) return
    setError('')
    try {
      await api(`/pages/${page.id}`, { method: 'DELETE' })
      await qc.invalidateQueries({ queryKey: ['pages'] })
    } catch (err) {
      setError(message(err))
    }
  }

  const { data: list } = useQuery({
    queryKey: ['pages'],
    queryFn: () => api<{ items: PageSummary[] }>('/pages'),
  })

  const { data: pageDetail } = useQuery({
    queryKey: ['page', editingId],
    queryFn: () => api<PageDetail>(`/pages/${editingId}`),
    enabled: !!editingId,
  })

  const { data: products } = useQuery({
    queryKey: ['products-ref'],
    queryFn: () => api<{ items: Array<{ id: string; name: string; slug: string }> }>('/products?limit=200'),
    enabled: !!editingId,
  })
  const { data: collections } = useQuery({
    queryKey: ['collections-ref'],
    queryFn: () => api<{ items: Array<{ id: string; title: string; slug: string }> }>('/collections'),
    enabled: !!editingId,
  })
  const { data: categories } = useQuery({
    queryKey: ['categories-ref'],
    queryFn: () => api<{ items: Array<{ id: string; name: string; slug: string }> }>('/categories'),
    enabled: !!editingId,
  })

  useEffect(() => {
    if (pageDetail) {
      setBlocks(pageDetail.draftBlocks || [])
      setSelectedBlockId(pageDetail.draftBlocks?.[0]?.id ?? null)
    }
  }, [pageDetail?.id])

  // Autosave draft (1.5s) + live preview (400ms)
  useEffect(() => {
    if (!editingId || !pageDetail) return
    setSaveState('saving')
    const saveTimer = setTimeout(async () => {
      try {
        await api(`/pages/${editingId}/draft`, { method: 'PUT', body: JSON.stringify({ blocks }) })
        setSaveState('saved')
      } catch {
        setSaveState('idle')
      }
    }, 1500)

    const previewTimer = setTimeout(async () => {
      try {
        const res = await api<{ blocks: unknown[] }>(`/pages/${editingId}/preview`, { method: 'POST', body: JSON.stringify({ blocks }) })
        iframeRef.current?.contentWindow?.postMessage({ type: 'volta-preview', blocks: res.blocks }, '*')
      } catch {
        // ignore preview errors
      }
    }, 400)

    return () => {
      clearTimeout(saveTimer)
      clearTimeout(previewTimer)
    }
  }, [blocks, editingId])

  const onDragEnd = (e: DragEndEvent) => {
    const over = e.over
    if (!over || e.active.id === over.id) return
    const oldIdx = blocks.findIndex((b) => b.id === e.active.id)
    const newIdx = blocks.findIndex((b) => b.id === over.id)
    if (oldIdx >= 0 && newIdx >= 0) setBlocks(arrayMove(blocks, oldIdx, newIdx))
  }

  const publish = async () => {
    if (!editingId) return
    setError('')
    try {
      await api(`/pages/${editingId}/draft`, { method: 'PUT', body: JSON.stringify({ blocks }) })
      await api(`/pages/${editingId}/publish`, { method: 'POST', body: JSON.stringify({ note: 'Published from admin' }) })
      await qc.invalidateQueries({ queryKey: ['page', editingId] })
      await qc.invalidateQueries({ queryKey: ['pages'] })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publish failed')
    }
  }

  const openPreviewTab = async () => {
    if (!editingId) return
    const res = await api<{ url: string }>(`/pages/${editingId}/preview-link`)
    window.open(res.url, '_blank', 'noopener')
  }

  if (editingId && pageDetail) {
    const selectedBlock = blocks.find((b) => b.id === selectedBlockId)
    const selectedDef = selectedBlock ? blockDefinitions.find((d) => d.type === selectedBlock.type) : null
    const allowedBlocks = blockDefinitions.filter((d) => d.templates.includes(pageDetail.template))
    const previewPath = pageDetail.slug === 'home' ? '/?cms-preview=1' : `/${pageDetail.slug}?cms-preview=1`

    return (
      <div>
        <div className="adm-head adm-head--bar">
          <div>
            <button type="button" className="adm-back" onClick={() => setEditingId(null)}>← All Pages</button>
            <h1>{pageDetail.title} <span className="adm-help">/{pageDetail.slug}</span></h1>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="adm-help">{saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved ✓' : ''}</span>
            <button type="button" className="adm-btn" onClick={openPreviewTab}>Open preview ↗</button>
            <button type="button" className="adm-btn adm-btn--primary" onClick={publish}>Publish</button>
          </div>
        </div>
        {error && <p role="alert" className="adm-error">{error}</p>}

        <div className="adm-page-editor">
          <div className="adm-card">
            <div className="adm-head">
              <h3>Blocks</h3>
              <button type="button" className="adm-btn" onClick={() => setAddOpen(true)}>+ Add</button>
            </div>
            <DndContext collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                {blocks.map((b) => (
                  <SortableBlockRow
                    key={b.id}
                    block={b}
                    selected={b.id === selectedBlockId}
                    onSelect={() => setSelectedBlockId(b.id)}
                    onToggle={() => setBlocks(blocks.map((x) => (x.id === b.id ? { ...x, visible: !x.visible } : x)))}
                    onDelete={() => setBlocks(blocks.filter((x) => x.id !== b.id))}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>

          <div className="adm-card">
            {selectedBlock && selectedDef ? (
              <>
                <h3>{selectedDef.label}</h3>
                <FieldRenderer
                  fields={selectedDef.fields}
                  value={(selectedBlock.props || {}) as Record<string, unknown>}
                  onChange={(nextProps) =>
                    setBlocks(blocks.map((x) => (x.id === selectedBlock.id ? { ...x, props: nextProps } : x)))
                  }
                  products={products?.items || []}
                  collections={collections?.items || []}
                  categories={categories?.items || []}
                />
              </>
            ) : (
              <p className="adm-help">Select a block to edit its content.</p>
            )}
          </div>

          <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
            <iframe ref={iframeRef} src={previewPath} title="Live preview" style={{ width: '100%', height: 640, border: 0 }} />
          </div>
        </div>

        {addOpen && (
          <div className="adm-modal-backdrop" role="dialog" aria-modal="true">
            <div className="adm-modal">
              <div className="adm-head">
                <h2>Add Block</h2>
                <button type="button" className="adm-btn" onClick={() => setAddOpen(false)}>Close</button>
              </div>
              <div className="adm-grid">
                {allowedBlocks.map((d) => (
                  <button
                    key={d.type}
                    type="button"
                    className="adm-stat"
                    style={{ textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => {
                      const nb: Block = { id: `b-${Date.now()}`, type: d.type, visible: true, props: { ...d.defaults } }
                      setBlocks([...blocks, nb])
                      setSelectedBlockId(nb.id)
                      setAddOpen(false)
                    }}
                  >
                    <strong>{d.label}</strong>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Pages" lede="Home, the shop page, About, Contact and any page you add. Open one to rearrange and edit its sections, then publish.">
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => { setError(''); setNewPage({ title: '', slug: '', template: 'content' }) }}>+ New page</button>
      </PageHeader>
      {error && <p role="alert" className="adm-error">{error}</p>}
      {newPage && (
        <form className="adm-card" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end', marginBottom: 16 }} onSubmit={createPage}>
          <div className="adm-field" style={{ margin: 0 }}>
            <label htmlFor="np-title">Title</label>
            <input id="np-title" className="adm-input" value={newPage.title} onChange={(e) => setNewPage({ ...newPage, title: e.target.value, slug: newPage.slug || slugify(e.target.value) })} required />
          </div>
          <div className="adm-field" style={{ margin: 0 }}>
            <label htmlFor="np-slug">Address</label>
            <input id="np-slug" className="adm-input" value={newPage.slug} onChange={(e) => setNewPage({ ...newPage, slug: e.target.value })} required />
          </div>
          <button type="submit" className="adm-btn adm-btn--primary">Create</button>
          <button type="button" className="adm-btn" onClick={() => setNewPage(null)}>Cancel</button>
        </form>
      )}
      <div className="adm-card">
        <table className="adm-table">
          <thead>
            <tr><th>Title</th><th>Slug</th><th>Template</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {(list?.items || []).map((p) => (
              <tr key={p.id}>
                <td><strong>{p.title}</strong></td>
                <td>/{p.slug}</td>
                <td>{p.template}</td>
                <td><span className={`adm-badge ${p.publishedVersionId ? 'adm-badge--active' : 'adm-badge--draft'}`}>{p.publishedVersionId ? 'Published' : 'Draft'}</span></td>
                <td style={{ display: 'flex', gap: 6 }}>
                  {p.publishedVersionId && <a className="adm-btn" href={p.slug === 'home' ? '/' : `/${p.slug}`} target="_blank" rel="noopener noreferrer">View ↗</a>}
                  <button type="button" className="adm-btn" onClick={() => setEditingId(p.id)}>Edit</button>
                  {!RESERVED.includes(p.slug) && <button type="button" className="adm-btn adm-btn--danger" onClick={() => void removePage(p)}>Delete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
