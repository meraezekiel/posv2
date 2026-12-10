import { useState, type FormEvent } from 'react'
import { resetEmailProblem } from '../lib/password'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<'auth' | 'network' | 'reset' | 'reset-email' | false>(false)
  const [resetError, setResetError] = useState('')
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState<string | null>(null)

  async function forgot() {
    if (!supabase) return
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setInfo(null)
      setError('reset-email')
      return
    }
    setBusy(true)
    setError(false)
    setInfo(null)
    try {
      // The link in the email brings the person back here to choose a new password.
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      })
      if (err) {
        setResetError(resetEmailProblem(err.message))
        setError('reset')
      } else {
        setInfo('Check your email for a link to choose a new password.')
      }
    } catch {
      setError('network')
    } finally {
      setBusy(false)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError(false)
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) setError('auth')
    } catch {
      setError('network')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <span className="brand login-brand">
        <span className="brand-mark" aria-hidden="true">P</span>
        Offline POS
      </span>
      <h1>Sign in to your dashboard</h1>
      <form onSubmit={submit}>
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error === 'auth' && <p role="alert">That email or password didn't work.</p>}
        {error === 'network' && <p role="alert">Couldn't reach the server. Check your connection and try again.</p>}
        {error === 'reset-email' && <p role="alert">Type your email above first, then choose Forgot password.</p>}
        {error === 'reset' && <p role="alert">{resetError}</p>}
        {info && <p role="status" className="info">{info}</p>}
        <button type="submit" disabled={busy}>
          Sign in
        </button>
        <button type="button" className="link" disabled={busy} onClick={() => void forgot()}>
          Forgot password?
        </button>
      </form>
    </main>
  )
}
