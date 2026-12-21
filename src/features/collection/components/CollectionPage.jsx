/* eslint-disable react/prop-types */
import { useEffect, useId, useRef, useState } from "react";
import {
  getCollectionCounts,
  getMoviesForShelf,
  getOrderedLists,
} from "../utils/collectionStore";
import {
  BookmarkIcon,
  CheckCircleIcon,
  DownloadIcon,
  ListIcon,
  PlusIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
} from "../../../shared/components/Icons";
import { MovieCard } from "../../catalog/components/MovieCard";

const CORE_TABS = [
  { id: "watchlist", label: "Quiero ver" },
  { id: "watched", label: "Vistas" },
  { id: "favorites", label: "Favoritas" },
];

const EMPTY_COPY = {
  watchlist: {
    title: "Todavía no agregaste películas para ver",
    description: "Guardá títulos nunca vistos desde cualquier vista rápida o ficha completa.",
    icon: BookmarkIcon,
  },
  watched: {
    title: "Todavía no marcaste películas como vistas",
    description: "Marcá una película como vista o puntuala de 1 a 10 para llevar tu registro.",
    icon: CheckCircleIcon,
  },
  favorites: {
    title: "Todavía no guardaste favoritas",
    description: "Tocá la estrella en cualquier póster para armar tu selección destacada.",
    icon: StarIcon,
  },
};

