import { Navigate, useLocation } from 'react-router-dom'
import { useAuth, rutaInicio } from '../auth/AuthContext.jsx'

// Muestra el contenido solo si hay sesión y el rol está permitido
export default function RutaProtegida({ roles, children }) {
  const { usuario, cargando } = useAuth()
  const ubicacion = useLocation()

  if (cargando) return <p className="contenedor">Cargando…</p>
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
  if (roles && !roles.includes(usuario.rol)) return <Navigate to={rutaInicio(usuario)} replace />
  return children
}
