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
import {
  COLLECTION_PATH,
  getMoviePath,
  parseMovieId,
  parseMovieIdFromPath,
} from "./utils/routing";

const GRID_SKELETONS = Array.from({ length: 12 }, (_, index) => index);

const MovieDetailRoute = ({
  getEntry,
  getListIds,
  orderedLists,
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
      onToggleMovieInList={onToggleMovieInList}
      onCreateList={onCreateList}
      onBack={onBack}
      onOpenMovie={onOpenMovie}
      onTitleChange={onTitleChange}
    />
  );
};

export const MovieApp = () => {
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

  const catalogView = isSearchActive ? (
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

        <button type="button" className="btn-secondary back-home-btn" onClick={() => resetSearch()}>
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
  );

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
          <Route path="/" element={catalogView} />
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
        onToggleMovieInList={toggleMovieInList}
        onCreateList={createList}
        onOpenFullDetail={navigateToMovie}
        onClose={handleCloseQuickView}
      />
    </div>
  );
};
