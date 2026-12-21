import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchMovieDetails,
  fetchPopularMovies,
  fetchTopRatedMovies,
  fetchTrendingMovies,
  fetchUpcomingMovies,
} from "../../../services/tmdb";
import { filterWithPoster } from "../utils/catalogFilters";

const EMPTY_HOME = {
  trending: [],
  topRated: [],
  upcoming: [],
  popular: [],
};

const HOME_ROW_LIMIT = 16;

export function useHomeCatalog() {
  const [homeMovies, setHomeMovies] = useState(EMPTY_HOME);
  const [isHomeLoading, setIsHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState("");
  const [featuredDetails, setFeaturedDetails] = useState(null);
  const [isFeaturedDetailsLoading, setIsFeaturedDetailsLoading] = useState(false);

  const homeControllerRef = useRef(null);

  const loadHomeContent = useCallback(async () => {
    homeControllerRef.current?.abort();
    const controller = new AbortController();
    homeControllerRef.current = controller;
    const { signal } = controller;

    setIsHomeLoading(true);
    setHomeError("");
    try {
      const [trendingData, topRatedData, upcomingData, popularData] =
        await Promise.all([
          fetchTrendingMovies({ signal }),
          fetchTopRatedMovies({ signal }),
          fetchUpcomingMovies({ signal }),
          fetchPopularMovies({ signal }),
        ]);

      if (signal.aborted) return;

      setHomeMovies({
        trending: filterWithPoster(trendingData.results).slice(0, HOME_ROW_LIMIT),
        topRated: filterWithPoster(topRatedData.results).slice(0, HOME_ROW_LIMIT),
        upcoming: filterWithPoster(upcomingData.results).slice(0, HOME_ROW_LIMIT),
        popular: filterWithPoster(popularData.results).slice(0, HOME_ROW_LIMIT),
      });
    } catch (error) {
      if (error?.name === "AbortError" || signal.aborted) return;
      setHomeError(
        "No pudimos cargar el catálogo inicial. Verificá tu conexión o intentá de nuevo."
      );
      console.error("Error cargando contenido inicial:", error);
    } finally {
      if (!signal.aborted) {
        setIsHomeLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadHomeContent();
    return () => {
      homeControllerRef.current?.abort();
      homeControllerRef.current = null;
    };
  }, [loadHomeContent]);

  const featuredMovieId = homeMovies.trending[0]?.id ?? null;

  // Load featured metadata independently so home rows render immediately.
  // Keeping this cached here avoids refetching when returning from search to Home.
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
        const data = await fetchMovieDetails(featuredMovieId, { signal });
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

  return {
    homeMovies,
    isHomeLoading,
    homeError,
    featuredMovieId,
    featuredDetails,
    isFeaturedDetailsLoading,
    reloadHome: loadHomeContent,
  };
}
