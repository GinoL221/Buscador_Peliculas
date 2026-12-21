// Pure catalog filtering, sorting, poster-eligibility, and URL search-param helpers.

export const DEFAULT_FILTERS = {
  genre: "",
  year: "",
  rating: "",
  sortBy: "popularity.desc",
};

export function hasActiveFilters(filters) {
  return Object.keys(DEFAULT_FILTERS).some((key) => filters[key] !== DEFAULT_FILTERS[key]);
}

export function countActiveFilters(filters) {
  return Object.keys(DEFAULT_FILTERS).filter((key) => filters[key] !== DEFAULT_FILTERS[key]).length;
}

export function filterWithPoster(items) {
  return (Array.isArray(items) ? items : []).filter(
    (movie) => movie && movie.poster_path && movie.poster_path !== ""
  );
}

export function parseCatalogSearchParams(searchParams) {
  const params =
    searchParams instanceof URLSearchParams
      ? searchParams
      : new URLSearchParams(searchParams || "");

  const query = params.get("q") || "";
  const filters = {
    genre: params.get("genre") || "",
    year: params.get("year") || "",
    rating: params.get("rating") || "",
    sortBy: params.get("sort") || DEFAULT_FILTERS.sortBy,
  };
  const explicitDiscover = params.get("discover") === "1";
  const isActive = Boolean(query.trim() || hasActiveFilters(filters) || explicitDiscover);

  return { query, filters, explicitDiscover, isActive };
}

export function buildCatalogSearchParams(
  query,
  filters,
  { explicitDiscover = false } = {}
) {
  const params = new URLSearchParams();
  const trimmedQuery = typeof query === "string" ? query.trim() : "";

  if (trimmedQuery) {
    params.set("q", trimmedQuery);
  }
  if (filters.genre) {
    params.set("genre", String(filters.genre));
  }
  if (filters.year) {
    params.set("year", String(filters.year));
  }
  if (filters.rating) {
    params.set("rating", String(filters.rating));
  }
  if (filters.sortBy && filters.sortBy !== DEFAULT_FILTERS.sortBy) {
    params.set("sort", String(filters.sortBy));
  }

  if (params.toString() === "" && explicitDiscover) {
    params.set("discover", "1");
  }

  return params;
}

export function getCatalogUrl(query, filters, options) {
  const qs = buildCatalogSearchParams(query, filters, options).toString();
  return qs ? `/?${qs}` : "/";
}

/**
 * Applies client-side catalog rules to TMDB search or discover payloads.
 * Title searches need year, genre, and sort applied locally because /search/movie ignores discover params.
 */
export function applyCatalogFilters(results, filters, { isTitleSearch = false } = {}) {
  let list = Array.isArray(results) ? [...results] : [];

  if (isTitleSearch) {
    if (filters.year) {
      const yearValue = String(filters.year);
      if (yearValue.includes(",")) {
        const [startYear, endYear] = yearValue.split(",");
        if (startYear && endYear) {
          const minYear = parseInt(startYear, 10);
          const maxYear = parseInt(endYear, 10);
          list = list.filter((movie) => {
            const year = movie.release_date ? parseInt(movie.release_date.slice(0, 4), 10) : null;
            return year && year >= minYear && year <= maxYear;
          });
        }
      } else {
        list = list.filter((movie) => {
          const year = movie.release_date ? movie.release_date.slice(0, 4) : null;
          return year === yearValue;
        });
      }
    }

    if (filters.genre) {
      const genreId = Number(filters.genre);
      list = list.filter((movie) => movie.genre_ids && movie.genre_ids.includes(genreId));
    }
  }

  if (filters.rating) {
    const ratingValue = parseFloat(filters.rating);
    if (ratingValue <= 5.5) {
      list = list.filter((movie) => movie.vote_average <= ratingValue);
    } else {
      list = list.filter((movie) => movie.vote_average >= ratingValue);
    }
  }

  if (isTitleSearch) {
    if (filters.sortBy === "vote_average.desc") {
      list.sort((a, b) => b.vote_average - a.vote_average);
    } else if (filters.sortBy === "release_date.desc") {
      list.sort((a, b) => new Date(b.release_date) - new Date(a.release_date));
    } else if (filters.sortBy === "title.asc") {
      list.sort((a, b) => a.title.localeCompare(b.title));
    }
  }

  return filterWithPoster(list);
}
