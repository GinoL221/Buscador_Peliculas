export const COLLECTION_STORAGE_KEY = "cineRadarCollection";
export const LEGACY_FAVORITES_KEY = "cineRadarFavorites";
export const COLLECTION_VERSION = 1;
export const MAX_NOTE_LENGTH = 500;

export const EMPTY_ENTRY = Object.freeze({
  favorite: false,
  status: null,
  rating: null,
  note: "",
  updatedAt: 0,
});

export function createEmptyCollection() {
  return {
    version: COLLECTION_VERSION,
    moviesById: {},
    entriesById: {},
    lists: {},
  };
}

export function toMovieSnapshot(movie) {
  if (!movie || movie.id === undefined || movie.id === null) return null;
  const id = Number(movie.id);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return {
    id,
    title: typeof movie.title === "string" ? movie.title : "",
    original_title: typeof movie.original_title === "string" ? movie.original_title : "",
    poster_path: typeof movie.poster_path === "string" ? movie.poster_path : "",
    backdrop_path: typeof movie.backdrop_path === "string" ? movie.backdrop_path : "",
    vote_average: typeof movie.vote_average === "number" ? movie.vote_average : 0,
    release_date: typeof movie.release_date === "string" ? movie.release_date : "",
    overview: typeof movie.overview === "string" ? movie.overview : "",
    original_language:
      typeof movie.original_language === "string" ? movie.original_language : "",
  };
}

function normalizeRating(rawRating) {
  if (rawRating === null || rawRating === undefined || rawRating === "") return null;
  const num = Number(rawRating);
  if (!Number.isInteger(num) || num < 1 || num > 10) return null;
  return num;
}

function normalizeNote(rawNote) {
  if (typeof rawNote !== "string") return "";
  return rawNote.replace(/\r\n/g, "\n").trim().slice(0, MAX_NOTE_LENGTH);
}

function sanitizeEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const favorite = Boolean(raw.favorite);
  const rating = normalizeRating(raw.rating);
  const note = normalizeNote(raw.note);
  let status =
    raw.status === "watchlist" || raw.status === "watched" ? raw.status : null;

  // Domain invariant: rated movies are always watched and never in watchlist.
  if (rating !== null) {
    status = "watched";
  }

  const updatedAt =
    typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0;

  if (!favorite && !status && rating === null && note === "") return null;
  return { favorite, status, rating, note, updatedAt };
}

function sanitizeCollection(raw) {
  if (!raw || typeof raw !== "object" || raw.version !== COLLECTION_VERSION) {
    return null;
  }

  const moviesById = {};
  if (raw.moviesById && typeof raw.moviesById === "object") {
    for (const movie of Object.values(raw.moviesById)) {
      const snap = toMovieSnapshot(movie);
      if (snap) moviesById[snap.id] = snap;
    }
  }

  const entriesById = {};
  if (raw.entriesById && typeof raw.entriesById === "object") {
    for (const [rawId, rawEntry] of Object.entries(raw.entriesById)) {
      const id = Number(rawId);
      if (!moviesById[id]) continue;
      const entry = sanitizeEntry(rawEntry);
      if (entry) entriesById[id] = entry;
    }
  }

  const lists = {};
  if (raw.lists && typeof raw.lists === "object") {
    for (const [rawListId, rawList] of Object.entries(raw.lists)) {
      if (!rawList || typeof rawList !== "object") continue;
      const name = typeof rawList.name === "string" ? rawList.name.trim() : "";
      if (!name) continue;
      const id = typeof rawList.id === "string" && rawList.id.trim() ? rawList.id : rawListId;
      const movieIds = Array.from(
        new Set(
          (Array.isArray(rawList.movieIds) ? rawList.movieIds : [])
            .map((mid) => Number(mid))
            .filter((mid) => moviesById[mid])
        )
      );
      const createdAt =
        typeof rawList.createdAt === "number" && Number.isFinite(rawList.createdAt)
          ? rawList.createdAt
          : 0;
      lists[id] = { id, name, movieIds, createdAt };
    }
  }

  return pruneOrphans({
    version: COLLECTION_VERSION,
    moviesById,
    entriesById,
    lists,
  });
}

function isReferencedInAnyList(lists, id) {
  for (const list of Object.values(lists)) {
    if (list.movieIds.includes(id)) return true;
  }
  return false;
}

function pruneOrphans(state) {
  const referenced = new Set();
  for (const idKey of Object.keys(state.entriesById)) {
    referenced.add(Number(idKey));
  }
  for (const list of Object.values(state.lists)) {
    for (const id of list.movieIds) {
      referenced.add(id);
    }
  }

  let changed = false;
  const nextMovies = {};
  for (const [idKey, movie] of Object.entries(state.moviesById)) {
    if (referenced.has(Number(idKey))) {
      nextMovies[idKey] = movie;
    } else {
      changed = true;
    }
  }

  return changed ? { ...state, moviesById: nextMovies } : state;
}

