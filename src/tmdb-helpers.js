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

export async function fetchMovieVideos(movieId, language = "es-ES", { signal } = {}) {
  return fetchJson(
    `${BASE_URL}/movie/${movieId}/videos?api_key=${API_KEY}&language=${language}`,
    signal
  );
}

export async function fetchExternalIds(movieId, { signal } = {}) {
  return fetchJson(`${BASE_URL}/movie/${movieId}/external_ids?api_key=${API_KEY}`, signal);
}
