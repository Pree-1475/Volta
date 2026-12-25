import { Fragment, useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { api, setCsrfToken, setUnauthorizedHandler } from './api/client'
import { ToastProvider } from './ui/Toast'
import { Login } from './screens/Login'
import { Guide } from './screens/Guide'
import { Dashboard } from './screens/Dashboard'
import { Products } from './screens/products/Products'
import { Orders } from './screens/Orders'
import { Pages } from './screens/Pages'
import { Site } from './screens/Site'
import { Categories, Collections, Filters, Redirects } from './screens/resources'
import { CategoryGroupsScreen } from './screens/CategoryGroups'
import { FeaturedScreen } from './screens/Featured'
import { Reviews } from './screens/Reviews'
import { MediaLibrary } from './screens/Media'
import { Audience, AuditLog } from './screens/SystemScreens'
import { Account } from './screens/Account'
import { Users } from './screens/Users'
import './styles/admin.css'

const NAV: Array<{ to: string; label: string } | { group: string; items: Array<{ to: string; label: string; ownerOnly?: boolean }> }> = [
  { to: '/', label: 'Dashboard' },
  { to: '/guide', label: 'Site Guide' },
  { group: 'Shop', items: [{ to: '/orders', label: 'Orders' }, { to: '/products', label: 'Products' }, { to: '/featured', label: 'Featured' }, { to: '/categories', label: 'Categories' }, { to: '/category-groups', label: 'Category groups' }, { to: '/collections', label: 'Collections' }, { to: '/filters', label: 'Filters' }, { to: '/reviews', label: 'Reviews' }] },
  { group: 'Content', items: [{ to: '/pages', label: 'Pages' }, { to: '/media', label: 'Media' }, { to: '/site', label: 'Site & Globals' }] },
  { group: 'Customers', items: [{ to: '/audience', label: 'Audience' }] },
  { group: 'Settings', items: [{ to: '/redirects', label: 'Redirects' }, { to: '/users', label: 'Users', ownerOnly: true }, { to: '/audit', label: 'Audit Log' }, { to: '/account', label: 'Account' }] },
]

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

interface User {
  username: string
  name: string
  role: string
}

/** Where I am (section path) and who I am (name, sign out). */
function TopBar({ user, onLogout }: { user: User; onLogout: () => void }) {
  const { pathname } = useLocation()
  const here = NAV.flatMap((e) => ('group' in e ? e.items.map((i) => ({ ...i, group: e.group })) : [{ ...e, group: '' }])).find((i) => (i.to === '/' ? pathname === '/' : pathname.startsWith(i.to)))
  return (
    <header className="adm-topbar">
      <div className="adm-crumbs">{here?.group && <>{here.group} / </>}<strong>{here?.label ?? ''}</strong></div>
      <div className="adm-topbar__right">
        <a href="/" target="_blank" rel="noopener noreferrer">View shop ↗</a>
        <div className="adm-topbar__me">
          <span title={user.username}>{user.name}</span>
          <button type="button" className="adm-btn" onClick={onLogout}>Sign out</button>
        </div>
      </div>
    </header>
  )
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
      <ToastProvider>
      <BrowserRouter basename="/admin">
        <div className="adm-shell">
          <nav className="adm-nav" aria-label="Admin navigation">
            <div className="adm-brand">VESENTI</div>
            {NAV.map((entry) =>
              'group' in entry ? (
                <Fragment key={entry.group}>
                  <div className="adm-nav__group">{entry.group}</div>
                  {entry.items.filter((i) => !i.ownerOnly || user.role === 'owner').map((i) => <NavLink key={i.to} to={i.to}>{i.label}</NavLink>)}
                </Fragment>
              ) : (
                <NavLink key={entry.to} to={entry.to} end={entry.to === '/'}>{entry.label}</NavLink>
              ),
            )}
          </nav>
          <div className="adm-body">
          <TopBar user={user} onLogout={logout} />
          <main className="adm-main">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/guide" element={<Guide />} />
              <Route path="/pages" element={<Pages />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/products" element={<Products />} />
              <Route path="/featured" element={<FeaturedScreen />} />
              <Route path="/category-groups" element={<CategoryGroupsScreen />} />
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
              <Route path="/account" element={<Account user={user} />} />
            </Routes>
          </main>
          </div>
        </div>
      </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  )
}
