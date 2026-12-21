/* eslint-disable react/prop-types */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  fetchExternalIds,
  fetchMovieCredits,
  fetchMovieDetails,
  fetchMovieRecommendations,
  fetchMovieVideos,
  fetchWatchProviders,
} from "../tmdb-helpers";
import {
  formatLanguageName,
  formatReleaseDate,
  formatRuntime,
  formatVoteCount,
} from "../utils/format";
import { selectMovieTrailers } from "../utils/trailers";
import { CollectionControls } from "./CollectionControls";
import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  FilmIcon,
  PlayIcon,
  StarIcon,
} from "./Icons";
import { MovieRow } from "./MovieRow";

const WATCH_REGION_STORAGE_KEY = "cineRadarWatchRegion";

const WATCH_REGIONS = [
  { code: "AR", label: "Argentina (AR)" },
  { code: "MX", label: "México (MX)" },
  { code: "CL", label: "Chile (CL)" },
  { code: "CO", label: "Colombia (CO)" },
  { code: "UY", label: "Uruguay (UY)" },
  { code: "ES", label: "España (ES)" },
  { code: "US", label: "Estados Unidos (US)" },
];

const VALID_REGION_CODES = new Set(WATCH_REGIONS.map((region) => region.code));

const PROVIDER_GROUPS = [
  { key: "flatrate", label: "Streaming incluido" },
  { key: "rent", label: "Alquiler" },
  { key: "buy", label: "Compra" },
];

const WRITER_JOBS = new Set(["Screenplay", "Writer", "Story"]);

function loadWatchRegion() {
  try {
    const saved = localStorage.getItem(WATCH_REGION_STORAGE_KEY);
    return saved && VALID_REGION_CODES.has(saved) ? saved : "AR";
  } catch {
    return "AR";
  }
}

