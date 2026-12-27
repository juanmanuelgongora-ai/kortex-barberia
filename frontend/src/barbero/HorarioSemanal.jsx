import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { listaHoras, fechaLarga, horaBonita } from '../agenda/fechas.js'

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const HORAS = listaHoras(5, 24, 30) // 05:00, 05:30 … 24:00

export default function HorarioSemanal() {
  // semana[0..6] = lista de bloques {hora_inicio, hora_fin}
  const [semana, setSemana] = useState(null)
  const [mensaje, setMensaje] = useState(null)
  const [guardando, setGuardando] = useState(false)

  function desdeApi(bloques) {
    const s = Array.from({ length: 7 }, () => [])
    for (const b of bloques) s[b.dia_semana - 1].push({ hora_inicio: b.hora_inicio, hora_fin: b.hora_fin })
    setSemana(s)
  }

  useEffect(() => {
    api('/barbero/horario').then((d) => desdeApi(d.bloques)).catch((e) => setMensaje({ error: e.message }))
  }, [])

  function cambiar(dia, i, campo, valor) {
    const s = semana.map((l) => l.map((b) => ({ ...b })))
    s[dia][i][campo] = valor
    setSemana(s)
    setMensaje(null)
  }

  function agregar(dia) {
    const s = semana.map((l) => [...l])
    const ultimo = s[dia].at(-1)
    const ini = ultimo ? Math.min(Number(ultimo.hora_fin.slice(0, 2)) + 1, 22) : 9
    s[dia].push({ hora_inicio: `${String(ini).padStart(2, '0')}:00`, hora_fin: `${String(Math.min(ini + 3, 23)).padStart(2, '0')}:00` })
    setSemana(s)
    setMensaje(null)
  }

  function quitar(dia, i) {
    const s = semana.map((l) => [...l])
    s[dia].splice(i, 1)
    setSemana(s)
    setMensaje(null)
  }

  function copiarLunes() {
    setSemana(semana.map((l, d) => (d === 0 || d === 6 ? l : semana[0].map((b) => ({ ...b })))))
    setMensaje(null)
  }

  async function guardar() {
    setGuardando(true)
    setMensaje(null)
    try {
      const bloques = semana.flatMap((l, d) => l.map((b) => ({ dia_semana: d + 1, ...b })))
      const r = await api('/barbero/horario', { method: 'PUT', body: { bloques } })
      desdeApi(r.bloques)
      setMensaje({ ok: 'Horario guardado. Los clientes ya ven tu nueva disponibilidad.', afectadas: r.citas_afectadas })
    } catch (e) {
      setMensaje({ error: e.message })
    } finally {
      setGuardando(false)
    }
  }

  if (!semana) return <p className="nota">Cargando horario…</p>

  return (
    <div>
      <p className="nota">
        Define en qué horas atiendes cada día. Los clientes pueden reservar cada 30 minutos y cada cita dura lo que dura el servicio que eligen.
        Usa varios bloques para dejar un espacio de almuerzo.
      </p>
      <div className="semana">
        {DIAS.map((nombre, d) => (
          <div key={nombre} className="semana-dia">
            <div className="semana-nombre">{nombre}</div>
            <div className="semana-bloques">
              {semana[d].length === 0 && <span className="etiqueta">No atiende</span>}
              {semana[d].map((b, i) => (
                <div key={i} className="bloque-horario">
                  <select value={b.hora_inicio} onChange={(e) => cambiar(d, i, 'hora_inicio', e.target.value)}>
                    {HORAS.map((h) => <option key={h} value={h}>{horaBonita(h)}</option>)}
                  </select>
                  <span>a</span>
                  <select value={b.hora_fin} onChange={(e) => cambiar(d, i, 'hora_fin', e.target.value)}>
                    {HORAS.map((h) => <option key={h} value={h}>{horaBonita(h)}</option>)}
                  </select>
                  <button className="boton-icono" onClick={() => quitar(d, i)} aria-label="Quitar bloque">✕</button>
                </div>
              ))}
              <button className="boton-enlace" onClick={() => agregar(d)}>+ Agregar bloque</button>
            </div>
          </div>
        ))}
      </div>
      <div className="acciones">
        <button className="boton" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar horario'}</button>
        <button className="boton boton-secundario" onClick={copiarLunes}>Copiar lunes a martes–sábado</button>
      </div>
      {mensaje?.error && <p className="error">{mensaje.error}</p>}
      {mensaje?.ok && <p className="exito">{mensaje.ok}</p>}
      <AvisoCitas citas={mensaje?.afectadas} texto="Estas citas ya reservadas quedaron fuera de tu nuevo horario. Siguen activas: atiéndelas o cancélalas en Mis citas y avisa al cliente." />
    </div>
  )
}

export function AvisoCitas({ citas, texto }) {
  if (!citas || citas.length === 0) return null
  return (
    <div className="aviso">
      <p>{texto}</p>
      <ul>
        {citas.map((c) => (
          <li key={c.id}>
            {fechaLarga(c.fecha)}, {horaBonita(c.hora)}: {c.cliente_nombre}
            {c.cliente_telefono ? ` · ${c.cliente_telefono}` : ''}
          </li>
        ))}
      </ul>
    </div>
  )
}
