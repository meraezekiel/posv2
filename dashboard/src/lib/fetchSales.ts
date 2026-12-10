import { toSaleRow, type DbSale } from './mapSale'
import { supabase } from './supabase'
import type { SaleRow } from './types'

const PAGE = 1000

/** All sales with from <= at < to, newest first, paging by 1000. */
export async function fetchSales(from: Date, to: Date): Promise<SaleRow[]> {
  if (!supabase) throw new Error('The dashboard isn\'t configured yet.')
  const all: SaleRow[] = []
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase
      .from('sales')
      .select('*')
      .gte('at', from.toISOString())
      .lt('at', to.toISOString())
      .order('at', { ascending: false })
      .order('no', { ascending: false })
      .range(offset, offset + PAGE - 1)
    if (error) throw error
    const rows = (data ?? []) as DbSale[]
    all.push(...rows.map(toSaleRow))
    if (rows.length < PAGE) break
  }
  return all
}
