import { useCallback, useRef, useState } from "react";
import {
  createCustomList,
  deleteCustomList,
  exportCollectionBackup,
  getCollectionCounts,
  getListsForMovie,
  getMovieEntry,
  getOrderedLists,
  importCollectionBackup,
  loadCollection,
  saveCollection,
  setMovieNote,
  setMovieRating,
  toggleFavorite as toggleFavoriteInCollection,
  toggleMovieInList as toggleMovieInCollectionList,
  toggleWatched as toggleWatchedInCollection,
  toggleWatchlist as toggleWatchlistInCollection,
} from "../utils/collectionStore";

export function useCollection() {
  const [collection, setCollection] = useState(loadCollection);
  const collectionRef = useRef(collection);
  collectionRef.current = collection;

  const commitCollection = useCallback((nextState) => {
    if (nextState === collectionRef.current) return nextState;
    collectionRef.current = nextState;
    saveCollection(nextState);
    setCollection(nextState);
    return nextState;
  }, []);

  const applyUpdate = useCallback(
    (updater) => commitCollection(updater(collectionRef.current)),
    [commitCollection]
  );

  const toggleFavorite = useCallback(
    (movie) => {
      applyUpdate((prev) => toggleFavoriteInCollection(prev, movie));
    },
    [applyUpdate]
  );

  const toggleWatchlist = useCallback(
    (movie) => {
      applyUpdate((prev) => toggleWatchlistInCollection(prev, movie));
    },
    [applyUpdate]
  );

  const toggleWatched = useCallback(
    (movie) => {
      applyUpdate((prev) => toggleWatchedInCollection(prev, movie));
    },
    [applyUpdate]
  );

  const rateMovie = useCallback(
    (movie, rating) => {
      applyUpdate((prev) => setMovieRating(prev, movie, rating));
    },
    [applyUpdate]
  );

  const setNote = useCallback(
    (movie, note) => {
      applyUpdate((prev) => setMovieNote(prev, movie, note));
    },
    [applyUpdate]
  );

  const exportBackup = useCallback(
    () => exportCollectionBackup(collectionRef.current),
    []
  );

  const importBackup = useCallback(
    (rawInput, options) => {
      const result = importCollectionBackup(collectionRef.current, rawInput, options);
      if (!result.error) {
        commitCollection(result.state);
      }
      return { error: result.error, summary: result.summary };
    },
    [commitCollection]
  );

  const createList = useCallback(
    (name, movieToAdd = null) => {
      const created = createCustomList(collectionRef.current, name);
      if (created.error || !created.list) {
        return { list: null, error: created.error };
      }
      const nextState = movieToAdd
        ? toggleMovieInCollectionList(created.state, created.list.id, movieToAdd)
        : created.state;
      commitCollection(nextState);
      return { list: created.list, error: "" };
    },
    [commitCollection]
  );

  const deleteList = useCallback(
    (listId) => {
      applyUpdate((prev) => deleteCustomList(prev, listId));
    },
    [applyUpdate]
  );

  const toggleMovieInList = useCallback(
    (listId, movie) => {
      applyUpdate((prev) => toggleMovieInCollectionList(prev, listId, movie));
    },
    [applyUpdate]
  );

  const isFavorite = useCallback(
    (movie) => Boolean(movie && getMovieEntry(collection, movie.id).favorite),
    [collection]
  );

  const getEntry = useCallback(
    (movieId) => getMovieEntry(collection, movieId),
    [collection]
  );

  const getListIds = useCallback(
    (movieId) => getListsForMovie(collection, movieId),
    [collection]
  );

  const counts = getCollectionCounts(collection);
  const orderedLists = getOrderedLists(collection);

  return {
    collection,
    counts,
    orderedLists,
    isFavorite,
    getEntry,
    getListIds,
    toggleFavorite,
    toggleWatchlist,
    toggleWatched,
    rateMovie,
    setNote,
    createList,
    deleteList,
    toggleMovieInList,
    exportBackup,
    importBackup,
  };
}
