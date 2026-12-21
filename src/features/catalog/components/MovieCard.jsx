/* eslint-disable react/prop-types */
import { useState } from "react";
import { FilmIcon, StarIcon } from "../../../shared/components/Icons";

export const MovieCard = ({
  movie,
  compact = false,
  isSelected = false,
  isFeatured = false,
  favorite = false,
  personalRating = null,
  watchStatus = null,
  onSelect,
  onToggleFavorite,
}) => {
  const [imgError, setImgError] = useState(false);
  const title = movie.title || movie.original_title || "Sin título";
  const releaseYear = movie.release_date ? movie.release_date.slice(0, 4) : "";
  const ratingText =
    typeof movie.vote_average === "number" && movie.vote_average > 0
      ? movie.vote_average.toFixed(1)
      : "N/A";
  const accessibleParts = [`Ver detalles de ${title}`];
  if (releaseYear) accessibleParts.push(releaseYear);
  if (ratingText !== "N/A") accessibleParts.push(`calificación ${ratingText}`);

  return (
    <article
      className={`movie-card${compact ? " movie-card--row" : ""}${
        isSelected || isFeatured ? " is-selected" : ""
      }${isFeatured ? " is-featured" : ""}`}
    >
      <div className="movie-card-media">
        <button
          type="button"
          className="movie-card-trigger"
          onClick={() => onSelect(movie)}
          aria-label={accessibleParts.join(", ")}
        >
          {movie.poster_path && !imgError ? (
            <img
              src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              alt={title}
              loading="lazy"
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="poster-fallback" aria-hidden="true">
              <FilmIcon size={28} />
              <span>Sin póster</span>
            </span>
          )}

          <span className="movie-rating-pill" aria-hidden="true">
            <StarIcon size={12} filled />
            <span>{ratingText}</span>
          </span>
        </button>

        <button
          type="button"
          className={`fav-btn${favorite ? " is-active" : ""}`}
          onClick={() => onToggleFavorite(movie)}
          aria-label={favorite ? "Quitar de favoritos" : "Agregar a favoritos"}
          aria-pressed={favorite}
          title={favorite ? "Quitar de favoritos" : "Agregar a favoritos"}
        >
          <StarIcon size={15} filled={favorite} />
        </button>
      </div>

      <div className="movie-card-meta">
        <h3 className="movie-card-title">
          <button
            type="button"
            className="movie-card-title-btn"
            onClick={() => onSelect(movie)}
          >
            {title}
          </button>
        </h3>
        {releaseYear && <span className="movie-card-year">{releaseYear}</span>}
        {(personalRating !== null || watchStatus) && (
          <div className="movie-card-collection-meta">
            {personalRating !== null && (
              <span className="movie-personal-badge">Mi nota {personalRating}/10</span>
            )}
            {watchStatus && (
              <span className="movie-status-badge">
                {watchStatus === "watched" ? "Vista" : "Quiero ver"}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

export const MovieCardSkeleton = ({ compact = false }) => (
  <div
    className={`movie-card movie-card--skeleton${compact ? " movie-card--row" : ""}`}
    aria-hidden="true"
  >
    <div className="skeleton-poster skeleton-shimmer" />
    <div className="movie-card-meta">
      <div className="skeleton-line skeleton-line--title skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--year skeleton-shimmer" />
    </div>
  </div>
);
