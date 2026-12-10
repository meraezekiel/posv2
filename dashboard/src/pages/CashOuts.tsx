import RangePicker from '../components/RangePicker'
import { originalOf, standingTotal, stepLabel, timeNote } from '../lib/cashOuts'
import { manilaDateTime, peso } from '../lib/format'
import { rise } from '../lib/rise'
import { useCashOuts } from '../lib/useCashOuts'
import { useCoverageNote } from '../lib/useCoverage'
import { useRange } from '../lib/useRange'
import { badgeClass, isStruck } from '../lib/status'

/** Every cash out in the range with who took it and its full audit trail, edits and voids included. */
export default function CashOuts() {
  const range = useRange()
  const data = useCashOuts(range.bounds.from, range.bounds.to)
  const coverage = useCoverageNote()

  let body
  if (data.status === 'error') {
    body = data.missingTable ? (
      <p role="alert" className="notice-error">
        Cash outs aren't set up online yet. Run the cash_outs migration in Supabase, then refresh.
      </p>
    ) : (
      <p role="alert" className="notice-error">Couldn't load cash outs. Check your connection and refresh.</p>
    )
  } else if (data.status === 'loading') {
    body = <p className="muted">Loading…</p>
  } else if (data.rows.length === 0) {
    body = <p className="muted">No cash out in this range.</p>
  } else {
    body = (
      <>
        <p className="cashout-total">
          {peso(standingTotal(data.rows))} <span className="muted">taken out in this range (voided entries not counted)</span>
        </p>
        <ul className="sales">
          {data.rows.map((r, i) => {
            const first = originalOf(r)
            const changed = r.events.some((e) => e.type === 'edited')
            return (
              <li key={r.id} style={rise(Math.min(i, 12) + 1)} className="cashout">
                <details>
                  <summary className="sale-row">
                    <span className="sale-no">{r.reason}</span>
                    <span className="sale-when">
                      {manilaDateTime(r.at)} · {r.by_name}
                      {r.note ? ` · ${r.note}` : ''}
                    </span>
                    <span className={isStruck(r.status) ? 'sale-total struck' : 'sale-total'}>{peso(r.amount)}</span>
                    <span className="sale-method">
                      {changed && first ? `Originally ${peso(first.amount)}` : 'Audit trail'}
                    </span>
                    <span className={badgeClass(r.status)}>{r.status}</span>
                  </summary>
                  <ol className="trail">
                    {r.events.map((e, n) => (
                      <li key={n}>
                        <strong>{stepLabel(e)}</strong> {manilaDateTime(e.at)} by {e.by}
                        {e.type !== 'voided' ? ` · ${peso(e.amount)} · ${e.reason}${e.note ? ` · ${e.note}` : ''}` : ''}
                        {e.why ? <em> · Why: {e.why}</em> : null}
                        {timeNote(e) ? <span className="time-flag"> ⚠ {timeNote(e)}</span> : null}
                      </li>
                    ))}
                  </ol>
                </details>
              </li>
            )
          })}
        </ul>
      </>
    )
  }

  return (
    <>
      <header className="hero" style={rise(0)}>
        <h1>Cash out</h1>
      </header>
      {coverage ? <p role="alert" className="notice-error">{coverage}</p> : null}
      <RangePicker range={range} />
      {body}
    </>
  )
}
