import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { listaHoras, fechaLarga, horaBonita, hoyISO } from '../agenda/fechas.js'
import { AvisoCitas } from './HorarioSemanal.jsx'

const HORAS = listaHoras(5, 24, 30) // 05:00, 05:30 … 24:00
const VACIO = { fecha: '', diaCompleto: true, hora_inicio: '12:00', hora_fin: '13:00', motivo: '' }

export default function Descansos() {
  const [lista, setLista] = useState(null)
  const [f, setF] = useState(VACIO)
  const [mensaje, setMensaje] = useState(null)

  const cargar = () => api('/barbero/bloqueos').then((d) => setLista(d.bloqueos)).catch((e) => setMensaje({ error: e.message }))
  useEffect(() => { cargar() }, [])

  async function crear(e) {
    e.preventDefault()
    setMensaje(null)
    const cuerpo = { fecha: f.fecha, motivo: f.motivo }
    if (!f.diaCompleto) Object.assign(cuerpo, { hora_inicio: f.hora_inicio, hora_fin: f.hora_fin })
    try {
      const r = await api('/barbero/bloqueos', { method: 'POST', body: cuerpo })
      setMensaje({ ok: 'Descanso guardado. Esas horas ya no se pueden reservar.', afectadas: r.citas_afectadas })
      setF(VACIO)
      cargar()
    } catch (err) {
      setMensaje({ error: err.message })
    }
  }

  async function borrar(id) {
    try {
      await api(`/barbero/bloqueos/${id}`, { method: 'DELETE' })
      cargar()
    } catch (err) {
      setMensaje({ error: err.message })
    }
  }

  return (
    <div className="rejilla rejilla-admin">
      <section>
        <h4>Próximos descansos</h4>
        {lista === null && <p className="nota">Cargando…</p>}
        {lista?.length === 0 && <p className="nota">No tienes descansos programados.</p>}
        <ul className="lista">
          {lista?.map((b) => (
            <li key={b.id}>
              <div>
                <strong>{fechaLarga(b.fecha)}</strong>
                <div className="nota">
                  {b.hora_inicio ? `${horaBonita(b.hora_inicio)} – ${horaBonita(b.hora_fin)}` : 'Todo el día'}
                  {b.motivo ? ` · ${b.motivo}` : ''}
                </div>
              </div>
              <button className="boton boton-secundario" onClick={() => borrar(b.id)}>Quitar</button>
            </li>
          ))}
        </ul>
      </section>

      <form onSubmit={crear} className="formulario-descanso">
        <h4>Agregar descanso o día libre</h4>
        <label className="campo">
          <span>Fecha</span>
          <input type="date" min={hoyISO()} value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} required />
        </label>
        <label className="interruptor">
          <input type="checkbox" checked={f.diaCompleto} onChange={(e) => setF({ ...f, diaCompleto: e.target.checked })} />
          Todo el día
        </label>
        {!f.diaCompleto && (
          <div className="bloque-horario">
            <select value={f.hora_inicio} onChange={(e) => setF({ ...f, hora_inicio: e.target.value })}>
              {HORAS.map((h) => <option key={h} value={h}>{horaBonita(h)}</option>)}
            </select>
            <span>a</span>
            <select value={f.hora_fin} onChange={(e) => setF({ ...f, hora_fin: e.target.value })}>
              {HORAS.map((h) => <option key={h} value={h}>{horaBonita(h)}</option>)}
            </select>
          </div>
        )}
        <label className="campo">
          <span>Motivo (opcional, solo lo ves tú)</span>
          <input value={f.motivo} maxLength={150} onChange={(e) => setF({ ...f, motivo: e.target.value })} placeholder="Almuerzo, cita médica, vacaciones…" />
        </label>
        <button className="boton boton-bloque">Guardar descanso</button>
        {mensaje?.error && <p className="error">{mensaje.error}</p>}
        {mensaje?.ok && <p className="exito">{mensaje.ok}</p>}
        <AvisoCitas citas={mensaje?.afectadas} texto="Ya tenías estas citas reservadas en ese descanso. Siguen activas: atiéndelas o cancélalas en Mis citas y avisa al cliente." />
      </form>
    </div>
  )
}
