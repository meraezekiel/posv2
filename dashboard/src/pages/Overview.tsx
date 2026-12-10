import type { CSSProperties } from 'react'
import CountUp from '../components/CountUp'
import Dial from '../components/Dial'
import RangePicker from '../components/RangePicker'
import SalesChart from '../components/SalesChart'
import { peso } from '../lib/format'
import { DAY_MS } from '../lib/ranges'
import { rise } from '../lib/rise'
import { percentChange, seriesByBucket, summarize, topServices } from '../lib/stats'
import { useRange } from '../lib/useRange'
import { useSales } from '../lib/useSales'

const whole = (n: number) => String(Math.round(n))

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', hour12: false }).format(new Date()),
  )
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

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

  const head = (
    <header className="hero" style={rise(0)}>
      <h1>{greeting()}</h1>
    </header>
  )

  if (cur.status === 'error' || prev.status === 'error') {
    return (
      <>
        {head}
        <RangePicker range={range} />
        <p role="alert" className="notice-error">Couldn't load sales. Check your connection and refresh.</p>
      </>
    )
  }
  if (cur.status === 'loading' || prev.status === 'loading') {
    return (
      <>
        {head}
        <RangePicker range={range} />
        <p className="muted">Loading…</p>
      </>
    )
  }

  const a = summarize(cur.rows)
  const b = summarize(prev.rows)
  const series = seriesByBucket(cur.rows, from, to, bucket)
  const top = topServices(cur.rows)
  const best = series.reduce((m, s) => Math.max(m, s.total), 0)
  const average = series.length === 0 ? 0 : a.total / series.length
  const kept = cur.rows.filter((r) => r.status === 'Completed' || r.status === 'Partly refunded').length
  const voided = cur.rows.filter((r) => r.status === 'Voided').length
  const refunded = cur.rows.filter((r) => r.status === 'Refunded' || r.status === 'Partly refunded').length
  const keptScore = cur.rows.length === 0 ? 0 : Math.round((kept / cur.rows.length) * 100)
  const topMax = top.reduce((m, t) => Math.max(m, t.amount), 0)

  return (
    <>
      <header className="hero" style={rise(0)}>
        <h1>{greeting()}</h1>
        <ul className="chips-row">
          <li>
            <strong><CountUp value={a.total} format={peso} /></strong>
            <span>Total sales</span>
          </li>
          <li>
            <strong><CountUp value={a.count} format={whole} /></strong>
            <span>Sales made</span>
          </li>
          <li>
            <strong><CountUp value={a.average} format={peso} /></strong>
            <span>Average sale</span>
          </li>
        </ul>
      </header>

      <div style={rise(1)}>
        <RangePicker range={range} />
      </div>

      <div className="grid">
        <section className="card dial-card" style={rise(2)}>
          <h2>Sales kept</h2>
          <p className="card-sub">Sales that were not voided or refunded</p>
          <Dial value={keptScore} label="Sales kept" />
          <dl className="mini">
            <div><dt>Voided</dt><dd>{voided}</dd></div>
            <div><dt>Refunded</dt><dd>{refunded}</dd></div>
            <div><dt>All sales</dt><dd>{cur.rows.length}</dd></div>
          </dl>
        </section>

        <section className="card chart-card" style={rise(3)}>
          <h2>Your sales</h2>
          <p className="card-sub">Per {bucket}, latest highlighted</p>
          <dl className="stats">
            <div><dt>Total</dt><dd>{peso(a.total)}</dd></div>
            <div><dt>Average per {bucket}</dt><dd>{peso(average)}</dd></div>
            <div><dt>Best {bucket}</dt><dd>{peso(best)}</dd></div>
            <div><dt>Change</dt><dd><Change current={a.total} previous={b.total} /></dd></div>
          </dl>
          <SalesChart data={series} />
        </section>

        <section className="card top-card" style={rise(4)}>
          <h2>Top items</h2>
          {top.length === 0 ? (
            <p className="muted">No sales in this range.</p>
          ) : (
            <ol className="top-list">
              {top.map((t, i) => (
                <li key={t.name} style={{ '--i': i, '--w': topMax === 0 ? 0 : t.amount / topMax } as CSSProperties}>
                  <span className="top-name">{t.name}</span>
                  <span className="top-qty">{t.qty} sold</span>
                  <strong className="top-amount">{peso(t.amount)}</strong>
                  <span className="top-bar" aria-hidden="true" />
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  )
}
