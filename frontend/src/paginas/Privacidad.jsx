import { Link } from 'react-router-dom'
import { ChevronLeft, ShieldCheck } from 'lucide-react'
import { NEGOCIO } from '../config/negocio.js'

// Política de tratamiento de datos personales (Ley 1581 de 2012 y Decreto 1377 de 2013).
// Es un modelo: antes de publicar, completa los datos del negocio en config/negocio.js
// y, si puedes, pídele a un abogado que la revise.
export default function Privacidad() {
  return (
    <main className="pagina contenedor estrecho">
      <Link to="/" className="volver"><ChevronLeft size={18} /> Inicio</Link>
      <span className="sobretitulo">Legal</span>
      <h1 className="titulo-pagina">Política de tratamiento de datos</h1>
      <article className="tarjeta texto-legal">
        <p className="nota"><ShieldCheck size={16} /> Última actualización: diciembre de 2026</p>

        <h3>1. Responsable</h3>
        <p>
          <strong>{NEGOCIO.nombre}</strong>, identificado con NIT/C.C. {NEGOCIO.nit}, con domicilio en {NEGOCIO.direccion},
          correo {NEGOCIO.correo} y teléfono {NEGOCIO.telefono}, es responsable del tratamiento de los datos personales
          recogidos en este sitio, de acuerdo con la Ley 1581 de 2012 y el Decreto 1377 de 2013.
        </p>

        <h3>2. Datos que recogemos</h3>
        <ul>
          <li>Nombre, correo electrónico y teléfono (opcional) que escribes al crear tu cuenta.</li>
          <li>Las citas que reservas: fecha, hora, barbero, servicio y si asististe o cancelaste.</li>
          <li>Datos técnicos necesarios para mantener tu sesión iniciada (una cookie de sesión).</li>
        </ul>
        <p>No pedimos datos sensibles ni datos de pago.</p>

        <h3>3. Para qué los usamos</h3>
        <ul>
          <li>Crear y administrar tu cuenta y tus reservas.</li>
          <li>Enviarte por correo la confirmación, la cancelación y el recordatorio de tus citas.</li>
          <li>Que tu barbero pueda contactarte por teléfono o WhatsApp si hay un cambio en tu cita.</li>
          <li>Llevar estadísticas internas del negocio (por ejemplo, cuántas citas se atendieron).</li>
        </ul>
        <p>No vendemos ni compartimos tus datos con terceros para publicidad.</p>

        <h3>4. Tus derechos</h3>
        <p>Como titular de los datos puedes, en cualquier momento y sin costo:</p>
        <ul>
          <li>Conocer, actualizar y rectificar tus datos (puedes hacerlo tú mismo en <Link to="/cuenta">Mi cuenta</Link>).</li>
          <li>Pedir prueba de la autorización que nos diste.</li>
          <li>Saber qué uso le hemos dado a tus datos.</li>
          <li>Revocar la autorización o pedir que eliminemos tus datos, cuando no exista un deber legal de conservarlos.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).</li>
        </ul>

        <h3>5. Cómo ejercerlos</h3>
        <p>
          Escríbenos a <a href={`mailto:${NEGOCIO.correo}`}>{NEGOCIO.correo}</a> indicando tu nombre, el correo de tu
          cuenta y lo que solicitas. Responderemos consultas en máximo 10 días hábiles y reclamos en máximo 15 días hábiles.
        </p>

        <h3>6. Seguridad y conservación</h3>
        <p>
          Las contraseñas se guardan cifradas y el acceso a los datos está limitado al personal de la barbería según su
          función. Conservamos tus datos mientras tengas una cuenta activa o mientras sean necesarios para las finalidades
          descritas.
        </p>

        <h3>7. Vigencia</h3>
        <p>
          Esta política rige desde su publicación. Si la cambiamos de forma importante, te lo informaremos en este sitio.
        </p>
      </article>
    </main>
  )
}
