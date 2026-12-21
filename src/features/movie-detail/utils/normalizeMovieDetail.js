// Pure transformation helpers for normalizing TMDB movie detail payloads.
import { filterWithPoster } from "../../catalog/utils/catalogFilters";
import { selectMovieTrailers } from "./trailers";

const WRITER_JOBS = new Set(["Screenplay", "Writer", "Story"]);

export function extractCrew(crew) {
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

export function normalizeMovieDetailPayload({
  movieId,
  initialMovie = null,
  rawDetail = {},
  creditsValue = null,
  videoPayload = null,
  externalValue = null,
  providersResult = null,
  recommendationsResult = null,
  includeExtended = false,
  castLimit = 6,
  resolvedOriginalLanguage = "",
}) {
  const mergedMovie = {
    ...(initialMovie || {}),
    ...rawDetail,
    id: rawDetail.id ?? initialMovie?.id ?? movieId,
  };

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

  const recsValue =
    includeExtended && recommendationsResult?.status === "fulfilled"
      ? recommendationsResult.value
      : null;

  const crewInfo = extractCrew(creditsValue?.crew);

  return {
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
  };
}
