import { Link } from 'react-router-dom'
import { AtSign, Clock, MapPin, MessageCircle, Phone, Scissors } from 'lucide-react'
import { NEGOCIO } from '../config/negocio.js'

export default function PiePagina() {
  return (
    <footer className="pie">
      <div className="pie-interior">
        <div>
          <div className="marca"><Scissors size={20} /> {NEGOCIO.nombre}</div>
          <p className="nota">{NEGOCIO.eslogan}</p>
          <Link to="/registro" className="boton boton-chico">Reservar turno</Link>
        </div>
        <div>
          <h4>Visítanos</h4>
          <p><MapPin size={16} /> {NEGOCIO.direccion}</p>
          <p><Phone size={16} /> {NEGOCIO.telefono}</p>
          <p><MessageCircle size={16} /> <a href={`https://wa.me/${NEGOCIO.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a></p>
          <p><AtSign size={16} /> <a href={`https://instagram.com/${NEGOCIO.instagram}`} target="_blank" rel="noreferrer">@{NEGOCIO.instagram}</a></p>
        </div>
        <div>
          <h4><Clock size={16} /> Horario</h4>
          {NEGOCIO.horario.map(([dias, horas]) => (
            <p key={dias} className="pie-horario"><span>{dias}</span><span>{horas}</span></p>
          ))}
        </div>
      </div>
      <div className="pie-legal">
        © {new Date().getFullYear()} {NEGOCIO.nombre} · <Link to="/privacidad">Política de tratamiento de datos</Link>
      </div>
    </footer>
  )
}
