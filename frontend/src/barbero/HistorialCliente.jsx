// Línea con lo que el barbero sabe del cliente: visitas, faltas o si es un cliente sin cuenta
export default function HistorialCliente({ cita }) {
  const partes = []
  if (cita.es_invitado) partes.push(<span key="i" className="etiqueta">Sin cuenta</span>)
  else if (cita.visitas_atendidas === 0) partes.push(<span key="v">⭐ Primera vez contigo</span>)
  else partes.push(<span key="v">Te ha visitado {cita.visitas_atendidas} {cita.visitas_atendidas === 1 ? 'vez' : 'veces'}</span>)
  if (cita.inasistencias > 0) {
    partes.push(
      <span key="f" className="etiqueta etiqueta-no_asistio">
        Faltó {cita.inasistencias} {cita.inasistencias === 1 ? 'vez' : 'veces'}
      </span>
    )
  }
  if (cita.creada_por === 'barbero') partes.push(<span key="b">Agendada por ti</span>)
  return <div className="nota historial-cliente">{partes}</div>
}
