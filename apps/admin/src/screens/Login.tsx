import { useState, type FormEvent } from 'react'
import { api, setCsrfToken } from '../api/client'

export function Login({ onLogin }: { onLogin: (user: { username: string; name: string; role: string }) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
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
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <form onSubmit={submit} className="adm-card" style={{ width: '100%', maxWidth: 380, padding: 32 }}>
        <div className="adm-brand" style={{ padding: '0 0 20px', textAlign: 'center' }}>VOLTA</div>
        <h1 style={{ fontSize: 24, textAlign: 'center', marginBottom: 20 }}>Admin Sign In</h1>
        {error && <p style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}
        <div className="adm-field">
          <label htmlFor="username">ID</label>
          <input id="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} className="adm-input" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <div className="adm-field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" className="adm-input" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button type="submit" className="adm-btn adm-btn--primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
    </div>
  )
}
