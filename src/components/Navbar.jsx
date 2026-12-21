/* eslint-disable react/prop-types */
import { Link, NavLink } from "react-router";
import { COLLECTION_PATH } from "../utils/routing";
import { FilmIcon, SearchIcon, SlidersIcon } from "./Icons";

export const Navbar = ({
  search,
  onSearchChange,
  onSubmit,
  favoritesCount,
  showFilters,
  activeFilterCount,
  onGoHome,
  onShowExplore,
  onShowCollection,
  onToggleFilters,
}) => (
  <header className="app-header">
    <div className="app-header-inner">
      <div className="header-brand-group">
        <Link
          to="/"
          className="brand-button"
          onClick={onGoHome}
          aria-label="CineRadar, ir al inicio"
        >
          <span className="brand-mark" aria-hidden="true">
            <FilmIcon size={18} />
          </span>
          <span className="brand-name">CineRadar</span>
        </Link>

        <nav className="nav-tabs" aria-label="Navegación principal">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-tab${isActive ? " is-active" : ""}`}
            onClick={onShowExplore}
          >
            Explorar
          </NavLink>
          <NavLink
            to={COLLECTION_PATH}
            className={({ isActive }) => `nav-tab${isActive ? " is-active" : ""}`}
            onClick={onShowCollection}
          >
            <span>Mi colección</span>
            {favoritesCount > 0 && (
              <span className="nav-count" aria-label={`${favoritesCount} en tu colección`}>
                {favoritesCount}
              </span>
            )}
          </NavLink>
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
