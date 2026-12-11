import { Link } from 'react-router-dom'

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/
const isSafeLink = (url) => /^(\/|https:\/\/|mailto:|tel:)/.test(url)

/** Bold, italic and links. Everything else is plain text, so editor input can never inject markup. */
function inline(text) {
  const out = []
  let rest = text
  while (rest) {
    const m = rest.match(INLINE)
    if (!m) { out.push(rest); break }
    if (m.index > 0) out.push(rest.slice(0, m.index))
    const token = m[0]
    const key = out.length
    if (token.startsWith('**')) out.push(<strong key={key}>{token.slice(2, -2)}</strong>)
    else if (token.startsWith('*')) out.push(<em key={key}>{token.slice(1, -1)}</em>)
    else {
      const [, label, url] = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (!isSafeLink(url)) out.push(label)
      else if (url.startsWith('/')) out.push(<Link key={key} to={url} className="cms-link">{label}</Link>)
      else out.push(<a key={key} href={url} className="cms-link" rel="noopener noreferrer">{label}</a>)
    }
    rest = rest.slice(m.index + token.length)
  }
  return out
}

/** Renders the CMS "rich text" Markdown subset: paragraphs, **bold**, *italic*, [links](/x) and "- " lists. */
export function RichText({ source, className = '' }) {
  const nodes = []
  let items = []
  const flush = () => {
    if (items.length) nodes.push(<ul key={`ul${nodes.length}`} className="cms-rich__list">{items}</ul>)
    items = []
  }
  for (const raw of String(source || '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) { flush(); continue }
    if (/^[-*] /.test(line)) { items.push(<li key={items.length}>{inline(line.slice(2))}</li>); continue }
    flush()
    nodes.push(<p key={`p${nodes.length}`}>{inline(line)}</p>)
  }
  flush()
  return <div className={`cms-rich ${className}`}>{nodes}</div>
}
