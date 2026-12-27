// Cliente pequeño para hablar con la API PHP
export async function api(ruta, opciones = {}) {
  const esArchivo = opciones.body instanceof FormData
  const resp = await fetch(`/api${ruta}`, {
    credentials: 'include',
    ...opciones,
    headers: esArchivo ? {} : { 'Content-Type': 'application/json' },
    body: opciones.body ? (esArchivo ? opciones.body : JSON.stringify(opciones.body)) : undefined,
  })
  const datos = await resp.json().catch(() => ({}))
  if (!resp.ok) throw new Error(datos.error || `Error ${resp.status}`)
  return datos
}