function getInitials(name) {
  if (typeof name !== "string" || !name.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function uniqueProviders(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.filter((item) => {
    if (!item || typeof item.provider_id !== "number") return false;
    if (seen.has(item.provider_id)) return false;
    seen.add(item.provider_id);
    return true;
  });
}

function extractCrew(crew) {
  if (!Array.isArray(crew)) return { directors: [], writers: [] };
  const directors = Array.from(
    new Set(
      crew
        .filter((member) => member?.job === "Director" && member.name)
        .map((member) => member.name)
    )
  ).slice(0, 3);
  const writers = Array.from(
    new Set(
      crew
        .filter((member) => WRITER_JOBS.has(member?.job) && member.name)
        .map((member) => member.name)
    )
  ).slice(0, 3);
  return { directors, writers };
}

const CastCard = ({ member }) => {
  const [avatarError, setAvatarError] = useState(false);

  return (
    <li className="detail-cast-card">
      {member.profile_path && !avatarError ? (
        <img
          src={`https://image.tmdb.org/t/p/w185${member.profile_path}`}
          alt={member.name}
          className="detail-cast-avatar"
          loading="lazy"
          onError={() => setAvatarError(true)}
        />
      ) : (
        <span className="detail-cast-avatar detail-cast-avatar--fallback" aria-hidden="true">
          {getInitials(member.name)}
        </span>
      )}
      <div className="detail-cast-copy">
        <span className="detail-cast-name">{member.name}</span>
        {member.character && <span className="detail-cast-role">{member.character}</span>}
      </div>
    </li>
  );
};

const ProviderChip = ({ provider }) => {
  const [logoError, setLogoError] = useState(false);

  return (
    <li className="detail-provider-chip">
      {provider.logo_path && !logoError ? (
        <img
          src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
          alt=""
          className="detail-provider-logo"
          onError={() => setLogoError(true)}
        />
      ) : (
        <span className="detail-provider-logo detail-provider-logo--fallback" aria-hidden="true">
          {getInitials(provider.provider_name)}
        </span>
      )}
      <span>{provider.provider_name}</span>
    </li>
  );
};

const DetailSkeleton = () => (
  <div className="detail-three-zone detail-three-zone--skeleton" aria-label="Cargando ficha de la película">
    <div className="detail-zone-poster">
      <div className="skeleton-poster skeleton-poster--detail skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--btn skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--btn skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--btn skeleton-shimmer" />
    </div>
    <div className="detail-zone-main">
      <div className="skeleton-line skeleton-line--detail-title skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--chips skeleton-shimmer" />
      <div className="skeleton-block skeleton-block--ledger skeleton-shimmer" />
      <div className="skeleton-block skeleton-block--synopsis skeleton-shimmer" />
      <div className="skeleton-block skeleton-block--cast skeleton-shimmer" />
    </div>
    <div className="detail-zone-watch">
      <div className="skeleton-line skeleton-line--value skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--btn skeleton-shimmer" />
      <div className="skeleton-block skeleton-block--providers skeleton-shimmer" />
    </div>
  </div>
);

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
  onToggleMovieInList,
  onCreateList,
  onBack,
  onOpenMovie,
  onTitleChange,
}) => {
  const regionSelectId = useId();
  const backBtnRef = useRef(null);
  const activeControllerRef = useRef(null);
  const [watchRegion, setWatchRegion] = useState(loadWatchRegion);
  const [posterError, setPosterError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [movieData, setMovieData] = useState(null);
  const [credits, setCredits] = useState({ cast: [], directors: [], writers: [] });
  const [trailers, setTrailers] = useState({ original: null, latam: null });
  const [imdbUrl, setImdbUrl] = useState(null);
  const [watchProviders, setWatchProviders] = useState({});
  const [watchProvidersError, setWatchProvidersError] = useState(false);
  const [recommendations, setRecommendations] = useState([]);

  const initialOriginalLanguage = initialMovie?.original_language || "";
  const initialMovieRef = useRef(initialMovie);
  initialMovieRef.current = initialMovie;

  const loadMovie = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      setPosterError(false);
      setWatchProvidersError(false);
      setMovieData(null);
      setCredits({ cast: [], directors: [], writers: [] });
      setTrailers({ original: null, latam: null });
      setImdbUrl(null);
      setWatchProviders({});
      setRecommendations([]);

      try {
        const [
          detailResult,
          creditsResult,
          videosResult,
          externalResult,
          providersResult,
          recommendationsResult,
        ] = await Promise.allSettled([
          fetchMovieDetails(movieId, "es-ES", { signal }),
          fetchMovieCredits(movieId, "es-ES", { signal }),
          fetchMovieVideos(movieId, { originalLanguage: initialOriginalLanguage, signal }),
          fetchExternalIds(movieId, { signal }),
          fetchWatchProviders(movieId, { signal }),
          fetchMovieRecommendations(movieId, "es-ES", { signal }),
        ]);

        if (signal.aborted) return;

        if (detailResult.status === "rejected") {
          const reason = detailResult.reason;
          if (reason?.name === "AbortError" || signal.aborted) return;
          throw reason;
        }

        const rawDetail = detailResult.value || {};
        const fallbackMovie = initialMovieRef.current;
        const mergedMovie = {
          ...(fallbackMovie || {}),
          ...rawDetail,
          id: rawDetail.id ?? fallbackMovie?.id ?? movieId,
        };

        const resolvedOriginalLanguage =
          (typeof rawDetail.original_language === "string" && rawDetail.original_language) ||
          initialOriginalLanguage;
        const normalizedOrig = resolvedOriginalLanguage.trim().toLowerCase();

        let videoPayload =
          videosResult.status === "fulfilled" ? videosResult.value : null;

        if (
          !initialOriginalLanguage &&
          normalizedOrig &&
          normalizedOrig !== "es" &&
          normalizedOrig !== "en"
        ) {
          try {
            videoPayload = await fetchMovieVideos(movieId, {
              originalLanguage: normalizedOrig,
              signal,
            });
          } catch (videoErr) {
            if (videoErr?.name === "AbortError" || signal.aborted) return;
          }
        }

        if (signal.aborted) return;

        const creditsValue =
          creditsResult.status === "fulfilled" ? creditsResult.value : null;
        const externalValue =
          externalResult.status === "fulfilled" ? externalResult.value : null;
        const recsValue =
          recommendationsResult.status === "fulfilled" ? recommendationsResult.value : null;

        if (providersResult.status === "fulfilled") {
          setWatchProviders(
            providersResult.value?.results && typeof providersResult.value.results === "object"
              ? providersResult.value.results
              : {}
          );
        } else {
          setWatchProvidersError(true);
        }

        const crewInfo = extractCrew(creditsValue?.crew);
        setMovieData(mergedMovie);
        setCredits({
          cast: Array.isArray(creditsValue?.cast) ? creditsValue.cast.slice(0, 9) : [],
          directors: crewInfo.directors,
          writers: crewInfo.writers,
        });
        setTrailers(selectMovieTrailers(videoPayload?.results, resolvedOriginalLanguage));
        setImdbUrl(
          externalValue?.imdb_id ? `https://www.imdb.com/title/${externalValue.imdb_id}` : null
        );
        setRecommendations(
          (Array.isArray(recsValue?.results) ? recsValue.results : [])
            .filter((item) => item && item.poster_path && item.poster_path !== "")
            .slice(0, 12)
        );
        onTitleChange?.(
          mergedMovie.title || mergedMovie.original_title || "",
          mergedMovie.overview || ""
        );
      } catch (err) {
        if (err?.name === "AbortError" || signal.aborted) return;
        setError("No pudimos cargar la ficha completa de esta película. Verificá tu conexión o intentá de nuevo.");
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [movieId, initialOriginalLanguage, onTitleChange]
  );

  const startLoad = useCallback(() => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    loadMovie(controller.signal);
  }, [loadMovie]);

  useEffect(() => {
    window.scrollTo(0, 0);
    backBtnRef.current?.focus({ preventScroll: true });
    startLoad();

    return () => {
      activeControllerRef.current?.abort();
      activeControllerRef.current = null;
    };
  }, [startLoad]);

  const handleRegionChange = ({ target }) => {
    const nextRegion = target.value;
    if (!VALID_REGION_CODES.has(nextRegion)) return;
    setWatchRegion(nextRegion);
    try {
      localStorage.setItem(WATCH_REGION_STORAGE_KEY, nextRegion);
    } catch {
      // Ignore storage quota or privacy-mode write errors.
    }
  };

  const handleRetry = () => {
    startLoad();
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

  const regionOption =
    WATCH_REGIONS.find((region) => region.code === watchRegion) || WATCH_REGIONS[0];
  const regionName = regionOption.label.replace(/\s*\([A-Z]{2}\)$/, "");
  const regionData = watchProviders?.[watchRegion] || null;
  const providerSections = PROVIDER_GROUPS.map((group) => ({
    ...group,
    items: uniqueProviders(regionData?.[group.key]),
  })).filter((group) => group.items.length > 0);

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
        <DetailSkeleton />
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

              {(credits.directors.length > 0 || credits.writers.length > 0) && (
                <dl className="detail-crew-row">
                  {credits.directors.length > 0 && (
                    <div className="detail-crew-item">
                      <dt className="detail-label">Dirección</dt>
                      <dd>{credits.directors.join(", ")}</dd>
                    </div>
                  )}
                  {credits.writers.length > 0 && (
                    <div className="detail-crew-item">
                      <dt className="detail-label">Guion</dt>
                      <dd>{credits.writers.join(", ")}</dd>
                    </div>
                  )}
                </dl>
              )}

              {credits.cast.length > 0 && (
                <section className="detail-section" aria-labelledby="detail-cast-heading">
                  <h2 id="detail-cast-heading" className="detail-section-title">
                    Reparto principal
                  </h2>
                  <ul className="detail-cast-grid">
                    {credits.cast.map((member) => (
                      <CastCard key={member.id || member.name} member={member} />
                    ))}
                  </ul>
                </section>
              )}
              </div>
            </article>

            <aside className="detail-zone-watch" aria-labelledby="watch-providers-heading">
              <h2 id="watch-providers-heading" className="detail-watch-title">
                Dónde verla
              </h2>

              <div className="detail-region-control">
                <label htmlFor={regionSelectId} className="sr-only">
                  País para disponibilidad
                </label>
                <select
                  id={regionSelectId}
                  className="filter-select detail-region-select"
                  value={watchRegion}
                  onChange={handleRegionChange}
                >
                  {WATCH_REGIONS.map((region) => (
                    <option key={region.code} value={region.code}>
                      {region.label}
                    </option>
                  ))}
                </select>
              </div>

              {watchProvidersError ? (
                <p className="detail-watch-empty detail-watch-empty--error">
                  No pudimos consultar la disponibilidad de streaming en este momento.
                </p>
              ) : providerSections.length > 0 ? (
                <div className="detail-provider-sections">
                  {providerSections.map((group) => (
                    <div key={group.key} className="detail-provider-group">
                      <span className="detail-label">{group.label}</span>
                      <ul className="detail-provider-list">
                        {group.items.map((provider) => (
                          <ProviderChip key={provider.provider_id} provider={provider} />
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="detail-watch-empty">
                  No encontramos opciones de streaming, alquiler ni compra registradas en{" "}
                  {regionName}. Probá seleccionar otro país.
                </p>
              )}

              {regionData?.link && (
                <a
                  href={regionData.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="detail-justwatch-link"
                >
                  <span>Ver opciones en JustWatch</span>
                  <ExternalLinkIcon size={14} />
                </a>
              )}

              <p className="detail-watch-attribution">
                Datos de disponibilidad provistos por JustWatch vía TMDB.
              </p>
            </aside>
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
