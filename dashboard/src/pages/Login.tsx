import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<'auth' | 'network' | false>(false)
  const [busy, setBusy] = useState(false)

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
      <h1>Sales dashboard</h1>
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
        <button type="submit" disabled={busy}>
          Sign in
        </button>
      </form>
    </main>
  )
}
