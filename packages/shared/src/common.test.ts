import { describe, expect, it } from 'vitest'
import { href } from './common'

describe('href', () => {
  it.each(['', '/collections/rings', '#story', 'https://example.com/a', 'mailto:hi@example.com', 'tel:+919876543210'])('accepts %j', (v) => {
    expect(href.safeParse(v).success).toBe(true)
  })

  it.each(['//evil.example', '/\\evil.example', 'javascript:alert(1)', 'data:text/html,x', 'ftp://x', 'evil.example'])('refuses %j', (v) => {
    expect(href.safeParse(v).success).toBe(false)
  })
})
