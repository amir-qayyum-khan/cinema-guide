---
name: "Cinema for AI Creators"
description: "Editorial darkroom and camera viewfinder reference guide for cinematography vocabulary and per-tool prompting."
colors:
  dark-ground: "#0E0F12"
  dark-surface: "#16181D"
  dark-elevated: "#1F2229"
  dark-code: "#121419"
  dark-ink: "#F2EFE9"
  dark-ink-muted: "#A6A29A"
  dark-accent: "#E8A44C"
  dark-accent-hover: "#F1B768"
  dark-technical: "#5BC0BE"
  dark-danger: "#E05A4F"
  dark-danger-text: "#EE7A70"
  dark-border: "#2B2F39"
  dark-border-strong: "#767B89"
  light-ground: "#F4F5F7"
  light-surface: "#FFFFFF"
  light-elevated: "#EAEDF1"
  light-code: "#ECEFF3"
  light-ink: "#14161A"
  light-ink-muted: "#4E535E"
  light-accent: "#B46212"
  light-accent-text: "#9A510A"
  light-accent-hover: "#7F4207"
  light-technical: "#0F6B69"
  light-danger: "#B43429"
  light-border: "#D4D8E0"
  light-border-strong: "#6C727F"
typography:
  display:
    fontFamily: "\"Iowan Old Style\", \"Palatino Linotype\", \"Book Antiqua\", Georgia, serif"
    fontSize: "clamp(2rem, 3.8vw + 1rem, 3.35rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "\"Iowan Old Style\", \"Palatino Linotype\", \"Book Antiqua\", Georgia, serif"
    fontSize: "clamp(1.625rem, 2.2vw + 1rem, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "\"Iowan Old Style\", \"Palatino Linotype\", \"Book Antiqua\", Georgia, serif"
    fontSize: "clamp(1.375rem, 1.4vw + 1rem, 1.75rem)"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  mono:
    fontFamily: "ui-monospace, \"SFMono-Regular\", Menlo, Monaco, Consolas, \"Liberation Mono\", monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  label:
    fontFamily: "ui-monospace, \"SFMono-Regular\", Menlo, Monaco, Consolas, \"Liberation Mono\", monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.04em"
rounded:
  xs: "3px"
  sm: "6px"
  md: "10px"
  pill: "999px"
spacing:
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  5: "1.25rem"
  6: "1.5rem"
  8: "2rem"
  10: "2.5rem"
  12: "3rem"
  16: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.dark-accent}"
    textColor: "{colors.dark-ground}"
    rounded: "{rounded.sm}"
    padding: "0.625rem 1.125rem"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.dark-elevated}"
    textColor: "{colors.dark-ink}"
    rounded: "{rounded.sm}"
    padding: "0.625rem 1.125rem"
    height: "44px"
  copy-button:
    backgroundColor: "{colors.dark-elevated}"
    textColor: "{colors.dark-ink}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 0.875rem"
    height: "44px"
  tab-pill:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-ink-muted}"
    rounded: "{rounded.xs}"
    padding: "0.625rem 1rem"
    height: "44px"
  card-panel:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-ink}"
    rounded: "{rounded.md}"
    padding: "1.25rem"
  filter-input:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-ink}"
    rounded: "{rounded.sm}"
    padding: "0.625rem 0.875rem"
    height: "44px"
---

# Design System: Cinema for AI Creators

## Overview

**Creative North Star: "The Camera Viewfinder & Darkroom Manual"**

This system treats cinematography instruction like a working production reference manual kept open beside a grading monitor or a video generation workspace. Creators read definitions, inspect 16:9 and 2.39:1 visual plates, and copy tool-specific prompts while keeping attention on optical behaviour, lighting direction, and prompt order.

Darkroom charcoal is the default environment because video creators routinely work in dimmed studios alongside dark editing and generation timelines. A calibrated cool-neutral Studio Paper theme is opt-in via the Theme toggle (`[data-theme="light"]`) rather than cream/beige or automatic `prefers-color-scheme` flipping. The aesthetic refuses generic SaaS card grids, decorative purple or neon gradients, glassmorphism blur cards, and tag-soup hype badges.

