import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = Boolean(url && key)

/**
 * True when this page load came from a "reset your password" email. Read before
 * the client starts, because the client clears the link from the address bar and
 * its recovery event can fire before anything is listening.
 */
export const startedAsRecovery =
  typeof window !== 'undefined' && /(^|[#&?])type=recovery(&|$)/.test(window.location.hash + window.location.search)

export const supabase = isConfigured ? createClient(url!, key!) : null
