---
name: CineRadar
description: Independent cinema program slate for browsing, comparing, and saving movies from TMDB in Spanish.
colors:
  marquee-gold: "#e8a849"
  marquee-gold-hover: "#f2bb66"
  marquee-gold-ink: "#140d11"
  marquee-gold-soft: "rgba(232, 168, 73, 0.15)"
  marquee-gold-border: "rgba(232, 168, 73, 0.42)"
  oxblood-canvas: "#140d11"
  dark-currant-card: "#1a1116"
  plum-surface: "#21141b"
  damson-elevated: "#2c1b24"
  wine-active: "#33202a"
  warm-chalk: "#f5efe6"
  muted-mauve: "#cbbec4"
  dusty-slate: "#a7969e"
  border-subtle: "rgba(245, 239, 230, 0.10)"
  border-strong: "rgba(245, 239, 230, 0.20)"
  signal-coral: "#f06e6e"
  signal-coral-surface: "rgba(240, 110, 110, 0.12)"
  signal-coral-border: "rgba(240, 110, 110, 0.34)"
typography:
  display:
    fontFamily: '"Source Sans 3", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: "-0.025em"
  headline:
    fontFamily: '"Source Sans 3", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: '"Source Sans 3", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontFamily: '"Source Sans 3", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  ui:
    fontFamily: '"Source Sans 3", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0em"
  label:
    fontFamily: '"Source Sans 3", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "0.06em"
  caption:
    fontFamily: '"Source Sans 3", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "40px"
  3xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.marquee-gold}"
    textColor: "{colors.marquee-gold-ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.marquee-gold-hover}"
  button-secondary:
    backgroundColor: "{colors.damson-elevated}"
    textColor: "{colors.warm-chalk}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.wine-active}"
  button-active-toggle:
    backgroundColor: "{colors.marquee-gold-soft}"
    textColor: "{colors.marquee-gold}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "40px"
  input-search:
    backgroundColor: "{colors.oxblood-canvas}"
    textColor: "{colors.warm-chalk}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "0 12px 0 38px"
    height: "40px"
  nav-tab:
    textColor: "{colors.muted-mauve}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "7px 13px"
  nav-tab-active:
    backgroundColor: "{colors.wine-active}"
    textColor: "{colors.warm-chalk}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "7px 13px"
  movie-card-media:
    backgroundColor: "{colors.dark-currant-card}"
    rounded: "{rounded.md}"
  program-slate:
    backgroundColor: "{colors.plum-surface}"
    textColor: "{colors.warm-chalk}"
    rounded: "{rounded.lg}"
    padding: "15px 18px"
  genre-tag:
    backgroundColor: "{colors.damson-elevated}"
    textColor: "{colors.muted-mauve}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: "3px 10px"
  quick-view-dialog:
    backgroundColor: "{colors.plum-surface}"
    textColor: "{colors.warm-chalk}"
    rounded: "{rounded.lg}"
    padding: "28px"
    width: "820px"
---

# Design System: CineRadar

## Overview

**Creative North Star: "Cinema Program Slate"**

CineRadar treats movie discovery like a printed independent-cinema schedule held under warm lobby light rather than a pitch-black streaming feed. The canvas sits in deep oxblood-charcoal while sticky navigation, filter drawers, the segmented featured program bar, and the native Quick View dialog step upward through plum-charcoal, damson, and wine planes separated by subtle warm-chalk hairlines. Poster art supplies the color and drama; the surrounding chrome stays quiet, structured, and immediately scannable in Spanish.

Density is calibrated for side-by-side comparison without losing scroll position. Home discovery displays four horizontal 2:3 poster rows punctuated by the **Función destacada** program slate—which breaks title, rating, release year, runtime, and genres into aligned ledger cells—and clicking any card opens a unified native `<dialog>` Quick View directly over the catalog. Loading skeletons, empty states, and inline error banners render in place to prevent layout jumps.

This system explicitly rejects generic pitch-black streaming clones, emoji-based chrome, duplicated inline detail expansions, and fabricated editorial scores or account gates. All interactive states remain restrained: quick 160ms transitions using `cubic-bezier(0.2, 0.8, 0.2, 1)`, subtle 2px vertical hover lift on posters, and `prefers-reduced-motion` guards on shimmers and dialog transforms.

