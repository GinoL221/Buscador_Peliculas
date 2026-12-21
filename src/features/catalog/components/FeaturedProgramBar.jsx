/* eslint-disable react/prop-types */
import { formatRuntime } from "../../../shared/utils/format";

export const FeaturedProgramBar = ({
  movie,
  details = null,
  detailsLoading = false,
  loading = false,
  onOpenQuickView,
}) => {
  if (loading) {
    return (
      <div className="program-slate program-slate--skeleton" aria-hidden="true">
        <div className="program-seg">
          <div className="skeleton-line skeleton-line--label skeleton-shimmer" />
          <div className="skeleton-line skeleton-line--value skeleton-shimmer" />
        </div>
        <div className="program-seg">
          <div className="skeleton-line skeleton-line--label skeleton-shimmer" />
          <div className="skeleton-line skeleton-line--short skeleton-shimmer" />
        </div>
        <div className="program-seg">
          <div className="skeleton-line skeleton-line--label skeleton-shimmer" />
          <div className="skeleton-line skeleton-line--short skeleton-shimmer" />
        </div>
        <div className="program-seg">
          <div className="skeleton-line skeleton-line--label skeleton-shimmer" />
          <div className="skeleton-line skeleton-line--short skeleton-shimmer" />
        </div>
        <div className="program-seg">
          <div className="skeleton-line skeleton-line--label skeleton-shimmer" />
          <div className="skeleton-line skeleton-line--value skeleton-shimmer" />
        </div>
        <div className="program-cta">
          <div className="skeleton-line skeleton-line--btn skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (!movie) return null;

  const title = movie.title || movie.original_title || "Sin título";
  const rating =
    typeof movie.vote_average === "number" && movie.vote_average > 0
      ? `${movie.vote_average.toFixed(1)} / 10`
      : "—";
  const releaseYear = movie.release_date ? movie.release_date.slice(0, 4) : "—";
  const runtimeLabel = formatRuntime(details?.runtime) || "—";
  const genresLabel =
    Array.isArray(details?.genres) && details.genres.length > 0
      ? details.genres
          .slice(0, 2)
          .map((genre) => genre.name)
          .join(" · ")
      : "—";

  return (
    <aside className="program-slate" aria-label="Función destacada">
      <div className="program-seg program-seg--title">
        <span className="program-label">Función destacada</span>
        <strong className="program-value program-value--title">{title}</strong>
      </div>

      <div className="program-seg program-seg--accent">
        <span className="program-label">Calificación</span>
        <strong className="program-value">{rating}</strong>
      </div>

      <div className="program-seg">
        <span className="program-label">Estreno</span>
        <strong className="program-value">{releaseYear}</strong>
      </div>

      <div className="program-seg">
        <span className="program-label">Duración</span>
        {detailsLoading ? (
          <span className="skeleton-line skeleton-line--short skeleton-shimmer" aria-hidden="true" />
        ) : (
          <strong className="program-value">{runtimeLabel}</strong>
        )}
      </div>

      <div className="program-seg">
        <span className="program-label">Géneros</span>
        {detailsLoading ? (
          <span className="skeleton-line skeleton-line--value skeleton-shimmer" aria-hidden="true" />
        ) : (
          <strong className="program-value program-value--genres">{genresLabel}</strong>
        )}
      </div>

      <div className="program-cta">
        <button
          type="button"
          className="btn-primary"
          onClick={() => onOpenQuickView(movie)}
        >
          Ver vista rápida
        </button>
      </div>
    </aside>
  );
};
