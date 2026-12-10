import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { startedAsRecovery, supabase } from './lib/supabase'
import CashOuts from './pages/CashOuts'
import Login from './pages/Login'
import Overview from './pages/Overview'
import ResetPassword from './pages/ResetPassword'
import SaleDetail from './pages/SaleDetail'
import SalesList from './pages/SalesList'

const icon = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function OverviewIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...icon}>
      <rect x="3" y="3" width="7" height="9" rx="2" />
      <rect x="14" y="3" width="7" height="5" rx="2" />
      <rect x="14" y="12" width="7" height="9" rx="2" />
      <rect x="3" y="16" width="7" height="5" rx="2" />
    </svg>
  )
}

function SalesIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...icon}>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
      <path d="M9 8h6M9 12h6" />
    </svg>
  )
}

function CashOutIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...icon}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M7 9.5v5M17 9.5v5" />
    </svg>
  )
}

function SignOutIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...icon}>
      <path d="M10 4H5v16h5" />
      <path d="M15 8l4 4-4 4M19 12H9" />
    </svg>
  )
}

function signOut() {
  void supabase?.auth.signOut()
}

function Shell() {
  const { pathname } = useLocation()

  return (
    <div className="shell">
      <aside className="rail" aria-label="Shortcuts">
        <NavLink to="/" end data-tip="Overview" aria-label="Overview">
          <OverviewIcon />
        </NavLink>
        <NavLink to="/sales" data-tip="Sales" aria-label="Sales">
          <SalesIcon />
        </NavLink>
        <NavLink to="/cash-out" data-tip="Cash out" aria-label="Cash out">
          <CashOutIcon />
        </NavLink>
        <button type="button" data-tip="Sign out" aria-label="Sign out" onClick={signOut}>
          <SignOutIcon />
        </button>
      </aside>
      <div className="frame">
        <header className="topbar">
          <span className="brand">
            <span className="brand-mark" aria-hidden="true">P</span>
            Offline POS
          </span>
          <nav className="tabs" aria-label="Sections">
            <NavLink to="/" end>Overview</NavLink>
            <NavLink to="/sales">Sales</NavLink>
            <NavLink to="/cash-out">Cash out</NavLink>
          </nav>
          <button type="button" className="signout" onClick={signOut}>Sign out</button>
        </header>
        {/* Keyed by path so every page change replays the entrance. */}
        <main className="page" key={pathname}>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/sales" element={<SalesList />} />
            <Route path="/sales/:id" element={<SaleDetail />} />
            <Route path="/cash-out" element={<CashOuts />} />
            <Route path="*" element={<p>Page not found.</p>} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  // Opened from a reset email: choose a new password before showing anything else.
  const [recovering, setRecovering] = useState(startedAsRecovery)

  useEffect(() => {
    if (!supabase) return
    void supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setReady(true))
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) return <p className="notice">The dashboard isn't configured yet.</p>
  if (!ready) return null
  if (!session) return <Login />
  if (recovering) return <ResetPassword onDone={() => setRecovering(false)} />
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  )
}
