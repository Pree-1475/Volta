import type { ZodTypeAny } from 'zod'
import type { FieldSpec } from '../field-spec'

export type PageTemplate = 'home' | 'content' | 'collection'

export interface BlockDefinition<S extends ZodTypeAny = ZodTypeAny> {
  type: string
  label: string
  description: string
  /** Page templates this block may be placed on. */
  templates: PageTemplate[]
  schema: S
  fields: FieldSpec[]
  /** Starting props for a new block. May be incomplete (e.g. empty image slots); completeness is checked on publish. */
  defaults: Record<string, unknown>
}

export const defineBlock = <S extends ZodTypeAny>(def: BlockDefinition<S>) => def

export const GENERAL: PageTemplate[] = ['home', 'content']
export const ALL: PageTemplate[] = ['home', 'content', 'collection']
