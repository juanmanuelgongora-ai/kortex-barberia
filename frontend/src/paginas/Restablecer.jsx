import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import Campo from '../componentes/Campo.jsx'
import DisenoAuth from '../componentes/DisenoAuth.jsx'

export default function Restablecer() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [f, setF] = useState({ password: '', confirmar: '' })
  const [estado, setEstado] = useState({})

  async function enviar(e) {
    e.preventDefault()
    if (f.password !== f.confirmar) return setEstado({ error: 'Las contraseñas no coinciden' })
    setEstado({ enviando: true })
    try {
      await api('/auth/restablecer', { method: 'POST', body: { token, password: f.password } })
      setEstado({ ok: true })
    } catch (err) {
      setEstado({ error: err.message })
    }
  }

  if (!token) {
    return (
      <DisenoAuth titulo="Enlace incompleto">
        <p className="nota">Abre el enlace completo que te llegó al correo, o <Link to="/olvide">pide uno nuevo</Link>.</p>
      </DisenoAuth>
    )
  }

  return (
    <DisenoAuth titulo="Crea una contraseña nueva">
      <form onSubmit={enviar}>
        {estado.ok ? (
          <>
            <p className="exito">Listo, tu contraseña quedó cambiada.</p>
            <Link to="/login" className="boton boton-bloque">Iniciar sesión</Link>
          </>
        ) : (
          <>
            <Campo etiqueta="Nueva contraseña (mínimo 8)" type="password" autoComplete="new-password" minLength={8}
                   value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required autoFocus />
            <Campo etiqueta="Repite la contraseña" type="password" autoComplete="new-password"
                   value={f.confirmar} onChange={(e) => setF({ ...f, confirmar: e.target.value })} required />
            {estado.error && (
              <p className="error">{estado.error} {estado.error.includes('venció') && <Link to="/olvide">Pedir otro enlace</Link>}</p>
            )}
            <button className="boton boton-bloque" disabled={estado.enviando}>{estado.enviando ? 'Guardando…' : 'Guardar contraseña'}</button>
          </>
        )}
      </form>
    </DisenoAuth>
  )
}
