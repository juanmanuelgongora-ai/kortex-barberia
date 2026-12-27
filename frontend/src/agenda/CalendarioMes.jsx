import { DIAS_CORTOS, NOMBRES_MES, hoyISO } from './fechas.js'

const TEXTO_ESTADO = {
  disponible: (d) => `${d.libres} libre${d.libres === 1 ? '' : 's'}`,
  lleno: () => 'Lleno',
  descanso: () => 'Descanso',
  no_trabaja: () => 'No atiende',
  no_disponible: () => '',
}

// Calendario mensual. dias = [{fecha, estado, libres}] que devuelve la API.
export default function CalendarioMes({ anio, mes, dias, seleccionada, onElegir, onCambiarMes, puedeAtras, puedeAdelante }) {
  // Lunes = 0 … domingo = 6
  const desfase = (new Date(anio, mes - 1, 1).getDay() + 6) % 7
  const hoy = hoyISO()

  return (
    <div className="calendario">
      <div className="calendario-cabecera">
        <button className="boton boton-secundario" onClick={() => onCambiarMes(-1)} disabled={!puedeAtras} aria-label="Mes anterior">‹</button>
        <h3>{NOMBRES_MES[mes - 1]} {anio}</h3>
        <button className="boton boton-secundario" onClick={() => onCambiarMes(1)} disabled={!puedeAdelante} aria-label="Mes siguiente">›</button>
      </div>
      <div className="calendario-rejilla">
        {DIAS_CORTOS.map((d) => <div key={d} className="calendario-dia-semana">{d}</div>)}
        {Array.from({ length: desfase }, (_, i) => <div key={`v${i}`} />)}
        {dias.map((d) => {
          const numero = Number(d.fecha.slice(8))
          const elegible = d.estado === 'disponible'
          return (
            <button
              key={d.fecha}
              className={[
                'dia', `dia-${d.estado}`,
                d.fecha === seleccionada ? 'dia-seleccionado' : '',
                d.fecha === hoy ? 'dia-hoy' : '',
              ].join(' ')}
              disabled={!elegible}
              onClick={() => onElegir(d.fecha)}
              title={TEXTO_ESTADO[d.estado]?.(d)}
            >
              <span className="dia-numero">{numero}</span>
              <span className="dia-estado">{TEXTO_ESTADO[d.estado]?.(d)}</span>
            </button>
          )
        })}
      </div>
      <div className="leyenda">
        <span><i className="punto punto-disponible" /> Con turnos libres</span>
        <span><i className="punto punto-lleno" /> Lleno</span>
        <span><i className="punto punto-descanso" /> Descanso / no atiende</span>
      </div>
    </div>
  )
}
