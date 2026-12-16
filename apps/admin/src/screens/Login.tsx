import { useState, type FormEvent } from 'react'
import { api, setCsrfToken } from '../api/client'

export function Login({ onLogin }: { onLogin: (user: { username: string; name: string; role: string }) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api<{ user: { username: string; name: string; role: string }; csrfToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
      setCsrfToken(res.csrfToken)
      onLogin(res.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="adm-login">
      <div className="adm-login__brand">
        <div className="adm-brand">VESENTI</div>
        <p>Manage your products, pages and photos. Everything you change here appears on the shop.</p>
      </div>
      <div className="adm-login__form">
        <form onSubmit={submit}>
          <h1 style={{ fontSize: 28, marginBottom: 4 }}>Sign in</h1>
          <p className="adm-lede" style={{ marginBottom: 20 }}>Use the ID and password you were given.</p>
          {error && <p role="alert" className="adm-error">{error}</p>}
          <div className="adm-field">
            <label htmlFor="username">ID</label>
            <input id="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} className="adm-input" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
          </div>
          <div className="adm-field">
            <label htmlFor="password">Password</label>
            <div className="adm-pw">
              <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className="adm-input" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
            </div>
          </div>
          <button type="submit" className="adm-btn adm-btn--primary" style={{ width: '100%', justifyContent: 'center', padding: 11 }} disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
          <p style={{ marginTop: 20, textAlign: 'center' }}><a href="/" className="adm-help">← Back to the shop</a></p>
        </form>
      </div>
    </div>
  )
}
