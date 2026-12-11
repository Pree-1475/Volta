import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url')
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

/** Short-lived signed token used to preview a page's draft outside the admin. */
export function signPreviewToken(secret: string, pageId: string, ttlSeconds = 3600) {
  const payload = Buffer.from(JSON.stringify({ p: pageId, e: Math.floor(Date.now() / 1000) + ttlSeconds })).toString('base64url')
  return `${payload}.${createHmac('sha256', secret).update(payload).digest('base64url')}`
}

export function verifyPreviewToken(secret: string, token: string): string | null {
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null
  const expected = createHmac('sha256', secret).update(payload).digest('base64url')
  const a = Buffer.from(sig), b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const { p, e } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { p: string; e: number }
    return e > Date.now() / 1000 ? p : null
  } catch {
    return null
  }
}
