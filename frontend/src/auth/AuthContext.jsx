import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)

  // Al abrir la página, pregunta a la API si ya hay una sesión iniciada
  useEffect(() => {
    api('/auth/yo')
      .then((d) => setUsuario(d.usuario))
      .catch(() => setUsuario(null))
      .finally(() => setCargando(false))
  }, [])

  const login = useCallback(async (email, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } })
    setUsuario(d.usuario)
    return d.usuario
  }, [])

  const registro = useCallback(async (datos) => {
    const d = await api('/auth/registro', { method: 'POST', body: datos })
    setUsuario(d.usuario)
    return d.usuario
  }, [])

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    setUsuario(null)
  }, [])

  return (
    <AuthContext.Provider value={{ usuario, cargando, login, registro, logout, setUsuario }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

// Ruta del menú que corresponde a cada rol
export function rutaInicio(usuario) {
  if (!usuario) return '/'
  return { admin: '/admin', barbero: '/barbero', cliente: '/cliente' }[usuario.rol] ?? '/'
}
