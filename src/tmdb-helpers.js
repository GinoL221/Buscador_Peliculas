// Helper functions for fetching movie metadata from TMDB v3 API.
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";

async function fetchJson(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`TMDB request failed with status ${res.status}`);
  }
  return res.json();
}

export async function fetchMovieDetails(movieId, language = "es-ES", { signal } = {}) {
  return fetchJson(
    `${BASE_URL}/movie/${movieId}?api_key=${API_KEY}&language=${language}`,
    signal
  );
}

export async function fetchMovieCredits(movieId, language = "es-ES", { signal } = {}) {
  return fetchJson(
    `${BASE_URL}/movie/${movieId}/credits?api_key=${API_KEY}&language=${language}`,
    signal
  );
}

/**
 * Fetches YouTube videos across original language, Spanish, English, and untagged entries
 * so callers can separate original-language and Latin American Spanish trailers in one call.
 */
export async function fetchMovieVideos(movieId, languageOrOptions = {}, maybeOptions = {}) {
  let language = "es-MX";
  let originalLanguage = "";
  let signal;

  if (typeof languageOrOptions === "string") {
    language = languageOrOptions;
    signal = maybeOptions?.signal;
  } else {
    originalLanguage =
      typeof languageOrOptions?.originalLanguage === "string"
        ? languageOrOptions.originalLanguage.trim().toLowerCase()
        : "";
    signal = languageOrOptions?.signal;
  }

  const videoLanguages = Array.from(
    new Set([originalLanguage, "es-MX", "es-AR", "es", "en", "null"].filter(Boolean))
  ).join(",");

  return fetchJson(
    `${BASE_URL}/movie/${movieId}/videos?api_key=${API_KEY}&language=${encodeURIComponent(
      language
    )}&include_video_language=${encodeURIComponent(videoLanguages)}`,
    signal
  );
}

export async function fetchExternalIds(movieId, { signal } = {}) {
  return fetchJson(`${BASE_URL}/movie/${movieId}/external_ids?api_key=${API_KEY}`, signal);
}

export async function fetchWatchProviders(movieId, { signal } = {}) {
  return fetchJson(`${BASE_URL}/movie/${movieId}/watch/providers?api_key=${API_KEY}`, signal);
}

export async function fetchMovieRecommendations(
  movieId,
  language = "es-ES",
  { signal } = {}
) {
  return fetchJson(
    `${BASE_URL}/movie/${movieId}/recommendations?api_key=${API_KEY}&language=${language}&page=1`,
    signal
  );
}
