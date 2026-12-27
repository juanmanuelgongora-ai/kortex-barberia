import { Check } from 'lucide-react'
import Avatar from '../componentes/Avatar.jsx'
import Vacio from '../componentes/Vacio.jsx'
import { Users } from 'lucide-react'

export default function SelectorBarbero({ barberos, seleccionado, onElegir }) {
  if (barberos.length === 0) {
    return <Vacio icono={Users} titulo="Todavía no hay barberos disponibles">Vuelve pronto.</Vacio>
  }
  return (
    <div className="barberos">
      {barberos.map((b) => (
        <button
          key={b.id}
          className={`barbero ${seleccionado === b.id ? 'barbero-activo' : ''}`}
          onClick={() => onElegir(b.id)}
          aria-pressed={seleccionado === b.id}
        >
          <Avatar nombre={b.nombre} foto={b.foto_url} tamano={56} />
          <span className="barbero-texto">
            <strong>{b.nombre}</strong>
            {b.especialidad && <span className="nota bloque">{b.especialidad}</span>}
          </span>
          {seleccionado === b.id && <span className="barbero-check"><Check size={16} /></span>}
        </button>
      ))}
    </div>
  )
}
