---
name: Warm Nocturne Companion
colors:
  surface: '#141218'
  surface-dim: '#141218'
  surface-bright: '#3b383f'
  surface-container-lowest: '#0f0d13'
  surface-container-low: '#1d1a21'
  surface-container: '#211e25'
  surface-container-high: '#2b292f'
  surface-container-highest: '#36343a'
  on-surface: '#e7e0e9'
  on-surface-variant: '#cec3d0'
  inverse-surface: '#e7e0e9'
  inverse-on-surface: '#322f36'
  outline: '#978e9a'
  outline-variant: '#4b444f'
  surface-tint: '#e0b6ff'
  primary: '#e1b8ff'
  on-primary: '#441d62'
  primary-container: '#c79be8'
  on-primary-container: '#552f73'
  inverse-primary: '#754d94'
  secondary: '#d0c1dd'
  on-secondary: '#362c42'
  secondary-container: '#4e4259'
  on-secondary-container: '#bfafcb'
  tertiary: '#cfc3da'
  on-tertiary: '#352d3f'
  tertiary-container: '#b3a8bf'
  on-tertiary-container: '#453d50'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#f2daff'
  primary-fixed-dim: '#e0b6ff'
  on-primary-fixed: '#2d024c'
  on-primary-fixed-variant: '#5c357a'
  secondary-fixed: '#eddcf9'
  secondary-fixed-dim: '#d0c1dd'
  on-secondary-fixed: '#21172c'
  on-secondary-fixed-variant: '#4e4259'
  tertiary-fixed: '#eadef6'
  tertiary-fixed-dim: '#cec2d9'
  on-tertiary-fixed: '#1f1829'
  on-tertiary-fixed-variant: '#4c4356'
  background: '#141218'
  on-background: '#e7e0e9'
  surface-variant: '#36343a'
  surface-base: '#100E14'
  surface-raised: '#181420'
  surface-overlay: '#211A2B'
  border-subtle: '#2C2436'
  text-primary: '#F1EBF5'
  text-muted: '#A79BB2'
  status-danger: '#E58B8B'
  status-success: '#8FD3B0'
typography:
  display-character:
    fontFamily: Noto Serif
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
    letterSpacing: 0.01em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  caption:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

This design system delivers an intimate, single-user mobile-first AI companion crafted specifically for late-night calm conversations in Bahasa Indonesia. The emotional tone is meditative, confidential, and soothing—designed to ease mental tension before sleep.

The aesthetic fuses **Minimalism** with an **Atmospheric Nocturne** treatment:
- Strict visual restraint with zero elevation shadows, minimal UI furniture, and no jarring notification indicators.
- A singular focus on conversational intimacy, prioritizing generous negative space, gentle transitions, and deeply comforting tonal shifts.
- Contrast is engineered softly to reduce eye fatigue under zero ambient lighting conditions.

## Colors

The palette revolves around deep, warm obsidian and layered plum-charcoal values, punctuated by soft orchid accents:

- **Base canvas (`#100E14`)**: Anchors the dark environment with warmth, avoiding pure harsh blacks.
- **Plum-charcoal tiers (`#181420`, `#211A2B`)**: Provide background segmentation and card grounding without borders or drop-shadows.
- **Soft orchid primary (`#C79BE8`)**: Used sparingly for interactive elements, subtle status indicators, and active send states.
- **Muted plum (`#2A2035`)**: Distinctive fill for user speech bubbles, ensuring legible differentiation from AI companion responses.
- **Typography colors**: Primary text relies on `#F1EBF5` for low-glare legibility, with `#A79BB2` handling metadata and secondary contextual information.

## Typography

Typography balances serene human intimacy with effortless legibility:
- **AI Identity & Presence**: Rendered in `Noto Serif` (substituting for display serif requirements) with medium weighting and gentle optical tracking, bestowing the companion with a reflective, literary persona.
- **Conversation & Operational Text**: Set in `Plus Jakarta Sans`, offering a humanist, friendly, and unforced rhythm ideal for prolonged reading in low-light environments.
- **Line Length**: Capped strictly at `72ch` to preserve reading cadence without eye travel strain.

## Layout & Spacing

Layout is mobile-first, centered, and constrained:
- **Canvas Geometry**: Standard mobile viewport is targeted at 390px width, centered within a max constraint of 480px on larger screens to preserve intimacy.
- **Rhythm**: Spacing follows a 4px base increment (`4px`, `8px`, `12px`, `16px`, `24px`).
- **Touch Ergonomics**: All interactive elements maintain a minimum hit area of 44x44px.
- **Chat Flow**: AI messages align leading (left) with no background bubble, flowing directly on `#100E14` or surface panels, while user messages occupy trailing bubbles constrained to a maximum width of `78%`.

## Elevation & Depth

This system intentionally eliminates traditional drop-shadows and ambient blurs:
- **Zero-Shadow Philosophy**: Depth is established exclusively through tonal stacking (`#100E14` -> `#181420` -> `#211A2B`).
- **Surface Boundaries**: Separations are defined via subtle 1px borders using `#2C2436` or pure tonal juxtaposition.
- **Quiet Depth**: Overlays and modal sheets employ `#211A2B` with a solid `#2C2436` hairline boundary, keeping the visual plane completely glare-free and flat.

## Shapes

The geometry reflects organic softness without sliding into toy-like hyper-radii:
- **Standard Cards & Modals**: 16px corner radius (`rounded-lg`).
- **Chat Bubbles**: Asymmetrical 18px corners with a refined 6px radius at the anchor tail.
- **Input Composer**: Soft 24px capsule shape for continuous thumb comfort.
- **Pills & Status Dots**: Fully rounded circular profiles (999px).

## Components

### Chat Bubbles
- **AI Companion**: Left-aligned, transparent background directly against the base canvas, zero container padding, displaying text in `#F1EBF5` with a subtle timestamp below in `#A79BB2`.
- **User Messages**: Right-aligned, `#2A2035` solid background, 12px 16px padding, asymmetrical corners (18px with 6px corner on bottom right).

### Input Field / Composer
- Fixed to the bottom safe area with an integrated, borderless `#181420` container.
- Inner input field uses `#211A2B` with a 1px `#2C2436` stroke, 24px border radius, and `#F1EBF5` input text.
- Action button uses a circular `#C79BE8` glyph container when active, transitioning from `#2C2436` when disabled.

### Buttons & Interactive Controls
- **Primary Action**: Pill-shaped `#C79BE8` surface with `#100E14` dark text, weight 500.
- **Subtle / Secondary Action**: Ghost treatment with `#2C2436` border and `#F1EBF5` text.
- Zero drop-shadows on active, hover, or pressed states.

### Status Indicators & Chips
- Contextual reflection tags and mood indicators use pill shapes with `#211A2B` backgrounds, 1px `#2C2436` strokes, and `#A79BB2` typography.
- No noisy notification badges or unread counters are permitted anywhere in the interface.