function migrateLegacyFavorites(rawFavorites) {
  const parsed = JSON.parse(rawFavorites);
  if (!Array.isArray(parsed) || parsed.length === 0) return null;

  const state = createEmptyCollection();
  const now = Date.now();
  parsed.forEach((movie, index) => {
    const snap = toMovieSnapshot(movie);
    if (!snap) return;
    state.moviesById[snap.id] = snap;
    state.entriesById[snap.id] = {
      favorite: true,
      status: null,
      rating: null,
      note: "",
      updatedAt: now + index,
    };
  });

  return Object.keys(state.moviesById).length > 0 ? state : null;
}

export function loadCollection() {
  try {
    const raw = localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (raw) {
      const sanitized = sanitizeCollection(JSON.parse(raw));
      if (sanitized) return sanitized;
    }
  } catch {
    // Fall through to legacy migration or empty state.
  }

  try {
    const legacy = localStorage.getItem(LEGACY_FAVORITES_KEY);
    if (legacy) {
      const migrated = migrateLegacyFavorites(legacy);
      if (migrated) {
        saveCollection(migrated);
        return migrated;
      }
    }
  } catch {
    // Ignore malformed legacy data.
  }

  return createEmptyCollection();
}

export function saveCollection(state) {
  try {
    localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy-mode write errors.
  }
}

export function getMovieEntry(state, movieId) {
  const id = Number(movieId);
  if (!Number.isSafeInteger(id) || id <= 0) return EMPTY_ENTRY;
  return state?.entriesById?.[id] || EMPTY_ENTRY;
}

export function getListsForMovie(state, movieId) {
  const id = Number(movieId);
  if (!Number.isSafeInteger(id) || id <= 0) return [];
  return Object.values(state?.lists || {})
    .filter((list) => list.movieIds.includes(id))
    .map((list) => list.id);
}

export function getOrderedLists(state) {
  return Object.values(state?.lists || {}).sort((a, b) => a.createdAt - b.createdAt);
}

export function getCollectionCounts(state) {
  const entries = Object.values(state?.entriesById || {});
  const watchlist = entries.filter((e) => e.status === "watchlist").length;
  const watched = entries.filter((e) => e.status === "watched").length;
  const favorites = entries.filter((e) => e.favorite).length;
  const ratings = entries
    .map((e) => e.rating)
    .filter((r) => typeof r === "number" && r >= 1 && r <= 10);
  const ratedCount = ratings.length;
  const averageRating =
    ratedCount > 0
      ? Math.round((ratings.reduce((sum, n) => sum + n, 0) / ratedCount) * 10) / 10
      : null;

  return {
    total: Object.keys(state?.moviesById || {}).length,
    watchlist,
    watched,
    favorites,
    listsCount: Object.keys(state?.lists || {}).length,
    ratedCount,
    averageRating,
  };
}

function updateMovieEntry(state, movie, updater) {
  const snap = toMovieSnapshot(movie);
  if (!snap) return state;

  const existing = state.entriesById[snap.id] || EMPTY_ENTRY;
  const updated = updater(existing);
  const nextEntries = { ...state.entriesById };
  const nextMovies = { ...state.moviesById };

  const normalizedNote = normalizeNote(updated.note);
  const shouldKeepEntry =
    updated.favorite ||
    updated.status !== null ||
    updated.rating !== null ||
    normalizedNote !== "";

  if (shouldKeepEntry) {
    nextEntries[snap.id] = {
      favorite: Boolean(updated.favorite),
      status: updated.status,
      rating: updated.rating,
      note: normalizedNote,
      updatedAt: Date.now(),
    };
    nextMovies[snap.id] = { ...(nextMovies[snap.id] || {}), ...snap };
  } else {
    delete nextEntries[snap.id];
    if (!isReferencedInAnyList(state.lists, snap.id)) {
      delete nextMovies[snap.id];
    }
  }

  return {
    ...state,
    moviesById: nextMovies,
    entriesById: nextEntries,
  };
}

export function toggleFavorite(state, movie) {
  return updateMovieEntry(state, movie, (entry) => ({
    ...entry,
    favorite: !entry.favorite,
  }));
}

export function toggleWatchlist(state, movie) {
  return updateMovieEntry(state, movie, (entry) => {
    const entering = entry.status !== "watchlist";
    return {
      ...entry,
      status: entering ? "watchlist" : null,
      // Watchlist is strictly for unwatched/unrated titles.
      rating: entering ? null : entry.rating,
    };
  });
}

export function toggleWatched(state, movie) {
  return updateMovieEntry(state, movie, (entry) => {
    const entering = entry.status !== "watched";
    return {
      ...entry,
      status: entering ? "watched" : null,
      rating: entering ? entry.rating : null,
    };
  });
}

