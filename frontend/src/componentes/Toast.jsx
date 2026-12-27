import { createContext, useCallback, useContext, useState } from 'react'
import { CircleCheck, CircleAlert, X } from 'lucide-react'

const ToastContext = createContext(() => {})

// Avisos flotantes que se cierran solos: toast('Mensaje') o toast('Error', 'error')
export function ToastProvider({ children }) {
  const [lista, setLista] = useState([])

  const cerrar = useCallback((id) => setLista((l) => l.filter((t) => t.id !== id)), [])
  const toast = useCallback((texto, tipo = 'ok') => {
    const id = Date.now() + Math.random()
    setLista((l) => [...l.slice(-2), { id, texto, tipo }])
    setTimeout(() => cerrar(id), 4500)
  }, [cerrar])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {lista.map((t) => (
          <div key={t.id} className={`toast toast-${t.tipo}`}>
            {t.tipo === 'error' ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
            <span>{t.texto}</span>
            <button onClick={() => cerrar(t.id)} aria-label="Cerrar"><X size={16} /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
