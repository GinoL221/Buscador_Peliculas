// Centralized TMDB v3 REST API client.
// Handles URL construction, API key injection, HTTP status checks, and AbortSignal forwarding.
// Product/UI rules (poster filtering, home slice limits, client-side search filtering) live outside this module.

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";
const DEFAULT_LANGUAGE = "es-ES";

function buildUrl(path, params = {}) {
  const searchParams = new URLSearchParams();
  // Always emit api_key so URLs keep a query string even when env vars are absent (e.g. mocked tests).
  searchParams.set("api_key", API_KEY ?? "");

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  return `${BASE_URL}${path}?${searchParams.toString()}`;
}

async function fetchJson(path, params = {}, signal) {
  const response = await fetch(buildUrl(path, params), { signal });
  if (!response.ok) {
    throw new Error(`TMDB request failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchTrendingMovies({ language = DEFAULT_LANGUAGE, signal } = {}) {
  return fetchJson("/trending/movie/week", { language }, signal);
}

export async function fetchTopRatedMovies({
  language = DEFAULT_LANGUAGE,
  page = 1,
  signal,
} = {}) {
  return fetchJson(
    "/discover/movie",
    {
      language,
      sort_by: "vote_average.desc",
      "vote_count.gte": 1000,
      page,
    },
    signal
  );
}

export async function fetchUpcomingMovies({
  language = DEFAULT_LANGUAGE,
  page = 1,
  signal,
} = {}) {
  return fetchJson("/movie/upcoming", { language, page }, signal);
}

export async function fetchPopularMovies({
  language = DEFAULT_LANGUAGE,
  page = 1,
  signal,
} = {}) {
  return fetchJson(
    "/discover/movie",
    {
      language,
      sort_by: "popularity.desc",
      page,
    },
    signal
  );
}

export async function searchMovies(
  query,
  { language = DEFAULT_LANGUAGE, page, signal } = {}
) {
  return fetchJson("/search/movie", { query, language, page }, signal);
}

export async function discoverMovies(
  filters = {},
  { language = DEFAULT_LANGUAGE, page, signal } = {}
) {
  const params = {
    language,
    sort_by: filters.sortBy || "popularity.desc",
    page,
  };

  if (filters.year) {
    const yearValue = String(filters.year);
    if (yearValue.includes(",")) {
      const [startYear, endYear] = yearValue.split(",");
      if (startYear && endYear) {
        params["primary_release_date.gte"] = `${startYear}-01-01`;
        params["primary_release_date.lte"] = `${endYear}-12-31`;
      }
    } else {
      params.primary_release_year = yearValue;
    }
  }

  if (filters.genre) {
    params.with_genres = String(filters.genre);
  }

  return fetchJson("/discover/movie", params, signal);
}

export async function fetchMovieDetails(
  movieId,
  { language = DEFAULT_LANGUAGE, signal } = {}
) {
  return fetchJson(`/movie/${movieId}`, { language }, signal);
}

export async function fetchMovieCredits(
  movieId,
  { language = DEFAULT_LANGUAGE, signal } = {}
) {
  return fetchJson(`/movie/${movieId}/credits`, { language }, signal);
}

/**
 * Fetches YouTube videos across original language, Spanish, English, and untagged entries
 * so callers can separate original-language and Latin American Spanish trailers in one call.
 * Explicit es-MX and es-AR tags are required because bare "es" only returns es-ES in TMDB v3.
 */
export async function fetchMovieVideos(
  movieId,
  { language = "es-MX", originalLanguage = "", signal } = {}
) {
  const normalizedOriginal =
    typeof originalLanguage === "string" ? originalLanguage.trim().toLowerCase() : "";

  const include_video_language = Array.from(
    new Set([normalizedOriginal, "es-MX", "es-AR", "es", "en", "null"].filter(Boolean))
  ).join(",");

  return fetchJson(
    `/movie/${movieId}/videos`,
    { language, include_video_language },
    signal
  );
}

export async function fetchExternalIds(movieId, { signal } = {}) {
  return fetchJson(`/movie/${movieId}/external_ids`, {}, signal);
}

export async function fetchWatchProviders(movieId, { signal } = {}) {
  return fetchJson(`/movie/${movieId}/watch/providers`, {}, signal);
}

export async function fetchMovieRecommendations(
  movieId,
  { language = DEFAULT_LANGUAGE, page = 1, signal } = {}
) {
  return fetchJson(`/movie/${movieId}/recommendations`, { language, page }, signal);
}
