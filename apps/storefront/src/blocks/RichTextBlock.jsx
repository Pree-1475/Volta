function renderInline(text) {
  const parts = []
  let rest = String(text || '')
  let key = 0
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/
  while (rest.length) {
    const m = rest.match(re)
    if (!m) {
      parts.push(rest)
      break
    }
    if (m.index > 0) parts.push(rest.slice(0, m.index))
    const tok = m[0]
    if (tok.startsWith('**')) {
      parts.push(<strong key={key++}>{tok.slice(2, -2)}</strong>)
    } else if (tok.startsWith('*')) {
      parts.push(<em key={key++}>{tok.slice(1, -1)}</em>)
    } else if (tok.startsWith('[')) {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (lm) {
        const href = lm[2].startsWith('/') || lm[2].startsWith('https://') || lm[2].startsWith('http://') ? lm[2] : '#'
        parts.push(<a key={key++} href={href} className="cms-link">{lm[1]}</a>)
      } else {
        parts.push(tok)
      }
    }
    rest = rest.slice(m.index + tok.length)
  }
  return parts
}

export function RichTextBlock({ props }) {
  const lines = String(props?.body || '').split(/\r?\n/)
  const nodes = []
  let listItems = []

  const flushList = () => {
    if (listItems.length) {
      nodes.push(<ul key={`ul-${nodes.length}`} className="cms-rich__list">{listItems}</ul>)
      listItems = []
    }
  }

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      flushList()
      continue
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      listItems.push(<li key={`li-${listItems.length}`}>{renderInline(trimmed.slice(2))}</li>)
    } else {
      flushList()
      nodes.push(<p key={`p-${nodes.length}`}>{renderInline(trimmed)}</p>)
    }
  }
  flushList()

  return (
    <section className="cms-section cms-rich">
      <div className="cms-container">
        {props?.heading && <h2 className="cms-heading">{props.heading}</h2>}
        <div className="cms-rich__body">{nodes}</div>
      </div>
    </section>
  )
}
