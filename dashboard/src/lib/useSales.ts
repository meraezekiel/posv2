import { useEffect, useState } from 'react'
import { fetchSales } from './fetchSales'
import type { SaleRow } from './types'

export type SalesState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; rows: SaleRow[] }

/** Loads sales for [from, to); reloads when the bounds change. */
export function useSales(from: Date, to: Date): SalesState {
  const [state, setState] = useState<{ k: string; s: SalesState } | null>(null)
  const fromMs = from.getTime()
  const toMs = to.getTime()
  const k = `${fromMs}-${toMs}`

  useEffect(() => {
    let cancelled = false
    fetchSales(new Date(fromMs), new Date(toMs)).then(
      (rows) => {
        if (!cancelled) setState({ k, s: { status: 'ready', rows } })
      },
      () => {
        if (!cancelled) setState({ k, s: { status: 'error' } })
      },
    )
    return () => {
      cancelled = true
    }
  }, [k, fromMs, toMs])

  return state && state.k === k ? state.s : { status: 'loading' }
}
