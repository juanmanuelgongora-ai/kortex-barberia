import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { fechaLarga, rangoHora, hoyISO, precioTexto } from '../agenda/fechas.js'
import AccionesCita from './AccionesCita.jsx'
import ContactoCliente from './ContactoCliente.jsx'
import HistorialCliente from './HistorialCliente.jsx'

// Lista de las citas de los próximos 30 días, agrupadas por día
export default function CitasBarbero() {
  const [citas, setCitas] = useState(null)
  const [verCanceladas, setVerCanceladas] = useState(false)
  const [error, setError] = useState('')

  const cargar = () => api('/barbero/citas').then((d) => setCitas(d.citas)).catch((e) => setError(e.message))
  useEffect(() => { cargar() }, [])

  if (error) return <p className="error">{error}</p>
  if (citas === null) return <p className="nota">Cargando citas…</p>

  const visibles = citas.filter((c) => verCanceladas || c.estado !== 'cancelada')
  const porDia = {}
  for (const c of visibles) (porDia[c.fecha] ??= []).push(c)
  const hoy = hoyISO()
  const pendientesHoy = citas.filter((c) => c.fecha === hoy && c.estado === 'reservada').length

  return (
    <div>
      <div className="titulo-con-accion">
        <p className="nota">
          Próximos 30 días · Hoy tienes <strong>{pendientesHoy}</strong> cita{pendientesHoy === 1 ? '' : 's'} pendiente{pendientesHoy === 1 ? '' : 's'}.
        </p>
        <label className="interruptor">
          <input type="checkbox" checked={verCanceladas} onChange={(e) => setVerCanceladas(e.target.checked)} />
          Mostrar canceladas
        </label>
      </div>
      {Object.keys(porDia).length === 0 && <p className="nota">No tienes citas en los próximos 30 días.</p>}

      {Object.entries(porDia).map(([fecha, lista]) => (
        <section key={fecha} className="dia-citas">
          <h4>{fecha === hoy ? 'Hoy · ' : ''}{fechaLarga(fecha)}</h4>
          <ul className="lista">
            {lista.map((c) => (
              <li key={c.id} className={['cancelada', 'no_asistio'].includes(c.estado) ? 'inactivo' : ''}>
                <div>
                  <strong>{rangoHora(c.hora, c.duracion_min)}</strong> · {c.cliente_nombre}
                  <div className="nota">{c.servicio_nombre}{c.precio != null && ` · ${precioTexto(c.precio)}`}</div>
                  <ContactoCliente cita={c} />
                  <HistorialCliente cita={c} />
                </div>
                <AccionesCita cita={c} onCambio={cargar} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
