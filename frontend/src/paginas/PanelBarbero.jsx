import { useState } from 'react'
import { CalendarDays, Coffee, Clock, ListChecks, UserRound } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import CalendarioBarbero from '../barbero/CalendarioBarbero.jsx'
import CitasBarbero from '../barbero/CitasBarbero.jsx'
import HorarioSemanal from '../barbero/HorarioSemanal.jsx'
import Descansos from '../barbero/Descansos.jsx'
import MiPerfil from '../barbero/MiPerfil.jsx'

const PESTANAS = [
  { id: 'calendario', titulo: 'Calendario', icono: CalendarDays, Componente: CalendarioBarbero },
  { id: 'citas', titulo: 'Próximas citas', icono: ListChecks, Componente: CitasBarbero },
  { id: 'horario', titulo: 'Horario', icono: Clock, Componente: HorarioSemanal },
  { id: 'descansos', titulo: 'Descansos', icono: Coffee, Componente: Descansos },
  { id: 'perfil', titulo: 'Mi perfil', icono: UserRound, Componente: MiPerfil },
]

export default function PanelBarbero() {
  const { usuario } = useAuth()
  const [activa, setActiva] = useState('calendario')
  const { Componente } = PESTANAS.find((p) => p.id === activa)

  return (
    <main className="pagina contenedor contenedor-ancho">
      <span className="sobretitulo">Panel del barbero</span>
      <h1 className="titulo-pagina">Hola, {usuario.nombre.split(' ')[0]}</h1>
      <div className="pestanas" role="tablist">
        {PESTANAS.map(({ id, titulo, icono: Icono }) => (
          <button
            key={id} role="tab" aria-selected={activa === id}
            className={`pestana ${activa === id ? 'pestana-activa' : ''}`}
            onClick={() => setActiva(id)}
          >
            <Icono size={17} /> <span>{titulo}</span>
          </button>
        ))}
      </div>
      <section className="tarjeta tarjeta-pestana">
        <Componente />
      </section>
    </main>
  )
}
