/** Holds the page's height while content loads so pinned scroll sections measure correctly afterwards. */
export const PageSkeleton = () => <div style={{ minHeight: '100vh', background: 'var(--color-surface-page)' }} aria-busy="true" />
