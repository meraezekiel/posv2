import { useState } from 'react'
import type { RangeKey } from '../lib/ranges'
import type { RangeState } from '../lib/useRange'

const OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: 'month', label: 'This month' },
  { key: 'custom', label: 'Custom' },
]

export default function RangePicker({ range }: { range: RangeState }) {
  const [from, setFrom] = useState(range.custom?.from ?? '')
  const [to, setTo] = useState(range.custom?.to ?? '')
  const [showCustom, setShowCustom] = useState(range.key === 'custom')
  const valid = from !== '' && to !== '' && from <= to

  return (
    <div className="range">
      <div className="range-buttons" role="group" aria-label="Date range">
        {OPTIONS.map((o) => {
          const active = o.key === 'custom' ? showCustom : !showCustom && range.key === o.key
          return (
            <button
              key={o.key}
              type="button"
              className={active ? 'chip active' : 'chip'}
              aria-pressed={active}
              onClick={() => {
                if (o.key === 'custom') {
                  setShowCustom(true)
                  if (valid) range.setRange('custom', { from, to })
                } else {
                  setShowCustom(false)
                  range.setRange(o.key)
                }
              }}
            >
              {o.label}
            </button>
          )
        })}
      </div>
      {showCustom && (
        <form
          className="range-custom"
          onSubmit={(e) => {
            e.preventDefault()
            if (valid) range.setRange('custom', { from, to })
          }}
        >
          <label>
            From
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            To
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button type="submit" className="chip" disabled={!valid}>
            Apply
          </button>
        </form>
      )}
    </div>
  )
}
