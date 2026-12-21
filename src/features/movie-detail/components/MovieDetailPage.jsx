/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  FilmIcon,
  PlayIcon,
  StarIcon,
} from "../../../shared/components/Icons";
import {
  formatLanguageName,
  formatReleaseDate,
  formatRuntime,
  formatVoteCount,
} from "../../../shared/utils/format";
import { MovieRow } from "../../catalog/components/MovieRow";
import { CollectionControls } from "../../collection/components/CollectionControls";
import { useMovieDetails } from "../hooks/useMovieDetails";
import { MovieCastSection } from "./MovieCastSection";
import { MovieDetailSkeleton } from "./MovieDetailSkeleton";
import { WatchProvidersPanel } from "./WatchProvidersPanel";

export const MovieDetailPage = ({
  movieId,
  initialMovie = null,
  favorite = false,
  entry,
  lists = [],
  movieListIds = [],
  isFavorite,
  onToggleFavorite,
  onToggleWatchlist,
  onToggleWatched,
  onRateMovie,
  onSaveNote,
  onToggleMovieInList,
  onCreateList,
  onBack,
  onOpenMovie,
  onTitleChange,
}) => {
  const backBtnRef = useRef(null);
  const [posterError, setPosterError] = useState(false);

  const {
    movie: movieData,
    credits,
    trailers,
    imdbUrl,
    watchProviders,
    watchProvidersError,
    recommendations,
    loading,
    error,
    retry,
  } = useMovieDetails(movieId, {
    initialMovie,
    includeExtended: true,
    castLimit: 9,
  });

  useEffect(() => {
    setPosterError(false);
    window.scrollTo(0, 0);
    backBtnRef.current?.focus({ preventScroll: true });
  }, [movieId]);

  useEffect(() => {
    if (!movieData) return;
    onTitleChange?.(
      movieData.title || movieData.original_title || "",
      movieData.overview || ""
    );
  }, [movieData, onTitleChange]);

  const handleRetry = () => {
    setPosterError(false);
    retry();
  };

  const activeMovie = movieData || initialMovie || null;
  const title = activeMovie?.title || activeMovie?.original_title || "Sin título";
  const releaseLabel = formatReleaseDate(activeMovie?.release_date) || "—";
  const runtimeLabel = formatRuntime(activeMovie?.runtime) || "—";
  const voteCountLabel = formatVoteCount(activeMovie?.vote_count) || "—";
  const ratingLabel =
    typeof activeMovie?.vote_average === "number" && activeMovie.vote_average > 0
      ? `${activeMovie.vote_average.toFixed(1)} / 10`
      : "—";
  const languageLabel = formatLanguageName(activeMovie?.original_language);
  const genres = Array.isArray(activeMovie?.genres) ? activeMovie.genres : [];

  return (
    <div className="detail-page">
      <div className="detail-topbar">
        <button
          ref={backBtnRef}
          type="button"
          className="btn-secondary detail-back-btn"
          onClick={onBack}
        >
          <ArrowLeftIcon size={16} />
          <span>Volver al catálogo</span>
        </button>
      </div>

      {loading ? (
        <MovieDetailSkeleton />
      ) : error ? (
        <div className="empty-state detail-error-card" role="alert">
          <span className="empty-state-icon" aria-hidden="true">
            <FilmIcon size={24} />
          </span>
          <h1>No pudimos abrir esta ficha</h1>
          <p>{error}</p>
          <div className="detail-error-actions">
            <button type="button" className="btn-primary" onClick={handleRetry}>
              Reintentar
            </button>
            <button type="button" className="btn-secondary" onClick={onBack}>
              Volver al catálogo
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="detail-three-zone">
            <div className="detail-zone-poster">
              <div className="detail-poster-frame">
                {activeMovie?.poster_path && !posterError ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w500${activeMovie.poster_path}`}
                    alt={title}
                    onError={() => setPosterError(true)}
                  />
                ) : (
                  <div className="poster-fallback poster-fallback--detail" aria-hidden="true">
                    <FilmIcon size={36} />
                    <span>Sin póster</span>
                  </div>
                )}
              </div>

              <div className="detail-actions-stack">
                {trailers.original && (
                  <a
                    href={trailers.original.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    <PlayIcon size={15} />
                    <span>Tráiler original</span>
                  </a>
                )}

                {trailers.latam && (
                  <a
                    href={trailers.latam.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={trailers.original ? "btn-secondary" : "btn-primary"}
                  >
                    <PlayIcon size={15} />
                    <span>Tráiler español latino</span>
                  </a>
                )}

                {activeMovie && (
                  <button
                    type="button"
                    className={`btn-action-favorite${favorite ? " is-active" : ""}`}
                    aria-pressed={favorite}
                    onClick={() => onToggleFavorite(activeMovie)}
                  >
                    <StarIcon size={16} filled={favorite} />
                    <span>{favorite ? "En favoritos" : "Agregar a favoritos"}</span>
                  </button>
                )}

                {imdbUrl && (
                  <a
                    href={imdbUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    <span>Ver en IMDb</span>
                    <ExternalLinkIcon size={14} />
                  </a>
                )}
              </div>
            </div>

            <article className="detail-zone-main">
              <div className="detail-head-block">
                <h1 className="detail-title">{title}</h1>

                {activeMovie?.tagline && (
                  <p className="detail-tagline">{activeMovie.tagline}</p>
                )}

                {(genres.length > 0 || languageLabel) && (
                  <ul className="genre-list" aria-label="Géneros e idioma original">
                    {genres.map((genre) => (
                      <li key={genre.id} className="genre-tag">
                        {genre.name}
                      </li>
                    ))}
                    {languageLabel && (
                      <li className="genre-tag">Idioma: {languageLabel}</li>
                    )}
                  </ul>
                )}
              </div>

              <div className="detail-body-block">
                <div className="detail-ledger" aria-label="Datos principales">
                  <div className="detail-ledger-cell detail-ledger-cell--accent">
                    <span className="program-label">Calificación</span>
                    <strong className="program-value">{ratingLabel}</strong>
                  </div>
                  <div className="detail-ledger-cell">
                    <span className="program-label">Votos</span>
                    <strong className="program-value">{voteCountLabel}</strong>
                  </div>
                  <div className="detail-ledger-cell">
                    <span className="program-label">Estreno</span>
                    <strong className="program-value">{releaseLabel}</strong>
                  </div>
                  <div className="detail-ledger-cell">
                    <span className="program-label">Duración</span>
                    <strong className="program-value">{runtimeLabel}</strong>
                  </div>
                </div>

                {activeMovie && (
                  <div className="detail-collection-card">
                    <CollectionControls
                      movie={activeMovie}
                      entry={entry}
                      lists={lists}
                      movieListIds={movieListIds}
                      onToggleWatchlist={onToggleWatchlist}
                      onToggleWatched={onToggleWatched}
                      onRateMovie={onRateMovie}
                      onSaveNote={onSaveNote}
                      onToggleMovieInList={onToggleMovieInList}
                      onCreateList={onCreateList}
                    />
                  </div>
                )}

                <section className="detail-section" aria-labelledby="detail-synopsis-heading">
                  <h2 id="detail-synopsis-heading" className="detail-section-title">
                    Sinopsis
                  </h2>
                  <p className="detail-overview">
                    {activeMovie?.overview || "Sin descripción disponible."}
                  </p>
                </section>

                <MovieCastSection credits={credits} />
              </div>
            </article>

            <WatchProvidersPanel
              watchProviders={watchProviders}
              watchProvidersError={watchProvidersError}
            />
          </div>

          {recommendations.length > 0 && (
            <section className="detail-recommendations" aria-label="Películas recomendadas">
              <MovieRow
                title="Recomendadas"
                movies={recommendations}
                selectedMovieId={null}
                isFavorite={isFavorite}
                onSelectMovie={onOpenMovie}
                onToggleFavorite={onToggleFavorite}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
};
