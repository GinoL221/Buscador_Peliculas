/* eslint-disable react/prop-types */
import { ArrowLeftIcon } from "../../../shared/components/Icons";
import { FeaturedProgramBar } from "./FeaturedProgramBar";
import { MovieCard, MovieCardSkeleton } from "./MovieCard";
import { MovieRow } from "./MovieRow";

const GRID_SKELETONS = Array.from({ length: 12 }, (_, index) => index);

export const CatalogPage = ({
  isSearchActive,
  isSearching,
  resultsTitle,
  movieList,
  errorMsg,
  homeMovies,
  isHomeLoading,
  homeError,
  featuredMovieId,
  featuredDetails,
  isFeaturedDetailsLoading,
  selectedMovieId,
  isFavorite,
  onSelectMovie,
  onToggleFavorite,
  onResetSearch,
  onReloadHome,
}) => {
  if (isSearchActive) {
    return (
      <section className="page-section" aria-labelledby="results-heading">
        <div className="view-header">
          <div className="view-header-title">
            <h1 id="results-heading" className="page-title">
              {resultsTitle}
            </h1>
            {!isSearching && movieList.length > 0 && (
              <span className="results-count">{movieList.length}</span>
            )}
          </div>

          <button type="button" className="btn-secondary back-home-btn" onClick={onResetSearch}>
            <ArrowLeftIcon size={16} />
            <span>Volver al Inicio</span>
          </button>
        </div>

        {isSearching ? (
          <div className="movie-grid" aria-label="Cargando resultados">
            {GRID_SKELETONS.map((key) => (
              <MovieCardSkeleton key={key} />
            ))}
          </div>
        ) : errorMsg ? (
          <div className="status-banner" role="alert">
            <p>{errorMsg}</p>
          </div>
        ) : (
          <div className="movie-grid">
            {movieList.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                isSelected={selectedMovieId === movie.id}
                favorite={isFavorite(movie)}
                onSelect={onSelectMovie}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="home-sections">
      <h1 className="sr-only">CineRadar — Explorar películas</h1>
      {homeError && !isHomeLoading ? (
        <div className="status-banner" role="alert">
          <p>{homeError}</p>
          <button type="button" className="btn-secondary" onClick={onReloadHome}>
            Reintentar
          </button>
        </div>
      ) : (
        <>
          <MovieRow
            title="Tendencias de la Semana"
            movies={homeMovies.trending}
            loading={isHomeLoading}
            selectedMovieId={selectedMovieId}
            featuredMovieId={featuredMovieId}
            isFavorite={isFavorite}
            onSelectMovie={onSelectMovie}
            onToggleFavorite={onToggleFavorite}
          />
          <FeaturedProgramBar
            movie={homeMovies.trending[0] ?? null}
            details={featuredDetails}
            detailsLoading={isFeaturedDetailsLoading}
            loading={isHomeLoading}
            onOpenQuickView={onSelectMovie}
          />
          <MovieRow
            title="Mejor Calificadas"
            movies={homeMovies.topRated}
            loading={isHomeLoading}
            selectedMovieId={selectedMovieId}
            isFavorite={isFavorite}
            onSelectMovie={onSelectMovie}
            onToggleFavorite={onToggleFavorite}
          />
          <MovieRow
            title="Próximas a Estrenar"
            movies={homeMovies.upcoming}
            loading={isHomeLoading}
            selectedMovieId={selectedMovieId}
            isFavorite={isFavorite}
            onSelectMovie={onSelectMovie}
            onToggleFavorite={onToggleFavorite}
          />
          <MovieRow
            title="Populares"
            movies={homeMovies.popular}
            loading={isHomeLoading}
            selectedMovieId={selectedMovieId}
            isFavorite={isFavorite}
            onSelectMovie={onSelectMovie}
            onToggleFavorite={onToggleFavorite}
          />
        </>
      )}
    </div>
  );
};
