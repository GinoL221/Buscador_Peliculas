import { useCallback, useEffect, useRef, useState } from "react";
import "./MovieApp.css";
import { Navbar } from "./components/Navbar";
import { FilterBar } from "./components/FilterBar";
import { MovieRow } from "./components/MovieRow";
import { MovieCard, MovieCardSkeleton } from "./components/MovieCard";
import { FeaturedProgramBar } from "./components/FeaturedProgramBar";
import { MovieQuickView } from "./components/MovieQuickView";
import { MovieDetailPage } from "./components/MovieDetailPage";
import { fetchMovieDetails } from "./tmdb-helpers";
import { getMoviePath, parseMovieIdFromPath } from "./utils/routing";
import { ArrowLeftIcon, StarIcon } from "./components/Icons";

const SEARCH_DELAY_MS = 300;
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const URL_SEARCH = "https://api.themoviedb.org/3/search/movie";
const URL_DISCOVER = "https://api.themoviedb.org/3/discover/movie";

const DEFAULT_FILTERS = {
  genre: "",
  year: "",
  rating: "",
  sortBy: "popularity.desc",
};

const EMPTY_HOME = {
  trending: [],
  topRated: [],
  upcoming: [],
  popular: [],
};

const GRID_SKELETONS = Array.from({ length: 12 }, (_, index) => index);

const hasActiveFilters = (filters) =>
  Object.keys(DEFAULT_FILTERS).some((key) => filters[key] !== DEFAULT_FILTERS[key]);

const countActiveFilters = (filters) =>
  Object.keys(DEFAULT_FILTERS).filter((key) => filters[key] !== DEFAULT_FILTERS[key]).length;

const filterWithPoster = (items) =>
  (Array.isArray(items) ? items : []).filter(
    (movie) => movie.poster_path && movie.poster_path !== ""
  );

