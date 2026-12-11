import { useEffect, useState } from 'react'
import { fetchCashOuts, type CashOutRow } from './cashOuts'

export type CashOutsState =
  | { status: 'loading' }
  | { status: 'error'; missingTable: boolean }
  | { status: 'ready'; rows: CashOutRow[] }

/** Loads cash outs for [from, to); reloads when the bounds change. */
export function useCashOuts(from: Date, to: Date): CashOutsState {
  const [state, setState] = useState<{ k: string; s: CashOutsState } | null>(null)
  const fromMs = from.getTime()
  const toMs = to.getTime()
  const k = `${fromMs}-${toMs}`

  useEffect(() => {
    let cancelled = false
    fetchCashOuts(new Date(fromMs), new Date(toMs)).then(
      (rows) => {
        if (!cancelled) setState({ k, s: { status: 'ready', rows } })
      },
      (e: { code?: string; message?: string }) => {
        // The table doesn't exist until the migration has been run in Supabase.
        const missingTable = /PGRST205|42P01|schema cache|does not exist/i.test(`${e?.code ?? ''} ${e?.message ?? ''}`)
        if (!cancelled) setState({ k, s: { status: 'error', missingTable } })
      },
    )
    return () => {
      cancelled = true
    }
  }, [k, fromMs, toMs])

  return state && state.k === k ? state.s : { status: 'loading' }
}