**Key Characteristics:**
- Warm oxblood-and-plum dark surface ladder (`#140d11` through `#33202a`) instead of neutral gray or pure black.
- Single warm accent—Marquee Gold (`#e8a849`)—reserved for primary actions, brand mark, ratings, active borders, focus rings, and text caret.
- Single humanist sans-serif family (`Source Sans 3`, loaded via Google Fonts) with strict tabular numerals on every rating, year, count badge, and runtime.
- Consistent 1.75px stroke inline SVG iconography across every control, with zero emojis or icon font dependencies.
- Segmented hairline-divided metadata ledgers shared between the **Función destacada** bar and the Quick View dialog.

## Colors

A dark, wine-tinted neutral ladder supports poster artwork while warm Marquee Gold marks actions and quality signals and Signal Coral handles error feedback.

### Primary
- **Marquee Gold** (`#e8a849` / `--accent`): Primary CTA fills (`Buscar`, `Ver vista rápida`, `Ver tráiler`, `Explorar catálogo`), brand mark square, star ratings, scroll chevron buttons, active card borders, text caret, and 2px `:focus-visible` outlines.
- **Lit Marquee Gold** (`#f2bb66` / `--accent-hover`): Hover state for primary buttons, brand mark on header hover, and enabled row scroll controls.
- **Marquee Gold Ink** (`#140d11` / `--accent-ink`): Dark foreground ink inside Marquee Gold buttons, the brand mark icon, and the active filter count badge.
- **Marquee Gold Wash** (`rgba(232, 168, 73, 0.15)` / `--accent-soft`): Soft tint backing active navigation count pills, toggled filter buttons, active favorite action buttons, empty-state icon tiles, and text selection.
- **Marquee Gold Hairline** (`rgba(232, 168, 73, 0.42)` / `--accent-border`): Perimeter stroke on the featured program slate, active navigation tab, active filter toggle, active Clear Filters action, active favorite state, and hovered scroll or close controls.

### Secondary
- **Signal Coral** (`#f06e6e` / `--danger`): Inline metadata fetch failure text inside the Quick View dialog.
- **Signal Coral Wash** (`rgba(240, 110, 110, 0.12)` / `--danger-surface`): Surface fill for catalog and search error status banners.
- **Signal Coral Hairline** (`rgba(240, 110, 110, 0.34)` / `--danger-border`): Perimeter stroke framing error status banners.

### Neutral
- **Oxblood Canvas** (`#140d11` / `--bg-canvas`): Root viewport ground, search input field background, filter select backgrounds, and the recessed metadata ledger inside the Quick View dialog.
- **Dark Currant Card** (`#1a1116` / `--bg-card`): Poster image framing background on catalog cards and inside the Quick View dialog while artwork loads.
- **Plum Surface** (`#21141b` / `--bg-surface`): Primary chrome surface for the sticky header, collapsible filter drawer, featured program slate, Quick View dialog body, empty-state panel, scroll control buttons, and poster skeletons.
- **Damson Elevated** (`#2c1b24` / `--bg-elevated`): Secondary button fills, genre tags, missing-poster fallbacks, skeleton text bars, and hover state for scroll and dialog close buttons.
- **Wine Active** (`#33202a` / `--bg-active`): Active navigation tab background and hover state for secondary, clear-filter, and favorite action buttons.
- **Warm Chalk** (`#f5efe6` / `--text-primary`): High-contrast primary ink for titles, headings, overview prose, active controls, and banner messages.
- **Muted Mauve** (`#cbbec4` / `--text-secondary`): Secondary text for inactive navigation tabs, filter labels, uppercase slate labels, taglines, cast lists, genre tags, and result counts.
- **Dusty Slate** (`#a7969e` / `--text-muted`): Tertiary text for input placeholders, card release years, inline search icon, cast section label, missing-poster copy, and disabled scroll buttons.
- **Chalk Hairline** (`rgba(245, 239, 230, 0.10)` / `--border-subtle`): Default divider rule for header/filter panel bottoms, card media frames, program slate cell partitions, genre tags, ledger dividers, empty states, and poster skeletons.
- **Chalk Rule** (`rgba(245, 239, 230, 0.20)` / `--border-strong`): Higher-contrast stroke for interactive controls—inputs, selects, secondary buttons, dialog perimeter, and dialog close button.

### Named Rules
**The One Marquee Voice Rule.** Marquee Gold is reserved strictly for ratings, active selection/focus, the brand mark, and primary calls to action. It never fills decorative section banners, card backgrounds, or inactive chrome.

