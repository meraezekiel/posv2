export type SaleItem = {
  pid: string
  qty: number
  price?: number
  name?: string
  cost?: number
}

export type SaleRow = {
  id: string
  owner_id: string
  sale_no: string
  sold_at: string
  method: string
  cashier: string
  status: string
  reason: string | null
  total: number
  net_total: number
  refunded_amount: number
  cash_part: number | null
  items: SaleItem[]
  refunded: SaleItem[] | null
  updated_at: string
  device_id: string | null
}
