import { useCallback, useEffect, useRef, useState } from "react";
import "./MovieApp.css";
import { Navbar } from "./components/Navbar";
import { FilterBar } from "./components/FilterBar";
import { MovieRow } from "./components/MovieRow";
import { MovieCard, MovieCardSkeleton } from "./components/MovieCard";
import { FeaturedProgramBar } from "./components/FeaturedProgramBar";
import { MovieQuickView } from "./components/MovieQuickView";
import { MovieDetailPage } from "./components/MovieDetailPage";
import { CollectionPage } from "./components/CollectionPage";
import { ArrowLeftIcon } from "./components/Icons";
import { useCatalogSearch } from "./hooks/useCatalogSearch";
import { useCollection } from "./hooks/useCollection";
import { useDocumentMeta } from "./hooks/useDocumentMeta";
import { useHomeCatalog } from "./hooks/useHomeCatalog";
import { getMoviePath, parseMovieIdFromPath } from "./utils/routing";

const GRID_SKELETONS = Array.from({ length: 12 }, (_, index) => index);

export const MovieApp = () => {
  const [showFavorites, setShowFavorites] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [routeMovieId, setRouteMovieId] = useState(() =>
    parseMovieIdFromPath(window.location.pathname)
  );
  const [routeInitialMovie, setRouteInitialMovie] = useState(null);
  const [detailMeta, setDetailMeta] = useState({ title: "", overview: "" });

  const catalogScrollYRef = useRef(0);
  const inAppNavDepthRef = useRef(0);

  useEffect(() => {
    const handlePopState = () => {
      const nextMovieId = parseMovieIdFromPath(window.location.pathname);
      setSelectedMovie(null);
      setRouteMovieId(nextMovieId);
      if (nextMovieId === null) {
        inAppNavDepthRef.current = Math.max(0, inAppNavDepthRef.current - 1);
        setRouteInitialMovie(null);
        setDetailMeta({ title: "", overview: "" });
        const restoreY = catalogScrollYRef.current;
        requestAnimationFrame(() => window.scrollTo(0, restoreY));
      } else {
        setRouteInitialMovie(null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const leaveDetailRoute = useCallback(() => {
    if (parseMovieIdFromPath(window.location.pathname) !== null) {
      window.history.pushState({ inApp: true }, "", "/");
    }
    setRouteMovieId(null);
    setRouteInitialMovie(null);
    setDetailMeta({ title: "", overview: "" });
  }, []);

  const navigateToMovie = useCallback(
    (movieOrId) => {
      const isObject = typeof movieOrId === "object" && movieOrId !== null;
      const nextId = isObject ? Number(movieOrId.id) : Number(movieOrId);
      if (!Number.isSafeInteger(nextId) || nextId <= 0) return;

      if (routeMovieId === null) {
        catalogScrollYRef.current = window.scrollY;
      }

      setSelectedMovie(null);
      window.history.pushState({ inApp: true, movieId: nextId }, "", getMoviePath(nextId));
      inAppNavDepthRef.current += 1;
      setRouteInitialMovie(isObject ? movieOrId : null);
      setDetailMeta({
        title: isObject ? movieOrId.title || movieOrId.original_title || "" : "",
        overview: isObject ? movieOrId.overview || "" : "",
      });
      setRouteMovieId(nextId);
    },
    [routeMovieId]
  );

  const navigateBackToCatalog = useCallback(() => {
    if (inAppNavDepthRef.current > 0 && window.history.state?.inApp) {
      window.history.back();
      return;
    }
    window.history.pushState({ inApp: true }, "", "/");
    setRouteMovieId(null);
    setRouteInitialMovie(null);
    setDetailMeta({ title: "", overview: "" });
  }, []);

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
    createList,
    deleteList,
    toggleMovieInList,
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

  const handleBeforeSearch = useCallback(() => {
    leaveDetailRoute();
    setShowFavorites(false);
  }, [leaveDetailRoute]);

  const handleResultsReady = useCallback(() => {
    setSelectedMovie(null);
  }, []);

  const handleSearchReset = useCallback(() => {
    leaveDetailRoute();
    setSelectedMovie(null);
  }, [leaveDetailRoute]);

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
    onBeforeSearch: handleBeforeSearch,
    onResultsReady: handleResultsReady,
    onReset: handleSearchReset,
  });

  const handleGoHome = () => {
    setShowFavorites(false);
    resetSearch();
  };

  const handleShowExplore = () => {
    if (!showFavorites && routeMovieId === null) return;
    cancelPendingSearch();
    leaveDetailRoute();
    setShowFavorites(false);
    setSelectedMovie(null);
  };

  const handleShowFavorites = () => {
    if (showFavorites && routeMovieId === null) return;
    clearSearchForCollection();
    leaveDetailRoute();
    setShowFavorites(true);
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
    showFavorites,
    isSearchActive,
    search,
  });

  const detailEntry = routeMovieId !== null ? getEntry(routeMovieId) : null;
  const detailListIds = routeMovieId !== null ? getListIds(routeMovieId) : [];
  const quickViewEntry = selectedMovie ? getEntry(selectedMovie.id) : null;
  const quickViewListIds = selectedMovie ? getListIds(selectedMovie.id) : [];

  return (
    <div className="app-shell">
      <Navbar
        search={search}
        onSearchChange={handleInputChange}
        onSubmit={handleSubmit}
        showFavorites={showFavorites}
        isDetailView={routeMovieId !== null}
        favoritesCount={collectionCounts.total}
        showFilters={showFilters}
        activeFilterCount={activeFilterCount}
        onGoHome={handleGoHome}
        onShowExplore={handleShowExplore}
        onShowFavorites={handleShowFavorites}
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
        {routeMovieId !== null ? (
          <MovieDetailPage
            movieId={routeMovieId}
            initialMovie={routeInitialMovie}
            favorite={detailEntry.favorite}
            entry={detailEntry}
            lists={orderedLists}
            movieListIds={detailListIds}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
            onToggleWatchlist={toggleWatchlist}
            onToggleWatched={toggleWatched}
            onRateMovie={rateMovie}
            onToggleMovieInList={toggleMovieInList}
            onCreateList={createList}
            onBack={navigateBackToCatalog}
            onOpenMovie={navigateToMovie}
            onTitleChange={handleDetailTitleChange}
          />
        ) : showFavorites ? (
          <CollectionPage
            collection={collection}
            selectedMovieId={selectedMovie?.id ?? null}
            onSelectMovie={handleSelectMovie}
            onToggleFavorite={toggleFavorite}
            onCreateList={createList}
            onDeleteList={deleteList}
            onExplore={handleShowExplore}
          />
        ) : isSearchActive ? (
          <section className="page-section" aria-labelledby="results-heading">
            <div className="view-header">
              <div className="view-header-title">
                <h1 id="results-heading" className="page-title">
                  {resultsTitle}
                </h1>
                {!isSearching && movieList.length > 0 && (
                  <span className="results-count">{movieList.length}</span>
                )}
              </div>

              <button type="button" className="btn-secondary back-home-btn" onClick={resetSearch}>
                <ArrowLeftIcon size={16} />
                <span>Volver al Inicio</span>
              </button>
            </div>

            {isSearching ? (
              <div className="movie-grid" aria-label="Cargando resultados">
                {GRID_SKELETONS.map((key) => (
                  <MovieCardSkeleton key={key} />
                ))}
              </div>
            ) : errorMsg ? (
              <div className="status-banner" role="alert">
                <p>{errorMsg}</p>
              </div>
            ) : (
              <div className="movie-grid">
                {movieList.map((movie) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    isSelected={selectedMovie?.id === movie.id}
                    favorite={isFavorite(movie)}
                    onSelect={handleSelectMovie}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <div className="home-sections">
            <h1 className="sr-only">CineRadar — Explorar películas</h1>
            {homeError && !isHomeLoading ? (
              <div className="status-banner" role="alert">
                <p>{homeError}</p>
                <button type="button" className="btn-secondary" onClick={reloadHome}>
                  Reintentar
                </button>
              </div>
            ) : (
              <>
                <MovieRow
                  title="Tendencias de la Semana"
                  movies={homeMovies.trending}
                  loading={isHomeLoading}
                  selectedMovieId={selectedMovie?.id}
                  featuredMovieId={featuredMovieId}
                  isFavorite={isFavorite}
                  onSelectMovie={handleSelectMovie}
                  onToggleFavorite={toggleFavorite}
                />
                <FeaturedProgramBar
                  movie={homeMovies.trending[0] ?? null}
                  details={featuredDetails}
                  detailsLoading={isFeaturedDetailsLoading}
                  loading={isHomeLoading}
                  onOpenQuickView={handleSelectMovie}
                />
                <MovieRow
                  title="Mejor Calificadas"
                  movies={homeMovies.topRated}
                  loading={isHomeLoading}
                  selectedMovieId={selectedMovie?.id}
                  isFavorite={isFavorite}
                  onSelectMovie={handleSelectMovie}
                  onToggleFavorite={toggleFavorite}
                />
                <MovieRow
                  title="Próximas a Estrenar"
                  movies={homeMovies.upcoming}
                  loading={isHomeLoading}
                  selectedMovieId={selectedMovie?.id}
                  isFavorite={isFavorite}
                  onSelectMovie={handleSelectMovie}
                  onToggleFavorite={toggleFavorite}
                />
                <MovieRow
                  title="Populares"
                  movies={homeMovies.popular}
                  loading={isHomeLoading}
                  selectedMovieId={selectedMovie?.id}
                  isFavorite={isFavorite}
                  onSelectMovie={handleSelectMovie}
                  onToggleFavorite={toggleFavorite}
                />
              </>
            )}
          </div>
        )}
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
        onToggleMovieInList={toggleMovieInList}
        onCreateList={createList}
        onOpenFullDetail={navigateToMovie}
        onClose={handleCloseQuickView}
      />
    </div>
  );
};
