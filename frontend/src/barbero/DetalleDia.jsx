import { useEffect, useState, useCallback } from 'react'
import { api } from '../api.js'
import { Plus } from 'lucide-react'
import { fechaLarga, horaBonita, precioTexto, rangoHora } from '../agenda/fechas.js'
import { useToast } from '../componentes/Toast.jsx'
import AccionesCita from './AccionesCita.jsx'
import AgendarCita from './AgendarCita.jsx'
import ContactoCliente from './ContactoCliente.jsx'
import HistorialCliente from './HistorialCliente.jsx'

const ESTADO_HORA = {
  libre: 'Libre',
  descanso: 'Descanso',
  no_disponible: 'Sin reservar',
  fuera_de_horario: 'Fuera de tu horario',
}

export default function DetalleDia({ fecha, onCambio }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [agendando, setAgendando] = useState(null) // hora en la que se está agendando
  const toast = useToast()

  const cargar = useCallback(() => {
    api(`/barbero/dia?fecha=${fecha}`).then(setDatos).catch((e) => setError(e.message))
  }, [fecha])
  useEffect(() => { setDatos(null); setAgendando(null); cargar() }, [cargar])

  function cambio() {
    cargar()
    onCambio?.()
  }

  if (error) return <p className="error">{error}</p>
  if (!datos) return <p className="nota">Cargando el día…</p>

  const citas = datos.horas.filter((h) => h.cita)
  const libres = datos.horas.filter((h) => h.estado === 'libre').length
  const filas = datos.horas.filter((h) => h.estado !== 'continua') // la cita ya muestra su rango completo

  // Minutos seguidos libres desde una hora (para saber qué servicios caben)
  function minutosLibres(hora) {
    const paso = datos.intervalo
    const aMin = (x) => { const [a, b] = x.split(':').map(Number); return a * 60 + b }
    let total = 0
    let esperado = aMin(hora)
    for (const h of datos.horas) {
      if (aMin(h.hora) < esperado) continue
      if (aMin(h.hora) !== esperado || h.estado !== 'libre') break
      total += paso
      esperado += paso
    }
    return total
  }

  function agendada(cita) {
    setAgendando(null)
    toast(`Cita agendada para ${cita.cliente_nombre}`)
    cambio()
  }

  return (
    <div className="detalle-dia">
      <h3>{fechaLarga(fecha)}</h3>
      <p className="nota">
        {citas.length} cita{citas.length === 1 ? '' : 's'} · {libres} turno{libres === 1 ? '' : 's'} libre{libres === 1 ? '' : 's'}
      </p>

      {datos.bloqueos.length > 0 && (
        <div className="aviso aviso-suave">
          {datos.bloqueos.map((b) => (
            <div key={b.id}>
              🛑 Descanso {b.hora_inicio ? `${horaBonita(b.hora_inicio)} – ${horaBonita(b.hora_fin)}` : 'todo el día'}
              {b.motivo ? ` · ${b.motivo}` : ''}
            </div>
          ))}
        </div>
      )}

      {datos.horas.length === 0 && <p className="nota">Este día no atiendes.</p>}

      <ul className="linea-tiempo">
        {filas.map((h) => (
          <li key={h.hora} className={`franja franja-${h.cita ? 'cita' : h.estado}`}>
            <div className="franja-hora">{horaBonita(h.hora)}</div>
            {h.cita ? (
              <div className="franja-cita">
                <div className="franja-cita-cabecera">
                  <div>
                    <strong>{h.cita.cliente_nombre}</strong>
                    <span className="nota"> · {rangoHora(h.hora, h.cita.duracion_min)}</span>
                    <div className="nota">
                      {h.cita.servicio_nombre}{h.cita.precio != null && ` · ${precioTexto(h.cita.precio)}`}
                    </div>
                    {h.estado === 'fuera_de_horario' && <span className="etiqueta"> fuera de horario</span>}
                  </div>
                  <AccionesCita cita={h.cita} onCambio={cambio} />
                </div>
                <ContactoCliente cita={h.cita} />
                <HistorialCliente cita={h.cita} />
              </div>
            ) : agendando === h.hora ? (
              <AgendarCita
                fecha={fecha} hora={h.hora} minutosLibres={minutosLibres(h.hora)}
                onListo={agendada} onCerrar={() => setAgendando(null)}
              />
            ) : (
              <div className="franja-vacia">
                <span>{ESTADO_HORA[h.estado] ?? h.estado}</span>
                {h.estado === 'libre' && (
                  <button className="boton-agendar" onClick={() => setAgendando(h.hora)}><Plus size={15} /> Agendar</button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {datos.canceladas.length > 0 && (
        <details className="canceladas">
          <summary>{datos.canceladas.length} cita{datos.canceladas.length === 1 ? '' : 's'} cancelada{datos.canceladas.length === 1 ? '' : 's'} este día</summary>
          <ul className="lista">
            {datos.canceladas.map((c) => (
              <li key={c.id} className="inactivo">
                <div>{horaBonita(c.hora)} · {c.cliente_nombre} · {c.servicio_nombre}</div>
                <span className="etiqueta">Cancelada</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
