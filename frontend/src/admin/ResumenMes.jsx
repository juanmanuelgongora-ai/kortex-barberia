import { useEffect, useState } from 'react'
import { BellRing, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../api.js'
import { NOMBRES_MES, deISO, fechaLarga, precioTexto } from '../agenda/fechas.js'
import Avatar from '../componentes/Avatar.jsx'
import Esqueleto from '../componentes/Esqueleto.jsx'
import { useToast } from '../componentes/Toast.jsx'

function Dato({ titulo, valor, detalle, destacado }) {
  return (
    <div className={`dato ${destacado ? 'dato-destacado' : ''}`}>
      <span className="dato-titulo">{titulo}</span>
      <strong className="dato-valor">{valor}</strong>
      {detalle && <span className="nota">{detalle}</span>}
    </div>
  )
}

// Barras de citas por día del mes (una sola serie: no necesita leyenda)
function GraficaDias({ dias }) {
  const max = Math.max(1, ...dias.map((d) => d.citas))
  return (
    <div className="grafica" role="img" aria-label="Citas por día del mes">
      <div className="grafica-barras">
        {dias.map((d) => (
          <div key={d.fecha} className="grafica-col" title={`${fechaLarga(d.fecha)}: ${d.citas} cita${d.citas === 1 ? '' : 's'}`}>
            <div className="grafica-barra" style={{ height: `${(d.citas / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="grafica-eje">
        {dias.map((d) => {
          const n = deISO(d.fecha).getDate()
          return <span key={d.fecha}>{n === 1 || n % 5 === 0 ? n : ''}</span>
        })}
      </div>
      <p className="nota">Máximo en un día: {max} cita{max === 1 ? '' : 's'}. Pasa el cursor por una barra para ver el detalle.</p>
    </div>
  )
}

export default function ResumenMes() {
  const hoy = new Date()
  const toast = useToast()
  const [vista, setVista] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 })
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    setDatos(null)
    api(`/admin/resumen?anio=${vista.anio}&mes=${vista.mes}`).then(setDatos).catch((e) => setError(e.message))
  }, [vista])

  function mover(delta) {
    const d = new Date(vista.anio, vista.mes - 1 + delta, 1)
    setVista({ anio: d.getFullYear(), mes: d.getMonth() + 1 })
  }

  async function recordatorios() {
    setEnviando(true)
    try {
      const r = await api('/admin/recordatorios', { method: 'POST' })
      toast(r.enviados > 0
        ? `Se enviaron ${r.enviados} recordatorio(s) para mañana`
        : 'No había recordatorios pendientes para mañana')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setEnviando(false)
    }
  }

  if (error) return <p className="error">{error}</p>
  const t = datos?.totales
  const efectivas = t ? t.completadas + t.no_asistio : 0

  return (
    <div className="resumen-mes">
      <div className="titulo-con-accion">
        <div className="navegar-mes">
          <button className="boton-icono" onClick={() => mover(-1)} aria-label="Mes anterior"><ChevronLeft size={20} /></button>
          <h3 className="sin-margen">{NOMBRES_MES[vista.mes - 1].replace(/^./, (c) => c.toUpperCase())} {vista.anio}</h3>
          <button className="boton-icono" onClick={() => mover(1)} aria-label="Mes siguiente"><ChevronRight size={20} /></button>
        </div>
        <button className="boton boton-secundario boton-chico" onClick={recordatorios} disabled={enviando}>
          <BellRing size={15} /> {enviando ? 'Enviando…' : 'Enviar recordatorios de mañana'}
        </button>
      </div>

      {!datos ? <Esqueleto filas={4} alto={60} /> : (
        <>
          <div className="datos">
            <Dato titulo="Ingresos (atendidas)" valor={precioTexto(t.ingresos)} detalle={`${precioTexto(t.por_cobrar)} en citas pendientes`} destacado />
            <Dato titulo="Citas" valor={t.total - t.canceladas} detalle={`${t.reservadas} pendientes`} />
            <Dato titulo="Atendidas" valor={t.completadas} />
            <Dato titulo="No asistieron" valor={t.no_asistio} detalle={efectivas ? `${Math.round((t.no_asistio / efectivas) * 100)}% de las citas pasadas` : null} />
            <Dato titulo="Canceladas" valor={t.canceladas} />
            <Dato titulo="Clientes nuevos" valor={datos.clientes_nuevos} />
          </div>

          <h4>Citas por día</h4>
          <GraficaDias dias={datos.por_dia} />

          <div className="rejilla rejilla-2">
            <div>
              <h4>Por barbero</h4>
              <div className="tabla-scroll">
                <table className="tabla">
                  <thead><tr><th>Barbero</th><th>Citas</th><th>Atendidas</th><th>No asistió</th><th>Ingresos</th></tr></thead>
                  <tbody>
                    {datos.por_barbero.map((b) => (
                      <tr key={b.id} className={b.activo ? '' : 'inactivo'}>
                        <td><span className="celda-persona"><Avatar nombre={b.nombre} foto={b.foto_url} tamano={28} /> {b.nombre}</span></td>
                        <td>{b.total - b.canceladas}</td>
                        <td>{b.completadas}</td>
                        <td>{b.no_asistio}</td>
                        <td>{precioTexto(b.ingresos)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h4>Servicios más pedidos</h4>
              {datos.por_servicio.length === 0 ? <p className="nota">Sin citas este mes.</p> : (
                <div className="tabla-scroll">
                <table className="tabla">
                  <thead><tr><th>Servicio</th><th>Citas</th><th>Ingresos</th></tr></thead>
                  <tbody>
                    {datos.por_servicio.map((s) => (
                      <tr key={s.nombre}><td>{s.nombre}</td><td>{s.citas}</td><td>{precioTexto(s.ingresos)}</td></tr>
                    ))}
                  </tbody>
                </table>
                </div>
              )}
            </div>
          </div>
          <p className="nota">Los ingresos suman el precio de las citas marcadas como atendidas.</p>
        </>
      )}
    </div>
  )
}
