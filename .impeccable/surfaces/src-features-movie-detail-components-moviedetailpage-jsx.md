---
version: 1
slug: "src-features-movie-detail-components-moviedetailpage-jsx"
primary_target: "src/features/movie-detail/components/MovieDetailPage.jsx"
related_targets: ["src/app/App.jsx","src/features/movie-detail/movie-detail.css","src/app/styles/layout.css"]
---

# Surface Brief: Movie Detail Page (`/pelicula/:id`)

## Scope and Mode
- Primary target: `src/features/movie-detail/components/MovieDetailPage.jsx`
- Related targets: `src/app/App.jsx`, `src/features/movie-detail/movie-detail.css`, `src/app/styles/layout.css`
- Route: `/pelicula/:id` (native History API with `public/_redirects` SPA fallback)
- Visitor mode: `operate`
- Build path: `code`

## Strategy
- Audience: Movie seeker evaluating a candidate title in depth, and technical evaluator reviewing Product Engineering judgment and real API integration.
- Job: Answer "is it worth watching?" (ratings, vote count, runtime, director/writers, full synopsis, cast, original + LATAM trailers, recommendations) and "where can I watch it?" (TMDB `watch/providers` with `AR` default and persistent country selector).
- Constraints: Inherit **Cinema Program Slate** (`DESIGN.md`) without changing global tokens; no drop shadows outside the Quick View dialog; no eyebrows/kickers above headings; Spanish UI copy throughout; preserve all 15 original search/filter Playwright tests.

## Direction contract
- THESIS: Three simultaneous cinema-desk zones inside Cinema Program Slate — poster & actions left (`248px`), critical verdict & cast center (`1fr`), «Dónde verla» streaming rail right (`330px`) — refusing bloated streaming-clone hero banners and hidden streaming drawers.
- OWN-WORLD: Inherits Cinema Program Slate (`#140d11` oxblood canvas, `#21141b` plum surface, `#2c1b24` damson elevated, `#e8a849` marquee gold exclusively for primary CTA, rating score, active states and poster border, `#f5efe6` warm chalk, `Source Sans 3`, 1px hairlines, flat catalog depth, tabular numerals).
- STORY: The viewer opens `/pelicula/:id` from Quick View, a recommendation, or a shared link, immediately judges whether the film is worth watching (score, votes, year, runtime, director, synopsis, cast, original + LATAM trailers) and where to watch it in their country (`AR` default + selector), toggles favorites, or returns to the catalog without losing scroll/search state.
- FIRST VIEWPORT: Under the sticky CineRadar header and `← Volver al catálogo` button, a 3-column grid (`248px | 1fr | 330px`, `28px` gap): left 2:3 poster with stacked full-width actions (`Tráiler original` gold primary CTA, `Tráiler español latino`, `Favoritos`, `Ver en IMDb`); center display H1, optional italic tagline, genre + language chips, 4-cell hairline ledger (`Calificación`, `Votos`, `Estreno`, `Duración`), `65ch` synopsis, director/writers, and cast cards; right Plum Surface `Dónde verla` panel with country `<select>`, grouped Streaming/Alquiler/Compra provider badges, and JustWatch attribution. Below the fold: `Recomendadas` poster row.
- FORM: Mesa de Tres Zonas (position 6 of 7 grounded candidates, dealt index 6, locked via Impeccable surface round `seed:41a93e5137f0d5cc`, matching `.impeccable/mocks/decision/dealt-three-zone.html`).
- FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
