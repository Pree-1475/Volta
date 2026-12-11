import { useMemo, useState } from 'react'
import type { FieldSpec } from '@volta/shared'
import { BoolField, NumberField, RichField, SelectField, TextareaField, TextField } from './fields/Basic'
import { GroupField, ListField } from './fields/Nested'
import { ImageField, ImageListField, MultiPickField } from './fields/Pickers'
import type { FieldContext, FieldProps, ImageRef } from './fields/types'
import { MediaPickerModal } from './MediaPickerModal'

interface Props {
  fields: FieldSpec[]
  value: Record<string, unknown>
  onChange: (next: Record<string, unknown>) => void
  products?: Array<{ id: string; name: string }>
  collections?: Array<{ slug: string; title: string }>
  categories?: Array<{ slug: string; name: string }>
}

const RENDERERS: Record<string, (p: FieldProps) => JSX.Element | null> = {
  text: TextField, link: TextField, number: NumberField, bool: BoolField, textarea: TextareaField, rich: RichField,
  select: SelectField, productRef: SelectField, collectionRef: SelectField, categoryRef: SelectField,
  productList: MultiPickField, categoryList: MultiPickField,
  image: ImageField, imageList: ImageListField, group: GroupField, list: ListField,
}

/** Builds an editing form from a block's field list (see packages/shared/src/blocks/field-spec.ts). */
export function FieldRenderer({ fields, value, onChange, products = [], collections = [], categories = [] }: Props) {
  const [picking, setPicking] = useState<{ key: string; multi: boolean } | null>(null)
  const set = (key: string, next: unknown) => onChange({ ...value, [key]: next })

  const ctx: FieldContext = useMemo(() => ({
    options: {
      productRef: products.map((p) => ({ value: p.id, label: p.name })),
      collectionRef: collections.map((c) => ({ value: c.slug, label: c.title })),
      categoryRef: categories.map((c) => ({ value: c.slug, label: c.name })),
    },
    pickImage: (key, multi) => setPicking({ key, multi }),
  }), [products, collections, categories])

  const pick = (item: { id: string; altDefault?: string | null }) => {
    if (!picking) return
    const ref: ImageRef = { mediaId: item.id, alt: item.altDefault || '' }
    const current = value[picking.key]
    set(picking.key, picking.multi ? [...(Array.isArray(current) ? (current as ImageRef[]) : []), ref] : ref)
  }

  return (
    <div className="adm-fields">
      {fields.map((spec) => {
        if (spec.showIf && value[spec.showIf.key] !== spec.showIf.equals) return null
        const Render = RENDERERS[spec.type] ?? TextField
        return (
          <div key={spec.key} className={spec.width === 'half' ? 'adm-half' : undefined}>
            <Render spec={spec} value={value[spec.key]} set={(next) => set(spec.key, next)} ctx={ctx} />
          </div>
        )
      })}
      <MediaPickerModal open={!!picking} onClose={() => setPicking(null)} onSelect={pick} />
    </div>
  )
}
