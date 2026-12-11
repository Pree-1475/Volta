import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { api, setCsrfToken, setUnauthorizedHandler } from './api/client'
import { Login } from './screens/Login'
import { Dashboard } from './screens/Dashboard'
import { Products } from './screens/Products'
import { Pages } from './screens/Pages'
import { Site } from './screens/Site'
import { Categories, Collections, Filters, Redirects, Reviews } from './screens/resources'
import { MediaLibrary } from './screens/Media'
import { Audience, AuditLog } from './screens/SystemScreens'
import { Account } from './screens/Account'
import { Users } from './screens/Users'
import './styles/admin.css'

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

interface User {
  username: string
  name: string
  role: string
}

export function App() {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    api<{ user: User; csrfToken: string }>('/auth/me')
      .then((res) => {
        setCsrfToken(res.csrfToken)
        setUser(res.user)
      })
      .catch(() => setUser(null))
      .finally(() => setChecking(false))
  }, [])

  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    setUser(null)
  }

  if (checking) return <div style={{ padding: 48, textAlign: 'center' }}>Loading…</div>
  if (!user) return <Login onLogin={setUser} />

  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter basename="/admin">
        <div className="adm-shell">
          <nav className="adm-nav" aria-label="Admin navigation">
            <div className="adm-brand">VOLTA</div>
            <NavLink to="/" end>Dashboard</NavLink>
            <NavLink to="/pages">Pages</NavLink>
            <NavLink to="/products">Products</NavLink>
            <NavLink to="/categories">Categories</NavLink>
            <NavLink to="/collections">Collections</NavLink>
            <NavLink to="/filters">Filters</NavLink>
            <NavLink to="/media">Media</NavLink>
            <NavLink to="/site">Site &amp; Globals</NavLink>
            <NavLink to="/reviews">Reviews</NavLink>
            <NavLink to="/redirects">Redirects</NavLink>
            <NavLink to="/audience">Audience</NavLink>
            {user.role === 'owner' && <NavLink to="/users">Users</NavLink>}
            <NavLink to="/audit">Audit Log</NavLink>
            <NavLink to="/account">Account</NavLink>
          </nav>
          <main className="adm-main">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/pages" element={<Pages />} />
              <Route path="/products" element={<Products />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/collections" element={<Collections />} />
              <Route path="/filters" element={<Filters />} />
              <Route path="/media" element={<MediaLibrary />} />
              <Route path="/site" element={<Site />} />
              <Route path="/reviews" element={<Reviews />} />
              <Route path="/redirects" element={<Redirects />} />
              <Route path="/audience" element={<Audience />} />
              <Route path="/users" element={<Users currentUsername={user.username} />} />
              <Route path="/audit" element={<AuditLog />} />
              <Route path="/account" element={<Account user={user} onLogout={logout} />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
