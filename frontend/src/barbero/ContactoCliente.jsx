import { MessageCircle, Phone, Mail } from 'lucide-react'
import { CODIGO_PAIS } from '../config/negocio.js'

// Número listo para wa.me: solo dígitos y con código de país
export function numeroWhatsApp(telefono) {
  let n = (telefono || '').replace(/\D/g, '')
  if (n.length === 10 && n.startsWith('3')) n = CODIGO_PAIS + n // celular colombiano sin indicativo
  return n.length >= 10 ? n : null
}

export default function ContactoCliente({ cita, mensaje }) {
  const tel = cita.cliente_telefono
  const wa = numeroWhatsApp(tel)
  const texto = mensaje ?? `Hola ${cita.cliente_nombre?.split(' ')[0] ?? ''}, te escribimos de la barbería por tu cita.`
  return (
    <div className="contacto">
      {tel ? (
        <>
          <a className="contacto-enlace" href={`tel:${tel.replace(/[^0-9+]/g, '')}`}><Phone size={14} /> {tel}</a>
          {wa && (
            <a
              className="contacto-enlace contacto-whatsapp" target="_blank" rel="noopener noreferrer"
              href={`https://wa.me/${wa}?text=${encodeURIComponent(texto)}`}
            >
              <MessageCircle size={14} /> WhatsApp
            </a>
          )}
        </>
      ) : <span className="nota">Sin teléfono</span>}
      {cita.cliente_email && (
        <a className="contacto-enlace" href={`mailto:${cita.cliente_email}`}><Mail size={14} /> {cita.cliente_email}</a>
      )}
    </div>
  )
}
