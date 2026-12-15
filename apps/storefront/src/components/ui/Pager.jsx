/** Page numbers to show: the first, the last and two either side of the current one, with null for each gap. */
function pageWindow(page, totalPages) {
  const shown = [...new Set([1, totalPages, ...Array.from({ length: 5 }, (_, i) => page - 2 + i)])].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b)
  return shown.flatMap((n, i) => (i > 0 && n - shown[i - 1] > 1 ? [null, n] : [n]))
}

/** Previous / numbered pages / Next. Renders nothing when there is only one page. */
export default function Pager({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null
  const goTo = (n) => { onPage(n); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return (
    <nav className="col-pagination" aria-label="Pagination">
      <button type="button" className="col-pill" disabled={page <= 1} onClick={() => goTo(page - 1)}>Previous</button>
      {pageWindow(page, totalPages).map((n, i) => (n === null
        ? <span key={`gap-${i}`} aria-hidden="true">…</span>
        : <button key={n} type="button" className={`col-pill${n === page ? ' is-active' : ''}`} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} onClick={() => goTo(n)}>{n}</button>))}
      <button type="button" className="col-pill" disabled={page >= totalPages} onClick={() => goTo(page + 1)}>Next</button>
    </nav>
  )
}
