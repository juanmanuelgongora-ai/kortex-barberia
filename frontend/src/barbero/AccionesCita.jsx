import { useState } from 'react'
import { api } from '../api.js'

export const ESTADO_CITA = { reservada: 'Reservada', completada: 'Atendida', cancelada: 'Cancelada', no_asistio: 'No asistió' }

// Botones para una cita: atendida, no asistió o cancelar (con motivo que se envía al cliente por correo)
export default function AccionesCita({ cita, onCambio }) {
  const [modo, setModo] = useState(null) // null | 'cancelar'
  const [motivo, setMotivo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  async function accion(tipo) {
    setOcupado(true)
    setError('')
    try {
      await api(`/barbero/citas/${cita.id}/${tipo}`, { method: 'POST', body: tipo === 'cancelar' ? { motivo } : undefined })
      setModo(null)
      setMotivo('')
      onCambio?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setOcupado(false)
    }
  }

  if (cita.estado !== 'reservada') return <span className={`etiqueta etiqueta-${cita.estado}`}>{ESTADO_CITA[cita.estado]}</span>

  if (modo === 'cancelar') {
    return (
      <div className="cancelar-cita">
        <input
          placeholder={cita.cliente_email ? 'Motivo para el cliente (opcional)' : 'Motivo (opcional)'} value={motivo} maxLength={200}
          onChange={(e) => setMotivo(e.target.value)} autoFocus
        />
        <div className="acciones-fila">
          <button className="boton boton-peligro" disabled={ocupado} onClick={() => accion('cancelar')}>
            {ocupado ? 'Cancelando…' : cita.cliente_email && !cita.ya_empezo ? 'Cancelar y avisar' : 'Cancelar cita'}
          </button>
          <button className="boton boton-secundario" onClick={() => setModo(null)}>Volver</button>
        </div>
        {!cita.ya_empezo && (
          <p className="nota">
            {cita.cliente_email ? 'El cliente recibirá un correo avisándole.' : 'Este cliente no tiene cuenta: avísale por teléfono o WhatsApp.'}
          </p>
        )}
        {error && <p className="error">{error}</p>}
      </div>
    )
  }

  return (
    <div>
      <div className="acciones-fila">
        {cita.ya_empezo && (
          <>
            <button className="boton" disabled={ocupado} onClick={() => accion('completar')}>Atendida</button>
            <button className="boton boton-secundario" disabled={ocupado} onClick={() => accion('no_asistio')}>No asistió</button>
          </>
        )}
        <button className="boton boton-secundario" onClick={() => setModo('cancelar')}>Cancelar</button>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  )
}
