import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { CalendarDays, ChartColumn, Contact, KeyRound, Scissors, Users } from 'lucide-react'
import ResumenMes from '../admin/ResumenMes.jsx'
import AgendaGeneral from '../admin/AgendaGeneral.jsx'
import AdminBarberos from '../admin/AdminBarberos.jsx'
import ServiciosAdmin from '../admin/ServiciosAdmin.jsx'
import ClientesAdmin from '../admin/ClientesAdmin.jsx'

const PESTANAS = [
  { id: 'resumen', titulo: 'Resumen', icono: ChartColumn, Componente: ResumenMes },
  { id: 'agenda', titulo: 'Agenda del día', icono: CalendarDays, Componente: AgendaGeneral },
  { id: 'barberos', titulo: 'Barberos', icono: Users, Componente: AdminBarberos },
  { id: 'servicios', titulo: 'Servicios', icono: Scissors, Componente: ServiciosAdmin },
  { id: 'clientes', titulo: 'Clientes', icono: Contact, Componente: ClientesAdmin },
]

export default function PanelAdmin() {
  const { usuario } = useAuth()
  const [activa, setActiva] = useState('resumen')
  const { Componente } = PESTANAS.find((p) => p.id === activa)
  return (
    <main className="pagina contenedor contenedor-ancho">
      <span className="sobretitulo">Administración</span>
      <h1 className="titulo-pagina">Panel del negocio</h1>
      {usuario?.password_inicial && (
        <div className="aviso aviso-importante">
          <KeyRound size={18} />
          <span>
            Sigues usando la contraseña que viene con la instalación. Cualquiera que la conozca puede entrar como
            administrador: <Link to="/cuenta">cámbiala ahora</Link>.
          </span>
        </div>
      )}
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
