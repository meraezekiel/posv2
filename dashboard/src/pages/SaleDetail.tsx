import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { manilaDateTime, peso } from '../lib/format'
import { badgeClass } from '../lib/status'
import { rise } from '../lib/rise'
import { supabase } from '../lib/supabase'
import { toSaleRow, type DbSale } from '../lib/mapSale'
import type { SaleItem, SaleRow } from '../lib/types'

type State = { id: string; status: 'error' | 'missing' | 'ready'; sale?: SaleRow }

function Items({ title, items }: { title: string; items: SaleItem[] }) {
  return (
    <>
      <h2>{title}</h2>
      <table className="top">
        <thead>
          <tr>
            <th>Item</th>
            <th className="num">Qty</th>
            <th className="num">Price</th>
            <th className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={`${it.pid}-${i}`}>
              <td>{it.name ?? it.pid}</td>
              <td className="num">{it.qty}</td>
              <td className="num">{peso(it.price ?? 0)}</td>
              <td className="num">{peso(it.qty * (it.price ?? 0))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export default function SaleDetail() {
  const { id = '' } = useParams()
  const { search } = useLocation()
  const [state, setState] = useState<State | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!supabase || !id) return
    void supabase
      .from('sales')
      .select('*')
      .eq('no', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setState({ id, status: 'error' })
        else if (!data) setState({ id, status: 'missing' })
        else setState({ id, status: 'ready', sale: toSaleRow(data as DbSale) })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const back = <Link to={`/sales${search}`} className="back">← Sales</Link>
  const current: State | null = !id
    ? { id, status: 'missing' }
    : state && state.id === id
      ? state
      : null

  if (!current)
    return (
      <>
        {back}
        <p className="muted">Loading…</p>
      </>
    )
  if (current.status === 'error')
    return (
      <>
        {back}
        <p role="alert" className="notice-error">Couldn't load sales. Check your connection and refresh.</p>
      </>
    )
  const sale = current.sale
  if (current.status === 'missing' || !sale)
    return (
      <>
        {back}
        <p>Sale not found.</p>
      </>
    )

  return (
    <>
      <div style={rise(0)}>{back}</div>
      <header className="hero" style={rise(1)}>
        <h1>Sale {sale.sale_no}</h1>
        <span className={badgeClass(sale.status)}>{sale.status}</span>
      </header>
      <dl className="facts card" style={rise(2)}>
        <dt>Date</dt><dd>{manilaDateTime(sale.sold_at)}</dd>
        <dt>Method</dt><dd>{sale.method}</dd>
        {sale.method === 'Split' && sale.cash_part !== null && (
          <><dt>Cash part</dt><dd>{peso(sale.cash_part)}</dd></>
        )}
        <dt>Cashier</dt><dd>{sale.cashier}</dd>
        <dt>Total</dt><dd>{peso(sale.total)}</dd>
        {sale.refunded_amount > 0 && <><dt>Refunded</dt><dd>{peso(sale.refunded_amount)}</dd></>}
        <dt>Net total</dt><dd><strong>{peso(sale.net_total)}</strong></dd>
        {sale.reason && <><dt>Reason</dt><dd>{sale.reason}</dd></>}
      </dl>
      <Items title="Items" items={sale.items} />
      {sale.refunded && sale.refunded.length > 0 && <Items title="Refunded items" items={sale.refunded} />}
    </>
  )
}
