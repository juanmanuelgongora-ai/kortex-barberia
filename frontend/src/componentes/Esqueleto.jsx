// Bloques grises animados mientras carga algo
export default function Esqueleto({ filas = 3, alto = 18 }) {
  return (
    <div className="esqueleto" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: filas }, (_, i) => (
        <span key={i} style={{ height: alto, width: `${90 - i * 12}%` }} />
      ))}
    </div>
  )
}
