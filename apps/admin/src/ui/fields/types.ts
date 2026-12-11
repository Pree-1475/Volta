import type { FieldSpec } from '@volta/shared'

export interface Option { value: string; label: string }

/** What a field needs from its surroundings: choices for reference fields and a way to open the media picker. */
export interface FieldContext {
  options: { productRef: Option[]; collectionRef: Option[]; categoryRef: Option[] }
  pickImage: (key: string, multi: boolean) => void
}

export interface FieldProps {
  spec: FieldSpec
  value: unknown
  set: (value: unknown) => void
  ctx: FieldContext
}

export type ImageRef = { mediaId: string; alt: string }