**The Warm Dark Ladder Rule.** Surfaces progress exclusively through oxblood-and-plum hues (`#140d11` → `#1a1116` → `#21141b` → `#2c1b24` → `#33202a`). Pure black (`#000000`) and cool blue-gray neutrals are not used anywhere in the palette tokens.

## Typography

**Display Font:** `Source Sans 3` (Google Fonts weights 400, 500, 600, 700; fallback: `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`)
**Body Font:** `Source Sans 3` (same family and fallback stack)

**Character:** A single humanist workhorse sans carries the entire interface, creating cohesive editorial clarity across tight Spanish headings, dense metadata cells, and multi-line synopses. *Implementation note:* the earlier direction sketch proposed `DM Sans`; the shipped artifact loads and binds `Source Sans 3` in `index.html` and `src/index.css` (`--font-sans`), which is the normative system font.

### Hierarchy
- **Display** (700, `1.75rem`, line-height `1.18`, tracking `-0.025em`, `text-wrap: balance`): Quick View movie title inside the native `<dialog>`.
- **Headline** (700, `1.5rem`, line-height `1.25`, tracking `-0.02em`, `text-wrap: balance`): View headings for Search Results (`Resultados para "..."` / `Catálogo filtrado`) and Favorites (`Tus Favoritos`).
- **Title** (700, `1.25rem`, line-height `1.3`, tracking `-0.02em`): Discovery row headings (`Tendencias de la Semana`, `Mejor Calificadas`, `Próximas a Estrenar`, `Populares`) and empty-state headings (600 weight). The navbar wordmark sits slightly below at `1.1875rem` / 700 / `-0.02em`.
- **Body** (400, `1rem` base / `0.96875rem` overview, line-height `1.5` base / `1.58` overview, max-width `65ch`): Page body text and Quick View movie synopses. Slate/ledger values use `0.96875rem` at 700 weight with line-height `1.3`.
- **UI** (500–600, `0.9375rem`, line-height `1.3`): Buttons, navigation tabs, search input, filter selects, movie card titles (two-line clamp), result counts, and cast paragraphs. Filter labels use `0.875rem` / 500.
- **Label** (600, `0.75rem`, uppercase, tracking `0.06em` on program slate and `0.05em` on Quick View cast label): Compact field labels inside segmented data compartments (`FUNCIÓN DESTACADA`, `CALIFICACIÓN`, `ESTRENO`, `DURACIÓN`, `GÉNEROS`, `ELENCO PRINCIPAL`).
- **Caption** (400–700, `0.8125rem`, line-height `1.3`): Card release year (400, Dusty Slate), poster rating pill (700, Marquee Gold), and genre tags (600, Muted Mauve). Notification badges (`nav-count`, `filter-badge`) use `0.75rem` / 700.

### Named Rules
**The Tabular Slate Rule.** Every numeric readout—rating pills, slate scores, release years, runtimes, result counts, and navigation/filter count badges—applies `font-variant-numeric: tabular-nums` so numbers align cleanly across rows and compartment updates.

**The Single-Family Hierarchy Rule.** Contrast comes from weight (400 vs. 600–700), tight negative display tracking (`-0.02em` to `-0.025em`), and uppercase field-label tracking (`0.05em`–`0.06em`), never from pairing a second display face.

## Layout

CineRadar uses a centered single-column workspace capped at `1400px` (`max-width: 1400px; margin: 0 auto`). The sticky header (`z-index: 40`) sits full-bleed across the top with inner padding of `12px 24px`, while the main workspace spans `32px 24px 64px` on desktop (`24px 16px 48px` at `≤ 960px`). Home discovery stacks four horizontal rows and the segmented program slate with a `40px` vertical gap; search and favorites views use a `24px` vertical stack between view header and responsive poster grid.

