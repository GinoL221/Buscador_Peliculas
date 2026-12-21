import { useEffect } from "react";

const DEFAULT_TITLE = "CineRadar - Buscador de Películas";
const DEFAULT_DESCRIPTION =
  "Explora y descubre películas populares, tendencias, estrenos y más con CineRadar. Filtros automáticos, tráilers, elenco y enlaces a IMDb.";
const DEFAULT_KEYWORDS =
  "películas, buscador, cine, trailers, elenco, IMDb, géneros, estrenos, populares, tendencias, CineRadar";

export function useDocumentMeta({
  routeMovieId,
  detailMeta,
  selectedMovie,
  showFavorites,
  isSearchActive,
  search,
}) {
  useEffect(() => {
    let title = DEFAULT_TITLE;
    if (routeMovieId !== null && detailMeta.title) {
      title = `${detailMeta.title} | CineRadar`;
    } else if (routeMovieId !== null) {
      title = "Ficha de película | CineRadar";
    } else if (selectedMovie) {
      title = `${selectedMovie.title || selectedMovie.original_title} | CineRadar`;
    } else if (showFavorites) {
      title = "Mi colección | CineRadar";
    } else if (isSearchActive && search.trim()) {
      title = `Resultados para "${search.trim()}" | CineRadar`;
    }
    document.title = title;

    let desc = DEFAULT_DESCRIPTION;
    if (routeMovieId !== null && detailMeta.overview) {
      desc = detailMeta.overview;
    } else if (selectedMovie?.overview) {
      desc = selectedMovie.overview;
    }

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.name = "description";
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = desc;

    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement("meta");
      metaKeywords.name = "keywords";
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.content = DEFAULT_KEYWORDS;
  }, [routeMovieId, detailMeta, selectedMovie, showFavorites, isSearchActive, search]);
}
