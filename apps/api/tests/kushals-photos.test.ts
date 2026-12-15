import { describe, expect, it } from 'vitest'
import { parseSpecs } from '../src/db/seed/kushals-photos'

describe('parseSpecs', () => {
  it('reads the label / value table of a source product page', () => {
    const html = `<table id="KushTable"><tbody>
      <tr><th scope="row">Design No:</th><td>185134</td></tr>
      <tr><th scope="row">Base Metal:</th><td>Copper Alloy</td></tr>
      <tr><th scope="row">Stone:</th><td>Synthetic Stones &amp; Beads</td></tr>
      <tr><th scope="row">Weight:</th><td> 40&nbsp;g </td></tr>
      <tr><th scope="row">Empty:</th><td></td></tr>
    </tbody></table>`
    expect(parseSpecs(html)).toEqual([['Design No', '185134'], ['Base Metal', 'Copper Alloy'], ['Stone', 'Synthetic Stones & Beads'], ['Weight', '40 g']])
  })

  it('returns nothing when there is no table', () => {
    expect(parseSpecs('<p>Lovely bajuband</p>')).toEqual([])
  })
})
