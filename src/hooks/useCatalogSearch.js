import { useCallback, useEffect, useRef, useState } from "react";
import { discoverMovies, searchMovies } from "../services/tmdb";
import {
  DEFAULT_FILTERS,
  applyCatalogFilters,
  countActiveFilters,
  hasActiveFilters,
} from "../utils/catalogFilters";

const SEARCH_DELAY_MS = 300;

export function useCatalogSearch({ onBeforeSearch, onResultsReady, onReset } = {}) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [movieList, setMovieList] = useState([]);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const searchTimerRef = useRef(null);
  const searchGenerationRef = useRef(0);
  const callbacksRef = useRef({ onBeforeSearch, onResultsReady, onReset });
  callbacksRef.current = { onBeforeSearch, onResultsReady, onReset };

  useEffect(() => () => clearTimeout(searchTimerRef.current), []);

  const cancelPendingSearch = useCallback(() => {
    searchGenerationRef.current += 1;
    clearTimeout(searchTimerRef.current);
  }, []);

  const resetSearch = useCallback(() => {
    cancelPendingSearch();
    callbacksRef.current.onReset?.();
    setIsSearchActive(false);
    setIsSearching(false);
    setMovieList([]);
    setSearch("");
    setFilters(DEFAULT_FILTERS);
    setErrorMsg("");
  }, [cancelPendingSearch]);

  const clearSearchForCollection = useCallback(() => {
    cancelPendingSearch();
    setIsSearchActive(false);
    setIsSearching(false);
    setSearch("");
    setMovieList([]);
    setErrorMsg("");
  }, [cancelPendingSearch]);

  const fetchMovies = useCallback(async (query, nextFilters) => {
    clearTimeout(searchTimerRef.current);
    callbacksRef.current.onBeforeSearch?.();
    setIsSearchActive(true);
    setIsSearching(true);
    // Use generation-based invalidation so stale responses/errors are ignored without aborting mid-flight.
    const generation = ++searchGenerationRef.current;

    try {
      setErrorMsg("");
      const isTitleSearch = Boolean(query.trim());
      const data = isTitleSearch
        ? await searchMovies(query)
        : await discoverMovies(nextFilters);
      const rawResults = Array.isArray(data?.results) ? data.results : [];
      const filteredResults = applyCatalogFilters(rawResults, nextFilters, {
        isTitleSearch,
      });

      if (generation !== searchGenerationRef.current) return;

      setMovieList(filteredResults);
      callbacksRef.current.onResultsReady?.();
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
  }, []);

  const updateResults = useCallback(
    (title, nextFilters) => {
      if (!title.trim() && !hasActiveFilters(nextFilters)) {
        resetSearch();
        return;
      }
      fetchMovies(title, nextFilters);
    },
    [fetchMovies, resetSearch]
  );

  const handleInputChange = useCallback(
    ({ target }) => {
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
    },
    [filters, updateResults]
  );

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();
      fetchMovies(search, filters);
    },
    [fetchMovies, filters, search]
  );

  const applyFilters = useCallback(
    (nextFilters) => {
      setFilters(nextFilters);
      updateResults(search, nextFilters);
    },
    [search, updateResults]
  );

  const handleFilterChange = useCallback(
    (filterType, value) => {
      applyFilters({ ...filters, [filterType]: value });
    },
    [applyFilters, filters]
  );

  const handleClearFilters = useCallback(() => {
    if (hasActiveFilters(filters)) {
      applyFilters(DEFAULT_FILTERS);
    }
  }, [applyFilters, filters]);

  const toggleFilters = useCallback(() => {
    setShowFilters((prev) => !prev);
  }, []);

  const activeFilters = hasActiveFilters(filters);
  const activeFilterCount = countActiveFilters(filters);
  const resultsTitle = search.trim()
    ? `Resultados para "${search.trim()}"`
    : "Catálogo filtrado";

  return {
    search,
    filters,
    showFilters,
    setShowFilters,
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
  };
}