export const CollectionPage = ({
  collection,
  selectedMovieId = null,
  onSelectMovie,
  onToggleFavorite,
  onCreateList,
  onDeleteList,
  onExportBackup,
  onImportBackup,
  onExplore,
}) => {
  const sortSelectId = useId();
  const newListInputId = useId();
  const importModeId = useId();
  const fileInputRef = useRef(null);
  const tabRefs = useRef({});
  const [sortBy, setSortBy] = useState("recent");
  const [newListName, setNewListName] = useState("");
  const [listError, setListError] = useState("");
  const [importMode, setImportMode] = useState("merge");
  const [backupMessage, setBackupMessage] = useState("");
  const [backupError, setBackupError] = useState("");

  const counts = getCollectionCounts(collection);
  const lists = getOrderedLists(collection);

  const [activeView, setActiveView] = useState(() => {
    if (counts.watchlist > 0) return "watchlist";
    if (counts.watched > 0) return "watched";
    return "favorites";
  });

  useEffect(() => {
    if (activeView.startsWith("list:")) {
      const listId = activeView.slice(5);
      if (!collection.lists[listId]) {
        setActiveView("favorites");
      }
    }
  }, [activeView, collection.lists]);

  const activeListId = activeView.startsWith("list:") ? activeView.slice(5) : null;
  const activeList = activeListId ? collection.lists[activeListId] || null : null;
  const shelfItems = getMoviesForShelf(collection, activeView, sortBy);

  const tabCounts = {
    watchlist: counts.watchlist,
    watched: counts.watched,
    favorites: counts.favorites,
  };

  const selectCoreTab = (tabId, shouldFocus = false) => {
    setActiveView(tabId);
    const el = tabRefs.current[tabId];
    if (el) {
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
      if (shouldFocus) el.focus();
    }
  };

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % CORE_TABS.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (currentIndex - 1 + CORE_TABS.length) % CORE_TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = CORE_TABS.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    selectCoreTab(CORE_TABS[nextIndex].id, true);
  };

  const handleCreateListSubmit = (event) => {
    event.preventDefault();
    const result = onCreateList?.(newListName);
    if (result?.error) {
      setListError(result.error);
      return;
    }
    setListError("");
    setNewListName("");
    if (result?.list?.id) {
      setActiveView(`list:${result.list.id}`);
    }
  };

  const handleDeleteList = (list) => {
    onDeleteList?.(list.id);
    if (activeListId === list.id) {
      setActiveView("favorites");
    }
  };

  const handleExportBackup = () => {
    const payload = onExportBackup?.();
    if (!payload) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `cineradar-coleccion-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setBackupError("");
    setBackupMessage("Respaldo JSON descargado.");
  };

  const handleImportFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const result = onImportBackup?.(text, { mode: importMode });
      if (result?.error) {
        setBackupMessage("");
        setBackupError(result.error);
        return;
      }

      const moviesCount = result?.summary?.moviesCount ?? 0;
      const listsCount = result?.summary?.listsCount ?? 0;
      const moviesLabel = moviesCount === 1 ? "película" : "películas";
      const listsLabel = listsCount === 1 ? "lista" : "listas";
      const verb = result?.summary?.mode === "replace" ? "restaurado" : "fusionado";

      setBackupError("");
      setBackupMessage(
        `Respaldo ${verb}: ${moviesCount} ${moviesLabel} y ${listsCount} ${listsLabel}.`
      );
    } catch {
      setBackupMessage("");
      setBackupError("No pudimos leer el archivo seleccionado.");
    }
  };

  const emptyMeta = activeList
    ? {
        title: `La lista «${activeList.name}» está vacía`,
        description: "Sumá películas desde la vista rápida o la ficha completa de cualquier título.",
        icon: ListIcon,
      }
    : EMPTY_COPY[activeView] || EMPTY_COPY.favorites;
  const EmptyIcon = emptyMeta.icon;

  return (
    <section className="collection-page" aria-labelledby="collection-heading">
      <div className="collection-topbar">
        <div className="collection-top-left">
          <h1 id="collection-heading" className="page-title">
            Mi colección
          </h1>

          <div
            role="tablist"
            aria-label="Estantes de Mi colección"
            className="collection-tablist"
          >
            {CORE_TABS.map((tab, index) => {
              const selected = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`collection-tab-${tab.id}`}
                  ref={(node) => {
                    tabRefs.current[tab.id] = node;
                  }}
                  type="button"
                  role="tab"
                  className="collection-tab"
                  aria-selected={selected}
                  tabIndex={selected || (activeList && index === 0) ? 0 : -1}
                  onClick={() => selectCoreTab(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  <span>{tab.label}</span>
                  <span className="collection-tab-count">{tabCounts[tab.id]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="collection-sort-control">
          <label htmlFor={sortSelectId} className="sr-only">
            Ordenar colección
          </label>
          <select
            id={sortSelectId}
            className="filter-select"
            value={sortBy}
            onChange={({ target }) => setSortBy(target.value)}
          >
            <option value="recent">Orden: Recientes</option>
            <option value="rating_desc">Orden: Mi puntuación</option>
            <option value="tmdb_desc">Orden: Calificación TMDB</option>
            <option value="title_asc">Orden: Título A–Z</option>
          </select>
        </div>
      </div>

      <div className="collection-layout">
        <div
          className="collection-shelf"
          role={activeList ? "region" : "tabpanel"}
          aria-labelledby={
            activeList ? "collection-active-list-title" : `collection-tab-${activeView}`
          }
          tabIndex={shelfItems.length === 0 ? 0 : undefined}
        >
          {activeList && (
            <div className="collection-list-banner">
              <div className="collection-list-banner-title">
                <h2 id="collection-active-list-title">{activeList.name}</h2>
                <span className="results-count">{shelfItems.length}</span>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleDeleteList(activeList)}
              >
                <TrashIcon size={15} />
                <span>Eliminar lista</span>
              </button>
            </div>
          )}

          {shelfItems.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon" aria-hidden="true">
                <EmptyIcon size={24} />
              </span>
              <h2>{emptyMeta.title}</h2>
              <p>{emptyMeta.description}</p>
              <button type="button" className="btn-primary" onClick={onExplore}>
                Explorar catálogo
              </button>
            </div>
          ) : (
            <div className="collection-grid">
              {shelfItems.map(({ movie, entry }) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  isSelected={selectedMovieId === movie.id}
                  favorite={entry.favorite}
                  personalRating={entry.rating}
                  watchStatus={entry.status}
                  onSelect={onSelectMovie}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          )}
        </div>

        <aside className="collection-lists-rail" aria-labelledby="lists-rail-heading">
          <h2 id="lists-rail-heading" className="collection-rail-title">
            Mis listas
          </h2>

          <form className="collection-new-list-form" onSubmit={handleCreateListSubmit}>
            <label htmlFor={newListInputId} className="sr-only">
              Nombre de la nueva lista
            </label>
            <input
              id={newListInputId}
              type="text"
              className="collection-list-input"
              placeholder="Nueva lista..."
              value={newListName}
              onChange={(event) => {
                setNewListName(event.target.value);
                if (listError) setListError("");
              }}
            />
            <button type="submit" className="btn-primary collection-create-btn">
              <PlusIcon size={15} />
              <span>Crear</span>
            </button>
          </form>

          {listError && (
            <p className="collection-list-error" role="alert">
              {listError}
            </p>
          )}

          {lists.length > 0 ? (
            <ul className="collection-list-items">
              {lists.map((list) => {
                const isSelected = activeListId === list.id;
                return (
                  <li
                    key={list.id}
                    className={`collection-list-row${isSelected ? " is-active" : ""}`}
                  >
                    <button
                      type="button"
                      className="collection-list-btn"
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => setActiveView(`list:${list.id}`)}
                    >
                      <span className="collection-list-name">{list.name}</span>
                      <span className="collection-list-count">{list.movieIds.length}</span>
                    </button>
                    <button
                      type="button"
                      className="collection-list-delete"
                      aria-label={`Eliminar lista ${list.name}`}
                      onClick={() => handleDeleteList(list)}
                    >
                      <TrashIcon size={14} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="collection-lists-empty">
              Todavía no creaste listas personalizadas.
            </p>
          )}

          <div className="collection-rail-footer">
            {counts.ratedCount > 0 && (
              <p className="collection-average">
                Promedio personal:{" "}
                <strong>{counts.averageRating.toFixed(1)} / 10</strong>{" "}
                <span>({counts.ratedCount})</span>
              </p>
            )}
            <p className="collection-rule-note">
              Quiero ver guarda solo películas nunca vistas. Si querés volver a ver una
              película vista, sumala a una lista como «Para rever».
            </p>
          </div>

          <div className="collection-backup-section">
            <label htmlFor={importModeId} className="detail-label">
              Respaldo local
            </label>
            <select
              id={importModeId}
              className="filter-select collection-backup-select"
              aria-label="Modo de importación"
              value={importMode}
              onChange={({ target }) => {
                setImportMode(target.value);
                setBackupError("");
                setBackupMessage("");
              }}
            >
              <option value="merge">Al importar: Fusionar</option>
              <option value="replace">Al importar: Reemplazar</option>
            </select>

            {importMode === "replace" && (
              <p className="collection-backup-warning">
                Reemplazar sobrescribe tu colección actual en este navegador.
              </p>
            )}

            <div className="collection-backup-actions">
              <button
                type="button"
                className="btn-secondary collection-backup-btn"
                onClick={handleExportBackup}
              >
                <DownloadIcon size={15} />
                <span>Exportar JSON</span>
              </button>
              <button
                type="button"
                className="btn-secondary collection-backup-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadIcon size={15} />
                <span>Importar JSON</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Importar archivo de respaldo JSON"
              onChange={handleImportFileChange}
            />

            {backupError && (
              <p className="collection-list-error" role="alert">
                {backupError}
              </p>
            )}
            {backupMessage && (
              <p className="collection-backup-status" role="status">
                {backupMessage}
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};
