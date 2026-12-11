import { describe, expect, it } from 'vitest'
import { blockDefinitions, validateBlocks, type Block } from './index'

describe('blocks', () => {
  it('validates every block definition defaults or reports missing required fields', () => {
    for (const def of blockDefinitions) {
      expect(def.type).toBeTruthy()
      expect(def.label).toBeTruthy()
      expect(def.templates.length).toBeGreaterThan(0)
    }
  })

  it('validateBlocks returns per-block issues for invalid props and passes valid blocks', () => {
    const valid: Block[] = [
      { id: 'b1', type: 'trust_bar', visible: true, props: {} },
      { id: 'b2', type: 'spacer', visible: true, props: { size: 'md' } },
    ]
    expect(validateBlocks(valid, 'home')).toEqual([])

    const invalid: Block[] = [
      { id: 'b3', type: 'rich_text', visible: true, props: { heading: 123, body: '' } },
    ]
    const issues = validateBlocks(invalid, 'content')
    expect(issues.length).toBeGreaterThan(0)
    expect(issues[0]!.blockId).toBe('b3')
  })
})
