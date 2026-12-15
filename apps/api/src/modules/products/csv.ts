/** Minimal RFC 4180 CSV: quoted cells may contain commas, quotes ("" inside quotes) and line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); cell = ''
      if (row.some((c) => c.trim() !== '')) rows.push(row)
      row = []
    } else cell += ch
  }
  row.push(cell)
  if (row.some((c) => c.trim() !== '')) rows.push(row)
  return rows
}

const FORMULA = /^[=+\-@\t\r]/

/** One cell, quoted for CSV. A leading = + - @ would run as a formula in Excel, so it gets a ' in front (undone on import). */
export function csvCell(value: string | number): string {
  let s = String(value)
  if (FORMULA.test(s) && Number.isNaN(Number(s))) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}

export const unescapeCell = (s: string) => (/^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s).trim()
