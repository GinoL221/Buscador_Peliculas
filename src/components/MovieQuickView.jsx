/* eslint-disable react/prop-types */
import { useEffect, useId, useRef, useState } from "react";
import {
  fetchExternalIds,
  fetchMovieCredits,
  fetchMovieDetails,
  fetchMovieVideos,
} from "../tmdb-helpers";
import { formatRuntime } from "../utils/format";
import { getMoviePath, isModifiedClick } from "../utils/routing";
import { selectMovieTrailers } from "../utils/trailers";
import { CollectionControls } from "./CollectionControls";
import {
  CloseIcon,
  ExternalLinkIcon,
  FilmIcon,
  PlayIcon,
  StarIcon,
} from "./Icons";

const EMPTY_TRAILERS = {
  original: null,
  latam: null,
};

const EMPTY_DETAILS = {
  genres: [],
  cast: [],
  trailers: EMPTY_TRAILERS,
  imdb: null,
  runtime: null,
  tagline: "",
};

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
  const [details, setDetails] = useState(EMPTY_DETAILS);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(false);

  const movieId = movie?.id ?? null;
  const movieOriginalLanguage = movie?.original_language || "";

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

  // Abort in-flight requests and ignore late/aborted responses on movie change or close.
  useEffect(() => {
    if (movieId === null) {
      setDetails(EMPTY_DETAILS);
      setDetailsLoading(false);
      setDetailsError(false);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    setDetails(EMPTY_DETAILS);
    setDetailsLoading(true);
    setDetailsError(false);

    (async () => {
      try {
        const [movieData, credits, initialVideos, external] = await Promise.all([
          fetchMovieDetails(movieId, "es-ES", { signal }),
          fetchMovieCredits(movieId, "es-ES", { signal }),
          fetchMovieVideos(movieId, { originalLanguage: movieOriginalLanguage, signal }),
          fetchExternalIds(movieId, { signal }),
        ]);

        if (signal.aborted) return;

        const resolvedOriginalLanguage =
          (typeof movieData?.original_language === "string" && movieData.original_language) ||
          movieOriginalLanguage;
        const normalizedOrig = resolvedOriginalLanguage.trim().toLowerCase();

        let videos = initialVideos;
        if (
          !movieOriginalLanguage &&
          normalizedOrig &&
          normalizedOrig !== "es" &&
          normalizedOrig !== "en"
        ) {
          videos = await fetchMovieVideos(movieId, {
            originalLanguage: normalizedOrig,
            signal,
          });
          if (signal.aborted) return;
        }

        const trailers = selectMovieTrailers(videos?.results, resolvedOriginalLanguage);

        setDetails({
          genres: Array.isArray(movieData?.genres) ? movieData.genres : [],
          cast: Array.isArray(credits?.cast) ? credits.cast.slice(0, 6) : [],
          trailers,
          imdb: external?.imdb_id ? `https://www.imdb.com/title/${external.imdb_id}` : null,
          runtime: typeof movieData?.runtime === "number" ? movieData.runtime : null,
          tagline: typeof movieData?.tagline === "string" ? movieData.tagline : "",
        });
      } catch (error) {
        if (error?.name === "AbortError" || signal.aborted) return;
        setDetailsError(true);
      } finally {
        if (!signal.aborted) {
          setDetailsLoading(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [movieId, movieOriginalLanguage]);

  const requestClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      closeTopLayer(dialog);
    }
  };

  const title = movie?.title || movie?.original_title || "";
  const releaseYear = movie?.release_date ? movie.release_date.slice(0, 4) : "—";
  const runtimeLabel = formatRuntime(details.runtime) || "—";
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

              {details.tagline && <p className="quick-view-tagline">{details.tagline}</p>}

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
                details.genres.length > 0 && (
                  <ul className="genre-list" aria-label="Géneros">
                    {details.genres.map((genre) => (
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
                    {details.cast.length > 0
                      ? details.cast.map((actor) => actor.name).join(", ")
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
                <a
                  href={getMoviePath(movie.id)}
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
                </a>

                <button
                  type="button"
                  className={`btn-action-favorite${favorite ? " is-active" : ""}`}
                  aria-pressed={favorite}
                  onClick={() => onToggleFavorite(movie)}
                >
                  <StarIcon size={16} filled={favorite} />
                  <span>{favorite ? "En favoritos" : "Agregar a favoritos"}</span>
                </button>

                {details.imdb && (
                  <a
                    href={details.imdb}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    <span>Ver en IMDb</span>
                    <ExternalLinkIcon size={14} />
                  </a>
                )}

                {details.trailers.original && (
                  <a
                    href={details.trailers.original.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    <PlayIcon size={15} />
                    <span>Tráiler original</span>
                  </a>
                )}

                {details.trailers.latam && (
                  <a
                    href={details.trailers.latam.url}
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
