import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, ChevronLeft, Clock, Scissors, UserRound } from 'lucide-react'
import { api } from '../api.js'
import SelectorBarbero from '../agenda/SelectorBarbero.jsx'
import SelectorServicio from '../agenda/SelectorServicio.jsx'
import CalendarioMes from '../agenda/CalendarioMes.jsx'
import HorasDia from '../agenda/HorasDia.jsx'
import Pasos from '../agenda/Pasos.jsx'
import Avatar from '../componentes/Avatar.jsx'
import Esqueleto from '../componentes/Esqueleto.jsx'
import { useToast } from '../componentes/Toast.jsx'
import { duracionTexto, fechaLarga, precioTexto, rangoHora } from '../agenda/fechas.js'

export default function Reservar() {
  const hoy = new Date()
  const toast = useToast()
  const [barberos, setBarberos] = useState(null)
  const [barberoId, setBarberoId] = useState(null)
  const [servicios, setServicios] = useState(null)
  const [servicioId, setServicioId] = useState(null)
  const [vista, setVista] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 })
  const [mes, setMes] = useState(null)
  const [fecha, setFecha] = useState(null)
  const [horas, setHoras] = useState(null)
  const [hora, setHora] = useState(null)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [reservada, setReservada] = useState(null)
  const refServicio = useRef(null)
  const refDia = useRef(null)
  const refHora = useRef(null)

  useEffect(() => {
    api('/barberos').then((d) => {
      setBarberos(d.barberos)
      if (d.barberos.length === 1) setBarberoId(d.barberos[0].id) // si solo hay uno, se elige solo
    }).catch((e) => setError(e.message))
    api('/catalogo').then((d) => setServicios(d.servicios ?? [])).catch((e) => setError(e.message))
  }, [])

  const cargarMes = useCallback(() => {
    if (!barberoId || !servicioId) return
    setMes(null)
    api(`/barberos/${barberoId}/mes?anio=${vista.anio}&mes=${vista.mes}&servicio_id=${servicioId}`).then(setMes).catch((e) => setError(e.message))
  }, [barberoId, servicioId, vista])

  const cargarDia = useCallback(() => {
    if (!barberoId || !servicioId || !fecha) return
    setHoras(null)
    api(`/barberos/${barberoId}/dia?fecha=${fecha}&servicio_id=${servicioId}`).then((d) => setHoras(d.horas)).catch((e) => setError(e.message))
  }, [barberoId, servicioId, fecha])

  useEffect(cargarMes, [cargarMes])
  useEffect(cargarDia, [cargarDia])

  // En el celular, baja solo hasta el siguiente paso
  const bajarA = (ref) => setTimeout(() => {
    if (window.innerWidth < 860) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 80)

  function elegirBarbero(id) {
    setBarberoId(id); setFecha(null); setHoras(null); setHora(null); setError('')
    bajarA(servicioId ? refDia : refServicio)
  }
  function elegirServicio(id) {
    setServicioId(id); setHora(null); setError('') // se mantiene el día: las horas se recalculan con la nueva duración
    bajarA(fecha ? refHora : refDia)
  }
  function elegirFecha(f) {
    setFecha(f); setHora(null); setError('')
    bajarA(refHora)
  }
  function cambiarMes(delta) {
    const d = new Date(vista.anio, vista.mes - 1 + delta, 1)
    setVista({ anio: d.getFullYear(), mes: d.getMonth() + 1 })
    setFecha(null); setHoras(null); setHora(null)
  }

  async function confirmar() {
    setEnviando(true)
    setError('')
    try {
      const d = await api('/citas', { method: 'POST', body: { barbero_id: barberoId, servicio_id: servicioId, fecha, hora } })
      setReservada(d.cita)
      toast('¡Cita reservada! Te enviamos la confirmación al correo.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setError(e.message)
      toast(e.message, 'error')
      cargarDia(); cargarMes()
    } finally {
      setEnviando(false)
    }
  }

  function otraReserva() {
    setReservada(null); setHora(null); setFecha(null)
    cargarMes()
  }

  const barbero = barberos?.find((b) => b.id === barberoId)
  const esMesActual = vista.anio === hoy.getFullYear() && vista.mes === hoy.getMonth() + 1
  const ultimoDelMes = mes?.dias.at(-1)?.fecha
  const puedeAdelante = mes?.fecha_limite && ultimoDelMes ? ultimoDelMes < mes.fecha_limite : false
  const servicio = servicios?.find((s) => s.id === servicioId)
  const pasoActual = !barberoId ? 0 : !servicioId ? 1 : !fecha ? 2 : !hora ? 3 : 4
  const textoServicio = servicio ? `${servicio.nombre} · ${precioTexto(servicio.precio)}` : ''

  if (reservada) {
    return (
      <main className="pagina contenedor estrecho">
        <section className="tarjeta exito-reserva">
          <span className="exito-icono"><CalendarCheck size={34} /></span>
          <h1 className="titulo-pagina">¡Tu cita está lista!</h1>
          <div className="resumen">
            <Avatar nombre={barbero?.nombre} foto={barbero?.foto_url} tamano={52} />
            <div>
              <strong>{barbero?.nombre}</strong>
              <div>{fechaLarga(reservada.fecha)}</div>
              <div className="nota">{rangoHora(reservada.hora, reservada.duracion_min)}</div>
              <div className="nota">{reservada.servicio_nombre} · {precioTexto(reservada.precio)}</div>
            </div>
          </div>
          <p className="nota">Te enviamos la confirmación al correo. Si no puedes asistir, cancélala desde tu menú.</p>
          <div className="acciones acciones-centradas">
            <Link to="/cliente" className="boton">Ver mis citas</Link>
            <button className="boton boton-secundario" onClick={otraReserva}>Reservar otra</button>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="pagina contenedor">
      <Link to="/cliente" className="volver"><ChevronLeft size={18} /> Mi menú</Link>
      <h1 className="titulo-pagina">Reserva tu turno</h1>
      <Pasos actual={pasoActual} pasos={['Barbero', 'Servicio', 'Día', 'Hora', 'Confirmar']} />

      <section className="tarjeta">
        <h3 className="titulo-tarjeta"><UserRound size={18} /> ¿Con quién te quieres cortar?</h3>
        {barberos === null ? <Esqueleto filas={2} alto={56} /> : (
          <SelectorBarbero barberos={barberos} seleccionado={barberoId} onElegir={elegirBarbero} />
        )}
      </section>

      {barberoId && (
        <section className="tarjeta" ref={refServicio}>
          <h3 className="titulo-tarjeta"><Scissors size={18} /> ¿Qué te vas a hacer?</h3>
          {servicios === null ? <Esqueleto filas={2} alto={56} /> : (
            <SelectorServicio servicios={servicios} seleccionado={servicioId} onElegir={elegirServicio} />
          )}
        </section>
      )}

      {barberoId && servicioId && (
        <div className="rejilla rejilla-agenda">
          <section className="tarjeta" ref={refDia}>
            <h3 className="titulo-tarjeta"><CalendarCheck size={18} /> Elige el día</h3>
            {mes ? (
              <CalendarioMes
                anio={mes.anio} mes={mes.mes} dias={mes.dias}
                seleccionada={fecha} onElegir={elegirFecha} onCambiarMes={cambiarMes}
                puedeAtras={!esMesActual} puedeAdelante={puedeAdelante}
              />
            ) : <Esqueleto filas={6} alto={40} />}
          </section>

          <section className="tarjeta" ref={refHora}>
            <h3 className="titulo-tarjeta"><Clock size={18} /> Elige la hora</h3>
            {!fecha && <p className="nota">Toca un día en verde para ver las horas libres de {barbero?.nombre}.</p>}
            {fecha && (
              <>
                <p className="fecha-elegida">{fechaLarga(fecha)}</p>
                {horas ? <HorasDia horas={horas} seleccionada={hora} onElegir={setHora} /> : <Esqueleto filas={3} alto={44} />}
              </>
            )}
            {hora && (
              <div className="confirmacion">
                <div className="resumen">
                  <Avatar nombre={barbero?.nombre} foto={barbero?.foto_url} tamano={44} />
                  <div>
                    <strong>{barbero?.nombre}</strong>
                    <div className="nota">{fechaLarga(fecha)} · {rangoHora(hora, servicio?.duracion_min)}</div>
                    <div className="nota">{textoServicio} · {duracionTexto(servicio?.duracion_min ?? 60)}</div>
                  </div>
                </div>
                <button className="boton boton-bloque boton-grande" onClick={confirmar} disabled={enviando}>
                  {enviando ? 'Reservando…' : 'Confirmar reserva'}
                </button>
              </div>
            )}
            {error && <p className="error">{error}</p>}
          </section>
        </div>
      )}

      {hora && (
        <div className="barra-confirmar">
          <span>{fechaLarga(fecha)} · {rangoHora(hora, servicio?.duracion_min)}<br /><small>{textoServicio}</small></span>
          <button className="boton" onClick={confirmar} disabled={enviando}>{enviando ? 'Reservando…' : 'Confirmar'}</button>
        </div>
      )}
    </main>
  )
}
