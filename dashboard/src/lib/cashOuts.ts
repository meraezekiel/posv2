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
      .select('id, at, by_name, amount, reason, note, status, voided_at, voided_by, events')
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