**Key Characteristics:**
- **Editorial typography contrast:** Measured serif display headings paired with neutral system-UI reading sans and tabular monospace for focal lengths, timecodes, word counts, and copyable prompts.
- **Viewfinder discipline:** Restrained corner registration ticks on visual reference frames, 16:9 and 2.39:1 plates, and clean hairline borders instead of heavy drop shadows.
- **Tactile precision:** Instant keyboard tab switching, `140ms` press compression on buttons, and clear copied-state confirmation without decorative entrance choreography.
- **Zero external bloat:** Zero remote font CDNs, zero runtime dependencies, and zero layout shift across fonts, images, and tabs.

## Colors

A restrained darkroom-and-paper palette led by tungsten amber, backed by monitor slate cyan for technical confirmation and editorial crimson for conflicts and known failure modes.

### Primary
- **Tungsten Amber** (`dark-accent` / `#E8A44C`, hover `#F1B768`): Primary call-to-action fills (paired with `#0E0F12` ink), active tab indicators, focus rings, and interactive highlights in dark mode.
- **Daylight Amber** (`light-accent` / `#B46212`) & **Deep Daylight Amber** (`light-accent-text` / `#9A510A`, hover `#7F4207`): `#B46212` drives borders, focus rings, and large display highlights on light surfaces; `#9A510A` guarantees `>= 4.5:1` contrast for links, small labels, and filled primary buttons (`#FFFFFF` text) across all three light surfaces.

### Secondary
- **Monitor Slate Cyan** (`dark-technical` / `#5BC0BE`, `light-technical` / `#0F6B69`): Copied-state confirmation, verified-on date badges, and technical metadata callouts (e.g., lens specs and tool limits).

### Tertiary
- **Conflict Crimson** (`dark-danger` / `#E05A4F`, elevated text `dark-danger-text` / `#EE7A70`, `light-danger` / `#B43429`): Conflict warnings, failure-mode cards, and Kling negative-prompt callout accents.

### Neutral
- **Darkroom Surfaces:** Deep Darkroom Charcoal (`#0E0F12`) page ground, Matte Box Slate (`#16181D`) primary cards and prompt panels, Viewfinder Panel (`#1F2229`) elevated controls and callouts, Dark Code (`#121419`) `<pre>` prompt blocks.
- **Darkroom Ink & Rules:** Archival Script Paper (`#F2EFE9`) primary text, Warm Silver Gray (`#A6A29A`) captions and metadata, Hairline Frame Rule (`#2B2F39`) structural dividers, Control Border (`#767B89`) interactive input/button outlines.
- **Daylight Surfaces (Cool Studio Paper):** Studio Paper (`#F4F5F7`) page ground, Call Sheet White (`#FFFFFF`) cards and panels, Slate Margin (`#EAEDF1`) elevated controls, Light Code (`#ECEFF3`) `<pre>` prompt blocks.
- **Daylight Ink & Rules:** Carbon Ink (`#14161A`) primary text, Cool Slate (`#4E535E`) captions and metadata, Paper Rule (`#D4D8E0`) structural dividers, Control Border (`#6C727F`) interactive input/button outlines.

### Named Rules
**The Tungsten Restraint Rule.** Tungsten amber marks active intent—primary actions, active tool tabs, focus outlines, and registration corners. Never wash whole backgrounds in amber or mix decorative multi-hue gradients.

**The Dual-Surface Contrast Rule.** Every foreground token is paired with a calibrated surface variant (`#9A510A` on light surfaces, `#EE7A70` on dark elevated cards) so small text never drops below `4.5:1` and control borders never drop below `3.0:1`.

### Verified WCAG 2.1 Contrast Table

