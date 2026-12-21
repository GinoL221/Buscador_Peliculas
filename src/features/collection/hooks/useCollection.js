import { useCallback, useEffect, useRef, useState } from "react";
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

  useEffect(() => {
    saveCollection(collection);
  }, [collection]);

  const toggleFavorite = useCallback((movie) => {
    setCollection((prev) => toggleFavoriteInCollection(prev, movie));
  }, []);

  const toggleWatchlist = useCallback((movie) => {
    setCollection((prev) => toggleWatchlistInCollection(prev, movie));
  }, []);

  const toggleWatched = useCallback((movie) => {
    setCollection((prev) => toggleWatchedInCollection(prev, movie));
  }, []);

  const rateMovie = useCallback((movie, rating) => {
    setCollection((prev) => setMovieRating(prev, movie, rating));
  }, []);

  const setNote = useCallback((movie, note) => {
    setCollection((prev) => setMovieNote(prev, movie, note));
  }, []);

  const exportBackup = useCallback(
    () => exportCollectionBackup(collectionRef.current),
    []
  );

  const importBackup = useCallback((rawInput, options) => {
    const result = importCollectionBackup(collectionRef.current, rawInput, options);
    if (!result.error) {
      collectionRef.current = result.state;
      setCollection(result.state);
    }
    return { error: result.error, summary: result.summary };
  }, []);

  const createList = useCallback((name, movieToAdd = null) => {
    const created = createCustomList(collectionRef.current, name);
    if (created.error || !created.list) {
      return { list: null, error: created.error };
    }
    const nextState = movieToAdd
      ? toggleMovieInCollectionList(created.state, created.list.id, movieToAdd)
      : created.state;
    collectionRef.current = nextState;
    setCollection(nextState);
    return { list: created.list, error: "" };
  }, []);

  const deleteList = useCallback((listId) => {
    setCollection((prev) => deleteCustomList(prev, listId));
  }, []);

  const toggleMovieInList = useCallback((listId, movie) => {
    setCollection((prev) => toggleMovieInCollectionList(prev, listId, movie));
  }, []);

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
