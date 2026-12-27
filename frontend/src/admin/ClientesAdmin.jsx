import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { api } from '../api.js'
import { fechaLarga, precioTexto } from '../agenda/fechas.js'
import Esqueleto from '../componentes/Esqueleto.jsx'
import ContactoCliente from '../barbero/ContactoCliente.jsx'

const ORDENES = [['visitas', 'Más visitas'], ['inasistencias', 'Más faltas'], ['recientes', 'Recién registrados']]

export default function ClientesAdmin() {
  const [q, setQ] = useState('')
  const [orden, setOrden] = useState('visitas')
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/admin/clientes?orden=${orden}&q=${encodeURIComponent(q.trim())}`).then(setDatos).catch((e) => setError(e.message))
    }, 250)
    return () => clearTimeout(t)
  }, [q, orden])

  if (error) return <p className="error">{error}</p>

  return (
    <div>
      <div className="titulo-con-accion">
        <div className="input-icono">
          <Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, correo o teléfono" />
        </div>
        <div className="segmentado">
          {ORDENES.map(([id, texto]) => (
            <button key={id} className={orden === id ? 'activo' : ''} onClick={() => setOrden(id)}>{texto}</button>
          ))}
        </div>
      </div>
      {datos?.max_inasistencias > 0 && (
        <p className="nota">Con {datos.max_inasistencias} faltas en los últimos 90 días un cliente ya no puede reservar en línea; el barbero todavía puede agendarlo.</p>
      )}

      {!datos ? <Esqueleto filas={5} alto={48} /> : datos.clientes.length === 0 ? <p className="nota">No hay clientes que coincidan.</p> : (
        <div className="tabla-scroll">
          <table className="tabla">
            <thead>
              <tr><th>Cliente</th><th>Visitas</th><th>Faltas</th><th>Canceladas</th><th>Total gastado</th><th>Última visita</th><th>Próxima cita</th></tr>
            </thead>
            <tbody>
              {datos.clientes.map((c, i) => (
                <tr key={c.id} className={c.activo ? '' : 'inactivo'}>
                  <td>
                    <strong>{c.nombre}</strong>
                    {orden === 'visitas' && i < 3 && c.visitas > 0 && <span className="etiqueta etiqueta-acento"> Frecuente</span>}
                    {c.bloqueado_reservas && <span className="etiqueta etiqueta-no_asistio"> No puede reservar en línea</span>}
                    <ContactoCliente cita={{ cliente_nombre: c.nombre, cliente_telefono: c.telefono, cliente_email: c.email }} mensaje={`Hola ${c.nombre.split(' ')[0]}, te escribimos de la barbería.`} />
                  </td>
                  <td>{c.visitas}</td>
                  <td>{c.inasistencias}</td>
                  <td>{c.canceladas}</td>
                  <td>{precioTexto(c.gastado)}</td>
                  <td>{c.ultima_visita ? fechaLarga(c.ultima_visita) : '—'}</td>
                  <td>{c.proxima_cita ? `${fechaLarga(c.proxima_cita.slice(0, 10))}, ${c.proxima_cita.slice(11, 16)}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
