import { useEffect, useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Avatar from '../componentes/Avatar.jsx'
import Campo from '../componentes/Campo.jsx'
import Esqueleto from '../componentes/Esqueleto.jsx'
import { useToast } from '../componentes/Toast.jsx'

// Lo que ven los clientes del barbero: foto, especialidad y presentación
export default function MiPerfil() {
  const { usuario } = useAuth()
  const toast = useToast()
  const [perfil, setPerfil] = useState(null)
  const [subiendo, setSubiendo] = useState(false)
  const input = useRef(null)

  useEffect(() => {
    api('/barbero/perfil').then((d) => setPerfil({ ...d.perfil, especialidad: d.perfil.especialidad ?? '', descripcion: d.perfil.descripcion ?? '' }))
      .catch((e) => toast(e.message, 'error'))
  }, [toast])

  async function subir(e) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    const datos = new FormData()
    datos.append('foto', archivo)
    setSubiendo(true)
    try {
      const r = await api('/barbero/foto', { method: 'POST', body: datos })
      setPerfil({ ...perfil, foto_url: r.foto_url })
      toast('Foto actualizada')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSubiendo(false)
    }
  }

  async function guardar(e) {
    e.preventDefault()
    try {
      await api('/barbero/perfil', { method: 'PUT', body: { especialidad: perfil.especialidad, descripcion: perfil.descripcion } })
      toast('Perfil guardado')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  if (!perfil) return <Esqueleto />

  return (
    <div className="rejilla rejilla-perfil">
      <div className="perfil-foto">
        <Avatar nombre={usuario.nombre} foto={perfil.foto_url} tamano={150} />
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={subir} />
        <button className="boton boton-secundario" onClick={() => input.current.click()} disabled={subiendo}>
          <ImagePlus size={16} /> {subiendo ? 'Subiendo…' : perfil.foto_url ? 'Cambiar foto' : 'Subir foto'}
        </button>
        <p className="nota centrado">JPG, PNG o WEBP de máximo 4 MB. Mejor una foto cuadrada donde se te vea la cara.</p>
      </div>
      <form onSubmit={guardar}>
        <p className="nota">Así te verán los clientes en la página de inicio y al reservar.</p>
        <Campo etiqueta="Especialidad" placeholder="Fades, barba, diseños…" maxLength={120}
               value={perfil.especialidad} onChange={(e) => setPerfil({ ...perfil, especialidad: e.target.value })} />
        <Campo etiqueta="Presentación" type="textarea" rows={4} maxLength={1000} placeholder="Cuéntales a tus clientes sobre ti"
               value={perfil.descripcion} onChange={(e) => setPerfil({ ...perfil, descripcion: e.target.value })} />
        <button className="boton">Guardar perfil</button>
      </form>
    </div>
  )
}
