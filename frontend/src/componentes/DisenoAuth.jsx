import { Scissors } from 'lucide-react'
import Foto from './Foto.jsx'
import { NEGOCIO } from '../config/negocio.js'

// Pantalla partida: imagen a la izquierda y formulario a la derecha
export default function DisenoAuth({ titulo, subtitulo, children }) {
  return (
    <main className="auth">
      <aside className="auth-imagen">
        <Foto src="/img/auth.jpg" alt="" className="auth-foto" />
        <div className="auth-velo" />
        <div className="auth-cita">
          <Scissors size={28} />
          <p>“{NEGOCIO.eslogan}”</p>
          <span>{NEGOCIO.nombre}</span>
        </div>
      </aside>
      <section className="auth-formulario">
        <div className="auth-caja">
          <h1 className="auth-titulo">{titulo}</h1>
          {subtitulo && <p className="nota">{subtitulo}</p>}
          {children}
        </div>
      </section>
    </main>
  )
}
