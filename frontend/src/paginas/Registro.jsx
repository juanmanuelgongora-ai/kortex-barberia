import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import Campo from '../componentes/Campo.jsx'
import DisenoAuth from '../componentes/DisenoAuth.jsx'

export default function Registro() {
  const { registro } = useAuth()
  const navegar = useNavigate()
  const [f, setF] = useState({ nombre: '', email: '', telefono: '', password: '', confirmar: '', acepta_politica: false })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cambiar = (campo) => (e) => setF({ ...f, [campo]: e.target.value })

  async function enviar(e) {
    e.preventDefault()
    setError('')
    if (f.password !== f.confirmar) return setError('Las contraseñas no coinciden')
    if (!f.acepta_politica) return setError('Para crear la cuenta debes aceptar la política de tratamiento de datos')
    setEnviando(true)
    try {
      const { confirmar, ...datos } = f
      await registro(datos)
      navegar('/cliente', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <DisenoAuth titulo="Crea tu cuenta" subtitulo="Solo te toma un minuto y luego reservas tu turno.">
      <form onSubmit={enviar}>
        <Campo etiqueta="Nombre completo" autoComplete="name" value={f.nombre} onChange={cambiar('nombre')} required autoFocus />
        <Campo etiqueta="Correo" type="email" autoComplete="email" value={f.email} onChange={cambiar('email')} required />
        <Campo etiqueta="Teléfono (opcional)" type="tel" autoComplete="tel" inputMode="tel" placeholder="300 123 4567" value={f.telefono} onChange={cambiar('telefono')} />
        <Campo etiqueta="Contraseña (mínimo 8 caracteres)" type="password" autoComplete="new-password" minLength={8} value={f.password} onChange={cambiar('password')} required />
        <Campo etiqueta="Repite la contraseña" type="password" autoComplete="new-password" value={f.confirmar} onChange={cambiar('confirmar')} required />
        <label className="casilla">
          <input type="checkbox" checked={f.acepta_politica} onChange={(e) => setF({ ...f, acepta_politica: e.target.checked })} />
          <span>
            Autorizo el tratamiento de mis datos personales según la{' '}
            <Link to="/privacidad" target="_blank">política de tratamiento de datos</Link>.
          </span>
        </label>
        {error && <p className="error">{error}</p>}
        <button className="boton boton-bloque" disabled={enviando}>{enviando ? 'Creando…' : 'Crear cuenta'}</button>
        <p className="nota centrado">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </form>
    </DisenoAuth>
  )
}