export function setMovieRating(state, movie, rawRating) {
  const normalized = normalizeRating(rawRating);
  return updateMovieEntry(state, movie, (entry) => {
    if (normalized === null) {
      return { ...entry, rating: null };
    }
    // Rating a movie always marks it as watched and removes it from watchlist.
    return {
      ...entry,
      status: "watched",
      rating: normalized,
    };
  });
}

export function setMovieNote(state, movie, rawNote) {
  const normalized = normalizeNote(rawNote);
  const snap = toMovieSnapshot(movie);
  if (!snap) return state;

  const existing = state.entriesById[snap.id] || EMPTY_ENTRY;
  if (normalizeNote(existing.note) === normalized) {
    return state;
  }

  return updateMovieEntry(state, movie, (entry) => ({
    ...entry,
    note: normalized,
  }));
}

function mergeMovieSnapshots(base, incoming) {
  return {
    id: incoming.id,
    title: incoming.title || base.title || "",
    original_title: incoming.original_title || base.original_title || "",
    poster_path: incoming.poster_path || base.poster_path || "",
    backdrop_path: incoming.backdrop_path || base.backdrop_path || "",
    vote_average: incoming.vote_average > 0 ? incoming.vote_average : base.vote_average || 0,
    release_date: incoming.release_date || base.release_date || "",
    overview: incoming.overview || base.overview || "",
    original_language: incoming.original_language || base.original_language || "",
  };
}

export function exportCollectionBackup(state) {
  return {
    app: "CineRadar",
    exportedAt: new Date().toISOString(),
    collection: sanitizeCollection(state) || createEmptyCollection(),
  };
}

export function parseCollectionBackup(rawInput) {
  let parsed = rawInput;
  if (typeof rawInput === "string") {
    try {
      parsed = JSON.parse(rawInput);
    } catch {
      return { collection: null, error: "El archivo no contiene un JSON válido." };
    }
  }

  if (!parsed || typeof parsed !== "object") {
    return {
      collection: null,
      error: "El archivo no tiene un formato de respaldo de CineRadar válido.",
    };
  }

  const candidate =
    parsed.collection && typeof parsed.collection === "object"
      ? parsed.collection
      : parsed;

  const sanitized = sanitizeCollection(candidate);
  if (!sanitized) {
    return {
      collection: null,
      error: "El archivo no tiene un formato de respaldo de CineRadar válido.",
    };
  }

  return { collection: sanitized, error: "" };
}

export function mergeCollections(current, incoming) {
  const base = sanitizeCollection(current) || createEmptyCollection();
  const next = sanitizeCollection(incoming) || createEmptyCollection();

  const moviesById = { ...base.moviesById };
  for (const [idKey, movie] of Object.entries(next.moviesById)) {
    moviesById[idKey] = moviesById[idKey]
      ? mergeMovieSnapshots(moviesById[idKey], movie)
      : movie;
  }

  const entriesById = { ...base.entriesById };
  for (const [idKey, incomingEntry] of Object.entries(next.entriesById)) {
    const existingEntry = entriesById[idKey];
    if (!existingEntry) {
      entriesById[idKey] = incomingEntry;
      continue;
    }

    const incomingIsNewer = (incomingEntry.updatedAt || 0) >= (existingEntry.updatedAt || 0);
    const newer = incomingIsNewer ? incomingEntry : existingEntry;
    const older = incomingIsNewer ? existingEntry : incomingEntry;
    const rating = newer.rating;
    const status = rating !== null ? "watched" : newer.status;
    const note = newer.note || older.note || "";

    entriesById[idKey] = {
      favorite: newer.favorite,
      status,
      rating,
      note,
      updatedAt: newer.updatedAt,
    };
  }

  const lists = { ...base.lists };
  const listIdByName = new Map();
  for (const [listId, list] of Object.entries(lists)) {
    listIdByName.set(list.name.trim().toLowerCase(), listId);
  }

  for (const incomingList of Object.values(next.lists)) {
    const normalizedName = incomingList.name.trim().toLowerCase();
    const matchedId = listIdByName.get(normalizedName);

    if (matchedId) {
      const target = lists[matchedId];
      lists[matchedId] = {
        ...target,
        movieIds: Array.from(new Set([...target.movieIds, ...incomingList.movieIds])),
      };
      continue;
    }

    const targetId = lists[incomingList.id]
      ? generateListId(incomingList.name, lists)
      : incomingList.id;

    lists[targetId] = {
      ...incomingList,
      id: targetId,
    };
    listIdByName.set(normalizedName, targetId);
  }

  return pruneOrphans({
    version: COLLECTION_VERSION,
    moviesById,
    entriesById,
    lists,
  });
}

