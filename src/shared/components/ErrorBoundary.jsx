/* eslint-disable react/prop-types */
import { Component } from "react";
import { FilmIcon } from "./Icons";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("CineRadar render error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="error-boundary-shell">
        <section className="empty-state error-boundary-card" role="alert">
          <div className="empty-state-icon">
            <FilmIcon size={24} />
          </div>
          <h1 className="error-boundary-title">Algo salió mal al cargar la vista</h1>
          <p>
            Ocurrió un error inesperado en la interfaz. Tus listas y puntuaciones
            guardadas siguen intactas en este navegador.
          </p>
          <div className="error-boundary-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={this.handleReload}
            >
              Recargar CineRadar
            </button>
            <a href="/" className="btn-secondary">
              Volver al inicio
            </a>
          </div>
        </section>
      </main>
    );
  }
}