const loadStoredFavorites = () => {
  try {
    const raw = localStorage.getItem("cineRadarFavorites");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const MovieApp = () => {
  const [favorites, setFavorites] = useState(loadStoredFavorites);
  const [showFavorites, setShowFavorites] = useState(false);
  const [search, setSearch] = useState("");
  const [movieList, setMovieList] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [routeMovieId, setRouteMovieId] = useState(() =>
    parseMovieIdFromPath(window.location.pathname)
  );
  const [routeInitialMovie, setRouteInitialMovie] = useState(null);
  const [detailMeta, setDetailMeta] = useState({ title: "", overview: "" });
  const [featuredDetails, setFeaturedDetails] = useState(null);
  const [isFeaturedDetailsLoading, setIsFeaturedDetailsLoading] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [homeMovies, setHomeMovies] = useState(EMPTY_HOME);
  const [isHomeLoading, setIsHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const searchTimerRef = useRef(null);
  const searchGenerationRef = useRef(0);
  const catalogScrollYRef = useRef(0);
  const inAppNavDepthRef = useRef(0);

  useEffect(() => () => clearTimeout(searchTimerRef.current), []);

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

  useEffect(() => {
    try {
      localStorage.setItem("cineRadarFavorites", JSON.stringify(favorites));
    } catch {
      // Ignore storage quota or privacy-mode write errors.
    }
  }, [favorites]);

  const toggleFavorite = useCallback((movie) => {
    setFavorites((prev) => {
      const exists = prev.some((fav) => fav.id === movie.id);
      return exists ? prev.filter((fav) => fav.id !== movie.id) : [...prev, movie];
    });
  }, []);

  const isFavorite = useCallback(
    (movie) => favorites.some((fav) => fav.id === movie.id),
    [favorites]
  );

  const loadHomeContent = useCallback(async () => {
    setIsHomeLoading(true);
    setHomeError("");
    try {
      const responses = await Promise.all([
        fetch(
          `https://api.themoviedb.org/3/trending/movie/week?api_key=${API_KEY}&language=es-ES`
        ),
        fetch(
          `${URL_DISCOVER}?api_key=${API_KEY}&language=es-ES&sort_by=vote_average.desc&vote_count.gte=1000&page=1`
        ),
        fetch(
          `https://api.themoviedb.org/3/movie/upcoming?api_key=${API_KEY}&language=es-ES&page=1`
        ),
        fetch(
          `${URL_DISCOVER}?api_key=${API_KEY}&language=es-ES&sort_by=popularity.desc&page=1`
        ),
      ]);

      const failed = responses.find((response) => !response.ok);
      if (failed) {
        throw new Error(`TMDB returned status ${failed.status}`);
      }

      const [trendingData, topRatedData, upcomingData, popularData] =
        await Promise.all(responses.map((response) => response.json()));

      const trending = filterWithPoster(trendingData.results).slice(0, 16);

      setHomeMovies({
        trending,
        topRated: filterWithPoster(topRatedData.results).slice(0, 16),
        upcoming: filterWithPoster(upcomingData.results).slice(0, 16),
        popular: filterWithPoster(popularData.results).slice(0, 16),
      });
    } catch (error) {
      setHomeError(
        "No pudimos cargar el catálogo inicial. Verificá tu conexión o intentá de nuevo."
      );
      console.error("Error cargando contenido inicial:", error);
    } finally {
      setIsHomeLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomeContent();
  }, [loadHomeContent]);

  const featuredMovieId = homeMovies.trending[0]?.id ?? null;

  // Load featured metadata independently so home rows render immediately.
  // Lives in MovieApp so returning from search to Home reuses cached details without refetching.
  useEffect(() => {
    if (featuredMovieId === null) {
      setFeaturedDetails(null);
      setIsFeaturedDetailsLoading(false);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    setFeaturedDetails(null);
    setIsFeaturedDetailsLoading(true);

    (async () => {
      try {
        const data = await fetchMovieDetails(featuredMovieId, "es-ES", { signal });
        if (!signal.aborted) {
          setFeaturedDetails(data);
        }
      } catch (error) {
        if (error?.name === "AbortError" || signal.aborted) return;
        setFeaturedDetails(null);
      } finally {
        if (!signal.aborted) {
          setIsFeaturedDetailsLoading(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [featuredMovieId]);

  const resetToHome = useCallback(() => {
    searchGenerationRef.current += 1;
    clearTimeout(searchTimerRef.current);
    leaveDetailRoute();
    setIsSearchActive(false);
    setIsSearching(false);
    setMovieList([]);
    setSelectedMovie(null);
    setSearch("");
    setFilters(DEFAULT_FILTERS);
    setErrorMsg("");
  }, [leaveDetailRoute]);

  const fetchMovies = async (query, nextFilters) => {
    clearTimeout(searchTimerRef.current);
    leaveDetailRoute();
    setShowFavorites(false);
    setIsSearchActive(true);
    setIsSearching(true);
    const generation = ++searchGenerationRef.current;

    try {
      setErrorMsg("");
      let results = [];

      if (query.trim()) {
        const url = `${URL_SEARCH}?query=${encodeURIComponent(query)}&api_key=${API_KEY}&language=es-ES`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`TMDB returned status ${response.status}`);
        }
        const data = await response.json();
        results = Array.isArray(data.results) ? data.results : [];

        if (nextFilters.year) {
          if (nextFilters.year.includes(",")) {
            const [startYear, endYear] = nextFilters.year.split(",");
            results = results.filter((movie) => {
              const year = movie.release_date ? parseInt(movie.release_date.slice(0, 4), 10) : null;
              return year && year >= parseInt(startYear, 10) && year <= parseInt(endYear, 10);
            });
          } else {
            results = results.filter((movie) => {
              const year = movie.release_date ? movie.release_date.slice(0, 4) : null;
              return year === nextFilters.year;
            });
          }
        }

        if (nextFilters.genre) {
          results = results.filter(
            (movie) => movie.genre_ids && movie.genre_ids.includes(Number(nextFilters.genre))
          );
        }
      } else {
        let url = `${URL_DISCOVER}?api_key=${API_KEY}&language=es-ES&sort_by=${nextFilters.sortBy}`;
        if (nextFilters.year) {
          if (nextFilters.year.includes(",")) {
            const [startYear, endYear] = nextFilters.year.split(",");
            url += `&primary_release_date.gte=${startYear}-01-01&primary_release_date.lte=${endYear}-12-31`;
          } else {
            url += `&primary_release_year=${nextFilters.year}`;
          }
        }
        if (nextFilters.genre) {
          url += `&with_genres=${nextFilters.genre}`;
        }
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`TMDB returned status ${response.status}`);
        }
        const data = await response.json();
        results = Array.isArray(data.results) ? data.results : [];
      }

      if (nextFilters.rating) {
        const ratingValue = parseFloat(nextFilters.rating);
        if (ratingValue <= 5.5) {
          results = results.filter((movie) => movie.vote_average <= ratingValue);
        } else {
          results = results.filter((movie) => movie.vote_average >= ratingValue);
        }
      }

      if (query.trim()) {
        if (nextFilters.sortBy === "vote_average.desc") {
          results.sort((a, b) => b.vote_average - a.vote_average);
        } else if (nextFilters.sortBy === "release_date.desc") {
          results.sort((a, b) => new Date(b.release_date) - new Date(a.release_date));
        } else if (nextFilters.sortBy === "title.asc") {
          results.sort((a, b) => a.title.localeCompare(b.title));
        }
      }

      const filteredResults = filterWithPoster(results);
      if (generation !== searchGenerationRef.current) return;

      setMovieList(filteredResults);
      setSelectedMovie(null);
      if (filteredResults.length === 0) {
        setErrorMsg("No se encontraron resultados para tu búsqueda.");
      }
    } catch (error) {
      if (generation !== searchGenerationRef.current) return;
      setMovieList([]);
      setErrorMsg(
        "Ocurrió un error al buscar películas. Verificá tu conexión o intentá más tarde."
      );
      console.error("Error al buscar peliculas: ", error);
    } finally {
      if (generation === searchGenerationRef.current) {
        setIsSearching(false);
      }
    }
  };

  const updateResults = (title, nextFilters) => {
    if (!title.trim() && !hasActiveFilters(nextFilters)) {
      resetToHome();
      return;
    }
    fetchMovies(title, nextFilters);
  };

  const handleInputChange = ({ target }) => {
    const { value, form } = target;
    searchGenerationRef.current += 1;
    setSearch(value);
    clearTimeout(searchTimerRef.current);

    if (!value.trim()) {
      updateResults(value, filters);
      return;
    }

    // Reuse the same submit path as Enter and the Buscar button with current filters.
    searchTimerRef.current = setTimeout(() => form.requestSubmit(), SEARCH_DELAY_MS);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    fetchMovies(search, filters);
  };

  const applyFilters = (nextFilters) => {
    setFilters(nextFilters);
    updateResults(search, nextFilters);
  };

  const handleFilterChange = (filterType, value) => {
    applyFilters({ ...filters, [filterType]: value });
  };

  const handleClearFilters = () => {
    if (hasActiveFilters(filters)) {
      applyFilters(DEFAULT_FILTERS);
    }
  };

  const handleGoHome = () => {
    setShowFavorites(false);
    resetToHome();
  };

  const handleShowExplore = () => {
    if (!showFavorites && routeMovieId === null) return;
    searchGenerationRef.current += 1;
    clearTimeout(searchTimerRef.current);
    leaveDetailRoute();
    setShowFavorites(false);
    setSelectedMovie(null);
  };

  const handleShowFavorites = () => {
    if (showFavorites && routeMovieId === null) return;
    searchGenerationRef.current += 1;
    clearTimeout(searchTimerRef.current);
    leaveDetailRoute();
    setShowFavorites(true);
    setIsSearchActive(false);
    setIsSearching(false);
    setSearch("");
    setMovieList([]);
    setSelectedMovie(null);
    setErrorMsg("");
  };

  const handleSelectMovie = useCallback((movie) => {
    setSelectedMovie(movie);
  }, []);

  const handleCloseQuickView = useCallback(() => {
    setSelectedMovie(null);
  }, []);

  useEffect(() => {
    let title = "CineRadar - Buscador de Películas";
    if (routeMovieId !== null && detailMeta.title) {
      title = `${detailMeta.title} | CineRadar`;
    } else if (routeMovieId !== null) {
      title = "Ficha de película | CineRadar";
    } else if (selectedMovie) {
      title = `${selectedMovie.title || selectedMovie.original_title} | CineRadar`;
    } else if (showFavorites) {
      title = "Favoritos | CineRadar";
    } else if (isSearchActive && search.trim()) {
      title = `Resultados para "${search.trim()}" | CineRadar`;
    }
    document.title = title;

    let desc =
      "Explora y descubre películas populares, tendencias, estrenos y más con CineRadar. Filtros automáticos, tráilers, elenco y enlaces a IMDb.";
    if (routeMovieId !== null && detailMeta.overview) {
      desc = detailMeta.overview;
    } else if (selectedMovie?.overview) {
      desc = selectedMovie.overview;
    }

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.name = "description";
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = desc;

    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement("meta");
      metaKeywords.name = "keywords";
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.content =
      "películas, buscador, cine, trailers, elenco, IMDb, géneros, estrenos, populares, tendencias, CineRadar";
  }, [routeMovieId, detailMeta, selectedMovie, showFavorites, isSearchActive, search]);

  const activeFilters = hasActiveFilters(filters);
  const activeFilterCount = countActiveFilters(filters);
  const resultsTitle = search.trim()
    ? `Resultados para "${search.trim()}"`
    : "Catálogo filtrado";

  return (
    <div className="app-shell">
      <Navbar
        search={search}
        onSearchChange={handleInputChange}
        onSubmit={handleSubmit}
        showFavorites={showFavorites}
        isDetailView={routeMovieId !== null}
        favoritesCount={favorites.length}
        showFilters={showFilters}
        activeFilterCount={activeFilterCount}
        onGoHome={handleGoHome}
        onShowExplore={handleShowExplore}
        onShowFavorites={handleShowFavorites}
        onToggleFilters={() => setShowFilters((prev) => !prev)}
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
            favorite={favorites.some((fav) => fav.id === routeMovieId)}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
            onBack={navigateBackToCatalog}
            onOpenMovie={navigateToMovie}
            onTitleChange={handleDetailTitleChange}
          />
        ) : showFavorites ? (
          <section className="page-section" aria-labelledby="favorites-heading">
            <div className="view-header">
              <div className="view-header-title">
                <h1 id="favorites-heading" className="page-title">
                  Tus Favoritos
                </h1>
                {favorites.length > 0 && (
                  <span className="results-count">{favorites.length}</span>
                )}
              </div>
            </div>

            {favorites.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state-icon" aria-hidden="true">
                  <StarIcon size={24} />
                </span>
                <h2>Todavía no guardaste películas</h2>
                <p>
                  Tocá la estrella en cualquier póster para armar tu selección local.
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleShowExplore}
                >
                  Explorar catálogo
                </button>
              </div>
            ) : (
              <div className="movie-grid">
                {favorites.map((movie) => (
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

              <button type="button" className="btn-secondary back-home-btn" onClick={resetToHome}>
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
                <button type="button" className="btn-secondary" onClick={loadHomeContent}>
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
        favorite={selectedMovie ? isFavorite(selectedMovie) : false}
        onToggleFavorite={toggleFavorite}
        onOpenFullDetail={navigateToMovie}
        onClose={handleCloseQuickView}
      />
    </div>
  );
};
