import { Check, Clock } from 'lucide-react'
import { duracionTexto, precioTexto } from './fechas.js'

export default function SelectorServicio({ servicios, seleccionado, onElegir }) {
  if (servicios.length === 0) return <p className="nota">No hay servicios disponibles por ahora.</p>
  return (
    <div className="servicios-elegir">
      {servicios.map((s) => (
        <button
          key={s.id}
          className={`servicio-opcion ${seleccionado === s.id ? 'servicio-opcion-activa' : ''}`}
          onClick={() => onElegir(s.id)}
          aria-pressed={seleccionado === s.id}
        >
          <span className="servicio-opcion-texto">
            <strong>{s.nombre}</strong>
            {s.descripcion && <span className="nota bloque">{s.descripcion}</span>}
            <span className="servicio-opcion-meta">
              <span className="servicio-opcion-precio">{precioTexto(s.precio)}</span>
              <span><Clock size={13} /> {duracionTexto(s.duracion_min)}</span>
            </span>
          </span>
          {seleccionado === s.id && <span className="barbero-check"><Check size={16} /></span>}
        </button>
      ))}
    </div>
  )
}
