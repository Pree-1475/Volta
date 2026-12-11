import { describe, expect, it } from 'vitest'
import type { ZodObject, ZodRawShape } from 'zod'
import { siteSettings, settingsDefinition } from './globals'

describe('settingsDefinition', () => {
  const shape = siteSettings.shape as ZodRawShape

  it('only edits settings that exist, and every field it lists is a real setting', () => {
    for (const group of settingsDefinition.fields) {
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
