import RangePicker from '../components/RangePicker'
import SalesChart from '../components/SalesChart'
import { peso } from '../lib/format'
import { DAY_MS } from '../lib/ranges'
import { percentChange, seriesByBucket, summarize, topServices } from '../lib/stats'
import { useRange } from '../lib/useRange'
import { useSales } from '../lib/useSales'

function Change({ current, previous }: { current: number; previous: number }) {
  const pct = percentChange(current, previous)
  if (pct === null) return <span className="change flat">—</span>
  const r = Math.round(pct)
  if (r === 0) return <span className="change flat">0% vs previous</span>
  return r > 0 ? (
    <span className="change up">▲ {r}% vs previous</span>
  ) : (
    <span className="change down">▼ {Math.abs(r)}% vs previous</span>
  )
}

export default function Overview() {
  const range = useRange()
  const { from, to, prevFrom, prevTo } = range.bounds
  const cur = useSales(from, to)
  const prev = useSales(prevFrom, prevTo)

  const days = Math.round((to.getTime() - from.getTime()) / DAY_MS)
  const bucket = days <= 31 ? 'day' : days <= 120 ? 'week' : 'month'

  let body
  if (cur.status === 'error' || prev.status === 'error') {
    body = <p role="alert" className="notice-error">Couldn't load sales. Check your connection and refresh.</p>
  } else if (cur.status === 'loading' || prev.status === 'loading') {
    body = <p className="muted">Loading…</p>
  } else {
    const a = summarize(cur.rows)
    const b = summarize(prev.rows)
    const series = seriesByBucket(cur.rows, from, to, bucket)
    const top = topServices(cur.rows)
    body = (
      <>
        <div className="tiles">
          <div className="tile">
            <span className="tile-label">Total sales</span>
            <strong>{peso(a.total)}</strong>
            <Change current={a.total} previous={b.total} />
          </div>
          <div className="tile">
            <span className="tile-label">Number of sales</span>
            <strong>{a.count}</strong>
            <Change current={a.count} previous={b.count} />
          </div>
          <div className="tile">
            <span className="tile-label">Average sale</span>
            <strong>{peso(a.average)}</strong>
            <Change current={a.average} previous={b.average} />
          </div>
        </div>
        <SalesChart data={series} />
        <h2>Top services</h2>
        {top.length === 0 ? (
          <p className="muted">No sales in this range.</p>
        ) : (
          <table className="top">
            <thead>
              <tr>
                <th>Service</th>
                <th className="num">Qty</th>
                <th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {top.map((t) => (
                <tr key={t.name}>
                  <td>{t.name}</td>
                  <td className="num">{t.qty}</td>
                  <td className="num">{peso(t.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </>
    )
  }

  return (
    <>
      <RangePicker range={range} />
      {body}
    </>
  )
}
