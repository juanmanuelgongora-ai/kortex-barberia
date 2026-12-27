import { Check } from 'lucide-react'

// Indicador de progreso de la reserva
export default function Pasos({ actual, pasos }) {
  return (
    <ol className="stepper">
      {pasos.map((p, i) => {
        const estado = i < actual ? 'hecho' : i === actual ? 'actual' : 'pendiente'
        return (
          <li key={p} className={`stepper-paso stepper-${estado}`}>
            <span className="stepper-circulo">{estado === 'hecho' ? <Check size={14} /> : i + 1}</span>
            <span className="stepper-texto">{p}</span>
          </li>
        )
      })}
    </ol>
  )
}
