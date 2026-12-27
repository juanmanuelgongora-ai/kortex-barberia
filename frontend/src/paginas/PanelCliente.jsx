import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, CalendarX, Clock, History, Scissors, Trash2 } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { fechaLarga, rangoHora, deISO, precioTexto } from '../agenda/fechas.js'
import Foto from '../componentes/Foto.jsx'
import Esqueleto from '../componentes/Esqueleto.jsx'
import Vacio from '../componentes/Vacio.jsx'
import { useToast } from '../componentes/Toast.jsx'

const ESTADO = { reservada: 'Pasada', completada: 'Atendida', cancelada: 'Cancelada', no_asistio: 'No asistió' }

function faltan(c) {
  const dias = Math.round((deISO(c.fecha) - deISO(new Date().toISOString().slice(0, 10))) / 86400000)
  if (dias <= 0) return 'Hoy'
  if (dias === 1) return 'Mañana'
  return `En ${dias} días`
}

export default function PanelCliente() {
  const { usuario } = useAuth()
  const toast = useToast()
  const [citas, setCitas] = useState(null)
  const [cancelando, setCancelando] = useState(null)

  const cargar = () => api('/citas/mias').then((d) => setCitas(d.citas)).catch((e) => toast(e.message, 'error'))
  useEffect(() => { cargar() }, [])

  async function cancelar(c) {
    setCancelando(c.id)
    try {
      await api(`/citas/${c.id}/cancelar`, { method: 'POST' })
      toast('Cita cancelada. El turno quedó libre.')
      await cargar()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setCancelando(null)
    }
  }

  async function quitar(c) {
    setCitas((l) => l.filter((x) => x.id !== c.id)) // se quita de la vista al instante
    try {
      await api(`/citas/${c.id}/ocultar`, { method: 'POST' })
    } catch (e) {
      toast(e.message, 'error')
      cargar()
    }
  }

  async function limpiarHistorial() {
    try {
      const r = await api('/citas/limpiar-historial', { method: 'POST' })
      toast(r.quitadas ? `Historial limpio (${r.quitadas} cita${r.quitadas === 1 ? '' : 's'})` : 'No había citas para quitar')
      cargar()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const proximas = (citas ?? []).filter((c) => c.estado === 'reservada' && c.es_futura).reverse()
  const historial = (citas ?? []).filter((c) => !(c.estado === 'reservada' && c.es_futura))
  const [siguiente, ...resto] = proximas

  return (
    <main className="pagina">
      <section className="banner">
        <Foto src="/img/galeria-2.jpg" alt="" className="banner-fondo" />
        <div className="banner-velo" />
        <div className="contenedor banner-contenido">
          <div>
            <span className="sobretitulo">Tu espacio</span>
            <h1 className="titulo-pagina">Hola, {usuario.nombre.split(' ')[0]}</h1>
          </div>
          <Link to="/cliente/reservar" className="boton boton-grande"><Scissors size={18} /> Reservar turno</Link>
        </div>
      </section>

      <div className="contenedor">
        {citas === null ? <section className="tarjeta"><Esqueleto /></section> : (
          <>
            {siguiente ? (
              <section className="tarjeta proxima">
                <div className="proxima-info">
                  <span className="etiqueta etiqueta-acento">{faltan(siguiente)}</span>
                  <h2>{fechaLarga(siguiente.fecha)}</h2>
                  <p><Clock size={16} /> {rangoHora(siguiente.hora, siguiente.duracion_min)} · con <strong>{siguiente.barbero_nombre}</strong></p>
                  <p className="nota"><Scissors size={15} /> {siguiente.servicio_nombre}{siguiente.precio != null && ` · ${precioTexto(siguiente.precio)}`}</p>
                </div>
                {siguiente.se_puede_cancelar
                  ? <ConfirmarCancelar ocupado={cancelando === siguiente.id} onConfirmar={() => cancelar(siguiente)} />
                  : <span className="etiqueta">Ya no se puede cancelar</span>}
              </section>
            ) : (
              <section className="tarjeta">
                <Vacio icono={CalendarDays} titulo="No tienes citas pendientes">
                  <Link to="/cliente/reservar" className="boton-enlace">Reserva tu próximo corte <ArrowRight size={15} /></Link>
                </Vacio>
              </section>
            )}

            {resto.length > 0 && (
              <section className="tarjeta">
                <h3 className="titulo-tarjeta"><CalendarDays size={18} /> Otras citas pendientes</h3>
                <ul className="lista">
                  {resto.map((c) => (
                    <li key={c.id}>
                      <div>
                        <strong>{fechaLarga(c.fecha)}</strong>
                        <div className="nota">{rangoHora(c.hora, c.duracion_min)} · {c.servicio_nombre} · con {c.barbero_nombre}</div>
                      </div>
                      {c.se_puede_cancelar
                        ? <ConfirmarCancelar ocupado={cancelando === c.id} onConfirmar={() => cancelar(c)} />
                        : <span className="etiqueta">Ya no se puede cancelar</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {historial.length > 0 && (
              <section className="tarjeta">
                <div className="titulo-con-accion">
                  <h3 className="titulo-tarjeta sin-margen"><History size={18} /> Historial</h3>
                  {historial.some((c) => c.se_puede_ocultar) && (
                    <button className="boton boton-secundario boton-chico" onClick={limpiarHistorial}>
                      <Trash2 size={15} /> Limpiar historial
                    </button>
                  )}
                </div>
                <p className="nota">Las citas pasadas y canceladas se borran solas de aquí después de 7 días.</p>
                <ul className="lista">
                  {historial.map((c) => (
                    <li key={c.id} className={['cancelada', 'no_asistio'].includes(c.estado) ? 'inactivo' : ''}>
                      <div>
                        <span>{fechaLarga(c.fecha)}</span>
                        <div className="nota">{rangoHora(c.hora, c.duracion_min)} · {c.servicio_nombre} · con {c.barbero_nombre}</div>
                      </div>
                      <div className="acciones-fila centrar">
                        <span className={`etiqueta etiqueta-${c.estado}`}>
                          {c.estado === 'reservada' && !c.se_puede_ocultar ? 'En curso' : ESTADO[c.estado]}
                        </span>
                        {c.se_puede_ocultar && (
                          <button className="boton-icono" onClick={() => quitar(c)} title="Quitar del historial" aria-label="Quitar del historial">
                            <Trash2 size={17} />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  )
}

// Botón de cancelar con un segundo clic de confirmación
function ConfirmarCancelar({ ocupado, onConfirmar }) {
  const [preguntando, setPreguntando] = useState(false)
  if (!preguntando) {
    return <button className="boton boton-secundario" onClick={() => setPreguntando(true)}><CalendarX size={16} /> Cancelar</button>
  }
  return (
    <div className="acciones-fila">
      <button className="boton boton-peligro" onClick={onConfirmar} disabled={ocupado}>{ocupado ? 'Cancelando…' : 'Sí, cancelar'}</button>
      <button className="boton boton-secundario" onClick={() => setPreguntando(false)}>No</button>
    </div>
  )
}
