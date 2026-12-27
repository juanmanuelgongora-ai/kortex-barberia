import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { ImagePlus, UserPlus, Users } from 'lucide-react'
import Campo from '../componentes/Campo.jsx'
import Avatar from '../componentes/Avatar.jsx'
import Vacio from '../componentes/Vacio.jsx'
import { useToast } from '../componentes/Toast.jsx'

const VACIO = { nombre: '', email: '', telefono: '', especialidad: '', descripcion: '', password: '' }

// Pestaña "Barberos" del panel del administrador: crear, editar, foto y activar/desactivar
export default function AdminBarberos() {
  const toast = useToast()
  const [barberos, setBarberos] = useState([])
  const [error, setError] = useState('')
  const [f, setF] = useState(VACIO)
  const [editando, setEditando] = useState(null) // id del barbero que se edita, o null para crear
  const [mensaje, setMensaje] = useState(null)

  const cargar = () =>
    api('/admin/barberos').then((d) => setBarberos(d.barberos)).catch((e) => setError(e.message))

  useEffect(() => { cargar() }, [])

  const cambiar = (campo) => (e) => setF({ ...f, [campo]: e.target.value })

  function empezarEdicion(b) {
    setEditando(b.id)
    setF({ ...VACIO, nombre: b.nombre, email: b.email, telefono: b.telefono ?? '',
           especialidad: b.especialidad ?? '', descripcion: b.descripcion ?? '' })
    setMensaje(null)
  }

  function cancelarEdicion() {
    setEditando(null)
    setF(VACIO)
    setMensaje(null)
  }

  async function guardar(e) {
    e.preventDefault()
    setMensaje(null)
    try {
      if (editando) {
        const datos = { ...f }
        if (!datos.password) delete datos.password // vacío = no cambiar la contraseña
        await api(`/admin/barberos/${editando}`, { method: 'PUT', body: datos })
        setMensaje({ ok: 'Barbero actualizado' })
      } else {
        await api('/admin/barberos', { method: 'POST', body: f })
        setMensaje({ ok: `Cuenta creada. El barbero entra con ${f.email} y la contraseña que pusiste.` })
      }
      setEditando(null)
      setF(VACIO)
      cargar()
    } catch (err) {
      setMensaje({ error: err.message })
    }
  }

  async function subirFoto(b, e) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    const datos = new FormData()
    datos.append('foto', archivo)
    try {
      await api(`/admin/barberos/${b.id}/foto`, { method: 'POST', body: datos })
      toast(`Foto de ${b.nombre} actualizada`)
      cargar()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const [desactivando, setDesactivando] = useState(null) // { id, motivo }

  async function alternarActivo(b, motivo) {
    // Si tiene citas pendientes, primero se pide confirmación
    if (b.activo && b.citas_pendientes > 0 && desactivando?.id !== b.id) {
      setDesactivando({ id: b.id, motivo: '' })
      return
    }
    try {
      const r = await api(`/admin/barberos/${b.id}`, { method: 'PUT', body: { activo: !b.activo, ...(motivo ? { motivo } : {}) } })
      setDesactivando(null)
      if (!b.activo) toast(`${b.nombre} está activo otra vez`)
      else if (r.citas_canceladas > 0) toast(`${b.nombre} desactivado. Se cancelaron ${r.citas_canceladas} cita(s) y se avisó a los clientes.`)
      else toast(`${b.nombre} desactivado`)
      cargar()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
      <div className="rejilla rejilla-admin">
        <section>
          <h3 className="titulo-tarjeta"><Users size={18} /> Barberos ({barberos.length})</h3>
          {error && <p className="error">{error}</p>}
          {barberos.length === 0 && !error && <Vacio icono={Users} titulo="Aún no hay barberos">Crea el primero con el formulario.</Vacio>}
          <ul className="lista">
            {barberos.map((b) => (
              <li key={b.id} className={b.activo ? '' : 'inactivo'}>
                <div className="fila-persona">
                  <label className="avatar-editable" title="Cambiar foto">
                    <Avatar nombre={b.nombre} foto={b.foto_url} tamano={48} />
                    <span className="avatar-editar"><ImagePlus size={14} /></span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => subirFoto(b, e)} />
                  </label>
                  <div>
                    <strong>{b.nombre}</strong> {!b.activo && <span className="etiqueta">desactivado</span>}
                    <div className="nota">{b.email}{b.especialidad ? ` · ${b.especialidad}` : ''}</div>
                    {b.activo && b.citas_pendientes > 0 && (
                      <div className="nota">{b.citas_pendientes} cita{b.citas_pendientes === 1 ? '' : 's'} pendiente{b.citas_pendientes === 1 ? '' : 's'}</div>
                    )}
                  </div>
                </div>
                <div className="acciones-fila">
                  <button className="boton boton-secundario" onClick={() => empezarEdicion(b)}>Editar</button>
                  {desactivando?.id !== b.id && (
                    <button className="boton boton-secundario" onClick={() => alternarActivo(b)}>
                      {b.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  )}
                </div>
                {desactivando?.id === b.id && (
                  <div className="aviso confirmar-desactivar">
                    <p>
                      <strong>{b.nombre} tiene {b.citas_pendientes} cita{b.citas_pendientes === 1 ? '' : 's'} pendiente{b.citas_pendientes === 1 ? '' : 's'}.</strong>{' '}
                      Al desactivarlo se cancelarán y cada cliente recibirá un correo.
                    </p>
                    <label className="campo">
                      <span>Mensaje para los clientes (opcional)</span>
                      <input
                        value={desactivando.motivo} maxLength={200}
                        placeholder="Ej.: Carlos está de vacaciones. Puedes reservar con otro barbero."
                        onChange={(e) => setDesactivando({ ...desactivando, motivo: e.target.value })}
                      />
                    </label>
                    <div className="acciones-fila">
                      <button className="boton boton-peligro" onClick={() => alternarActivo(b, desactivando.motivo)}>
                        Desactivar y cancelar citas
                      </button>
                      <button className="boton boton-secundario" onClick={() => setDesactivando(null)}>Volver</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <form className="tarjeta tarjeta-interna" onSubmit={guardar}>
          <h3 className="titulo-tarjeta"><UserPlus size={18} /> {editando ? 'Editar barbero' : 'Nuevo barbero'}</h3>
          <Campo etiqueta="Nombre" value={f.nombre} onChange={cambiar('nombre')} required />
          <Campo etiqueta="Correo (con este inicia sesión)" type="email" value={f.email} onChange={cambiar('email')} required />
          <Campo etiqueta="Teléfono" type="tel" value={f.telefono} onChange={cambiar('telefono')} />
          <Campo etiqueta="Especialidad" placeholder="Fades, barba, diseños…" value={f.especialidad} onChange={cambiar('especialidad')} />
          <Campo etiqueta="Descripción" type="textarea" rows={3} value={f.descripcion} onChange={cambiar('descripcion')} />
          <Campo
            etiqueta={editando ? 'Nueva contraseña (déjala vacía para no cambiarla)' : 'Contraseña inicial (mínimo 8)'}
            type="password" minLength={8} value={f.password} onChange={cambiar('password')} required={!editando}
          />
          {mensaje?.error && <p className="error">{mensaje.error}</p>}
          {mensaje?.ok && <p className="exito">{mensaje.ok}</p>}
          <button className="boton boton-bloque">{editando ? 'Guardar cambios' : 'Crear barbero'}</button>
          {editando && <button type="button" className="boton boton-secundario boton-bloque" onClick={cancelarEdicion}>Cancelar</button>}
        </form>
      </div>
  )
}
