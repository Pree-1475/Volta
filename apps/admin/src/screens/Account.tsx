import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import { message } from './Resource'

export function Account({ user, onLogout }: { user: { username: string; name: string; role: string }; onLogout: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  const change = async (e: FormEvent) => {
    e.preventDefault()
    if (next !== again) return setResult({ ok: false, text: 'The two new passwords do not match.' })
    try {
      await api('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword: current, newPassword: next }) })
      setCurrent(''); setNext(''); setAgain('')
      setResult({ ok: true, text: 'Password changed. Other devices have been signed out.' })
    } catch (err) {
      setResult({ ok: false, text: message(err) })
    }
  }

  return (
    <div>
      <div className="adm-head"><h1>Account</h1></div>
      <div className="adm-card">
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>Sign-in ID:</strong> {user.username}</p>
        <p><strong>Role:</strong> {user.role}</p>
        <button type="button" className="adm-btn adm-btn--danger" onClick={onLogout}>Sign Out</button>
      </div>
      <form className="adm-card" style={{ maxWidth: 520, marginTop: 16 }} onSubmit={change}>
        <h2>Change password</h2>
        <div className="adm-field">
          <label htmlFor="pw-current">Current password</label>
          <input id="pw-current" type="password" autoComplete="current-password" className="adm-input" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </div>
        <div className="adm-field">
          <label htmlFor="pw-new">New password</label>
          <input id="pw-new" type="password" autoComplete="new-password" className="adm-input" value={next} onChange={(e) => setNext(e.target.value)} required />
          <span className="adm-help">At least 10 characters.</span>
        </div>
        <div className="adm-field">
          <label htmlFor="pw-again">New password again</label>
          <input id="pw-again" type="password" autoComplete="new-password" className="adm-input" value={again} onChange={(e) => setAgain(e.target.value)} required />
        </div>
        {result && <p role={result.ok ? 'status' : 'alert'} style={{ color: result.ok ? 'inherit' : 'var(--color-danger)', marginBottom: 12 }}>{result.text}</p>}
        <button type="submit" className="adm-btn adm-btn--primary">Change password</button>
      </form>
    </div>
  )
}
