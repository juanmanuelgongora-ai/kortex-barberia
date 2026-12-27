import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import Campo from '../componentes/Campo.jsx'
import DisenoAuth from '../componentes/DisenoAuth.jsx'

export default function Olvide() {
  const [email, setEmail] = useState('')
  const [estado, setEstado] = useState({})

  async function enviar(e) {
    e.preventDefault()
    setEstado({ enviando: true })
    try {
      const r = await api('/auth/olvide', { method: 'POST', body: { email } })
      setEstado({ ok: r.mensaje })
    } catch (err) {
      setEstado({ error: err.message })
    }
  }

  return (
    <DisenoAuth titulo="Recupera tu contraseña">
      <form onSubmit={enviar}>
        {estado.ok ? (
          <>
            <p className="exito">{estado.ok}</p>
            <p className="nota">Revisa también la carpeta de spam. El enlace vence en 1 hora.</p>
          </>
        ) : (
          <>
            <p className="nota">Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.</p>
            <Campo etiqueta="Correo" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            {estado.error && <p className="error">{estado.error}</p>}
            <button className="boton boton-bloque" disabled={estado.enviando}>{estado.enviando ? 'Enviando…' : 'Enviar enlace'}</button>
          </>
        )}
        <p className="nota"><Link to="/login">Volver a iniciar sesión</Link></p>
      </form>
    </DisenoAuth>
  )
}
