import { z } from 'zod'

export const slug = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens')

/** Internal path ("/collections/rings"), anchor, or absolute URL. Empty means "no link". "//host" is refused: it would leave the site. */
export const href = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^(\/(?![/\\])|#|https?:\/\/|mailto:|tel:)/.test(v), 'Use a path starting with / or a full https:// URL')

/** A reference to a media-library item. Resolved to a full image object by the API. */
export const imageRef = z.object({
  mediaId: z.string().uuid().nullable().default(null),
  alt: z.string().trim().max(300).default(''),
})
export type ImageRef = z.infer<typeof imageRef>

export const emptyImage = (): ImageRef => ({ mediaId: null, alt: '' })

/** What the public API returns in place of an ImageRef. */
export interface ResolvedImage {
  src: string
  srcSet: string
  width: number
  height: number
  alt: string
}

export const toPaise = (rupees: number) => Math.round(rupees * 100)
export const toRupees = (paise: number) => paise / 100

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)

export const status = z.enum(['draft', 'active', 'archived'])
export type Status = z.infer<typeof status>

/** An image that must be chosen before the block can be published. */
export const requiredImage = imageRef.extend({ mediaId: z.string().uuid('Choose an image') })
