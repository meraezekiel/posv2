import { useEffect, useState } from 'react'
import { coverageNote, fetchCoverage } from './cashOuts'

/** A warning when the phone holds more cash outs than reached the dashboard; empty otherwise. */
export function useCoverageNote(): string {
  const [note, setNote] = useState('')
  useEffect(() => {
    let cancelled = false
    fetchCoverage().then(
      (c) => !cancelled && setNote(coverageNote(c)),
      () => !cancelled && setNote(''),
    )
    return () => {
      cancelled = true
    }
  }, [])
  return note
}
