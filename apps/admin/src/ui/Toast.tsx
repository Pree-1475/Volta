import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

type Notify = (text: string, ok?: boolean) => void
const ToastContext = createContext<Notify>(() => {})

/** Small confirmation that appears after a save, so it is clear the change went through. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Array<{ id: number; text: string; ok: boolean }>>([])
  const notify = useCallback<Notify>((text, ok = true) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, ok }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="adm-toasts" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`adm-toast${t.ok ? '' : ' adm-toast--bad'}`}>{t.text}</div>)}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
