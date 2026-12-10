import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { rangeBounds, type RangeKey } from './ranges'

const KEYS: RangeKey[] = ['today', '7d', '30d', 'month', 'custom']
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

export type RangeState = {
  key: RangeKey
  custom: { from: string; to: string } | undefined
  bounds: ReturnType<typeof rangeBounds>
  setRange: (key: RangeKey, custom?: { from: string; to: string }) => void
  /** The query string to carry the range to another page. */
  search: string
}

/** The range lives in ?range= (and &from=&to= for custom) so both pages share it. */
export function useRange(): RangeState {
  const [params, setParams] = useSearchParams()
  const raw = params.get('range')
  const from = params.get('from')
  const to = params.get('to')

  let key: RangeKey = KEYS.includes(raw as RangeKey) ? (raw as RangeKey) : '7d'
  let custom: { from: string; to: string } | undefined
  if (key === 'custom') {
    if (from && to && DAY_RE.test(from) && DAY_RE.test(to) && from <= to) custom = { from, to }
    else key = '7d'
  }

  const customFrom = custom?.from
  const customTo = custom?.to
  const bounds = useMemo(
    () => rangeBounds(key, new Date(), customFrom && customTo ? { from: customFrom, to: customTo } : undefined),
    [key, customFrom, customTo],
  )

  const setRange = useCallback(
    (k: RangeKey, c?: { from: string; to: string }) => {
      const next = new URLSearchParams()
      next.set('range', k)
      if (k === 'custom' && c) {
        next.set('from', c.from)
        next.set('to', c.to)
      }
      setParams(next, { replace: true })
    },
    [setParams],
  )

  const search = useMemo(() => {
    const p = new URLSearchParams()
    p.set('range', key)
    if (customFrom && customTo) {
      p.set('from', customFrom)
      p.set('to', customTo)
    }
    return `?${p.toString()}`
  }, [key, customFrom, customTo])

  return { key, custom, bounds, setRange, search }
}
