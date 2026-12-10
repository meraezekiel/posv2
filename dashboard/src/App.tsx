import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Overview from './pages/Overview'
import SaleDetail from './pages/SaleDetail'
import SalesList from './pages/SalesList'

function Shell() {
  return (
    <>
      <header className="bar">
        <strong>Sales dashboard</strong>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            void supabase?.auth.signOut()
          }}
        >
          Sign out
        </a>
      </header>
      <nav className="nav">
        <NavLink to="/" end>Overview</NavLink>
        <NavLink to="/sales">Sales</NavLink>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/sales" element={<SalesList />} />
          <Route path="/sales/:id" element={<SaleDetail />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!supabase) return
    void supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setReady(true))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) return <p className="notice">The dashboard isn't configured yet.</p>
  if (!ready) return null
  if (!session) return <Login />
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  )
}