| Foreground | Background | Ratio | Compliance | Role |
| --- | --- | --- | --- | --- |
| `#F2EFE9` | `#0E0F12` | 16.70:1 | AAA | Dark primary text on ground |
| `#F2EFE9` | `#16181D` | 15.47:1 | AAA | Dark primary text on surface |
| `#F2EFE9` | `#1F2229` | 13.87:1 | AAA | Dark primary text on elevated |
| `#A6A29A` | `#0E0F12` | 7.53:1 | AAA | Dark muted text on ground |
| `#A6A29A` | `#16181D` | 6.98:1 | AA+ | Dark muted text on surface |
| `#A6A29A` | `#1F2229` | 6.26:1 | AA | Dark muted text on elevated |
| `#E8A44C` | `#0E0F12` | 8.99:1 | AAA | Dark amber text/icon on ground |
| `#E8A44C` | `#16181D` | 8.33:1 | AAA | Dark amber text/icon on surface |
| `#E8A44C` | `#1F2229` | 7.46:1 | AAA | Dark amber text/icon on elevated |
| `#0E0F12` | `#E8A44C` | 8.99:1 | AAA | Dark ink on amber primary button |
| `#0E0F12` | `#F1B768` | 10.69:1 | AAA | Dark ink on amber hover button |
| `#5BC0BE` | `#0E0F12` | 8.88:1 | AAA | Dark cyan text/icon on ground |
| `#5BC0BE` | `#16181D` | 8.23:1 | AAA | Dark cyan text/icon on surface |
| `#5BC0BE` | `#1F2229` | 7.37:1 | AAA | Dark cyan text/icon on elevated |
| `#E05A4F` | `#0E0F12` | 5.24:1 | AA | Dark crimson text on ground |
| `#E05A4F` | `#16181D` | 4.86:1 | AA | Dark crimson text on surface |
| `#EE7A70` | `#1F2229` | 5.80:1 | AA | Dark elevated crimson text |
| `#767B89` | `#1F2229` | 3.76:1 | AA UI | Dark control border on elevated |
| `#E8A44C` | `#332C24` | 6.45:1 | AA | Dark amber text on 14% amber tint |
| `#5BC0BE` | `#203034` | 6.34:1 | AA | Dark cyan text on 14% cyan tint |
| `#EE7A70` | `#322124` | 5.55:1 | AA | Dark danger text on 14% crimson tint |
| `#14161A` | `#F4F5F7` | 16.60:1 | AAA | Light primary text on ground |
| `#14161A` | `#FFFFFF` | 18.11:1 | AAA | Light primary text on surface |
| `#14161A` | `#EAEDF1` | 15.42:1 | AAA | Light primary text on elevated |
| `#4E535E` | `#F4F5F7` | 7.07:1 | AAA | Light muted text on ground |
| `#4E535E` | `#FFFFFF` | 7.71:1 | AAA | Light muted text on surface |
| `#4E535E` | `#EAEDF1` | 6.57:1 | AA | Light muted text on elevated |
| `#B46212` | `#FFFFFF` | 4.47:1 | AA Large / UI | Light amber borders & large display |
| `#B46212` | `#F4F5F7` | 4.10:1 | AA Large / UI | Light amber focus ring & borders |
| `#9A510A` | `#FFFFFF` | 5.91:1 | AA | Light amber links & small labels |
| `#9A510A` | `#F4F5F7` | 5.41:1 | AA | Light amber text on ground |
| `#9A510A` | `#EAEDF1` | 5.03:1 | AA | Light amber text on elevated |
| `#FFFFFF` | `#9A510A` | 5.91:1 | AA | Light button ink on deep amber |
| `#0F6B69` | `#FFFFFF` | 6.31:1 | AA | Light cyan text on surface |
| `#0F6B69` | `#F4F5F7` | 5.79:1 | AA | Light cyan text on ground |
| `#0F6B69` | `#EAEDF1` | 5.37:1 | AA | Light cyan text on elevated |
| `#B43429` | `#FFFFFF` | 6.06:1 | AA | Light crimson text on surface |
| `#B43429` | `#F4F5F7` | 5.56:1 | AA | Light crimson text on ground |
| `#B43429` | `#EAEDF1` | 5.16:1 | AA | Light crimson text on elevated |
| `#6C727F` | `#EAEDF1` | 4.11:1 | AA UI | Light control border on elevated |
| `#9A510A` | `#F8EFE7` | 5.20:1 | AA | Light amber text on 10% amber tint |
| `#0F6B69` | `#E7F0F0` | 5.45:1 | AA | Light cyan text on 10% cyan tint |
| `#B43429` | `#F8EBEA` | 5.21:1 | AA | Light danger text on 10% crimson tint |

