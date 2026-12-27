// Mensaje amable cuando una lista está vacía
export default function Vacio({ icono: Icono, titulo, children }) {
  return (
    <div className="vacio">
      {Icono && <span className="vacio-icono"><Icono size={26} /></span>}
      <strong>{titulo}</strong>
      {children && <div className="nota">{children}</div>}
    </div>
  )
}
