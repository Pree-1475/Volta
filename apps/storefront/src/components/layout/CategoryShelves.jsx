import { useState } from 'react'
import { Link } from 'react-router-dom'

const PREVIEW = 5 // categories a shelf shows before "Show more"

function Shelf({ group, titled, onNavigate }) {
  const [all, setAll] = useState(false)
  const rest = group.categories.length - PREVIEW
  const shown = all || rest <= 1 ? group.categories : group.categories.slice(0, PREVIEW)
  return (
    <section className="shelf" aria-label={titled ? group.name : undefined}>
      {titled && (
        <div className="shelf__head">
          <h3 className="shelf__title">{group.name}</h3>
          {group.slug !== 'more' && group.categories.length > 1 && <Link to={`/collections?group=${group.slug}`} className="shelf__all" onClick={onNavigate}>See all</Link>}
        </div>
      )}
      <ul className="shelf__list" role="list">
        {shown.map((c) => <li key={c.slug}><Link to={c.href} onClick={onNavigate}>{c.name}<span className="shelf__count">{c.count}</span></Link></li>)}
      </ul>
      {rest > 1 && <button type="button" className="shelf__more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show ${rest} more`}</button>}
    </section>
  )
}

/** The shop's categories filed on shelves (Necklaces, Earrings…), each showing its busiest few first. */
export default function CategoryShelves({ groups, onNavigate }) {
  return <div className="shelves">{groups.map((g) => <Shelf key={g.slug} group={g} titled={groups.length > 1} onNavigate={onNavigate} />)}</div>
}
