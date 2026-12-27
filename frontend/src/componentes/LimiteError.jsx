import { Component } from 'react'
import { RefreshCw, TriangleAlert } from 'lucide-react'

// Si algo falla al mostrar una pantalla, se ve este aviso en lugar de una página en blanco
export default class LimiteError extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Error en la interfaz:', error, info?.componentStack)
  }

  componentDidUpdate(anteriores) {
    // Al cambiar de página se intenta de nuevo
    if (this.state.error && anteriores.ruta !== this.props.ruta) this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="pagina contenedor estrecho">
        <section className="tarjeta pantalla-error">
          <span className="pantalla-error-icono"><TriangleAlert size={30} /></span>
          <h1 className="titulo-pagina">Algo salió mal</h1>
          <p className="nota">
            No pudimos mostrar esta página. Intenta recargar; si el problema sigue, avísale a la barbería.
          </p>
          <div className="acciones acciones-centradas">
            <button className="boton" onClick={() => window.location.reload()}><RefreshCw size={16} /> Recargar</button>
            <a className="boton boton-secundario" href="/">Ir al inicio</a>
          </div>
          {import.meta.env.DEV && <pre className="pantalla-error-detalle">{String(this.state.error?.stack || this.state.error)}</pre>}
        </section>
      </main>
    )
  }
}
