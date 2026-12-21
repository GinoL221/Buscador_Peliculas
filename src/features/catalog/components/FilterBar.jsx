/* eslint-disable react/prop-types */
export const FilterBar = ({ filters, hasActive, onFilterChange, onClearFilters }) => (
  <section className="filters-panel" aria-label="Filtros de catálogo">
    <div className="filters-inner">
      <div className="filters-grid">
        <div className="filter-group">
          <label htmlFor="filter-year">Año:</label>
          <select
            id="filter-year"
            value={filters.year}
            onChange={(e) => onFilterChange("year", e.target.value)}
          >
            <option value="">Todos los años</option>
            <option value="2024">2024</option>
            <option value="2023">2023</option>
            <option value="2022">2022</option>
            <option value="2021">2021</option>
            <option value="2020">2020</option>
            <option value="2019">2019</option>
            <option value="2018">2018</option>
            <option value="2017">2017</option>
            <option value="2016">2016</option>
            <option value="2015">2015</option>
            <option value="2014">2014</option>
            <option value="2013">2013</option>
            <option value="2012">2012</option>
            <option value="2011">2011</option>
            <option value="2010">2010</option>
            <optgroup label="Décadas anteriores">
              <option value="2000,2009">2000-2009</option>
              <option value="1990,1999">1990-1999</option>
              <option value="1980,1989">1980-1989</option>
              <option value="1970,1979">1970-1979</option>
              <option value="1960,1969">1960-1969</option>
              <option value="1950,1959">1950-1959</option>
              <option value="1900,1949">1900-1949</option>
            </optgroup>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-genre">Género:</label>
          <select
            id="filter-genre"
            value={filters.genre}
            onChange={(e) => onFilterChange("genre", e.target.value)}
          >
            <option value="">Todos los géneros</option>
            <option value="28">Acción</option>
            <option value="12">Aventura</option>
            <option value="16">Animación</option>
            <option value="35">Comedia</option>
            <option value="80">Crimen</option>
            <option value="99">Documental</option>
            <option value="18">Drama</option>
            <option value="10751">Familiar</option>
            <option value="14">Fantasía</option>
            <option value="36">Historia</option>
            <option value="27">Terror</option>
            <option value="10402">Música</option>
            <option value="9648">Misterio</option>
            <option value="10749">Romance</option>
            <option value="878">Ciencia ficción</option>
            <option value="10770">Película de TV</option>
            <option value="53">Suspense</option>
            <option value="10752">Guerra</option>
            <option value="37">Western</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-rating">Calificación mínima:</label>
          <select
            id="filter-rating"
            value={filters.rating}
            onChange={(e) => onFilterChange("rating", e.target.value)}
          >
            <option value="">Cualquier calificación</option>
            <optgroup label="Excelentes">
              <option value="9">9.0+ Obras maestras</option>
              <option value="8.5">8.5+ Excepcionales</option>
              <option value="8">8.0+ Muy buenas</option>
            </optgroup>
            <optgroup label="Buenas">
              <option value="7.5">7.5+ Recomendadas</option>
              <option value="7">7.0+ Buenas</option>
              <option value="6.5">6.5+ Decentes</option>
              <option value="6">6.0+ Aceptables</option>
            </optgroup>
            <optgroup label="Regulares">
              <option value="5.5">5.5 o menos · Mediocres</option>
              <option value="5">5.0 o menos · Regulares</option>
              <option value="4">4.0 o menos · Malas</option>
              <option value="3">3.0 o menos · Muy malas</option>
            </optgroup>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-sort">Ordenar por:</label>
          <select
            id="filter-sort"
            value={filters.sortBy}
            onChange={(e) => onFilterChange("sortBy", e.target.value)}
          >
            <option value="popularity.desc">Popularidad</option>
            <option value="vote_average.desc">Mejor calificación</option>
            <option value="release_date.desc">Más recientes</option>
            <option value="title.asc">Título (A-Z)</option>
          </select>
        </div>
      </div>

      <div className="filter-actions">
        <button
          type="button"
          className={`clear-filters-btn${hasActive ? " is-active" : ""}`}
          onClick={onClearFilters}
        >
          Limpiar Filtros
        </button>
      </div>
    </div>
  </section>
);
