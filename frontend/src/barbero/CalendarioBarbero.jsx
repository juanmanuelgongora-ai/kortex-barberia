import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { DIAS_CORTOS, NOMBRES_MES, hoyISO, horaBonita } from '../agenda/fechas.js'
import DetalleDia from './DetalleDia.jsx'

const MAX_CHIPS = 3

export default function CalendarioBarbero() {
  const hoy = new Date()
  const [vista, setVista] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 })
  const [datos, setDatos] = useState(null)
  const [fecha, setFecha] = useState(hoyISO())
  const [error, setError] = useState('')

  const cargar = useCallback(() => {
    api(`/barbero/calendario?anio=${vista.anio}&mes=${vista.mes}`).then(setDatos).catch((e) => setError(e.message))
  }, [vista])
  useEffect(() => { setDatos(null); cargar() }, [cargar])

  function cambiarMes(delta) {
    const d = new Date(vista.anio, vista.mes - 1 + delta, 1)
    setVista({ anio: d.getFullYear(), mes: d.getMonth() + 1 })
  }

  function irAHoy() {
    setVista({ anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 })
    setFecha(hoyISO())
  }

  const desfase = (new Date(vista.anio, vista.mes - 1, 1).getDay() + 6) % 7
  const hoyIso = hoyISO()
  const totalMes = datos?.dias.reduce((n, d) => n + d.citas.length, 0) ?? 0
  const fechaEnMes = fecha?.startsWith(`${vista.anio}-${String(vista.mes).padStart(2, '0')}`)

  return (
    <div className="rejilla rejilla-calendario-barbero">
      <div>
        <div className="calendario-cabecera">
          <button className="boton boton-secundario" onClick={() => cambiarMes(-1)} aria-label="Mes anterior">‹</button>
          <div className="centro">
            <h3>{NOMBRES_MES[vista.mes - 1]} {vista.anio}</h3>
            <span className="nota">{totalMes} cita{totalMes === 1 ? '' : 's'} este mes · <button className="boton-enlace" onClick={irAHoy}>Hoy</button></span>
          </div>
          <button className="boton boton-secundario" onClick={() => cambiarMes(1)} aria-label="Mes siguiente">›</button>
        </div>
        {error && <p className="error">{error}</p>}
        {!datos ? <p className="nota">Cargando…</p> : (
          <div className="calendario-rejilla cal-barbero">
            {DIAS_CORTOS.map((d) => <div key={d} className="calendario-dia-semana">{d}</div>)}
            {Array.from({ length: desfase }, (_, i) => <div key={`v${i}`} />)}
            {datos.dias.map((d) => {
              const pasado = d.fecha < hoyIso
              return (
                <button
                  key={d.fecha}
                  onClick={() => setFecha(d.fecha)}
                  className={[
                    'celda', d.citas.length ? 'celda-con-citas' : '',
                    ['descanso', 'no_trabaja'].includes(d.estado) ? 'celda-libre-barbero' : '',
                    pasado ? 'celda-pasada' : '',
                    d.fecha === hoyIso ? 'dia-hoy' : '',
                    d.fecha === fecha ? 'celda-seleccionada' : '',
                  ].join(' ')}
                >
                  <span className="celda-cabecera">
                    <span className="dia-numero">{Number(d.fecha.slice(8))}</span>
                    {d.citas.length > 0 && <span className="contador">{d.citas.length}</span>}
                  </span>
                  {d.estado === 'descanso' && <span className="celda-nota">Descanso</span>}
                  {d.estado === 'no_trabaja' && d.citas.length === 0 && <span className="celda-nota">No atiendes</span>}
                  {d.citas.slice(0, MAX_CHIPS).map((c) => (
                    <span key={c.id} className={`chip chip-${c.estado}`}>
                      {horaBonita(c.hora).replace(':00', '').replace(/\s?([ap])\.\s?m\./, '$1')} {c.cliente_nombre.split(' ')[0]}
                    </span>
                  ))}
                  {d.citas.length > MAX_CHIPS && <span className="celda-nota">+{d.citas.length - MAX_CHIPS} más</span>}
                </button>
              )
            })}
          </div>
        )}
      </div>
      <aside className="panel-dia">
        {fecha && fechaEnMes ? (
          <DetalleDia fecha={fecha} onCambio={cargar} />
        ) : (
          <p className="nota">Toca un día del calendario para ver sus citas.</p>
        )}
      </aside>
    </div>
  )
}