## Typography

**Display Font:** `"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif`
**Body Font:** `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
**Label / Mono Font:** `ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace`

**Character:** Book-grade editorial serif headings provide authoritative textbook clarity while system sans keeps dense technique definitions effortless to scan and technical monospace grounds focal lengths, timecodes, word counts, and prompt blocks with zero font-swap layout shift.

### Hierarchy
- **Display** (`600`, `clamp(2rem, 3.8vw + 1rem, 3.35rem)`, `1.15` line-height, `-0.02em` tracking): Page and hero titles (`<h1>`), balanced across lines (`text-wrap: balance`).
- **Headline** (`600`, `clamp(1.625rem, 2.2vw + 1rem, 2.25rem)`, `1.2` line-height, `-0.015em` tracking): Major section headings (`<h2>`) with generous top separation (`2.5rem+` above vs `0.75rem` below).
- **Title** (`600`, `clamp(1.375rem, 1.4vw + 1rem, 1.75rem)`, `1.25` line-height): Card titles, workbench titles, and subheadings (`<h3>`).
- **Body** (`400`, `1rem`, `1.65` line-height): Definitions, viewer effect explanations, and prose capped at `68ch` (`--measure`) for comfortable reading.
- **Mono** (`400`, `0.9375rem`, `1.55` line-height): Copyable prompts, focal lengths, aspect ratios, timecodes, and CLI commands (`font-variant-numeric: tabular-nums`).
- **Label** (`600`, `0.75rem`, `0.04em` tracking): Metadata chips, verified-on dates, and badge tags.

### Named Rules
**The Zero-CLS Stack Rule.** Never load external webfont stylesheets or remote font CDNs; use local system-safe font stacks so first paint matches final metrics with `CLS = 0.00`.

**The Tabular Measurement Rule.** Apply `font-variant-numeric: tabular-nums` on every prompt word count, lens focal length, duration, timecode, and table cell so numbers align cleanly across comparisons.

## Layout

Content lives inside a centered `1200px` (`--container-max`) frame with `1rem` mobile gutters expanding to `1.5rem` at `>= 720px`. Prose blocks cap at `68ch`, while grids, comparison frames, and data tables use the full `1200px` width.

- **Breakpoints:** `480px` (compact phone polish), `720px` (side-by-side matched image pairs and multi-column technique specs), `960px` (desktop horizontal navigation bar vs mobile `<details>` drawer), `1024px` (dense multi-column index grids).
- **Mobile-native viewport:** `body` sets `min-height: 100dvh` and `overflow-x: clip` (never `overflow-x: hidden`, preserving `position: sticky`). Interactive controls enforce a `44px x 44px` minimum hit target (`--tap-min`), `touch-action: manipulation`, and `max(1rem, 16px)` minimum input font size to prevent iOS focus zoom.
- **Overflow discipline:** Tool tab lists, A–Z glossary bars, and wide comparison tables scroll horizontally using `scroll-snap-type: x proximity`, `overscroll-behavior-x: contain`, and a subtle right-edge gradient fade cue.

## Elevation & Depth

This system uses tonal layering and crisp `1px` structural hairlines rather than heavy drop shadows. Ground (`#0E0F12`), surface (`#16181D`), and elevated (`#1F2229`) create clear depth hierarchy at zero visual cost.

### Shadow Vocabulary
- **Sticky Header & Dropdown Drawer** (`box-shadow: 0 8px 24px rgba(0, 0, 0, 0.36)` dark / `0 8px 24px rgba(23, 22, 20, 0.08)` light): Applied strictly to floating/sticky navigation layers and mobile drawers to separate them from scrolling content underneath.
- **Raised Interactive Panel** (`box-shadow: 0 2px 10px rgba(0, 0, 0, 0.22)` dark / `0 2px 10px rgba(23, 22, 20, 0.06)` light): Subtle grounding for prompt workbenches and active hover cards.

