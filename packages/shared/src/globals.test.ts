import { describe, expect, it } from 'vitest'
import type { ZodObject, ZodRawShape } from 'zod'
import { buildUpiUri } from './entities'
import { labelsDefinition, labelSpecs, siteSettings, settingsDefinition } from './globals'

describe.each([['settingsDefinition', settingsDefinition], ['labelsDefinition', labelsDefinition]])('%s', (_name, definition) => {
  const shape = siteSettings.shape as ZodRawShape

  it('only edits settings that exist, and every field it lists is a real setting', () => {
    for (const group of definition.fields) {
      expect(Object.keys(shape), group.key).toContain(group.key)
      if (group.type !== 'group') throw new Error(`${group.key} should be a group`)
      const inner = Object.keys(((shape[group.key] as unknown as { _def: { innerType: ZodObject<ZodRawShape> } })._def.innerType).shape)
      for (const f of group.fields) expect(inner, `${group.key}.${f.key}`).toContain(f.key)
    }
  })

  it('accepts an empty settings object (every setting has a default)', () => {
    expect(siteSettings.safeParse({}).success).toBe(true)
  })
})

describe('labels', () => {
  it('fall back to the standard wording when empty or missing, and keep what the owner wrote', () => {
    expect(siteSettings.parse({}).labels.notFoundTitle).toBe('Page not found')
    expect(siteSettings.parse({ labels: { notFoundTitle: '  ' } }).labels.notFoundTitle).toBe('Page not found')
    expect(siteSettings.parse({ labels: { notFoundTitle: 'Lost?' } }).labels).toMatchObject({ notFoundTitle: 'Lost?', taxNote: 'Inclusive of all taxes' })
  })

  it('have a unique key each', () => {
    expect(new Set(labelSpecs.map((l) => l.key)).size).toBe(labelSpecs.length)
  })
})

describe('UPI QR settings & URI builder', () => {
  it('validates UPI VPA format and builds a clean upi://pay URI', () => {
    expect(siteSettings.safeParse({ payments: { upiId: 'vesenti@okaxis' } }).success).toBe(true)
    expect(siteSettings.safeParse({ payments: { upiId: 'not-a-upi-id' } }).success).toBe(false)
    expect(buildUpiUri({ vpa: 'vesenti@okaxis', payeeName: 'Vesenti Jewels', amountRupees: 1499.5, orderNumber: 'VES-123' })).toBe(
      'upi://pay?pa=vesenti%40okaxis&pn=Vesenti%20Jewels&tr=VES-123&tn=Order%20VES-123&am=1499.50&cu=INR',
    )
  })
})
