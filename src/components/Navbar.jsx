/* eslint-disable react/prop-types */
import { FilmIcon, SearchIcon, SlidersIcon } from "./Icons";

export const Navbar = ({
  search,
  onSearchChange,
  onSubmit,
  showFavorites,
  isDetailView = false,
  favoritesCount,
  showFilters,
  activeFilterCount,
  onGoHome,
  onShowExplore,
  onShowFavorites,
  onToggleFilters,
}) => {
  const exploreActive = !showFavorites && !isDetailView;
  const favoritesActive = showFavorites && !isDetailView;

  return (
  <header className="app-header">
    <div className="app-header-inner">
      <div className="header-brand-group">
        <button
          type="button"
          className="brand-button"
          onClick={onGoHome}
          aria-label="CineRadar, ir al inicio"
        >
          <span className="brand-mark" aria-hidden="true">
            <FilmIcon size={18} />
          </span>
          <span className="brand-name">CineRadar</span>
        </button>

        <nav className="nav-tabs" aria-label="Navegación principal">
          <button
            type="button"
            className={`nav-tab${exploreActive ? " is-active" : ""}`}
            aria-current={exploreActive ? "page" : undefined}
            onClick={onShowExplore}
          >
            Explorar
          </button>
          <button
            type="button"
            className={`nav-tab${favoritesActive ? " is-active" : ""}`}
            aria-current={favoritesActive ? "page" : undefined}
            onClick={onShowFavorites}
          >
            <span>Mi colección</span>
            {favoritesCount > 0 && (
              <span className="nav-count" aria-label={`${favoritesCount} en tu colección`}>
                {favoritesCount}
              </span>
            )}
          </button>
        </nav>
      </div>

      <form className="search-form" onSubmit={onSubmit}>
        <div className="search-input-wrap">
          <SearchIcon size={16} className="search-input-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Escribí una película"
            value={search}
            onChange={onSearchChange}
            aria-label="Buscar película por título"
          />
        </div>

        <button className="btn-primary search-button" type="submit">
          Buscar
        </button>

        <button
          className={`btn-secondary filter-toggle-btn${
            showFilters || activeFilterCount > 0 ? " is-active" : ""
          }`}
          type="button"
          onClick={onToggleFilters}
          aria-expanded={showFilters}
        >
          <SlidersIcon size={16} />
          <span>{showFilters ? "Ocultar Filtros" : "Mostrar Filtros"}</span>
          {activeFilterCount > 0 && (
            <span className="filter-badge" aria-hidden="true">
              {activeFilterCount}
            </span>
          )}
        </button>
      </form>
    </div>
  </header>
  );
};
