// Campo de formulario con su etiqueta
export default function Campo({ etiqueta, ...props }) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      {props.type === 'textarea' ? <textarea {...props} /> : <input {...props} />}
    </label>
  )
}