### Named Rules
**The Flat-By-Default Rule.** Rest cards stay grounded with `1px` hairline borders (`--border`). Shadows only appear on floating navigation layers or subtle pointer-hover emphasis—never zero-offset glowing halos or hard neobrutalist block shadows.

## Shapes

Mechanical precision mirrors physical cinema hardware: crisp corners, full-perimeter hairline borders, and 16:9 / 2.39:1 visual plates.

- **Corner Radii:** `3px` (`--radius-xs`) for inline code tags and small badges; `6px` (`--radius-sm`) for buttons, inputs, `<pre>` code blocks, and visual plates; `10px` (`--radius-md`) for technique cards, prompt workbenches, and callouts; `999px` (`--radius-pill`) for category filter chips.
- **Viewfinder Registration Marks:** Used exclusively and sparingly on 16:9 / 2.39:1 visual reference plates and inline SVG diagram frames to evoke camera ground-glass framing without cluttering text cards.
- **Full-Perimeter Borders:** Cards and callouts always carry full `1px` borders around all four edges; never use one-sided colored left bars on rounded containers.

## Components

### Navigation & JS-Free Mobile Drawer
- **Style:** Sticky translucent top bar (`4rem` height + `env(safe-area-inset-top)`) with `backdrop-filter: blur(10px)` over `--bg-header`.
- **Desktop (`>= 960px`):** Horizontal link strip (`Techniques`, `Tools`, `Emotion Map`, `Mistakes`, `Multi-Shot`, `Glossary`, `/cinema Skill`) plus external repo link and theme toggle button. Active page marked with `aria-current="page"` and tungsten amber underline.
- **Mobile (`< 960px`):** Native HTML `<details class="nav-drawer">` / `<summary>` dropdown menu with `44px` tall touch links, functioning reliably with or without JavaScript.

### Buttons & Tactile Copy Control
- **Shape & Targets:** `6px` radius (`--radius-sm`), `44px` minimum height, `user-select: none`.
- **Press Feedback:** Immediate compression on `:active` (`transform: scale(0.97)`) with `140ms cubic-bezier(0.23, 1, 0.32, 1)` ease-out.
- **Copy State:** `.copy-btn` transitions cleanly between default (`Copy prompt`) and `[data-copied="true"]` (`Copied` in monitor slate cyan `--technical`) via smooth opacity crossfade on `.copy-icon` and `.copied-icon`.

### Prompt Workbench & Tool Tabs
- **Structure:** Elevated surface panel housing a horizontal WAI-ARIA `tablist` (`General`, `Kling`, `Flow`, `Runway`), metadata strip (word count + verified-on date), wrapped `<pre><code>` prompt display (`white-space: pre-wrap`), `.copy-btn`, and contextual callouts (`tool_notes` and Kling `negative_prompt`).
- **Motion Grammar:** Pointer clicks animate the bottom indicator bar (`transform: scaleX(...)`) over `180ms ease-out`; keyboard focus switches (`:focus-visible` / Arrow keys) apply `0ms` transition duration so repeated keyboard navigation has zero lag.

### Visual Comparison Frames & Inline SVG Diagrams
- **Matched Pairs:** `.comparison-grid` renders two 16:9 frames side-by-side at `>= 720px` and stacks vertically on mobile, with explicit `width` and `height` on `<img>` to guarantee `CLS = 0.00`.
- **Captions:** Every image displays its exact generation prompt underneath in muted sans + monospace code so readers connect prompt wording directly to visual outcome.
- **Diagrams:** Inline `<svg viewBox="0 0 640 360">` schematics share a clean 16:9 darkroom-aware frame.

### Intensity Ladder (`atmosphere` entries)
- **Structure:** Stepped vertical list showing each intensity level (`drizzle`, `steady`, `downpour`, etc.) paired with a proportional intensity bar, exact phrasing snippet, and inline `.copy-btn`.

