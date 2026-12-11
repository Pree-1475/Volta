/**
 * Describes how a block's props are edited in the admin. The admin renders any block
 * from its field list, so adding a block type never needs new admin UI code.
 */
interface Base {
  key: string
  label: string
  hint?: string
  /** Share a row with the next "half" field on wide screens. */
  width?: 'half'
  /** Only show this field when another field of the same object has this value. */
  showIf?: { key: string; equals: string | boolean }
}

export type FieldSpec =
  | (Base & {
      type: 'text' | 'textarea' | 'rich' | 'number' | 'bool' | 'link' | 'image' | 'imageList' | 'productRef' | 'productList' | 'collectionRef' | 'categoryRef' | 'categoryList'
    })
  | (Base & { type: 'select'; options: { value: string; label: string }[] })
  | (Base & { type: 'list'; itemLabel: string; fields: FieldSpec[]; min?: number; max?: number; newItem: () => Record<string, unknown>; itemTitleKey?: string })
  | (Base & { type: 'group'; fields: FieldSpec[] })
