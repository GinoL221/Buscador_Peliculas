export const MovieDetailSkeleton = () => (
  <div className="detail-three-zone detail-three-zone--skeleton" aria-label="Cargando ficha de la película">
    <div className="detail-zone-poster">
      <div className="skeleton-poster skeleton-poster--detail skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--btn skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--btn skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--btn skeleton-shimmer" />
    </div>
    <div className="detail-zone-main">
      <div className="skeleton-line skeleton-line--detail-title skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--chips skeleton-shimmer" />
      <div className="skeleton-block skeleton-block--ledger skeleton-shimmer" />
      <div className="skeleton-block skeleton-block--synopsis skeleton-shimmer" />
      <div className="skeleton-block skeleton-block--cast skeleton-shimmer" />
    </div>
    <div className="detail-zone-watch">
      <div className="skeleton-line skeleton-line--value skeleton-shimmer" />
      <div className="skeleton-line skeleton-line--btn skeleton-shimmer" />
      <div className="skeleton-block skeleton-block--providers skeleton-shimmer" />
    </div>
  </div>
);
