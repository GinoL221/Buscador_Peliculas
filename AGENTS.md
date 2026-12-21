# AGENTS.md — CineRadar

Client-side React 18 + Vite 6 movie discovery app powered by the TMDB v3 REST API and deployed statically on Netlify (no custom backend or user accounts; local state persists in `localStorage`).

## Stack & Repository Map

| Area | Details |
|------|---------|
| Runtime | React `18.3.1`, React Router `7.18.7`, Vite `6.0.5` (`@vitejs/plugin-react-swc`), plain CSS |
| Quality & Tests | ESLint `9.17.0`, Playwright `1.66.0` |
| Package Manager | `npm` (`package-lock.json`) |
| Entry & Shell | `index.html`, `src/main.jsx`, `src/index.css`, `src/app/App.jsx`, `src/app/styles/layout.css` |
| API Service | `src/services/tmdb.js` (unified TMDB v3 REST client with `AbortSignal` support) |
| Shared | `src/shared/` (`components/Icons`, `components/Navbar`, `hooks/useDocumentMeta`, `utils/format`, `utils/routing`) |
| Features | `src/features/catalog/` (`CatalogPage`, `FilterBar`, `MovieRow`, `MovieCard`, `FeaturedProgramBar`, `useHomeCatalog`, `useCatalogSearch`, `catalogFilters`, `catalog.css`), `src/features/movie-detail/` (`MovieDetailPage`, `MovieDetailSkeleton`, `MovieCastSection`, `WatchProvidersPanel`, `MovieQuickView`, `useMovieDetails`, `normalizeMovieDetail`, `dialogTopLayer`, `trailers`, `movie-detail.css`), `src/features/collection/` (`CollectionPage`, `CollectionControls`, `useCollection`, `collectionStore`, `collection.css`) |
| Hosting & Tests | `public/_redirects` (SPA fallback for `/coleccion` and `/pelicula/:id`), `tests/search.spec.js` |
| Product & Design | `PRODUCT.md`, `DESIGN.md`, `.impeccable/config.json`, `.impeccable/design.json`, `.impeccable/design-full.md`, `.impeccable/surfaces/*.md` |

## Verified Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start Vite dev server (`http://127.0.0.1:5173`) |
| `npm run lint` | Run ESLint (`eslint .`) |
| `npm run build` | Build production bundle into `dist/` (copies `public/_redirects`) |
| `npx playwright test` | Run behavioral tests in `tests/search.spec.js` against a local Vite server with mocked TMDB routes |

## Core Project Rules

### Language & Copy
- Keep **UI copy**, labels, accessible names, empty states, and error messages in **Spanish**.
- Default **code identifiers, comments, commit messages, and repository docs** to **English**.

### Design System
- Follow `DESIGN.md` (**Cinema Program Slate**) and `PRODUCT.md`: warm oxblood-plum surface ladder (`#140d11`–`#33202a`), single Marquee Gold accent (`#e8a849`), `Source Sans 3`, `tabular-nums` on numbers, and uniform `1.75px` inline SVGs from `src/shared/components/Icons.jsx` (no emojis).
- Keep catalog surfaces flat (drop shadow reserved strictly for the Quick View `<dialog>`) and avoid eyebrow/kicker labels above page headings.

### Behavioral & API Invariants
- **Search & filters**: `300 ms` debounce on title input, immediate submit on `Enter`/`Buscar`, generation-based invalidation of stale responses/errors, clearing filters keeps the active query, and Home featured metadata stays cached when returning from search.
- **Routing (`/`, `/coleccion`, `/pelicula/:id`)**: React Router v7 (`BrowserRouter`, `Routes`, `NavLink`, `Link`) backed by `public/_redirects`. Search and filter state syncs with URL query params (`q`, `genre`, `year`, `rating`, `sort`, `discover=1`) while keeping draft input local during the 300 ms debounce. Detail views must be self-sufficient on direct deep links, restore catalog scroll on back navigation, and invalid/unknown paths redirect safely to `/`.
- **Dual-language trailers** (`src/services/tmdb.js`, `src/features/movie-detail/utils/trailers.js`): Explicitly request `es-MX,es-AR` in `include_video_language` (bare `es` in TMDB v3 only returns `es-ES`). Exclude `es-ES` from the LATAM button, prefer dubbed over subtitled titles, and deduplicate identical keys.
- **Collection domain rule**: *Quiero ver* is strictly for unwatched movies; marking a movie as *Vista* removes it from *Quiero ver* (rewatches belong in custom lists).
- **Live API check**: When changing TMDB endpoints or query parameters, verify the real API contract live in addition to mocked Playwright tests.

### Tooling, Security & Git
- `eslint.config.js` enables `react/prop-types` without `prop-types` installed. New JSX components include `/* eslint-disable react/prop-types */` at line 1 unless ESLint config is explicitly updated.
- Never inspect, print, or commit `.env` or `.env.local` (use `.env.example` for template keys).
- Never commit `test-results/` or transient `.impeccable/` directories (`review/`, `mocks/`, `questions/`, `hook.cache.json`).
- Use Conventional Commits without `Co-Authored-By` or AI attribution. Do not commit or push without explicit user authorization.

## Conditional Triggers (Optional Personal Vault & MCPs)

The repository rules above stand on their own for any contributor. When the host agent has access to the corresponding MCP servers or skills, apply these triggers:

- **Dependency installs or updates (`npm`)**: Before installing or updating packages, read `01-Conocimiento/Tecnologías/Herramientas/npm-pnpm-security-hardening.md` (*npm-pnpm-security-hardening*) via Obsidian MCP and check the active lockfile/config; do not copy machine-specific values into this repo. If Obsidian MCP is unavailable, state it and ask before changing package policy.
- **Frontend UI & new surfaces**: Use `PRODUCT.md`, `DESIGN.md`, and `.impeccable/surfaces/*.md` as source of truth. Before designing new surfaces or structural UI changes, consult `01-Conocimiento/Tecnologías/Herramientas/Flujo de diseño con Open Design e Impeccable.md` (*Flujo de diseño con Open Design e Impeccable*) and `01-Conocimiento/Tecnologías/Herramientas/Adoptar el flujo de diseño en un proyecto avanzado.md` (*Adoptar el flujo de diseño en un proyecto avanzado*) via Obsidian MCP; do not run a full redesign by default. For modern HTML/CSS/browser APIs, load the `modern-web-guidance` skill (or read `01-Conocimiento/Tecnologías/Herramientas/Modern-Web-Guidance.md`). If Obsidian MCP is unavailable, rely on `PRODUCT.md`, `DESIGN.md`, and installed skills, and note the missing reference instead of inventing policy.
- **Gentleman Book (optional architectural reference)**: Only when a task raises a concrete technical or architectural uncertainty (never for routine edits), query Gentleman Book MCP if available, cite chapter and section, and contrast the recommendation against this repo's conventions and official docs for the installed versions. Product requirements and approved repo decisions take precedence. If unavailable, do not invent citations.
