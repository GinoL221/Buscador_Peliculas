/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router";
import "./styles/layout.css";
import "../features/catalog/catalog.css";
import "../features/movie-detail/movie-detail.css";
import "../features/collection/collection.css";
import { CatalogPage } from "../features/catalog/components/CatalogPage";
import { FilterBar } from "../features/catalog/components/FilterBar";
import { useCatalogSearch } from "../features/catalog/hooks/useCatalogSearch";
import { useHomeCatalog } from "../features/catalog/hooks/useHomeCatalog";
import { CollectionPage } from "../features/collection/components/CollectionPage";
import { useCollection } from "../features/collection/hooks/useCollection";
import { MovieDetailPage } from "../features/movie-detail/components/MovieDetailPage";
import { MovieQuickView } from "../features/movie-detail/components/MovieQuickView";
import { Navbar } from "../shared/components/Navbar";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";
import {
  COLLECTION_PATH,
  getMoviePath,
  parseMovieId,
  parseMovieIdFromPath,
} from "../shared/utils/routing";

const MovieDetailRoute = ({
  getEntry,
  getListIds,
  orderedLists,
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
  const { id } = useParams();
  const location = useLocation();
  const movieId = parseMovieId(id);

  if (movieId === null) {
    return <Navigate to="/" replace />;
  }

  const initialMovie = location.state?.initialMovie ?? null;
  const detailEntry = getEntry(movieId);
  const detailListIds = getListIds(movieId);

  return (
    <MovieDetailPage
      movieId={movieId}
      initialMovie={initialMovie}
      favorite={detailEntry.favorite}
      entry={detailEntry}
      lists={orderedLists}
      movieListIds={detailListIds}
      isFavorite={isFavorite}
      onToggleFavorite={onToggleFavorite}
      onToggleWatchlist={onToggleWatchlist}
      onToggleWatched={onToggleWatched}
      onRateMovie={onRateMovie}
      onSaveNote={onSaveNote}
      onToggleMovieInList={onToggleMovieInList}
      onCreateList={onCreateList}
      onBack={onBack}
      onOpenMovie={onOpenMovie}
      onTitleChange={onTitleChange}
    />
  );
};

export const App = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [detailMeta, setDetailMeta] = useState({ title: "", overview: "" });

  const catalogScrollYRef = useRef(0);
  const inAppNavDepthRef = useRef(0);
  const prevPathnameRef = useRef(location.pathname);

  const routeMovieId = parseMovieIdFromPath(location.pathname);
  const isCollectionRoute = location.pathname === COLLECTION_PATH;

  useEffect(() => {
    const prevPathname = prevPathnameRef.current;
    prevPathnameRef.current = location.pathname;

    if (prevPathname === location.pathname) return;

    setSelectedMovie(null);

    const wasDetail = parseMovieIdFromPath(prevPathname) !== null;
    const isDetail = parseMovieIdFromPath(location.pathname) !== null;

    if (wasDetail && !isDetail) {
      inAppNavDepthRef.current = Math.max(0, inAppNavDepthRef.current - 1);
      setDetailMeta({ title: "", overview: "" });
      const restoreY = catalogScrollYRef.current;
      requestAnimationFrame(() => window.scrollTo(0, restoreY));
    }
  }, [location.pathname]);

  const navigateToMovie = useCallback(
    (movieOrId) => {
      const isObject = typeof movieOrId === "object" && movieOrId !== null;
      const nextId = parseMovieId(isObject ? movieOrId.id : movieOrId);
      if (nextId === null) return;

      if (routeMovieId === null) {
        catalogScrollYRef.current = window.scrollY;
      }

      setSelectedMovie(null);
      inAppNavDepthRef.current += 1;
      setDetailMeta({
        title: isObject ? movieOrId.title || movieOrId.original_title || "" : "",
        overview: isObject ? movieOrId.overview || "" : "",
      });
      navigate(getMoviePath(nextId), {
        state: {
          initialMovie: isObject ? movieOrId : null,
          fromInApp: true,
        },
      });
    },
    [navigate, routeMovieId]
  );

  const navigateBackToCatalog = useCallback(() => {
    if (inAppNavDepthRef.current > 0 && location.state?.fromInApp) {
      navigate(-1);
      return;
    }
    setDetailMeta({ title: "", overview: "" });
    navigate("/");
  }, [location.state, navigate]);

  const handleDetailTitleChange = useCallback((nextTitle, nextOverview = "") => {
    setDetailMeta({ title: nextTitle || "", overview: nextOverview || "" });
  }, []);

  const {
    collection,
    counts: collectionCounts,
    orderedLists,
    isFavorite,
    getEntry,
    getListIds,
    toggleFavorite,
    toggleWatchlist,
    toggleWatched,
    rateMovie,
    setNote,
    createList,
    deleteList,
    toggleMovieInList,
    exportBackup,
    importBackup,
  } = useCollection();

  const {
    homeMovies,
    isHomeLoading,
    homeError,
    featuredMovieId,
    featuredDetails,
    isFeaturedDetailsLoading,
    reloadHome,
  } = useHomeCatalog();

  const handleResultsReady = useCallback(() => {
    setSelectedMovie(null);
  }, []);

  const handleSearchReset = useCallback(() => {
    setSelectedMovie(null);
  }, []);

  const {
    search,
    filters,
    showFilters,
    toggleFilters,
    movieList,
    isSearchActive,
    isSearching,
    errorMsg,
    activeFilters,
    activeFilterCount,
    resultsTitle,
    handleInputChange,
    handleSubmit,
    handleFilterChange,
    handleClearFilters,
    resetSearch,
    cancelPendingSearch,
    clearSearchForCollection,
  } = useCatalogSearch({
    onResultsReady: handleResultsReady,
    onReset: handleSearchReset,
  });

  const handleGoHome = () => {
    resetSearch();
  };

  const handleShowExplore = () => {
    cancelPendingSearch();
    setSelectedMovie(null);
  };

  const handleShowCollection = () => {
    clearSearchForCollection();
    setSelectedMovie(null);
  };

  const handleSelectMovie = useCallback((movie) => {
    setSelectedMovie(movie);
  }, []);

  const handleCloseQuickView = useCallback(() => {
    setSelectedMovie(null);
  }, []);

  useDocumentMeta({
    routeMovieId,
    detailMeta,
    selectedMovie,
    showFavorites: isCollectionRoute,
    isSearchActive,
    search,
  });

  const quickViewEntry = selectedMovie ? getEntry(selectedMovie.id) : null;
  const quickViewListIds = selectedMovie ? getListIds(selectedMovie.id) : [];

  return (
    <div className="app-shell">
      <Navbar
        search={search}
        onSearchChange={handleInputChange}
        onSubmit={handleSubmit}
        favoritesCount={collectionCounts.total}
        showFilters={showFilters}
        activeFilterCount={activeFilterCount}
        onGoHome={handleGoHome}
        onShowExplore={handleShowExplore}
        onShowCollection={handleShowCollection}
        onToggleFilters={toggleFilters}
      />

      {showFilters && (
        <FilterBar
          filters={filters}
          hasActive={activeFilters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
        />
      )}

      <main className="app-main">
        <Routes>
          <Route
            path="/"
            element={
              <CatalogPage
                isSearchActive={isSearchActive}
                isSearching={isSearching}
                resultsTitle={resultsTitle}
                movieList={movieList}
                errorMsg={errorMsg}
                homeMovies={homeMovies}
                isHomeLoading={isHomeLoading}
                homeError={homeError}
                featuredMovieId={featuredMovieId}
                featuredDetails={featuredDetails}
                isFeaturedDetailsLoading={isFeaturedDetailsLoading}
                selectedMovieId={selectedMovie?.id ?? null}
                isFavorite={isFavorite}
                onSelectMovie={handleSelectMovie}
                onToggleFavorite={toggleFavorite}
                onResetSearch={() => resetSearch()}
                onReloadHome={reloadHome}
              />
            }
          />
          <Route
            path={COLLECTION_PATH}
            element={
              <CollectionPage
                collection={collection}
                selectedMovieId={selectedMovie?.id ?? null}
                onSelectMovie={handleSelectMovie}
                onToggleFavorite={toggleFavorite}
                onCreateList={createList}
                onDeleteList={deleteList}
                onExportBackup={exportBackup}
                onImportBackup={importBackup}
                onExplore={() => navigate("/")}
              />
            }
          />
          <Route
            path="/pelicula/:id"
            element={
              <MovieDetailRoute
                getEntry={getEntry}
                getListIds={getListIds}
                orderedLists={orderedLists}
                isFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
                onToggleWatchlist={toggleWatchlist}
                onToggleWatched={toggleWatched}
                onRateMovie={rateMovie}
                onSaveNote={setNote}
                onToggleMovieInList={toggleMovieInList}
                onCreateList={createList}
                onBack={navigateBackToCatalog}
                onOpenMovie={navigateToMovie}
                onTitleChange={handleDetailTitleChange}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <MovieQuickView
        movie={selectedMovie}
        favorite={Boolean(quickViewEntry?.favorite)}
        entry={quickViewEntry}
        lists={orderedLists}
        movieListIds={quickViewListIds}
        onToggleFavorite={toggleFavorite}
        onToggleWatchlist={toggleWatchlist}
        onToggleWatched={toggleWatched}
        onRateMovie={rateMovie}
        onSaveNote={setNote}
        onToggleMovieInList={toggleMovieInList}
        onCreateList={createList}
        onOpenFullDetail={navigateToMovie}
        onClose={handleCloseQuickView}
      />
    </div>
  );
};