export function importCollectionBackup(currentState, rawInput, { mode = "merge" } = {}) {
  const parsed = parseCollectionBackup(rawInput);
  if (parsed.error || !parsed.collection) {
    return {
      state: currentState,
      error: parsed.error || "No pudimos importar el respaldo.",
      summary: null,
    };
  }

  const resolvedMode = mode === "replace" ? "replace" : "merge";
  const nextState =
    resolvedMode === "replace"
      ? parsed.collection
      : mergeCollections(currentState, parsed.collection);

  return {
    state: nextState,
    error: "",
    summary: {
      mode: resolvedMode,
      moviesCount: Object.keys(nextState.moviesById).length,
      listsCount: Object.keys(nextState.lists).length,
      importedMoviesCount: Object.keys(parsed.collection.moviesById).length,
    },
  };
}

function generateListId(name, existingLists) {
  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const base = slug || "lista";
  let candidate = `${base}-${Date.now().toString(36)}`;
  let suffix = 1;
  while (existingLists[candidate]) {
    candidate = `${base}-${Date.now().toString(36)}-${suffix++}`;
  }
  return candidate;
}

export function createCustomList(state, rawName) {
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (!name) {
    return { state, list: null, error: "Escribí un nombre para la lista." };
  }

  const normalizedName = name.toLowerCase();
  const duplicate = Object.values(state.lists).some(
    (list) => list.name.trim().toLowerCase() === normalizedName
  );
  if (duplicate) {
    return { state, list: null, error: "Ya existe una lista con ese nombre." };
  }

  const id = generateListId(name, state.lists);
  const list = {
    id,
    name,
    movieIds: [],
    createdAt: Date.now(),
  };

  return {
    state: {
      ...state,
      lists: {
        ...state.lists,
        [id]: list,
      },
    },
    list,
    error: "",
  };
}

export function deleteCustomList(state, listId) {
  if (!state.lists[listId]) return state;
  const nextLists = { ...state.lists };
  delete nextLists[listId];
  return pruneOrphans({
    ...state,
    lists: nextLists,
  });
}

export function toggleMovieInList(state, listId, movie) {
  const list = state.lists[listId];
  const snap = toMovieSnapshot(movie);
  if (!list || !snap) return state;

  const exists = list.movieIds.includes(snap.id);
  const nextMovieIds = exists
    ? list.movieIds.filter((id) => id !== snap.id)
    : [...list.movieIds, snap.id];

  const nextLists = {
    ...state.lists,
    [listId]: {
      ...list,
      movieIds: nextMovieIds,
    },
  };

  const nextMovies = exists
    ? state.moviesById
    : {
        ...state.moviesById,
        [snap.id]: { ...(state.moviesById[snap.id] || {}), ...snap },
      };

  return pruneOrphans({
    ...state,
    moviesById: nextMovies,
    lists: nextLists,
  });
}

export function getMoviesForShelf(state, viewKey, sortBy = "recent") {
  let items = [];

  if (viewKey === "watchlist") {
    items = Object.entries(state.entriesById)
      .filter(([, entry]) => entry.status === "watchlist")
      .map(([id, entry]) => ({ movie: state.moviesById[id], entry }));
  } else if (viewKey === "watched") {
    items = Object.entries(state.entriesById)
      .filter(([, entry]) => entry.status === "watched")
      .map(([id, entry]) => ({ movie: state.moviesById[id], entry }));
  } else if (viewKey === "favorites") {
    items = Object.entries(state.entriesById)
      .filter(([, entry]) => entry.favorite)
      .map(([id, entry]) => ({ movie: state.moviesById[id], entry }));
  } else if (viewKey.startsWith("list:")) {
    const listId = viewKey.slice(5);
    const list = state.lists[listId];
    if (list) {
      items = list.movieIds.map((id) => ({
        movie: state.moviesById[id],
        entry: getMovieEntry(state, id),
      }));
    }
  }

  const valid = items.filter((item) => Boolean(item.movie));

  const titleOf = (movie) => movie.title || movie.original_title || "";

  return [...valid].sort((a, b) => {
    if (sortBy === "rating_desc") {
      const ra = a.entry.rating ?? -1;
      const rb = b.entry.rating ?? -1;
      if (rb !== ra) return rb - ra;
      return (b.movie.vote_average || 0) - (a.movie.vote_average || 0);
    }
    if (sortBy === "tmdb_desc") {
      return (b.movie.vote_average || 0) - (a.movie.vote_average || 0);
    }
    if (sortBy === "title_asc") {
      return titleOf(a.movie).localeCompare(titleOf(b.movie), "es");
    }
    const timeDiff = (b.entry.updatedAt || 0) - (a.entry.updatedAt || 0);
    if (timeDiff !== 0) return timeDiff;
    return titleOf(a.movie).localeCompare(titleOf(b.movie), "es");
  });
}
