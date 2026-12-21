/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "../../../shared/components/Icons";
import { MovieCard, MovieCardSkeleton } from "./MovieCard";

const SKELETON_ITEMS = Array.from({ length: 6 }, (_, index) => index);

export const MovieRow = ({
  title,
  movies,
  loading = false,
  selectedMovieId,
  featuredMovieId = null,
  isFavorite,
  onSelectMovie,
  onToggleFavorite,
}) => {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollBounds = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setCanScrollLeft(track.scrollLeft > 2);
    setCanScrollRight(track.scrollLeft + track.clientWidth < track.scrollWidth - 2);
  }, []);

  useEffect(() => {
    updateScrollBounds();
    window.addEventListener("resize", updateScrollBounds);
    return () => window.removeEventListener("resize", updateScrollBounds);
  }, [movies, loading, updateScrollBounds]);

  const scrollTrack = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const distance = Math.max(track.clientWidth * 0.85, 320);
    track.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  if (!loading && (!movies || movies.length === 0)) {
    return null;
  }

  return (
    <section className="movie-section">
      <div className="section-header">
        <h2 className="section-title">{title}</h2>
        <div className="row-controls">
          <button
            type="button"
            className="scroll-btn"
            onClick={() => scrollTrack("left")}
            disabled={!canScrollLeft}
            aria-label="Desplazar izquierda"
          >
            <ChevronLeftIcon size={18} />
          </button>
          <button
            type="button"
            className="scroll-btn"
            onClick={() => scrollTrack("right")}
            disabled={!canScrollRight}
            aria-label="Desplazar derecha"
          >
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>

      <div
        className="movie-horizontal-list"
        ref={trackRef}
        onScroll={updateScrollBounds}
      >
        {loading
          ? SKELETON_ITEMS.map((key) => <MovieCardSkeleton key={key} compact />)
          : movies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                compact
                isSelected={selectedMovieId === movie.id}
                isFeatured={featuredMovieId !== null && featuredMovieId === movie.id}
                favorite={isFavorite(movie)}
                onSelect={onSelectMovie}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
      </div>
    </section>
  );
};