- **Discovery rows (`.movie-horizontal-list`)**: Flex track with `16px` gap, horizontal overflow scrolling, and `scroll-snap-type: x proximity`. Displays **6** cards on desktop (`calc((100% - 80px) / 6)`), **4** cards at `≤ 1120px` (`calc((100% - 48px) / 4)`), and fixed `150px` cards at `≤ 680px`.
- **Search & Favorites grid (`.movie-grid`)**: Responsive CSS Grid using `repeat(auto-fill, minmax(176px, 1fr))` with `20px 16px` gaps on desktop, switching to a 2-column grid (`repeat(2, minmax(0, 1fr))`, `16px 12px` gap) at `≤ 680px`.
- **Filter panel (`.filters-inner`)**: Collapsible sticky-adjacent drawer with a 4-column equal grid (`repeat(4, minmax(0, 1fr))`, `14px` gap) and trailing `Limpiar Filtros` button; collapses to 2 columns at `≤ 960px` and 1 column with full-width reset button at `≤ 680px`.
- **Featured program slate (`.program-slate`)**: 6-track horizontal grid (`minmax(200px, 1.45fr) repeat(4, minmax(110px, 1fr)) auto`). At `≤ 960px`, it reflows into a 2-column grid with the title cell and CTA button spanning both columns.
- **Quick View dialog**: Centered native `<dialog>` sized to `min(820px, calc(100vw - 32px))` and `max-height: calc(100dvh - 32px)`, housing a `220px` poster column beside fluid metadata (`gap: 28px`, `padding: 28px`). At `≤ 680px`, it stacks vertically with a `144px` poster and `20px` padding.
- **Header responsive flow**: Above `960px`, brand, nav tabs, and search form (`max-width: 620px`) sit on one row. At `≤ 960px`, the search form wraps full-width underneath; at `≤ 680px`, the search input spans 100% with `Buscar` and `Mostrar Filtros` split 50/50 beneath it.

## Elevation & Depth

CineRadar is **flat by default**. Static cards, navigation bars, filter drawers, and the segmented program slate rest directly on the Oxblood Canvas without drop shadows. Depth is communicated strictly through the warm tonal surface ladder (`#140d11` → `#1a1116` → `#21141b` → `#2c1b24` → `#33202a`) and hairline borders (`border-subtle` / `border-strong` / `accent-border`).

Only one shadow token exists across the entire codebase, reserved solely for the modal top layer:

### Shadow Vocabulary
- **Overlay Modal** (`box-shadow: 0 24px 60px rgba(8, 4, 7, 0.72)` / `--shadow-overlay`): Elevates the native Quick View `<dialog>` above the dimmed backdrop (`rgba(12, 7, 10, 0.8)`).

### Named Rules
**The Flat-Catalog, Elevated-Modal Rule.** Surface separation on the catalog relies on tonal steps and 1px hairlines. Drop shadows appear solely on the modal Quick View dialog when it breaks above the document top layer.

## Shapes

The corner language is subtly rounded and architectural rather than pill-heavy or brutally sharp:

- **Small (`6px` / `--radius-sm`)**: All interactive chrome and small tags—brand mark container, navigation tabs, primary/secondary buttons, search input, filter selects, favorite toggle button, row scroll controls, dialog close button, and genre chips.
- **Medium (`8px` / `--radius-md`)**: Content containers and poster frames—movie card media frames, Quick View poster container, Quick View 3-column metadata ledger, error status banners, empty-state icon chip, and poster skeletons.
- **Large (`12px` / `--radius-lg`)**: Major slate and overlay containers—featured program slate bar, Quick View dialog, and centered empty-state card.
- **Pill (`999px`)**: Compact numeric counters only (navigation favorites badge, active filter count badge, and scrollbar thumbs).

Posters always hold a strict `2 / 3` aspect ratio with `overflow: hidden` and `object-fit: cover`. The Quick View header backdrop fades smoothly into `--bg-surface` via a vertical linear gradient (`rgba(33, 20, 27, 0.5) 0%` to `--bg-surface 92%`) so text remains crisp over movie stills.

## Components

Controls feel crisp, keyboard-ready, and purposefully understated, with uniform `40px` heights across search, filter selects, and action buttons.

### Buttons
- **Shape:** Gently curved rectangle (`6px` radius), uniform `40px` height, `0 15px` horizontal padding, inline-flex centered with `8px` gap.
- **Primary (`.btn-primary`):** Marquee Gold background (`#e8a849`), Oxblood ink (`#140d11`), `0.9375rem` / 600. Transitions to Lit Marquee Gold (`#f2bb66`) on hover.
- **Secondary (`.btn-secondary`, `.clear-filters-btn`):** Damson Elevated background (`#2c1b24`), Warm Chalk text (`#f5efe6`), 1px Chalk Rule border (`rgba(245, 239, 230, 0.20)`). Transitions to Wine Active (`#33202a`) with brighter border (`rgba(245, 239, 230, 0.32)`) on hover.
- **Active Toggle (`.filter-toggle-btn.is-active`, `.btn-action-favorite.is-active`):** Shifts to Marquee Gold Wash (`rgba(232, 168, 73, 0.15)`), Marquee Gold text (`#e8a849`), and Marquee Gold Hairline border (`rgba(232, 168, 73, 0.42)`). Active filter button includes a solid Marquee Gold numeric pill badge.
- **Icon-Only Utility Controls:** Row scroll buttons (`34px × 34px`, Plum Surface, Marquee Gold arrows; disabled at `opacity: 0.35` with Dusty Slate ink) and Quick View close button (`36px × 36px`, translucent Oxblood `rgba(20, 13, 17, 0.9)`, Chalk Rule border).

