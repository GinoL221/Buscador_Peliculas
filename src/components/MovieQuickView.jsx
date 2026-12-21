/* eslint-disable react/prop-types */
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import { useMovieDetails } from "../hooks/useMovieDetails";
import { formatRuntime } from "../utils/format";
import { getMoviePath, isModifiedClick } from "../utils/routing";
import { CollectionControls } from "./CollectionControls";
import {
  CloseIcon,
  ExternalLinkIcon,
  FilmIcon,
  PlayIcon,
  StarIcon,
} from "./Icons";

let supportsDisplayTransitionCache;

function canTransitionDisplay() {
  if (supportsDisplayTransitionCache !== undefined) {
    return supportsDisplayTransitionCache;
  }
  if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransitionCache = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransitionCache;
}

function supportsTopLayerExit() {
  return window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay();
}

async function closeTopLayer(element) {
  if (!element || !element.open) return;
  if (!supportsTopLayerExit()) {
    element.setAttribute("data-closing", "");
    const animations = element.getAnimations?.({ subtree: true }) || [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]);
    }
    if (!element.hasAttribute("data-closing")) return;
    element.removeAttribute("data-closing");
  }
  if (element.open) {
    element.close();
  }
}

export const MovieQuickView = ({
  movie,
  favorite,
  entry,
  lists,
  movieListIds,
  onToggleFavorite,
  onToggleWatchlist,
  onToggleWatched,
  onRateMovie,
  onToggleMovieInList,
  onCreateList,
  onOpenFullDetail,
  onClose,
}) => {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [posterError, setPosterError] = useState(false);

  const movieId = movie?.id ?? null;

  const {
    movie: fetchedMovie,
    credits,
    trailers,
    imdbUrl,
    loading: detailsLoading,
    error: detailsErrorMessage,
  } = useMovieDetails(movieId, {
    initialMovie: movie,
    includeExtended: false,
    castLimit: 6,
  });

  const detailsError = Boolean(detailsErrorMessage);
  const genres = Array.isArray(fetchedMovie?.genres) ? fetchedMovie.genres : [];
  const runtime = typeof fetchedMovie?.runtime === "number" ? fetchedMovie.runtime : null;
  const tagline = typeof fetchedMovie?.tagline === "string" ? fetchedMovie.tagline : "";
  const cast = credits.cast;

  useEffect(() => {
    setPosterError(false);
  }, [movieId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (movieId !== null) {
      dialog.removeAttribute("data-closing");
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      closeTopLayer(dialog);
    }
  }, [movieId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      dialog.removeAttribute("data-closing");
      onClose();
    };

    const handleCancel = (event) => {
      event.preventDefault();
      closeTopLayer(dialog);
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("cancel", handleCancel);

    let cleanupPointer;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (event) => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };
      const handlePointerDown = (event) => {
        pressedOutside = isOutside(event);
      };
      const handlePointerUp = (event) => {
        if (pressedOutside && isOutside(event)) {
          closeTopLayer(dialog);
        }
        pressedOutside = false;
      };
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
      cleanupPointer = () => {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("cancel", handleCancel);
      cleanupPointer?.();
    };
  }, [onClose]);

  const requestClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      closeTopLayer(dialog);
    }
  };

  const title = movie?.title || movie?.original_title || "";
  const releaseYear = movie?.release_date ? movie.release_date.slice(0, 4) : "—";
  const runtimeLabel = formatRuntime(runtime) || "—";
  const ratingLabel =
    typeof movie?.vote_average === "number" && movie.vote_average > 0
      ? `${movie.vote_average.toFixed(1)} / 10`
      : "—";

  return (
    <dialog
      ref={dialogRef}
      className="quick-view-dialog"
      aria-labelledby={titleId}
      {...{ closedby: "any" }}
    >
      {movie && (
        <div className="quick-view-surface">
          {movie.backdrop_path && (
            <div className="quick-view-backdrop" aria-hidden="true">
              <img src={`https://image.tmdb.org/t/p/w780${movie.backdrop_path}`} alt="" />
            </div>
          )}

          <button
            type="button"
            className="quick-view-close"
            autoFocus
            onClick={requestClose}
            aria-label="Cerrar vista rápida"
          >
            <CloseIcon size={18} />
          </button>

          <div className="quick-view-body">
            <div className="quick-view-poster">
              {movie.poster_path && !posterError ? (
                <img
                  src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                  alt={title}
                  onError={() => setPosterError(true)}
                />
              ) : (
                <div className="poster-fallback poster-fallback--dialog" aria-hidden="true">
                  <FilmIcon size={32} />
                  <span>Sin póster</span>
                </div>
              )}
            </div>

            <div className="quick-view-info">
              <h1 id={titleId} className="quick-view-title">
                {title}
              </h1>

              {tagline && <p className="quick-view-tagline">{tagline}</p>}

              <div className="qv-ledger">
                <div className="qv-ledger-cell qv-ledger-cell--accent">
                  <span className="program-label">Calificación</span>
                  <strong className="program-value">{ratingLabel}</strong>
                </div>
                <div className="qv-ledger-cell">
                  <span className="program-label">Estreno</span>
                  <strong className="program-value">{releaseYear}</strong>
                </div>
                <div className="qv-ledger-cell">
                  <span className="program-label">Duración</span>
                  {detailsLoading ? (
                    <span className="skeleton-line skeleton-line--short skeleton-shimmer" aria-hidden="true" />
                  ) : (
                    <strong className="program-value">{runtimeLabel}</strong>
                  )}
                </div>
              </div>

              {detailsLoading ? (
                <div className="quick-view-loading" aria-live="polite">
                  <div className="skeleton-line skeleton-line--chips skeleton-shimmer" />
                  <div className="skeleton-line skeleton-line--cast skeleton-shimmer" />
                </div>
              ) : detailsError ? (
                <p className="quick-view-error">
                  No pudimos cargar los detalles adicionales de esta película.
                </p>
              ) : (
                genres.length > 0 && (
                  <ul className="genre-list" aria-label="Géneros">
                    {genres.map((genre) => (
                      <li key={genre.id} className="genre-tag">
                        {genre.name}
                      </li>
                    ))}
                  </ul>
                )
              )}

              <p className="quick-view-overview">
                {movie.overview || "Sin descripción disponible."}
              </p>

              {!detailsLoading && !detailsError && (
                <div className="quick-view-cast">
                  <span className="detail-label">Elenco principal</span>
                  <p>
                    {cast.length > 0
                      ? cast.map((actor) => actor.name).join(", ")
                      : "No disponible"}
                  </p>
                </div>
              )}

              <CollectionControls
                movie={movie}
                entry={entry}
                lists={lists}
                movieListIds={movieListIds}
                compact
                onToggleWatchlist={onToggleWatchlist}
                onToggleWatched={onToggleWatched}
                onRateMovie={onRateMovie}
                onToggleMovieInList={onToggleMovieInList}
                onCreateList={onCreateList}
              />

              <div className="quick-view-actions">
                <Link
                  to={getMoviePath(movie.id)}
                  className="btn-primary"
                  onClick={(event) => {
                    if (isModifiedClick(event)) return;
                    event.preventDefault();
                    const dialog = dialogRef.current;
                    if (dialog?.open) {
                      dialog.removeAttribute("data-closing");
                      dialog.close();
                    }
                    onOpenFullDetail?.(movie);
                  }}
                >
                  <span>Ver ficha completa</span>
                </Link>

                <button
                  type="button"
                  className={`btn-action-favorite${favorite ? " is-active" : ""}`}
                  aria-pressed={favorite}
                  onClick={() => onToggleFavorite(movie)}
                >
                  <StarIcon size={16} filled={favorite} />
                  <span>{favorite ? "En favoritos" : "Agregar a favoritos"}</span>
                </button>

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

                {trailers.original && (
                  <a
                    href={trailers.original.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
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
                    className="btn-secondary"
                  >
                    <PlayIcon size={15} />
                    <span>Tráiler español latino</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
};
