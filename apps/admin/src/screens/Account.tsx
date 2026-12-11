import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/Toast'
import { message } from './Resource'

export function Account({ user }: { user: { username: string; name: string; role: string } }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const toast = useToast()
  const [problem, setProblem] = useState('')

  const change = async (e: FormEvent) => {
    e.preventDefault()
    setProblem('')
    if (next !== again) return setProblem('The two new passwords do not match.')
    try {
      await api('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword: current, newPassword: next }) })
      setCurrent(''); setNext(''); setAgain('')
      toast('Password changed. Other devices were signed out.')
    } catch (err) {
      setProblem(message(err))
    }
  }

  return (
    <div>
      <PageHeader title="Account" lede="Your sign-in details and password." />
      <div className="adm-card">
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>Sign-in ID:</strong> {user.username}</p>
        <p><strong>Role:</strong> {user.role}</p>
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
        {problem && <p role="alert" className="adm-error">{problem}</p>}
        <button type="submit" className="adm-btn adm-btn--primary">Change password</button>
      </form>
    </div>
  )
}
