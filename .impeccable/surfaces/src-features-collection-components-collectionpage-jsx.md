---
version: 1
slug: "src-features-collection-components-collectionpage-jsx"
primary_target: "src/features/collection/components/CollectionPage.jsx"
related_targets: ["src/features/collection/components/CollectionControls.jsx","src/app/App.jsx","src/features/collection/collection.css","src/app/styles/layout.css"]
---

# Surface Brief: Personal Collection (`Mi colección`)

## Scope and Mode
- Primary target: `src/features/collection/components/CollectionPage.jsx`
- Related targets: `src/features/collection/components/CollectionControls.jsx`, `src/app/App.jsx`, `src/features/collection/collection.css`, `src/app/styles/layout.css`
- Visitor mode: `operate`
- Build path: `code`

## Strategy
- Audience: Movie seeker organizing saved titles (*Quiero ver*, *Vistas*, *Favoritas*, *Mi puntuación 1–10*, and custom lists) locally without an account, and technical evaluator reviewing normalized state modeling and UX discipline.
- Job: Track watched vs. unwatched status cleanly (*Quiero ver* reserved strictly for unwatched films; rating 1–10 automatically marks a title watched and removes it from *Quiero ver*), rate titles 1–10, and organize custom lists (such as *Para rever*).
- Constraints: Inherit **Cinema Program Slate** (`DESIGN.md`) without altering global tokens; zero drop shadows outside Quick View dialog; no eyebrows/kickers above page headings; Spanish UI copy throughout; preserve all 23 existing Playwright tests.

## Direction contract
- THESIS: Split personal cinema collection workbench inside Cinema Program Slate — top core shelf tabs (`Quiero ver`, `Vistas`, `Favoritas`) over a 4-column poster grid showing personal `1–10` ratings beside a fixed `312px` right Plum Surface `Mis listas` rail — refusing cluttered multi-row navbars and buried list managers.
- OWN-WORLD: Inherits Cinema Program Slate (`#140d11` canvas, `#21141b` plum surface, `#2c1b24` damson elevated, `#33202a` wine active, `#e8a849` marquee gold exclusively for primary CTA, personal rating badges, active tab indicator, and favorite stars, `#f5efe6` warm chalk, `Source Sans 3`, 1px hairlines, flat depth, `tabular-nums`).
- STORY: The viewer opens `Mi colección` from the header, switches effortlessly between `Quiero ver` (strictly unwatched), `Vistas` (with `1–10` personal scores), `Favoritas`, and custom lists (such as `Para rever`), creates/deletes custom lists inline, sorts by personal score/recent/TMDB/title, and opens any movie in Quick View or full detail without losing state.
- FIRST VIEWPORT: Under the sticky CineRadar header (`Mi colección` tab active with total badge), a clean header strip with `Mi colección` H1, single-row accessible tablist (`Quiero ver`, `Vistas`, `Favoritas` with tabular counts and non-color bottom underline indicator), and right-aligned sort `<select>`. Below, a 2-column grid (`1fr | 312px`, `28px` gap): left 4-column poster grid displaying `Mi nota X/10` pills and favorite stars; right Plum Surface `Mis listas` panel with inline `Nueva lista` form, clickable list items with counts, personal average readout, and the `Quiero ver` domain-rule note.
- FORM: Mesa de Colección + Riel de Listas (position 5 of 7 grounded candidates, dealt index 5 — THE ROLL, locked via Impeccable surface round `seed:3d36ceea910eb261`, matching `.impeccable/mocks/decision/col-assigned.html`).
- FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
