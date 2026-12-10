const DAY_MS = 24 * 60 * 60 * 1000
const MANILA_OFFSET = '+08:00'

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Manila',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** The Manila calendar day of an instant, as 'YYYY-MM-DD'. */
export function manilaDay(iso: string | Date): string {
  const parts = dayFormat.formatToParts(typeof iso === 'string' ? new Date(iso) : iso)
  const get = (t: string) => parts.find((p) => p.type === t)!.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

/** Manila midnight at the start of a 'YYYY-MM-DD' day. */
export function startOfManilaDay(day: string): Date {
  return new Date(`${day}T00:00:00${MANILA_OFFSET}`)
}

/** Add whole days to a 'YYYY-MM-DD' string. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

export type RangeKey = 'today' | '7d' | '30d' | 'month' | 'custom'

/** `from` inclusive, `to` exclusive, at Manila midnights. The previous range is as long and ends at `from`. */
export function rangeBounds(
  key: RangeKey,
  now: Date,
  custom?: { from: string; to: string },
): { from: Date; to: Date; prevFrom: Date; prevTo: Date } {
  const today = manilaDay(now)
  const tomorrow = addDays(today, 1)
  let fromDay: string
  let toDay = tomorrow
  switch (key) {
    case 'today':
      fromDay = today
      break
    case '7d':
      fromDay = addDays(today, -6)
      break
    case '30d':
      fromDay = addDays(today, -29)
      break
    case 'month':
      fromDay = `${today.slice(0, 7)}-01`
      break
    case 'custom':
      if (!custom) throw new Error('custom range needs from and to')
      fromDay = custom.from
      toDay = addDays(custom.to, 1)
      break
  }
  const from = startOfManilaDay(fromDay)
  const to = startOfManilaDay(toDay)
  const len = to.getTime() - from.getTime()
  return { from, to, prevFrom: new Date(from.getTime() - len), prevTo: from }
}

export { DAY_MS }
