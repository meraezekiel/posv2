import { useCountUp } from '../lib/useCountUp'

const TICKS = 48
const SWEEP = 270

/** A 0–100 gauge drawn as tick marks that light up while the number counts. */
export default function Dial({ value, label }: { value: number; label: string }) {
  const shown = useCountUp(value, 1100)
  const lit = Math.round((shown / 100) * TICKS)

  return (
    <div className="dial" role="img" aria-label={`${label}: ${Math.round(value)} out of 100`}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        {Array.from({ length: TICKS }, (_, i) => {
          const angle = -SWEEP / 2 + (i / (TICKS - 1)) * SWEEP
          return (
            <line
              key={i}
              x1="100"
              y1="14"
              x2="100"
              y2="36"
              transform={`rotate(${angle} 100 100)`}
              className={i < lit ? 'tick on' : 'tick'}
            />
          )
        })}
      </svg>
      <div className="dial-center" aria-hidden="true">
        <strong>{Math.round(shown)}</strong>
        <span>out of 100</span>
      </div>
    </div>
  )
}
