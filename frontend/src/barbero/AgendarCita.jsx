import { useEffect, useState } from 'react'
import { Search, UserPlus, UserRound, X } from 'lucide-react'
import { api } from '../api.js'
import { duracionTexto, horaBonita, precioTexto, rangoHora } from '../agenda/fechas.js'

/**
 * Formulario para que el barbero agende a un cliente que llamó o llegó en persona.
 * `minutosLibres`: cuánto tiempo seguido hay libre desde esa hora (para saber qué servicios caben).
 */
export default function AgendarCita({ fecha, hora, minutosLibres, onListo, onCerrar }) {
  const [servicios, setServicios] = useState(null)
  const [servicioId, setServicioId] = useState(null)
  const [modo, setModo] = useState('invitado') // 'invitado' | 'cuenta'
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [resultados, setResultados] = useState([])
  const [cliente, setCliente] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/catalogo').then((d) => {
      const lista = d.servicios ?? []
      setServicios(lista)
      const primero = lista.find((s) => s.duracion_min <= minutosLibres)
      setServicioId(primero?.id ?? null)
    }).catch((e) => setError(e.message))
  }, [minutosLibres])

  // Búsqueda de clientes con cuenta (espera a que deje de escribir)
  useEffect(() => {
    if (modo !== 'cuenta' || busqueda.trim().length < 2) { setResultados([]); return }
    const t = setTimeout(() => {
      api(`/barbero/clientes?q=${encodeURIComponent(busqueda.trim())}`).then((d) => setResultados(d.clientes)).catch(() => {})
    }, 250)
    return () => clearTimeout(t)
  }, [busqueda, modo])

  const servicio = servicios?.find((s) => s.id === servicioId)

  async function guardar(e) {
    e.preventDefault()
    setError('')
    if (!servicio) return setError('Elige un servicio')
    if (modo === 'cuenta' && !cliente) return setError('Busca y elige al cliente')
    setEnviando(true)
    try {
      const cuerpo = { fecha, hora, servicio_id: servicio.id }
      if (modo === 'cuenta') cuerpo.cliente_id = cliente.id
      else Object.assign(cuerpo, { invitado_nombre: nombre, invitado_telefono: telefono })
      const d = await api('/barbero/citas', { method: 'POST', body: cuerpo })
      onListo(d.cita)
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="agendar" onSubmit={guardar}>
      <div className="agendar-cabecera">
        <strong>Agendar a las {horaBonita(hora)}</strong>
        <button type="button" className="boton-icono" onClick={onCerrar} aria-label="Cerrar"><X size={18} /></button>
      </div>

      <div className="campo">
        <span>Servicio</span>
        {servicios === null ? <p className="nota">Cargando…</p> : (
          <div className="opciones-servicio">
            {servicios.map((s) => {
              const cabe = s.duracion_min <= minutosLibres
              return (
                <button
                  type="button" key={s.id} disabled={!cabe}
                  className={`opcion-chip ${servicioId === s.id ? "opcion-chip-activa" : ""}`}
                  onClick={() => setServicioId(s.id)}
                  title={cabe ? '' : 'No alcanza antes de la siguiente cita o del cierre'}
                >
                  {s.nombre} · {duracionTexto(s.duracion_min)}
                </button>
              )
            })}
          </div>
        )}
        {servicio && <p className="nota">{rangoHora(hora, servicio.duracion_min)} · {precioTexto(servicio.precio)}</p>}
      </div>

      <div className="segmentado">
        <button type="button" className={modo === 'invitado' ? 'activo' : ''} onClick={() => setModo('invitado')}>
          <UserPlus size={15} /> Cliente sin cuenta
        </button>
        <button type="button" className={modo === 'cuenta' ? 'activo' : ''} onClick={() => setModo('cuenta')}>
          <UserRound size={15} /> Cliente registrado
        </button>
      </div>

      {modo === 'invitado' ? (
        <div className="fila-campos">
          <label className="campo">
            <span>Nombre</span>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} required maxLength={100} autoComplete="off" />
          </label>
          <label className="campo">
            <span>Teléfono (opcional)</span>
            <input value={telefono} onChange={(e) => setTelefono(e.target.value)} inputMode="tel" maxLength={30} autoComplete="off" />
          </label>
        </div>
      ) : cliente ? (
        <div className="cliente-elegido">
          <div>
            <strong>{cliente.nombre}</strong>
            <div className="nota">{cliente.telefono || 'sin teléfono'} · {cliente.email}</div>
            {cliente.inasistencias > 0 && <span className="etiqueta etiqueta-no_asistio">Faltó {cliente.inasistencias} {cliente.inasistencias === 1 ? 'vez' : 'veces'}</span>}
          </div>
          <button type="button" className="boton boton-secundario" onClick={() => setCliente(null)}>Cambiar</button>
        </div>
      ) : (
        <div className="campo">
          <span>Buscar por nombre, teléfono o correo</span>
          <div className="input-icono">
            <Search size={16} />
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Ej: Ana" autoFocus autoComplete="off" />
          </div>
          {resultados.length > 0 && (
            <ul className="resultados">
              {resultados.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => setCliente(c)}>
                    <strong>{c.nombre}</strong> <span className="nota">{c.telefono || c.email}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {busqueda.trim().length >= 2 && resultados.length === 0 && <p className="nota">Sin resultados. Agéndalo como cliente sin cuenta.</p>}
        </div>
      )}

      {error && <p className="error">{error}</p>}
      <button className="boton boton-bloque" disabled={enviando || !servicio}>
        {enviando ? 'Agendando…' : 'Agendar cita'}
      </button>
      {modo === 'cuenta' && <p className="nota">El cliente recibirá la confirmación en su correo.</p>}
    </form>
  )
}
