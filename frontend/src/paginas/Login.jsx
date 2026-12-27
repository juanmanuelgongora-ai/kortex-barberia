import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, rutaInicio } from '../auth/AuthContext.jsx'
import Campo from '../componentes/Campo.jsx'
import DisenoAuth from '../componentes/DisenoAuth.jsx'

export default function Login() {
  const { login } = useAuth()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      const u = await login(email, password)
      navegar(ubicacion.state?.desde ?? rutaInicio(u), { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <DisenoAuth titulo="Bienvenido de nuevo" subtitulo="Entra para reservar o gestionar tus citas.">
      <form onSubmit={enviar}>
        <Campo etiqueta="Correo" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        <div className="campo-extra"><Link to="/olvide">¿Olvidaste tu contraseña?</Link></div>
        <Campo etiqueta="Contraseña" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="error">{error}</p>}
        <button className="boton boton-bloque" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <p className="nota centrado">¿No tienes cuenta? <Link to="/registro">Regístrate</Link></p>
      </form>
    </DisenoAuth>
  )
}
