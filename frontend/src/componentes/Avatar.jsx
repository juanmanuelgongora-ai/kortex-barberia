import { useState } from 'react'

// Foto de perfil del barbero, o sus iniciales si no tiene
export default function Avatar({ nombre = '', foto, tamano = 48, className = '' }) {
  const [fallo, setFallo] = useState(false)
  const iniciales = nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
  const estilo = { width: tamano, height: tamano, fontSize: tamano * 0.38 }
  if (foto && !fallo) {
    return <img src={foto} alt={nombre} className={`avatar ${className}`} style={estilo} onError={() => setFallo(true)} />
  }
  return <span className={`avatar ${className}`} style={estilo} aria-hidden="true">{iniciales || '?'}</span>
}
