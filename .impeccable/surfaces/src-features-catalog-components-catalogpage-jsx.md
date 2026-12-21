---
version: 1
slug: "src-features-catalog-components-catalogpage-jsx"
primary_target: "src/features/catalog/components/CatalogPage.jsx"
related_targets: ["src/app/App.jsx","src/features/movie-detail/components/MovieQuickView.jsx","src/features/catalog/catalog.css","src/app/styles/layout.css","src/index.css","index.html"]
---

# CineRadar — Main Catalog & Quick View

- **Scope & visitor mode**: Main catalog (`Explorar`), search & automatic filters, `Favoritos` view, segmented `Función destacada` program strip, and unified native Quick View (`mode: operate`, `buildPath: code`).
- **Chosen sketch**: `.impeccable/mocks/decision/r1-assigned.html` (Cinema Program Slate).
- **Product anchor**: Follows `PRODUCT.md` (four user questions, Netflix/IMDb/Letterboxd/TMDB references, Spanish UI, 15 existing Playwright search/filter guarantees).
- **Memorable moment**: The segmented program-slate bar (`Función destacada`) dividing rating, year, runtime, and genre into clean scannable compartments paired with the unified native `<dialog>` Quick View over the catalog.
- **Resolved decisions**:
  - `Función destacada` displays the #1 trending movie (`Opción A`); clicking any card opens the unified Quick View dialog directly.
  - `MovieQuickView` cancels in-flight metadata requests with `AbortController` + `signal` and ignores `AbortError` when aborted.
  - "Ver ficha completa" and personal collection expansion are deferred to the next product slice (no dead buttons).

## Direction contract

- **THESIS**: CineRadar is a focused Spanish-language movie catalog and comparison workspace styled as an independent cinema program slate, refusing generic pitch-black Netflix clones and cluttered emoji chrome.
- **OWN-WORLD**: Deep oxblood-charcoal ground (`#140d11`), plum-charcoal navigation and program surfaces (`#21141b`), warm chalk ink (`#f5efe6`), muted mauve-gray secondary text (`#cbbec4` / `#a7969e`), and marquee gold (`#e8a849`) reserved strictly for ratings, active focus/selection, and primary actions; clean humanist UI sans (`DM Sans` / workhorse sans) with strict tabular numerals, hairline borders, and consistent 1.75px stroke SVG icons.
- **STORY**: A viewer opens CineRadar, scans real TMDB rows or filters automatically by title/genre/year/rating without stale responses, previews any movie via the segmented program slate and native Quick View without losing scroll context, and saves favorites locally.
- **FIRST VIEWPORT**: Sticky plum-charcoal top bar (CineRadar mark, Explorar / Favoritos tabs with count, single search input, Buscar CTA, Mostrar Filtros toggle) over the "Tendencias de la Semana" 2:3 poster row with right-aligned scroll controls, the segmented "Función destacada" program strip (Title · Calificación · Estreno · Duración · Géneros · Ver vista rápida CTA), and the start of "Mejor Calificadas" below the fold; all states (loading skeletons, empty, error with retry) update in place without layout jump.
- **FORM**: Candidate 5 of Re-roll 1 (Cinema Program Slate, raised with in-place state discipline, clean plane separation, and segmented labeled quick-view metadata), `seed:7389eb6306abf1ff`.
- **FINISH**: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
