import { Link } from 'react-router-dom'
import RangePicker from '../components/RangePicker'
import { manilaDateTime, peso } from '../lib/format'
import { useRange } from '../lib/useRange'
import { useSales } from '../lib/useSales'
import { badgeClass, isStruck } from '../lib/status'

export default function SalesList() {
  const range = useRange()
  const sales = useSales(range.bounds.from, range.bounds.to)

  let body
  if (sales.status === 'error') {
    body = <p role="alert" className="notice-error">Couldn't load sales. Check your connection and refresh.</p>
  } else if (sales.status === 'loading') {
    body = <p className="muted">Loading…</p>
  } else if (sales.rows.length === 0) {
    body = <p className="muted">No sales in this range.</p>
  } else {
    body = (
      <ul className="sales">
        {sales.rows.map((s) => (
          <li key={s.id}>
            <Link to={`/sales/${encodeURIComponent(s.id)}${range.search}`} className="sale-row">
              <span className="sale-no">{s.sale_no}</span>
              <span className="sale-when">{manilaDateTime(s.sold_at)}</span>
              {s.status === 'Partly refunded' ? (
                <span className="sale-total">
                  {peso(s.net_total)} <small className="struck">{peso(s.total)}</small>
                </span>
              ) : (
                <span className={isStruck(s.status) ? 'sale-total struck' : 'sale-total'}>{peso(s.total)}</span>
              )}
              <span className="sale-method">{s.method}</span>
              <span className={badgeClass(s.status)}>{s.status}</span>
            </Link>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
      <RangePicker range={range} />
      {body}
    </>
  )
}
