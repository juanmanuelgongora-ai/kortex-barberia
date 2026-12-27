import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import { ToastProvider } from './componentes/Toast.jsx'
import BarraNavegacion from './componentes/BarraNavegacion.jsx'
import RutaProtegida from './componentes/RutaProtegida.jsx'
import LimiteError from './componentes/LimiteError.jsx'
import Privacidad from './paginas/Privacidad.jsx'
import Inicio from './paginas/Inicio.jsx'
import Login from './paginas/Login.jsx'
import Registro from './paginas/Registro.jsx'
import Cuenta from './paginas/Cuenta.jsx'
import Olvide from './paginas/Olvide.jsx'
import Restablecer from './paginas/Restablecer.jsx'
import PanelCliente from './paginas/PanelCliente.jsx'
import Reservar from './paginas/Reservar.jsx'
import PanelBarbero from './paginas/PanelBarbero.jsx'
import PanelAdmin from './paginas/PanelAdmin.jsx'

export default function App() {
  const { pathname } = useLocation()
  return (
    <AuthProvider>
      <ToastProvider>
      <BarraNavegacion />
      <LimiteError ruta={pathname}>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/olvide" element={<Olvide />} />
        <Route path="/restablecer" element={<Restablecer />} />
        <Route path="/cuenta" element={<RutaProtegida><Cuenta /></RutaProtegida>} />
        <Route path="/cliente" element={<RutaProtegida roles={['cliente']}><PanelCliente /></RutaProtegida>} />
        <Route path="/cliente/reservar" element={<RutaProtegida roles={['cliente']}><Reservar /></RutaProtegida>} />
        <Route path="/barbero" element={<RutaProtegida roles={['barbero']}><PanelBarbero /></RutaProtegida>} />
        <Route path="/admin" element={<RutaProtegida roles={['admin']}><PanelAdmin /></RutaProtegida>} />
        <Route path="/privacidad" element={<Privacidad />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </LimiteError>
      </ToastProvider>
    </AuthProvider>
  )
}