### Chips (Genre Tags & Badges)
- **Genre Tag (`.genre-tag`):** Damson Elevated background (`#2c1b24`), Muted Mauve text (`#cbbec4`), 1px Chalk Hairline border, `6px` radius, `3px 10px` padding, `0.8125rem` / 600.
- **Count Badges (`.nav-count`, `.filter-badge`):** Full pill (`999px`), `19px–20px` min-width and height, `0.75rem` / 700 tabular numerals. Navigation count uses Marquee Gold Wash + Marquee Gold text; active filter badge uses solid Marquee Gold + Oxblood ink.

### Cards (Movie Card)
- **Corner Style:** `8px` radius on `.movie-card-media` wrapping a `2 / 3` poster trigger.
- **Background & Border:** Dark Currant Card (`#1a1116`) with 1px Chalk Hairline border. Hover or selection/featured status swaps the border to solid Marquee Gold (`#e8a849`); hover lifts the media frame `2px` upward when `prefers-reduced-motion: no-preference`.
- **Overlays:** Top-left rating pill (`rgba(20, 13, 17, 0.9)`, `4px` radius, filled 12px star + tabular score in Marquee Gold); top-right favorite button (`32px × 32px`, `6px` radius, translucent Oxblood, fills star and borders in Marquee Gold when active).
- **Meta:** Title button below poster (`0.9375rem` / 600, 2-line `-webkit-line-clamp`, turns Marquee Gold on hover) above release year (`0.8125rem`, Dusty Slate, tabular numerals).
- **Skeleton:** Matching `2 / 3` Plum Surface frame plus two Damson Elevated shimmer bars (`1.4s ease-in-out infinite`) so loading states never cause layout shift.

### Inputs / Fields
- **Style:** `40px` height, `6px` radius, Oxblood Canvas fill (`#140d11`), 1px Chalk Rule border, Warm Chalk text (`#f5efe6`), Dusty Slate placeholder (`#a7969e`). Search input includes a left-positioned 16px SVG magnifier (`padding-left: 38px`).
- **Hover / Focus:** Border brightens slightly on hover (`rgba(245, 239, 230, 0.3)` / `0.32`) and shifts to Marquee Gold on `:focus`, paired with a `2px` Marquee Gold `:focus-visible` outline (`outline-offset: 0` on search input, `2px` globally).
- **Select Options:** Dropdown `<option>` and `<optgroup>` elements explicitly bind Plum Surface background and Warm Chalk text to avoid white native popups.

### Navigation
- **Sticky Header (`.app-header`):** Plum Surface (`#21141b`) with a 1px bottom Chalk Hairline. Houses the CineRadar brand button (`32px × 32px` Marquee Gold square with `FilmIcon` + `1.1875rem` bold wordmark), primary tabs (`Explorar`, `Mi colección` with live total count badge), and the unified search + filter-toggle form.
- **Tab States:** Inactive tabs sit transparent with Muted Mauve text; hover adds a faint Warm Chalk tint (`rgba(245, 239, 230, 0.05)`); active tab (`aria-current="page"`) switches to Wine Active fill, Warm Chalk text, and Marquee Gold Hairline border.

