import { supabase } from './supabase'

/** One step in a cash out's audit trail, as the phone recorded it. */
export type CashOutEvent = {
  type: 'recorded' | 'edited' | 'voided'
  at: string
  by: string
  amount: number
  reason: string
  note?: string
  why?: string
  /** When the server first saw this step. Stamped by the database, not the phone. */
  received_at?: string
}

export type CashOutRow = {
  id: string
  at: string
  by_name: string
  amount: number
  reason: string
  note: string | null
  status: 'Recorded' | 'Edited' | 'Voided'
  voided_at: string | null
  voided_by: string | null
  /** When the server first saw the entry. */
  received_at: string | null
  events: CashOutEvent[]
}

const PAGE = 1000

/** Postgres returns numeric columns as strings sometimes; make sure the amounts are numbers. */
export function toCashOut(r: CashOutRow): CashOutRow {
  return { ...r, amount: Number(r.amount), events: (r.events ?? []).map((e) => ({ ...e, amount: Number(e.amount) })) }
}

/** All cash outs with from <= at < to, newest first, paging by 1000. */
export async function fetchCashOuts(from: Date, to: Date): Promise<CashOutRow[]> {
  if (!supabase) throw new Error("The dashboard isn't configured yet.")
  const all: CashOutRow[] = []
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase
      .from('cash_outs')
      .select('*')
      .gte('at', from.toISOString())
      .lt('at', to.toISOString())
      .order('at', { ascending: false })
      .range(offset, offset + PAGE - 1)
    if (error) throw error
    const rows = (data ?? []) as CashOutRow[]
    all.push(...rows.map(toCashOut))
    if (rows.length < PAGE) break
  }
  return all
}

/** What was typed the first time, before any edit: the first step of the trail. */
export function originalOf(row: CashOutRow): CashOutEvent | undefined {
  return row.events[0]
}

/** Voided entries stay listed but don't count toward the total. */
export function standingTotal(rows: CashOutRow[]): number {
  return Math.round(rows.filter((r) => r.status !== 'Voided').reduce((n, r) => n + r.amount, 0) * 100) / 100
}

const STEP = { recorded: 'Recorded', edited: 'Edited', voided: 'Voided' } as const
export const stepLabel = (e: CashOutEvent) => STEP[e.type]

const MINUTE = 60_000

function span(ms: number): string {
  const minutes = Math.round(ms / MINUTE)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return hours >= 48 ? `${Math.round(hours / 24)} days` : rest ? `${hours} h ${rest} min` : `${hours} h`
}

/**
 * Compares the time on the phone with when the server received a step. A step can
 * arrive late because the phone was offline, but a big gap is also what a changed
 * phone clock looks like, so it is shown rather than hidden. Empty when it is normal.
 */
export function timeNote(e: CashOutEvent): string {
  if (!e.received_at) return ''
  const gap = new Date(e.received_at).getTime() - new Date(e.at).getTime()
  if (gap < -2 * MINUTE) return `Phone clock was ${span(-gap)} ahead of the server`
  if (gap > 60 * MINUTE) return `Reached the server ${span(gap)} after the time on the phone (offline, or the phone's clock was changed)`
  return ''
}

export type Coverage = { phone: number | null; server: number }

/** How many cash outs the phone said it holds against how many are actually here. */
export async function fetchCoverage(): Promise<Coverage> {
  if (!supabase) throw new Error("The dashboard isn't configured yet.")
  const [store, count] = await Promise.all([
    supabase.from('stores').select('cash_outs_on_phone').maybeSingle(),
    supabase.from('cash_outs').select('id', { count: 'exact', head: true }),
  ])
  if (count.error) throw count.error
  // Before the second migration there is no such column; then there is nothing to compare.
  const phone = store.error ? null : ((store.data as { cash_outs_on_phone?: number } | null)?.cash_outs_on_phone ?? null)
  return { phone, server: count.count ?? 0 }
}

/** The warning to show when the phone holds more cash outs than reached the dashboard. */
export function coverageNote(c: Coverage): string {
  if (c.phone == null || c.phone <= c.server) return ''
  const missing = c.phone - c.server
  return `The phone reports ${c.phone} cash outs but only ${c.server} have reached the dashboard. ${missing} ${missing === 1 ? 'is' : 'are'} missing: the phone may be offline, or the server refused ${missing === 1 ? 'it' : 'them'}.`
}
