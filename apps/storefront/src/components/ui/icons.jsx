// Small inline SVG icons (no icon pack). All use currentColor and are decorative (aria-hidden).
const base = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' }

export const HeartIcon = ({ filled = false, size = 19, strokeWidth = 1.25 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" strokeWidth={strokeWidth} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 20.5C5.5 16.2 2.8 12.6 2.8 9c0-2.6 1.9-4.5 4.3-4.5 2 0 3.9 1.2 4.9 3 1-1.8 2.9-3 4.9-3 2.4 0 4.3 1.9 4.3 4.5 0 3.6-2.7 7.2-9.2 11.5z" />
  </svg>
)
export const SearchIcon = ({ size = 22 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" strokeWidth="1.3"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
)
export const BagIcon = ({ size = 22 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" strokeWidth="1.3"><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
)
export const ChevronDownIcon = ({ size = 10 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 12 12" strokeWidth="1.2"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" /></svg>
)
export const ChevronIcon = ({ dir = 'right', size = 14 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 16 16" strokeWidth="1.2" style={dir === 'left' ? { transform: 'scaleX(-1)' } : undefined}><path d="m6 3 5 5-5 5" /></svg>
)
export const ArrowLongIcon = ({ width = 32 }) => (
  <svg {...base} width={width} height={Math.round(width * 0.375)} viewBox="0 0 32 12" strokeWidth="1" preserveAspectRatio="none"><path d="M0 6h30M25 1l5 5-5 5" /></svg>
)
