import { describe, expect, it } from 'vitest'
import { csvCell, parseCsv, unescapeCell } from './csv'

describe('csv', () => {
  it('round-trips names with commas, quotes and line breaks', () => {
    const names = ['Gold Ring, size 7', 'The "Classic" band', 'Two\nlines', 'plain']
    const text = ['slug,name', ...names.map((n, i) => `${csvCell(`p${i}`)},${csvCell(n)}`)].join('\n')
    expect(parseCsv(text).slice(1).map((r) => unescapeCell(r[1]!))).toEqual(names)
  })

  it('accepts Windows line endings and skips blank lines', () => {
    expect(parseCsv('a,b\r\n\r\n1,2\r\n')).toEqual([['a', 'b'], ['1', '2']])
  })

  it('defuses spreadsheet formulas but leaves negative numbers alone', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`)
    expect(csvCell(-5)).toBe('"-5"')
    expect(unescapeCell(`'=SUM(A1)`)).toBe('=SUM(A1)')
  })
})
