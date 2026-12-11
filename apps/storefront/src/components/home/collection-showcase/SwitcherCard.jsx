export default function SwitcherCard({ collection, selected, tabIndex, onSelect, onKeyDown, buttonRef, panelId }) {
  return (
    <button
      ref={buttonRef} type="button" role="tab" id={`showcase-tab-${collection.id}`}
      className={`sw-card${selected ? ' is-selected' : ''}`}
      aria-selected={selected} aria-controls={panelId} tabIndex={tabIndex}
      onClick={onSelect} onKeyDown={onKeyDown}
    >
      <img className="sw-card__img" src={collection.switcherImage.src} alt={collection.switcherImage.alt} width="500" height="525" loading="lazy" decoding="async" draggable="false" />
      <span className="sw-card__label">{collection.label}</span>
    </button>
  )
}
