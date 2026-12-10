import type { CSSProperties } from 'react'

/** Position in the page's entrance sequence: CSS turns it into a staggered delay. */
export const rise = (i: number): CSSProperties => ({ '--i': i }) as CSSProperties
