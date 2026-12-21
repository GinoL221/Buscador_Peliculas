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

<!-- impeccable:design-map -->
Name: CineRadar
Colors: primary: marquee-gold #e8a849; secondary: signal-coral #f06e6e; neutral: oxblood-canvas #140d11; primary: marquee-gold-hover #f2bb66; primary: marquee-gold-ink #140d11 (+13 more in the sidecar)
Fonts: Source Sans 3 (display, headline, title, body, ui, label, caption)
Spacing: xs 4px, sm 8px, md 16px, lg 24px, xl 32px, 2xl 40px, 3xl 64px
Radius: sm 6px, md 8px, lg 12px, pill 999px
North Star: "Cinema Program Slate"
Rules:
- The One Marquee Voice Rule. Marquee Gold is reserved strictly for ratings, active selection/focus, the brand mark, and primary calls to action.
- The Warm Dark Ladder Rule. Surfaces progress exclusively through oxblood-and-plum hues (`#140d11` → `#1a1116` → `#21141b` → `#2c1b24` → `#33202a`).
- The Tabular Slate Rule. Every numeric readout—rating pills, slate scores, release years, runtimes, result counts, and navigation/filter count badges—applies `font-variant-numeric: tabular-nums` so numbers align cleanly across rows and compartment updates.
- The Single-Family Hierarchy Rule. Contrast comes from weight (400 vs. 600–700), tight negative display tracking (`-0.02em` to `-0.025em`), and uppercase field-label tracking (`0.05em`–`0.06em`), never from pairing a second display face.
- (+1 more)
Elevation:
- Overlay Modal: 0 24px 60px rgba(8, 4, 7, 0.72)
Don't:
- Don't replace inline SVG icons with emojis, icon fonts, or mismatched stroke weights.
- Don't introduce pure black (`#000000`), cool gray Tailwind defaults, or competing neon accents that fight poster artwork.
- Don't add unrequested marketing eyebrows/kickers above page headings—uppercase `0.75rem` labels belong strictly to structured metadata cells inside the slate, Quick View ledger, and cast block.
- Don't ship dead buttons or unimplemented routes (every button and link must resolve to live behavior or stay omitted until built).
- Don't add drop shadows to catalog cards, the sticky header, or the program slate; keep elevation exclusive to the modal Quick View `<dialog>`.
- Don't hardcode a second display typeface or mix serif/monospace faces into the `Source Sans 3` hierarchy without an explicit system update.
Map: index.html
Map: src/index.css
Map: src/shared/components/Icons.jsx
Full: .impeccable/design-full.md (read a section when you need its detail)
