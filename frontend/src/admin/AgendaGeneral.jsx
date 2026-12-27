import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../api.js'
import { aISO, deISO, fechaLarga, hoyISO, precioTexto, rangoHora } from '../agenda/fechas.js'
import Avatar from '../componentes/Avatar.jsx'
import Esqueleto from '../componentes/Esqueleto.jsx'
import ContactoCliente from '../barbero/ContactoCliente.jsx'
import { ESTADO_CITA } from '../barbero/AccionesCita.jsx'

// Citas de un día de todos los barberos, en columnas
export default function AgendaGeneral() {
  const [fecha, setFecha] = useState(hoyISO())
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setDatos(null)
    api(`/admin/agenda?fecha=${fecha}`).then(setDatos).catch((e) => setError(e.message))
  }, [fecha])

  function mover(dias) {
    const d = deISO(fecha)
    d.setDate(d.getDate() + dias)
    setFecha(aISO(d.getFullYear(), d.getMonth() + 1, d.getDate()))
  }

  if (error) return <p className="error">{error}</p>

  return (
    <div>
      <div className="titulo-con-accion">
        <div className="navegar-mes">
          <button className="boton-icono" onClick={() => mover(-1)} aria-label="Día anterior"><ChevronLeft size={20} /></button>
          <h3 className="sin-margen">{fecha === hoyISO() ? 'Hoy · ' : ''}{fechaLarga(fecha)}</h3>
          <button className="boton-icono" onClick={() => mover(1)} aria-label="Día siguiente"><ChevronRight size={20} /></button>
        </div>
        <div className="acciones-fila">
          {fecha !== hoyISO() && <button className="boton boton-secundario boton-chico" onClick={() => setFecha(hoyISO())}>Hoy</button>}
          <input type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} className="input-fecha" />
        </div>
      </div>

      {!datos ? <Esqueleto filas={3} alto={80} /> : (
        <>
          <p className="nota">{datos.citas.length} cita{datos.citas.length === 1 ? '' : 's'} este día.</p>
          <div className="agenda-columnas">
            {datos.barberos.map((b) => {
              const suyas = datos.citas.filter((c) => c.barbero_id === b.id)
              return (
                <section key={b.id} className="agenda-columna">
                  <header><Avatar nombre={b.nombre} foto={b.foto_url} tamano={36} /> <strong>{b.nombre}</strong> <span className="nota">{suyas.length}</span></header>
                  {suyas.length === 0 && <p className="nota">Sin citas.</p>}
                  {suyas.map((c) => (
                    <article key={c.id} className={`agenda-cita agenda-cita-${c.estado}`}>
                      <div className="agenda-cita-hora">{rangoHora(c.hora, c.duracion_min)}</div>
                      <strong>{c.cliente_nombre}</strong>
                      <div className="nota">{c.servicio_nombre}{c.precio != null && ` · ${precioTexto(c.precio)}`}</div>
                      <ContactoCliente cita={c} />
                      {c.estado !== 'reservada' && <span className={`etiqueta etiqueta-${c.estado}`}>{ESTADO_CITA[c.estado]}</span>}
                    </article>
                  ))}
                </section>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
