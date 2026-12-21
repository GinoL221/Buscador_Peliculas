const MOVIE_ROUTE_PATTERN = /^\/pelicula\/(\d+)\/?$/;

export function parseMovieIdFromPath(pathname) {
  if (typeof pathname !== "string") return null;
  const match = pathname.match(MOVIE_ROUTE_PATTERN);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function getMoviePath(movieId) {
  return `/pelicula/${movieId}`;
}

export function isModifiedClick(event) {
  return Boolean(
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0
  );
}
