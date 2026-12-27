import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, LogOut, Menu, Scissors, UserRound, X } from 'lucide-react'
import { useAuth, rutaInicio } from '../auth/AuthContext.jsx'
import { NEGOCIO } from '../config/negocio.js'

const NOMBRE_ROL = { admin: 'Administrador', barbero: 'Barbero', cliente: 'Cliente' }

export default function BarraNavegacion() {
  const { usuario, logout } = useAuth()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [abierto, setAbierto] = useState(false)
  const [conFondo, setConFondo] = useState(false)

  useEffect(() => setAbierto(false), [ubicacion.pathname])
  useEffect(() => {
    const alDesplazar = () => setConFondo(window.scrollY > 10)
    alDesplazar()
    window.addEventListener('scroll', alDesplazar, { passive: true })
    return () => window.removeEventListener('scroll', alDesplazar)
  }, [])

  async function salir() {
    await logout()
    navegar('/')
  }

  const enPortada = ubicacion.pathname === '/'

  return (
    <header className={`barra ${enPortada && !conFondo && !abierto ? 'barra-transparente' : ''}`}>
      <div className="barra-interior">
        <Link to="/" className="marca"><Scissors size={22} /> {NEGOCIO.nombre}</Link>
        <button className="barra-menu" onClick={() => setAbierto(!abierto)} aria-label="Menú" aria-expanded={abierto}>
          {abierto ? <X /> : <Menu />}
        </button>
        <nav className={abierto ? 'abierto' : ''}>
          {usuario ? (
            <>
              <NavLink to={rutaInicio(usuario)} end><CalendarDays size={18} /> Mi menú</NavLink>
              <NavLink to="/cuenta"><UserRound size={18} /> Mi cuenta</NavLink>
              <span className="etiqueta etiqueta-rol">{usuario.nombre.split(' ')[0]} · {NOMBRE_ROL[usuario.rol]}</span>
              <button className="boton boton-secundario boton-chico" onClick={salir}><LogOut size={16} /> Salir</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Iniciar sesión</NavLink>
              <Link to="/registro" className="boton boton-chico">Reservar turno</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
