export const COLLECTION_PATH = "/coleccion";

const MOVIE_ID_PATTERN = /^\d+$/;
const MOVIE_ROUTE_PATTERN = /^\/pelicula\/(\d+)\/?$/;

export function parseMovieId(rawId) {
  if (typeof rawId === "number") {
    return Number.isSafeInteger(rawId) && rawId > 0 ? rawId : null;
  }
  if (typeof rawId !== "string" || !MOVIE_ID_PATTERN.test(rawId)) return null;
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function parseMovieIdFromPath(pathname) {
  if (typeof pathname !== "string") return null;
  const match = pathname.match(MOVIE_ROUTE_PATTERN);
  return match ? parseMovieId(match[1]) : null;
}

export function getMoviePath(movieId) {
  return `/pelicula/${movieId}`;
}

export function isModifiedClick(event) {
  return Boolean(
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0
  );
}
