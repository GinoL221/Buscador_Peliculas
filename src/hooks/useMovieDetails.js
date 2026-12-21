import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchExternalIds,
  fetchMovieCredits,
  fetchMovieDetails,
  fetchMovieRecommendations,
  fetchMovieVideos,
  fetchWatchProviders,
} from "../services/tmdb";
import { filterWithPoster } from "../utils/catalogFilters";
import { selectMovieTrailers } from "../utils/trailers";

const WRITER_JOBS = new Set(["Screenplay", "Writer", "Story"]);
const DETAIL_ERROR_MESSAGE =
  "No pudimos cargar la ficha completa de esta película. Verificá tu conexión o intentá de nuevo.";

const EMPTY_CREDITS = Object.freeze({ cast: [], directors: [], writers: [] });
const EMPTY_TRAILERS = Object.freeze({ original: null, latam: null });

const IDLE_STATE = Object.freeze({
  movie: null,
  credits: EMPTY_CREDITS,
  trailers: EMPTY_TRAILERS,
  imdbUrl: null,
  watchProviders: {},
  watchProvidersError: false,
  recommendations: [],
  loading: false,
  error: "",
});

function extractCrew(crew) {
  if (!Array.isArray(crew)) return { directors: [], writers: [] };
  const directors = Array.from(
    new Set(
      crew
        .filter((member) => member?.job === "Director" && member.name)
        .map((member) => member.name)
    )
  ).slice(0, 3);
  const writers = Array.from(
    new Set(
      crew
        .filter((member) => WRITER_JOBS.has(member?.job) && member.name)
        .map((member) => member.name)
    )
  ).slice(0, 3);
  return { directors, writers };
}

export function useMovieDetails(
  movieId,
  { initialMovie = null, includeExtended = false, castLimit = 6 } = {}
) {
  const [state, setState] = useState(() =>
    movieId === null || movieId === undefined ? IDLE_STATE : { ...IDLE_STATE, loading: true }
  );

  const activeControllerRef = useRef(null);
  const initialMovieRef = useRef(initialMovie);
  initialMovieRef.current = initialMovie;
  const initialOriginalLanguage = initialMovie?.original_language || "";

  const loadDetails = useCallback(
    async (signal) => {
      setState({
        ...IDLE_STATE,
        loading: true,
      });

      try {
        const requests = [
          fetchMovieDetails(movieId, { signal }),
          fetchMovieCredits(movieId, { signal }),
          fetchMovieVideos(movieId, { originalLanguage: initialOriginalLanguage, signal }),
          fetchExternalIds(movieId, { signal }),
        ];

        if (includeExtended) {
          requests.push(
            fetchWatchProviders(movieId, { signal }),
            fetchMovieRecommendations(movieId, { signal })
          );
        }

        const results = await Promise.allSettled(requests);
        if (signal.aborted) return;

        const [
          detailResult,
          creditsResult,
          videosResult,
          externalResult,
          providersResult,
          recommendationsResult,
        ] = results;

        if (detailResult.status === "rejected") {
          const reason = detailResult.reason;
          if (reason?.name === "AbortError" || signal.aborted) return;
          throw reason;
        }

        const rawDetail = detailResult.value || {};
        const fallbackMovie = initialMovieRef.current;
        const mergedMovie = {
          ...(fallbackMovie || {}),
          ...rawDetail,
          id: rawDetail.id ?? fallbackMovie?.id ?? movieId,
        };

        const resolvedOriginalLanguage =
          (typeof rawDetail.original_language === "string" && rawDetail.original_language) ||
          initialOriginalLanguage;
        const normalizedOrig = resolvedOriginalLanguage.trim().toLowerCase();

        let videoPayload =
          videosResult.status === "fulfilled" ? videosResult.value : null;

        // When entering without original_language (e.g. direct deep link), re-fetch videos once known.
        if (
          !initialOriginalLanguage &&
          normalizedOrig &&
          normalizedOrig !== "es" &&
          normalizedOrig !== "en"
        ) {
          try {
            videoPayload = await fetchMovieVideos(movieId, {
              originalLanguage: normalizedOrig,
              signal,
            });
          } catch (videoErr) {
            if (videoErr?.name === "AbortError" || signal.aborted) return;
          }
        }

        if (signal.aborted) return;

        const creditsValue =
          creditsResult.status === "fulfilled" ? creditsResult.value : null;
        const externalValue =
          externalResult.status === "fulfilled" ? externalResult.value : null;
        const recsValue =
          includeExtended && recommendationsResult?.status === "fulfilled"
            ? recommendationsResult.value
            : null;

        let watchProviders = {};
        let watchProvidersError = false;
        if (includeExtended) {
          if (providersResult?.status === "fulfilled") {
            watchProviders =
              providersResult.value?.results &&
              typeof providersResult.value.results === "object"
                ? providersResult.value.results
                : {};
          } else {
            watchProvidersError = true;
          }
        }

        const crewInfo = extractCrew(creditsValue?.crew);

        setState({
          movie: mergedMovie,
          credits: {
            cast: Array.isArray(creditsValue?.cast) ? creditsValue.cast.slice(0, castLimit) : [],
            directors: crewInfo.directors,
            writers: crewInfo.writers,
          },
          trailers: selectMovieTrailers(videoPayload?.results, resolvedOriginalLanguage),
          imdbUrl: externalValue?.imdb_id
            ? `https://www.imdb.com/title/${externalValue.imdb_id}`
            : null,
          watchProviders,
          watchProvidersError,
          recommendations: includeExtended
            ? filterWithPoster(recsValue?.results).slice(0, 12)
            : [],
          loading: false,
          error: "",
        });
      } catch (err) {
        if (err?.name === "AbortError" || signal.aborted) return;
        setState({
          ...IDLE_STATE,
          loading: false,
          error: DETAIL_ERROR_MESSAGE,
        });
      }
    },
    [movieId, initialOriginalLanguage, includeExtended, castLimit]
  );

  const startLoad = useCallback(() => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    loadDetails(controller.signal);
  }, [loadDetails]);

  useEffect(() => {
    if (movieId === null || movieId === undefined) {
      activeControllerRef.current?.abort();
      activeControllerRef.current = null;
      setState(IDLE_STATE);
      return;
    }

    startLoad();

    return () => {
      activeControllerRef.current?.abort();
      activeControllerRef.current = null;
    };
  }, [movieId, startLoad]);

  const retry = useCallback(() => {
    if (movieId === null || movieId === undefined) return;
    startLoad();
  }, [movieId, startLoad]);

  return {
    ...state,
    retry,
  };
}
