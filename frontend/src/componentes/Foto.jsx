import { useState } from 'react'
import { Scissors } from 'lucide-react'

// Imagen con respaldo: si el archivo no existe o no carga, muestra un fondo decorativo
export default function Foto({ src, alt = '', className = '', ...props }) {
  const [fallo, setFallo] = useState(!src)
  if (fallo) {
    return (
      <div className={`foto foto-respaldo ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <Scissors aria-hidden="true" />
      </div>
    )
  }
  return <img src={src} alt={alt} className={`foto ${className}`} loading="lazy" onError={() => setFallo(true)} {...props} />
}
