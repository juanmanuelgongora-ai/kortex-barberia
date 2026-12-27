import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck, Clock, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import { api } from '../api.js'
import { useAuth, rutaInicio } from '../auth/AuthContext.jsx'
import { NEGOCIO, FOTOS_SERVICIOS, GALERIA } from '../config/negocio.js'
import { duracionTexto, precioTexto } from '../agenda/fechas.js'
import Foto from '../componentes/Foto.jsx'
import Avatar from '../componentes/Avatar.jsx'
import PiePagina from '../componentes/PiePagina.jsx'

const PASOS = [
  { icono: UserRound, titulo: 'Elige tu barbero', texto: 'Mira quién atiende y escoge a tu barbero de confianza.' },
  { icono: CalendarCheck, titulo: 'Escoge día y hora', texto: 'Ves su agenda del mes con los turnos libres en tiempo real.' },
  { icono: Sparkles, titulo: 'Llega y disfruta', texto: 'Te llega la confirmación al correo. Sin filas ni esperas.' },
]

export default function Inicio() {
  const { usuario } = useAuth()
  const [barberos, setBarberos] = useState([])
  const [servicios, setServicios] = useState([])
  useEffect(() => {
    api('/barberos').then((d) => setBarberos(d.barberos)).catch(() => {})
    api('/catalogo').then((d) => setServicios(d.servicios ?? [])).catch(() => {})
  }, [])

  const destinoReserva = usuario ? (usuario.rol === 'cliente' ? '/cliente/reservar' : rutaInicio(usuario)) : '/registro'

  return (
    <>
      <section className="hero">
        <Foto src="/img/hero.jpg" alt="" className="hero-fondo" />
        <div className="hero-velo" />
        <div className="hero-contenido contenedor">
          <span className="sobretitulo">Kortex · Barbería · Reservas en línea</span>
          <h1>{NEGOCIO.eslogan}</h1>
          <p className="hero-texto">
            Elige a tu barbero, mira su agenda del mes y reserva tu turno en menos de un minuto.
          </p>
          <div className="acciones">
            <Link to={destinoReserva} className="boton boton-grande">
              {usuario ? 'Ir a reservar' : 'Reservar mi turno'} <ArrowRight size={18} />
            </Link>
            {!usuario && <Link to="/login" className="boton boton-secundario boton-grande">Ya tengo cuenta</Link>}
          </div>
          <ul className="hero-datos">
            <li><Clock size={18} /> Elige tu servicio y tu hora</li>
            <li><ShieldCheck size={18} /> Cancela cuando quieras</li>
            <li><CalendarCheck size={18} /> Confirmación por correo</li>
          </ul>
        </div>
      </section>

      <section className="seccion contenedor">
        <span className="sobretitulo">Así de fácil</span>
        <h2 className="titulo-seccion">Reserva en 3 pasos</h2>
        <div className="pasos">
          {PASOS.map(({ icono: Icono, titulo, texto }, i) => (
            <div key={titulo} className="paso">
              <span className="paso-numero">{i + 1}</span>
              <span className="paso-icono"><Icono size={26} /></span>
              <h3>{titulo}</h3>
              <p className="nota">{texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="seccion seccion-oscura">
        <div className="contenedor">
          <span className="sobretitulo">Servicios</span>
          <h2 className="titulo-seccion">Lo que hacemos</h2>
          <div className="servicios">
            {servicios.map((s, i) => (
              <article key={s.id} className="servicio">
                <Foto src={FOTOS_SERVICIOS[i % FOTOS_SERVICIOS.length]} alt={s.nombre} className="servicio-foto" />
                <div className="servicio-texto">
                  <div className="servicio-titulo">
                    <h3>{s.nombre}</h3>
                    <span className="servicio-precio">{precioTexto(s.precio)}</span>
                  </div>
                  {s.descripcion && <p className="nota">{s.descripcion}</p>}
                  <p className="servicio-duracion"><Clock size={14} /> {duracionTexto(s.duracion_min)}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {barberos.length > 0 && (
        <section className="seccion contenedor">
          <span className="sobretitulo">El equipo</span>
          <h2 className="titulo-seccion">Nuestros barberos</h2>
          <div className="equipo">
            {barberos.map((b) => (
              <article key={b.id} className="miembro">
                <Avatar nombre={b.nombre} foto={b.foto_url} tamano={112} />
                <h3>{b.nombre}</h3>
                {b.especialidad && <p className="miembro-especialidad">{b.especialidad}</p>}
                {b.descripcion && <p className="nota">{b.descripcion}</p>}
                <Link to={destinoReserva} className="boton-enlace">Reservar con {b.nombre.split(' ')[0]} <ArrowRight size={15} /></Link>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="seccion contenedor">
        <span className="sobretitulo">Galería</span>
        <h2 className="titulo-seccion">Nuestro trabajo</h2>
        <div className="galeria">
          {GALERIA.map((src, i) => <Foto key={src} src={src} alt={`Trabajo ${i + 1}`} className="galeria-foto" />)}
        </div>
      </section>

      <section className="cta">
        <div className="contenedor cta-interior">
          <div>
            <h2>¿Listo para tu próximo corte?</h2>
            <p className="nota">Escoge tu hora y llega directo a la silla.</p>
          </div>
          <Link to={destinoReserva} className="boton boton-grande">Reservar ahora <ArrowRight size={18} /></Link>
        </div>
      </section>

      <PiePagina />
    </>
  )
}
