import { useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Campo from '../componentes/Campo.jsx'

export default function Cuenta() {
  return (
    <main className="pagina contenedor estrecho">
      <span className="sobretitulo">Configuración</span>
      <h1 className="titulo-pagina">Mi cuenta</h1>
      <Perfil />
      <CambiarPassword />
    </main>
  )
}

function Perfil() {
  const { usuario, setUsuario } = useAuth()
  const [f, setF] = useState({
    nombre: usuario.nombre, telefono: usuario.telefono ?? '', email: usuario.email, password_actual: '',
  })
  const [mensaje, setMensaje] = useState(null)
  const cambiar = (campo) => (e) => { setF({ ...f, [campo]: e.target.value }); setMensaje(null) }
  const cambiaCorreo = f.email.trim().toLowerCase() !== usuario.email

  async function guardar(e) {
    e.preventDefault()
    try {
      const r = await api('/auth/perfil', { method: 'PUT', body: f })
      setUsuario(r.usuario)
      setF({ ...f, password_actual: '' })
      setMensaje({ ok: 'Datos guardados' })
    } catch (err) {
      setMensaje({ error: err.message })
    }
  }

  return (
    <form className="tarjeta" onSubmit={guardar}>
      <h3 className="titulo-tarjeta">Mis datos</h3>
      <Campo etiqueta="Nombre" autoComplete="name" value={f.nombre} onChange={cambiar('nombre')} required />
      <Campo etiqueta="Teléfono" type="tel" autoComplete="tel" inputMode="tel" placeholder="300 123 4567"
             value={f.telefono} onChange={cambiar('telefono')} />
      <Campo etiqueta="Correo" type="email" autoComplete="email" value={f.email} onChange={cambiar('email')} required />
      {cambiaCorreo && (
        <Campo etiqueta="Contraseña actual (necesaria para cambiar el correo)" type="password" autoComplete="current-password"
               value={f.password_actual} onChange={cambiar('password_actual')} required />
      )}
      {mensaje?.error && <p className="error">{mensaje.error}</p>}
      {mensaje?.ok && <p className="exito">{mensaje.ok}</p>}
      <button className="boton boton-bloque">Guardar datos</button>
    </form>
  )
}

function CambiarPassword() {
  const [f, setF] = useState({ actual: '', nueva: '', confirmar: '' })
  const [mensaje, setMensaje] = useState(null)
  const cambiar = (campo) => (e) => setF({ ...f, [campo]: e.target.value })

  async function enviar(e) {
    e.preventDefault()
    if (f.nueva !== f.confirmar) return setMensaje({ error: 'Las contraseñas nuevas no coinciden' })
    try {
      await api('/auth/password', { method: 'PUT', body: { actual: f.actual, nueva: f.nueva } })
      setF({ actual: '', nueva: '', confirmar: '' })
      setMensaje({ ok: 'Contraseña actualizada. Por seguridad, se cerró tu sesión en los demás dispositivos.' })
    } catch (err) {
      setMensaje({ error: err.message })
    }
  }

  return (
    <form className="tarjeta" onSubmit={enviar}>
      <h3 className="titulo-tarjeta">Cambiar contraseña</h3>
      <Campo etiqueta="Contraseña actual" type="password" autoComplete="current-password" value={f.actual} onChange={cambiar('actual')} required />
      <Campo etiqueta="Nueva contraseña" type="password" autoComplete="new-password" minLength={8} value={f.nueva} onChange={cambiar('nueva')} required />
      <Campo etiqueta="Repite la nueva contraseña" type="password" autoComplete="new-password" value={f.confirmar} onChange={cambiar('confirmar')} required />
      {mensaje?.error && <p className="error">{mensaje.error}</p>}
      {mensaje?.ok && <p className="exito">{mensaje.ok}</p>}
      <button className="boton boton-bloque">Cambiar contraseña</button>
    </form>
  )
}
