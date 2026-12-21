/* eslint-disable react/prop-types */
import { useId, useState } from "react";
import { BookmarkIcon, CheckCircleIcon, ChevronRightIcon, ListIcon, PlusIcon } from "../../../shared/components/Icons";

export const CollectionControls = ({
  movie,
  entry,
  lists = [],
  movieListIds = [],
  compact = false,
  onToggleWatchlist,
  onToggleWatched,
  onRateMovie,
  onToggleMovieInList,
  onCreateList,
}) => {
  const ratingId = useId();
  const listInputId = useId();
  const [newListName, setNewListName] = useState("");
  const [listError, setListError] = useState("");

  if (!movie) return null;

  const isWatchlist = entry?.status === "watchlist";
  const isWatched = entry?.status === "watched";
  const rating = typeof entry?.rating === "number" ? entry.rating : 0;

  const handleRatingChange = ({ target }) => {
    const val = Number(target.value);
    onRateMovie?.(movie, val === 0 ? null : val);
  };

  const handleCreateSubmit = (event) => {
    event.preventDefault();
    const result = onCreateList?.(newListName, movie);
    if (result?.error) {
      setListError(result.error);
      return;
    }
    setListError("");
    setNewListName("");
  };

  const listsContent = (
    <div className="collection-lists-body">
      {lists.length > 0 ? (
        <ul className="collection-list-chips" aria-label="Listas personalizadas">
          {lists.map((list) => {
            const active = movieListIds.includes(list.id);
            return (
              <li key={list.id}>
                <button
                  type="button"
                  className={`collection-list-chip${active ? " is-active" : ""}`}
                  aria-pressed={active}
                  onClick={() => onToggleMovieInList?.(list.id, movie)}
                >
                  <span>{list.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="collection-lists-empty">
          Creá una lista (ej. Para rever) para organizar tus películas.
        </p>
      )}

      <form className="collection-inline-create" onSubmit={handleCreateSubmit}>
        <label htmlFor={listInputId} className="sr-only">
          Nueva lista para esta película
        </label>
        <input
          id={listInputId}
          type="text"
          className="collection-list-input"
          placeholder="Nueva lista..."
          value={newListName}
          onChange={(event) => {
            setNewListName(event.target.value);
            if (listError) setListError("");
          }}
        />
        <button type="submit" className="btn-secondary collection-inline-submit">
          <PlusIcon size={15} />
          <span>Crear</span>
        </button>
      </form>

      {listError && (
        <p className="collection-list-error" role="alert">
          {listError}
        </p>
      )}
    </div>
  );

  return (
    <div className={`collection-controls${compact ? " is-compact" : ""}`}>
      <div className="collection-status-row" role="group" aria-label="Estado de visualización">
        <button
          type="button"
          className={`collection-status-btn${isWatchlist ? " is-active" : ""}`}
          aria-pressed={isWatchlist}
          onClick={() => onToggleWatchlist?.(movie)}
        >
          <BookmarkIcon size={15} filled={isWatchlist} />
          <span>Quiero ver</span>
        </button>

        <button
          type="button"
          className={`collection-status-btn${isWatched ? " is-active" : ""}`}
          aria-pressed={isWatched}
          onClick={() => onToggleWatched?.(movie)}
        >
          <CheckCircleIcon size={15} />
          <span>{isWatched ? "Vista" : "Marcar vista"}</span>
        </button>
      </div>

      <div className="personal-rating-field">
        <div className="personal-rating-head">
          <label htmlFor={ratingId} className="detail-label">
            Mi puntuación
          </label>
          <div className="personal-rating-meta">
            <output
              htmlFor={ratingId}
              aria-hidden="true"
              className={`personal-rating-output${rating > 0 ? " is-rated" : ""}`}
            >
              {rating > 0 ? `${rating} / 10` : "Sin nota"}
            </output>
            {rating > 0 && (
              <button
                type="button"
                className="personal-rating-clear"
                onClick={() => onRateMovie?.(movie, null)}
              >
                Quitar
              </button>
            )}
          </div>
        </div>
        <input
          id={ratingId}
          type="range"
          className="personal-rating-range"
          min="0"
          max="10"
          step="1"
          value={rating}
          aria-valuetext={rating > 0 ? `${rating} de 10` : "Sin puntuación"}
          onChange={handleRatingChange}
        />
        <span className="personal-rating-hint">
          Puntuar marca la película como vista y la quita de Quiero ver.
        </span>
      </div>

      {compact ? (
        <details className="collection-lists-disclosure">
          <summary className="collection-lists-summary">
            <ListIcon size={15} />
            <span>
              Listas{movieListIds.length > 0 ? ` (${movieListIds.length})` : ""}
            </span>
            <ChevronRightIcon size={15} className="collection-lists-chevron" />
          </summary>
          {listsContent}
        </details>
      ) : (
        <div className="collection-lists-section">
          <div className="collection-lists-heading">
            <ListIcon size={15} />
            <span className="detail-label">Mis listas</span>
          </div>
          {listsContent}
        </div>
      )}
    </div>
  );
};
