# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary — Movie seeker**: Someone deciding what movie to watch right now who wants to browse, filter, compare candidates quickly, and keep track of titles without creating an account.
- **Secondary — Technical evaluator (portfolio context)**: Hiring managers, recruiters, and engineering peers evaluating Product Engineering judgment, UX coherence, frontend architecture, and real API integration.

## Product Purpose

CineRadar is a web application for discovering, filtering, and evaluating movies using real TMDB catalog data. It is organized around four user questions:

1. **What to watch** (discovery, browsing, search, and combinable filters).
2. **Is it worth watching** (ratings, metadata, cast, trailers, and structured movie details).
3. **Where to watch it** (streaming, rental, and purchase availability via TMDB `watch/providers`).
4. **What I have watched or want to watch** (normalized local personal collection: *Quiero ver*, *Vistas*, *Favoritas*, *Mi puntuación 1–10*, and custom lists).

The project prioritizes portfolio quality and product-engineering learning over operating a multi-user service with accounts or backend infrastructure. Success means helping a viewer evaluate and choose a movie smoothly without losing their place in the catalog.

## Positioning

CineRadar combines four distinct product strengths into one lightweight, account-free portfolio app:

- **Netflix-like exploration**: Fast browsing with an in-context quick view over the catalog so users can compare movies without losing their scroll or search context.
- **IMDb-like depth**: A full movie detail view («Ver ficha completa») with rich metadata and decision signals when a title earns deeper inspection.
- **Letterboxd-like personal collection**: Clear personal organization (*Favoritas*, *Quiero ver*, *Vistas*, *Mi puntuación*, and custom lists) backed by local persistence.
- **TMDB-powered discovery**: Real catalog sections, debounced search, and combinable filters.

## Operating Context

- Client-side React 19 + Vite 6 single-page web application, deployed statically (Netlify) and run locally via Vite.
- No custom backend, authentication, or user accounts for now; personal data is persisted locally in `localStorage`.
- UI language is **Spanish**.
- Catalog data comes from the TMDB v3 REST API (`VITE_TMDB_API_KEY`).

## Capabilities and Constraints

### Confirmed and currently implemented
- Home catalog sections loaded from TMDB: trending, top rated, upcoming, and popular (filtered to entries with poster art).
- Title search with 300 ms debounce, immediate submission on `Enter` or submit button, and generation-based stale-response/error invalidation.
- Automatic combinable filters (year/decade, genre, rating threshold, sort order) and filter reset that preserves the active search query (returning to home only when both query and filters are empty).
- Normalized local personal collection persisted under `localStorage` (`cineRadarCollection`, auto-migrating legacy `cineRadarFavorites`): *Favoritas*, *Quiero ver* (strictly reserved for unwatched/unrated movies), *Vistas*, *Mi puntuación* (1–10, automatically marking the movie watched and removing it from *Quiero ver*), custom lists (such as *Para rever* for rewatches), debounced personal movie notes (up to 500 characters), and JSON backup export/import (Merge default + Replace option).
- Unified native `<dialog>` Quick View over the catalog with **Ver ficha completa** navigation, inline collection controls (*Quiero ver*, *Vista*, *Mi puntuación 1–10*, personal notes, and custom lists), dual-language YouTube trailer selection (**Tráiler original** and **Tráiler español latino**, excluding `es-ES`), and IMDb link.
- Full movie detail route (`/pelicula/:id` via React Router v8 alongside `/`, `/coleccion`, URL search/filter query params, and `public/_redirects` SPA fallback) in the **Mesa de Tres Zonas** layout: full metadata, vote count, runtime, director/writers, expanded cast, inline collection controls, dual-language trailers, **Dónde verla** via TMDB `watch/providers` (`AR` default + country selector persisted in `localStorage`, JustWatch attribution), and navigable **Recomendadas** row.
- **Mi colección** view (**Mesa de Colección + Riel de Listas**) with accessible keyboard tabs (`Quiero ver`, `Vistas`, `Favoritas`), personal average readout, sorting (including *Mi puntuación*), inline custom list management, and JSON backup export/import.
- 33 Playwright tests in `tests/search.spec.js` covering search debounce, stale-response invalidation, automatic filter flows, Featured Program Bar, Quick View, dual-language trailers, React Router v8 URL sync and `/pelicula/:id` deep-link safety, watch provider country switching, legacy favorites migration, rating/watchlist invariants, custom lists, personal notes auto-save, JSON backup import/export, and keyboard tab navigation (must remain passing).

### Confirmed product direction (not yet implemented)
- Core portfolio scope is complete for all four user questions (including personal notes and JSON backup). No additional external integrations are planned.

### Explicitly resolved scope decisions
- **External API integrations beyond TMDB — declined**: Evaluated **OMDb**, **Trakt**, **Watchmode**, **YouTube Data API**, and **Wikidata** and explicitly closed all five to avoid scope bloat, extra client-side API keys, and restrictive quotas while staying single-source on TMDB v3:
  - **Trakt**: requires OAuth and user accounts, conflicting with the account-free client-only architecture.
  - **Watchmode** and **YouTube Data API**: redundant with TMDB `watch/providers` and TMDB dual-language trailer selection, with tight free-tier quotas.
  - **Wikidata**: high SPARQL query/maintenance complexity relative to user value for CineRadar's four core questions.
  - **OMDb**: marginal value beyond TMDB scores and direct IMDb links compared to exposing a second client-side API key under a 1,000 req/day free limit.
- **Streaming availability**: stays anchored exclusively on TMDB `watch/providers` (JustWatch attribution) without supplementing with another provider.

## Brand Commitments

- **Name**: CineRadar.
- **Quality references** (interaction and product bar, not visual templates to copy): Netflix, IMDb, Letterboxd, TMDB.
- **Anti-commitments**: Replace emoji iconography, disconnected page sections, and duplicated detail expansions; do not introduce accounts, fake metrics, or invented editorial copy.

## Evidence on Hand

- Real movie catalog, posters, release dates, vote averages, overviews, genres, cast, YouTube trailer keys, and IMDb IDs fetched live from TMDB (`src/services/tmdb.js`, `src/features/{catalog,movie-detail,collection}/`).
- Automated behavioral test suite in `tests/search.spec.js`.
- **Absences that must not be fabricated**: No user accounts, no community reviews or editorial scores of our own, no invented usage statistics or testimonials, and no streaming availability beyond what TMDB `watch/providers` reports for the selected country.

## Product Principles

1. **Compare without losing place**: Quick inspection happens over the catalog; full detail is an intentional step deeper.
2. **Honest, responsive state**: The interface reflects the user's current intent (debounced search, automatic filters, stale-response protection) and communicates loading, empty, and error states clearly without misleading fallbacks.
3. **Portfolio value over scope bloat**: Add data sources, views, or APIs only when they answer one of the four core questions and strengthen the product.
4. **Unambiguous collection rules**: *Quiero ver* means never watched; marking as watched transitions the title out of *Quiero ver* cleanly.

## Accessibility & Inclusion

- Full keyboard operability across navigation, catalog cards, filters, and quick view (including predictable focus management and Escape-to-close).
- Readable text contrast and clear visual hierarchy across desktop, tablet, and mobile viewports.
- Spanish UI copy throughout, using clear labels and real semantic landmarks/controls rather than decorative emojis.