### Callouts, Badges, Filters & Tables
- **Callouts:** Full `1px` semantic border + subtle tinted surface (`14%` dark / `10%` light) + explicit bold header label (`Tool Note`, `Negative Prompt`, `Conflict Warning`).
- **Filters & Chips:** `16px` minimum search input with `44px` pill filter chips (`[aria-pressed="true"]` highlighted in primary amber).
- **Sticky A–Z Glossary Jump Bar:** Positioned directly below the sticky header (`top: var(--header-height)`), snapping horizontally on mobile with disabled styling for empty letters.
- **Browser Surfaces:** Custom `::selection` highlight in tungsten amber tint, matching `caret-color`, `scrollbar-color`, `2px solid var(--focus-ring)` focus outlines (`3px` offset), and clean `text-underline-offset: 0.2em` link underlines.

## Motion

Motion stays disciplined around a single authored focal moment on the home hero backed by crisp, exact-property micro-interactions.

### Focal Moment: Home Hero Viewfinder Reveal
- **Clip-path wipe:** On load, the hero comparison plate wipes from the default frame (`eye-level-angle`) to the directed frame (`low-angle`) using `clip-path: inset(...)` over `700ms cubic-bezier(0.16, 1, 0.3, 1)` (`--duration-reveal` / `--ease-reveal`).
- **Progressive enhancement & zero JS dependency:** The final directed frame renders visible by default in pure CSS so JavaScript failure or delay never hides content.
- **Registration & timecode HUD:** Viewfinder corner ticks and the timecode/frame-state badge settle subtly during the reveal. The interactive `Compare default` toggle (`[data-plate-toggle]`) applies `will-change: clip-path, opacity` only while animating (`[data-plate-animating="true"]`) and clears it on `transitionend`.

### Supporting Micro-Interactions & View Transitions
- **Exact-property feedback (`150–250ms`):** Buttons compress on `:active` (`140ms`), copy buttons crossfade icons and tint to monitor slate cyan, nav links and tool tabs respond over `180–200ms`, and the mobile `<details>` drawer settles smoothly on open.
- **Child-only card hover:** Category and technique cards never move their outer hit box on hover; only child registration corners (`.card-reg`) or wrapped thumbnails (`.card-thumb`) respond inside `@media (hover: hover) and (pointer: fine)`.
- **Zero-lag paths:** Keyboard-triggered tab switches and live filter list updates (`[data-filter-item]`) run with zero animation or transition.
- **Cross-page navigation:** `@view-transition { navigation: auto; }` provides a `160ms ease-out` root crossfade in supporting browsers and degrades silently elsewhere.

### Reduced Motion Policy
- Inside `@media (prefers-reduced-motion: reduce)`, spatial movement is removed (`clip-path` wipe becomes a `180ms` opacity crossfade, registration corner scales and `:active` press transforms become `none`, drawer open and cross-page view transitions drop spatial motion), while color, border, and opacity state feedback stay intact—never use a global `0.01ms` kill.

## Do's and Don'ts

### Do:
- **Do** wrap every `:hover` rule inside `@media (hover: hover) and (pointer: fine)` so touch taps never leave sticky hover states.
- **Do** remove spatial movement (`transform: none`, `clip-path` wipes replaced by opacity fades) inside `@media (prefers-reduced-motion: reduce)` while preserving color and opacity feedback, without a global `0.01ms` kill.
- **Do** preserve `user-select: text` on all prompt blocks, definitions, and tables so creators can highlight and copy freely.
- **Do** enforce `min-height: 44px` and `touch-action: manipulation` on every button, tab, link chip, and `<summary>` control.
- **Do** keep `font-size: max(1rem, 16px)` on all inputs to prevent iOS Safari focus zoom without disabling pinch-to-zoom.

### Don't:
- **Don't** use `transition: all`; always declare exact animated properties (`transform`, `opacity`, `background-color`, `border-color`, `color`).
- **Don't** animate keyboard-triggered tab switches or repeatedly triggered list filters.
- **Don't** add external `@import` rules, remote font CDNs, third-party scripts, or analytics URLs in CSS or HTML.
- **Don't** use one-sided left border bars on rounded callouts or cards; always use full-perimeter borders and semantic surface tints.
- **Don't** use `user-scalable=no`, `maximum-scale=1`, or `100vh` (use `100dvh` for full-height page shells and `overflow-x: clip` for sticky safety).