### Segmented Program Slate (`FeaturedProgramBar`) & Native Quick View (`MovieQuickView`)
- **Segmented Program Slate (`.program-slate`):** Signature horizontal ledger bar displaying the #1 trending film right below the first row. Uses Plum Surface background, Marquee Gold Hairline outer border, `12px` radius, and 1px Chalk Hairline vertical dividers separating labeled cells (`Función destacada`, `Calificación` in Marquee Gold, `Estreno`, `Duración`, `Géneros`) before the primary `Ver vista rápida` CTA. Shows matching skeleton cells while home or detail metadata loads.
- **Quick View Dialog (`dialog.quick-view-dialog`):** Native top-layer modal (`showModal()`, `closedby="any"`, Escape + outside-pointer fallback, `AbortController` request cancellation). Pairs a subtle faded widescreen backdrop (`opacity: 0.22`) and `2 / 3` poster with title, optional italic tagline, a recessed 3-cell Oxblood ledger (`.qv-ledger`) matching the slate vocabulary (`Calificación`, `Estreno`, `Duración`), genre chips, `65ch`-capped overview, principal cast, and balanced actions (`Ver ficha completa` primary link to `/pelicula/:id`, `En favoritos` / `Agregar a favoritos`, `Ver en IMDb`, `Tráiler original`, and `Tráiler español latino` when available). Entry/exit animates opacity and `translateY(10px) scale(0.98)` over `220ms` using `@starting-style` and `transition-behavior: allow-discrete` with a `0.1s` reduced-motion fallback.
- **Full Movie Detail Page (`MovieDetailPage`, `/pelicula/:id`):** Three-zone cinema desk (**Mesa de Tres Zonas**) rendered in the same flat Cinema Program Slate ladder: left `248px` poster framed by Marquee Gold Hairline with stacked full-width actions, center `1fr` display heading (`2.25rem` desktop, `1.5rem` mobile), italic tagline, genre/language chips, 4-cell hairline ledger (`Calificación`, `Votos`, `Estreno`, `Duración`), inline collection controls card (`Quiero ver`, `Vista`, `Mi puntuación 1–10`, `Mis listas`), `65ch` synopsis, director/writer list, and cast grid, and right `330px` Plum Surface `Dónde verla` panel with shared `.filter-select` country picker (`AR` default), grouped Streaming/Alquiler/Compra chips, and JustWatch attribution. On `≤ 720px`, the poster pairs beside the heading/tags above a 2×2 action grid, 4-cell ledger, collection controls, synopsis, cast, and streaming panel. Below the fold sits a navigable `Recomendadas` row reusing `MovieRow`.
- **Personal Collection (`CollectionPage`, `Mi colección`):** Split workbench (**Mesa de Colección + Riel de Listas**) using the same flat Cinema Program Slate surfaces: header strip with single-row keyboard-accessible tablist (`Quiero ver`, `Vistas`, `Favoritas` with tabular count pills and 2px bottom Marquee Gold underline indicator on active tabs) and right-aligned `.filter-select` sort control; below, a `1fr | 312px` grid placing the 4-column poster shelf (displaying `Mi nota X/10` and status chips) beside the Plum Surface `Mis listas` rail with inline list creation, delete buttons, personal average readout, and the `Quiero ver` domain-rule note. Collapses to a single column at `≤ 960px` and 2 poster columns at `≤ 680px`.

## Do's and Don'ts

### Do:
- **Do** keep every surface on the warm oxblood-plum ladder (`#140d11`, `#1a1116`, `#21141b`, `#2c1b24`, `#33202a`) with hairline borders instead of drop shadows outside the modal overlay.
- **Do** restrict Marquee Gold (`#e8a849`) to primary actions, ratings, active selection/focus borders, brand mark, and scroll controls so its visual signal stays crisp.
- **Do** apply `font-variant-numeric: tabular-nums` to all scores, years, runtimes, counts, and numeric badges.
- **Do** render shared inline SVG icons from `src/shared/components/Icons.jsx` at a uniform `1.75px` stroke weight with `aria-hidden="true"` when paired with accessible text or labels.
- **Do** keep metadata loading states, empty states, and error banners in place using matching skeleton geometry so rows and the Quick View never jump during TMDB fetches.
- **Do** wrap non-essential animations (card lift, shimmer sweep, modal transform) in `@media (prefers-reduced-motion: no-preference)`.
- **Do** write all UI labels, accessible names, empty states, and errors in neutral/natural Spanish matching the shipped catalog.

### Don't:
- **Don't** replace inline SVG icons with emojis, icon fonts, or mismatched stroke weights.
- **Don't** introduce pure black (`#000000`), cool gray Tailwind defaults, or competing neon accents that fight poster artwork.
- **Don't** add unrequested marketing eyebrows/kickers above page headings—uppercase `0.75rem` labels belong strictly to structured metadata cells inside the slate, Quick View ledger, and cast block.
- **Don't** ship dead buttons or unimplemented routes (every button and link must resolve to live behavior or stay omitted until built).
- **Don't** add drop shadows to catalog cards, the sticky header, or the program slate; keep elevation exclusive to the modal Quick View `<dialog>`.
- **Don't** hardcode a second display typeface or mix serif/monospace faces into the `Source Sans 3` hierarchy without an explicit system update.
