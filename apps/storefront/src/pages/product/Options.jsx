const LABEL = 'text-[11px] tracking-[0.25em] uppercase text-ink/55 mb-3'
const chip = (on) => `min-w-[52px] rounded-full border px-4 py-2.5 text-sm transition-colors ${on ? 'bg-ink text-ivory border-ink' : 'border-ink/25 hover:border-ink'}`

/** Variant chips (e.g. idol heights) and the product's option groups (ring size, finish, ...). Swatches render as colour dots. */
export default function Options({ variants, variantIdx, onVariant, groups, picks, onPick }) {
  const variant = variants[variantIdx]
  return (
    <>
      {variants.length > 1 && (
        <div className="mt-7">
          <p className={LABEL}>Size — <span className="text-ink">{variant.label}{variant.weightG ? ` · ${variant.weightG} g` : ''}</span></p>
          <div className="flex flex-wrap gap-2.5">
            {variants.map((v, i) => (
              <button key={v.id} onClick={() => onVariant(i)} aria-pressed={i === variantIdx} className={`${chip(i === variantIdx)} min-w-[64px] px-5`}>{v.label}</button>
            ))}
          </div>
        </div>
      )}

      {groups.map((g) => {
        const selected = picks[g.label] ?? g.values[0]?.label
        const hasSwatches = g.values.some((v) => v.swatch)
        return (
          <div key={g.label} className="mt-7">
            <p className={LABEL}>{g.label} — <span className="text-ink">{selected}</span></p>
            <div className="flex flex-wrap gap-2.5">
              {g.values.map((v) =>
                hasSwatches && v.swatch ? (
                  <button key={v.label} onClick={() => onPick(g.label, v.label)} aria-label={v.label} aria-pressed={selected === v.label}
                    className={`w-11 h-11 rounded-full p-[3px] border-2 transition-colors ${selected === v.label ? 'border-ink' : 'border-transparent hover:border-ink/30'}`}>
                    <span className="block h-full w-full rounded-full" style={{ background: `linear-gradient(135deg, #fff8 0%, ${v.swatch} 45%, ${v.swatch} 100%)` }} />
                  </button>
                ) : (
                  <button key={v.label} onClick={() => onPick(g.label, v.label)} aria-pressed={selected === v.label} className={chip(selected === v.label)}>{v.label}</button>
                ),
              )}
            </div>
          </div>
        )
      })}
    </>
  )
}
