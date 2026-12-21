/* eslint-disable react/prop-types */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  BookmarkIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ListIcon,
  NoteIcon,
  PlusIcon,
} from "../../../shared/components/Icons";
import { MAX_NOTE_LENGTH } from "../utils/collectionStore";

const NOTE_SAVE_DELAY_MS = 400;

export const CollectionControls = ({
  movie,
  entry,
  lists = [],
  movieListIds = [],
  compact = false,
  onToggleWatchlist,
  onToggleWatched,
  onRateMovie,
  onSaveNote,
  onToggleMovieInList,
  onCreateList,
}) => {
  const ratingId = useId();
  const listInputId = useId();
  const noteId = useId();

  const movieId = movie?.id ?? null;
  const savedNote = typeof entry?.note === "string" ? entry.note : "";

  const [newListName, setNewListName] = useState("");
  const [listError, setListError] = useState("");
  const [draftNote, setDraftNote] = useState(savedNote);
  const [noteStatus, setNoteStatus] = useState("idle");

  const noteTimerRef = useRef(null);
  const pendingSaveRef = useRef(null);
  const latestOnSaveNoteRef = useRef(onSaveNote);
  latestOnSaveNoteRef.current = onSaveNote;

  const flushPendingNote = useCallback(() => {
    if (noteTimerRef.current !== null) {
      clearTimeout(noteTimerRef.current);
      noteTimerRef.current = null;
    }
    const pending = pendingSaveRef.current;
    pendingSaveRef.current = null;
    if (pending?.movie) {
      latestOnSaveNoteRef.current?.(pending.movie, pending.draft);
    }
  }, []);

  useEffect(() => {
    setDraftNote(savedNote);
    setNoteStatus("idle");
    return () => {
      flushPendingNote();
    };
    // Only reset draft when switching movies; external savedNote updates are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId, flushPendingNote]);

  useEffect(() => {
    if (noteTimerRef.current === null && pendingSaveRef.current === null) {
      setDraftNote(savedNote);
    }
  }, [savedNote]);

  if (!movie) return null;

  const isWatchlist = entry?.status === "watchlist";
  const isWatched = entry?.status === "watched";
  const rating = typeof entry?.rating === "number" ? entry.rating : 0;
  const hasNote = draftNote.trim().length > 0;

  const handleRatingChange = ({ target }) => {
    const val = Number(target.value);
    onRateMovie?.(movie, val === 0 ? null : val);
  };

  const handleNoteChange = ({ target }) => {
    const nextValue = target.value.slice(0, MAX_NOTE_LENGTH);
    setDraftNote(nextValue);
    setNoteStatus("saving");
    pendingSaveRef.current = { movie, draft: nextValue };

    if (noteTimerRef.current !== null) {
      clearTimeout(noteTimerRef.current);
    }

    noteTimerRef.current = setTimeout(() => {
      flushPendingNote();
      setNoteStatus(nextValue.trim() ? "saved" : "idle");
    }, NOTE_SAVE_DELAY_MS);
  };

  const handleNoteBlur = () => {
    if (noteTimerRef.current !== null || pendingSaveRef.current !== null) {
      const hasContent = draftNote.trim().length > 0;
      flushPendingNote();
      setNoteStatus(hasContent ? "saved" : "idle");
    }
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

  const noteStatusLabel =
    noteStatus === "saving"
      ? "Guardando..."
      : noteStatus === "saved"
        ? "Guardada"
        : "";

  const noteContent = (
    <div className="personal-note-body">
      <div className="personal-note-head">
        <label htmlFor={noteId} className="detail-label">
          Mi nota
        </label>
        <div className="personal-note-meta">
          {noteStatusLabel && (
            <span className="personal-note-status" role="status">
              {noteStatusLabel}
            </span>
          )}
          <span className="personal-note-count">
            {draftNote.length} / {MAX_NOTE_LENGTH}
          </span>
        </div>
      </div>
      <textarea
        id={noteId}
        className="personal-note-textarea"
        rows={compact ? 3 : 4}
        maxLength={MAX_NOTE_LENGTH}
        placeholder="Escribí una nota personal sobre esta película..."
        value={draftNote}
        onChange={handleNoteChange}
        onBlur={handleNoteBlur}
      />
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
        <>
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

          <details className="collection-lists-disclosure">
            <summary className="collection-lists-summary">
              <NoteIcon size={15} />
              <span>Nota personal{hasNote ? " · Guardada" : ""}</span>
              <ChevronRightIcon size={15} className="collection-lists-chevron" />
            </summary>
            {noteContent}
          </details>
        </>
      ) : (
        <>
          <div className="collection-lists-section">
            <div className="collection-lists-heading">
              <ListIcon size={15} />
              <span className="detail-label">Mis listas</span>
            </div>
            {listsContent}
          </div>

          <div className="personal-note-section">{noteContent}</div>
        </>
      )}
    </div>
  );
};
