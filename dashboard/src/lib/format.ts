const pesoFormat = new Intl.NumberFormat('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** 1234.5 -> '₱1,234.50' */
export function peso(n: number): string {
  const abs = pesoFormat.format(Math.abs(n))
  return `${n < 0 ? '-' : ''}₱${abs}`
}

const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** e.g. 'Nov 18, 2026, 12:30 AM' in Manila time. */
export function manilaDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso))
}
