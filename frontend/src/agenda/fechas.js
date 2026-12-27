// Utilidades de fechas sin problemas de zona horaria (todo en hora local)
export const NOMBRES_MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export function hoyISO() {
  const d = new Date()
  return aISO(d.getFullYear(), d.getMonth() + 1, d.getDate())
}

export function aISO(anio, mes, dia) {
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

export function deISO(iso) {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d)
}

// "lunes 22 de diciembre"
export function fechaLarga(iso, mayuscula = true) {
  const texto = deISO(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
  return mayuscula ? texto.charAt(0).toUpperCase() + texto.slice(1) : texto
}

// "9:00 a. m." a partir de "09:00"
export function horaBonita(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })
}

// "9:00 a. m. – 10:30 a. m." a partir de "09:00" y la duración en minutos
export function rangoHora(hhmm, duracion = 60) {
  const [h, m] = hhmm.split(':').map(Number)
  const fin = h * 60 + m + duracion
  return `${horaBonita(hhmm)} – ${horaBonita(`${String(Math.floor(fin / 60)).padStart(2, '0')}:${String(fin % 60).padStart(2, '0')}`)}`
}

// "1 h 30 min"
export function duracionTexto(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ')
}

// "$ 25.000"
export function precioTexto(valor) {
  if (valor === null || valor === undefined) return ''
  return '$ ' + Number(valor).toLocaleString('es-CO')
}

// Horas "HH:MM" cada `paso` minutos entre dos horas (incluida la última)
export function listaHoras(desde = 5, hasta = 24, paso = 30) {
  const lista = []
  for (let t = desde * 60; t <= hasta * 60; t += paso) {
    lista.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`)
  }
  return lista
}
