import { useEffect, useState } from 'react'
import { Plus, Scissors } from 'lucide-react'
import { api } from '../api.js'
import { duracionTexto, precioTexto } from '../agenda/fechas.js'
import Campo from '../componentes/Campo.jsx'
import { useToast } from '../componentes/Toast.jsx'

const VACIO = { nombre: '', descripcion: '', precio: '', duracion_min: 60, orden: 0 }

export default function ServiciosAdmin() {
  const toast = useToast()
  const [lista, setLista] = useState(null)
  const [intervalo, setIntervalo] = useState(30)
  const [f, setF] = useState(VACIO)
  const [editando, setEditando] = useState(null)
  const [error, setError] = useState('')

  const cargar = () => api('/admin/servicios').then((d) => { setLista(d.servicios); setIntervalo(d.intervalo) }).catch((e) => setError(e.message))
  useEffect(() => { cargar() }, [])

  const duraciones = []
  for (let m = intervalo; m <= 240; m += intervalo) duraciones.push(m)

  function editar(s) {
    setEditando(s.id)
    setF({ nombre: s.nombre, descripcion: s.descripcion ?? '', precio: s.precio, duracion_min: s.duracion_min, orden: s.orden })
    setError('')
  }
  function limpiar() { setEditando(null); setF(VACIO); setError('') }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    const cuerpo = { ...f, precio: Number(f.precio), duracion_min: Number(f.duracion_min), orden: Number(f.orden) }
    try {
      if (editando) await api(`/admin/servicios/${editando}`, { method: 'PUT', body: cuerpo })
      else await api('/admin/servicios', { method: 'POST', body: cuerpo })
      toast(editando ? 'Servicio actualizado' : 'Servicio creado')
      limpiar()
      cargar()
    } catch (err) {
      setError(err.message)
    }
  }

  async function alternar(s) {
    try {
      await api(`/admin/servicios/${s.id}`, { method: 'PUT', body: { activo: !s.activo } })
      toast(s.activo ? `"${s.nombre}" ya no se puede reservar` : `"${s.nombre}" está disponible otra vez`)
      cargar()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className="rejilla rejilla-admin">
      <section>
        <h3 className="titulo-tarjeta"><Scissors size={18} /> Servicios</h3>
        <p className="nota">Los clientes eligen el servicio al reservar. La duración decide cuánto tiempo se aparta en la agenda.</p>
        <ul className="lista">
          {lista?.map((s) => (
            <li key={s.id} className={s.activo ? '' : 'inactivo'}>
              <div>
                <strong>{s.nombre}</strong> {!s.activo && <span className="etiqueta">oculto</span>}
                <div className="nota">{precioTexto(s.precio)} · {duracionTexto(s.duracion_min)}{s.descripcion ? ` · ${s.descripcion}` : ''}</div>
              </div>
              <div className="acciones-fila">
                <button className="boton boton-secundario" onClick={() => editar(s)}>Editar</button>
                <button className="boton boton-secundario" onClick={() => alternar(s)}>{s.activo ? 'Ocultar' : 'Mostrar'}</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <form className="tarjeta tarjeta-interna" onSubmit={guardar}>
        <h3 className="titulo-tarjeta"><Plus size={18} /> {editando ? 'Editar servicio' : 'Nuevo servicio'}</h3>
        <Campo etiqueta="Nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required maxLength={80} />
        <Campo etiqueta="Descripción corta" value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} maxLength={255} />
        <div className="fila-campos">
          <Campo etiqueta="Precio (COP)" type="number" min={0} step={500} value={f.precio} onChange={(e) => setF({ ...f, precio: e.target.value })} required />
          <label className="campo">
            <span>Duración</span>
            <select value={f.duracion_min} onChange={(e) => setF({ ...f, duracion_min: Number(e.target.value) })}>
              {duraciones.map((m) => <option key={m} value={m}>{duracionTexto(m)}</option>)}
            </select>
          </label>
        </div>
        <Campo etiqueta="Orden en la lista" type="number" value={f.orden} onChange={(e) => setF({ ...f, orden: e.target.value })} />
        {error && <p className="error">{error}</p>}
        <button className="boton boton-bloque">{editando ? 'Guardar cambios' : 'Crear servicio'}</button>
        {editando && <button type="button" className="boton boton-secundario boton-bloque" onClick={limpiar}>Cancelar</button>}
        <p className="nota">Cambiar el precio o la duración no afecta las citas que ya estaban reservadas.</p>
      </form>
    </div>
  )
}
