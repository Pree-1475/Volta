import { describe, expect, it } from 'vitest'
import { ZodEffects, type ZodObject, type ZodRawShape, type ZodTypeAny } from 'zod'
import { blockDefinitions, validateBlocks, type Block } from './index'

const block = (type: string, props: Record<string, unknown>): Block => ({ id: 'b1', type, visible: true, props })
const NEEDS_EDITOR = /received null|Choose|at least 1/ // an image, a product or a first item that only the editor can supply
const shapeOf = (schema: ZodTypeAny): ZodRawShape => (schema instanceof ZodEffects ? shapeOf(schema.innerType()) : (schema as ZodObject<ZodRawShape>).shape)
const first = (def: (typeof blockDefinitions)[number]) => def.templates[0]!

describe.each(blockDefinitions.map((d) => [d.type, d] as const))('block %s', (_type, def) => {
  it('starts from defaults that only lack what the editor must supply (images, product choices, first items)', () => {
    const issues = validateBlocks([block(def.type, def.defaults)], first(def))
    expect(issues.filter((i) => !NEEDS_EDITOR.test(i.message))).toEqual([])
  })

  it('has an editor field for every property of its schema, and no field for a property that does not exist', () => {
    const shape = Object.keys(shapeOf(def.schema)).sort()
    expect(def.fields.map((f) => f.key).sort()).toEqual(shape)
  })
})

describe('validateBlocks', () => {
  it('reports the block, the field and a message for each mistake', () => {
    const issues = validateBlocks([block('spacer', { size: 'enormous' })], 'content')
    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({ blockId: 'b1', path: 'size' })
  })

  it('rejects unknown block types and blocks that do not belong on the page template', () => {
    expect(validateBlocks([block('nope', {})], 'home')).not.toEqual([])
    expect(validateBlocks([block('product_listing', {})], 'home')).not.toEqual([])
  })
})
