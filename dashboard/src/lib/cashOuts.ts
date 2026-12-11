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
      // `at` alone isn't unique: without a tie-breaker, pages can repeat or skip rows.
      .order('id', { ascending: false })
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

/**
 * How many cash outs the phone holds against what is here. With the phone's ids
 * (third migration) `missing` is exact, whatever else the account holds; before
 * that only the counts can be compared.
 */
export type Coverage = { phone: number | null; server: number; missing: number | null }

/** Every cash out id this account holds, a page at a time. */
async function serverIds(): Promise<Set<string>> {
  if (!supabase) throw new Error("The dashboard isn't configured yet.")
  const ids = new Set<string>()
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase.from('cash_outs').select('id').order('id').range(offset, offset + PAGE - 1)
    if (error) throw error
    const rows = (data ?? []) as { id: string }[]
    rows.forEach((r) => ids.add(r.id))
    if (rows.length < PAGE) return ids
  }
}

export async function fetchCoverage(): Promise<Coverage> {
  if (!supabase) throw new Error("The dashboard isn't configured yet.")
  // Older databases lack one or both columns; fall back step by step.
  let store = await supabase.from('stores').select('cash_outs_on_phone, cash_out_ids_on_phone').maybeSingle()
  if (store.error) store = await supabase.from('stores').select('cash_outs_on_phone').maybeSingle()
  const row = store.error ? null : (store.data as { cash_outs_on_phone?: number; cash_out_ids_on_phone?: string[] | null } | null)
  const phone = row?.cash_outs_on_phone ?? null
  const phoneIds = row?.cash_out_ids_on_phone ?? null

  if (phoneIds) {
    const here = await serverIds()
    return { phone: phoneIds.length, server: here.size, missing: phoneIds.filter((id) => !here.has(id)).length }
  }
  const count = await supabase.from('cash_outs').select('id', { count: 'exact', head: true })
  if (count.error) throw count.error
  const server = count.count ?? 0
  return { phone, server, missing: phone == null ? null : Math.max(0, phone - server) }
}

/** The warning to show when cash outs on the phone haven't reached the dashboard. */
export function coverageNote(c: Coverage): string {
  if (!c.missing) return ''
  const one = c.missing === 1
  return `${c.missing} of the ${c.phone} cash outs on the phone ${one ? 'hasn’t' : 'haven’t'} reached the dashboard: the phone may be offline, or the server refused ${one ? 'it' : 'them'}.`
}
