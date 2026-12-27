import { horaBonita } from './fechas.js'

const ETIQUETA = { libre: 'Libre', ocupado: 'Ocupado', descanso: 'Descanso', no_disponible: 'No disponible', no_alcanza: 'No alcanza' }

export default function HorasDia({ horas, seleccionada, onElegir }) {
  if (horas.length === 0) return <p className="nota">Este día el barbero no atiende.</p>
  // Para el cliente solo cuenta dónde empieza una cita: los demás intervalos ocupados se ven igual
  const hayNoAlcanza = horas.some((h) => h.estado === 'no_alcanza')
  return (
    <div className="horas">
      {horas.map((h) => (
        <button
          key={h.hora}
          className={`hora hora-${h.estado} ${h.mia ? "hora-mia" : ""} ${seleccionada === h.hora ? "hora-seleccionada" : ""}`}
          disabled={h.estado !== 'libre'}
          onClick={() => onElegir(h.hora)}
          title={h.estado === 'no_alcanza' ? 'El servicio elegido no alcanza a terminar antes de la siguiente cita o del cierre' : undefined}
        >
          <strong>{horaBonita(h.hora)}</strong>
          <span>{h.mia ? 'Tu cita' : ETIQUETA[h.estado]}</span>
        </button>
      ))}
      {hayNoAlcanza && <p className="nota horas-nota">“No alcanza”: ese turno está libre, pero el servicio que elegiste dura más que el espacio disponible.</p>}
    </div>
  )
}
