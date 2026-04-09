# Design Brief: GroupBuy Phase 1–2

## Direction
GroupBuy — cooperative group buying platform. Phase 1: authentication, role-based navigation, user profiles. Phase 2: admin supplier/product CRUD with data tables, user-facing product catalog with search/filter and pricing visibility.

## Purpose & Tone
Trust-focused, low-overhead group buying for small communities. Tone: approachable, transparent, straightforward. Phase 2 extends Phase 1 with production-grade admin density (tables, forms) and mobile-friendly catalog discovery.

## Aesthetic Direction
Clean editorial minimalism with warm cooperative palette (teal + amber). Phase 2 adds data density without visual noise: monospace pricing columns, striped rows for scannability, compact badges for status, mobile cards with clear pricing hierarchy. Mobile-first responsive.

## Color Palette (OKLCH)

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| Primary | `0.55 0.15 180` (teal) | `0.72 0.16 185` | Trust, cooperative action, CTAs |
| Accent | `0.65 0.18 90` (amber) | `0.68 0.19 95` | Highlights, secondary actions |
| Secondary | `0.75 0.08 70` (warm grey) | `0.4 0.06 70` | Secondary UI, grouping |
| Destructive | `0.58 0.22 35` (red-orange) | `0.65 0.22 35` | Deletions, warnings |
| Background | `0.975 0.01 80` (warm white) | `0.15 0.02 40` (warm charcoal) | Page background |
| Foreground | `0.2 0.02 50` (dark warm grey) | `0.92 0.01 50` (light warm grey) | Body text |
| Card | `0.99 0 0` (white) | `0.2 0.02 45` (warm dark) | Content surfaces |

## Typography
- **Display:** General Sans (modern, friendly, humanistic)
- **Body:** Figtree (geometric, warm, highly readable)
- **Mono:** Geist Mono (clean, readable)

## Structural Zones

| Zone | Light Treatment | Dark Treatment |
|------|-----------------|-----------------|
| Header | Dark sidebar (primary-light), white text, role badge with accent | Dark sidebar (sidebar-primary), light text, role badge with accent |
| Sidebar Nav | Warm white, dark text, active state highlights in primary teal | Warm charcoal, light text, active state highlights in primary teal |
| Content | Warm off-white background, white cards with subtle borders | Warm charcoal background, warm dark cards with light borders |
| Card | White with subtle shadow, soft border | Warm dark with elevated shadow, soft border |

## Spacing & Rhythm
- Base unit: 4px grid
- Tight spacing in sidebar/header (8px padding)
- Generous spacing in content (16–24px between sections)
- Card padding: 16–20px

## Component Patterns
- Role badge: pill-shaped, secondary/20 background, small text, always visible in header
- Buttons: primary (teal), secondary (warm grey), accent (amber), rounded to --radius
- Cards: subtle shadow, soft border, hover state with slight elevation
- Form inputs: bordered, light background, focus ring in primary
- Navigation: sidebar active state highlights left edge in primary teal

## Motion & Interaction
- Smooth transitions: 0.3s cubic-bezier(0.4, 0, 0.2, 1)
- Fade in: 0.2s ease-out
- Slide up: translateY(8px) → 0, 0.2s ease-out
- No bouncy/playful easing—all motion serves clarity

## Differentiation & Signature Detail
User role and name always visible in header as a trust signal. Role badge distinguishes admin vs user at a glance. Warm color palette (teal + amber) signals cooperative, sustainable value without eco-cliché. Generous whitespace and card-based layout make order visibility clear and approachable.

## Constraints
- No generic shadows or glow effects
- No multi-color gradients or decorative overlays
- Warm undertones throughout (avoid cool greys/blues)
- High contrast text for accessibility
- Mobile-first responsive breakpoints: sm (640px), md (768px), lg (1024px)

## Phase 2 Extensions

### Admin Density & Scannability
- Table row height: compact (32–40px), striped backgrounds for visual scanning
- Pricing columns: monospace (`font-mono`), right-aligned, explicit units (excl. tax, incl. tax, per-unit, per-package)
- Status badges: compact (8–10px padding), pill shape, semantic colors (primary for active, accent for secondary, destructive for inactive)
- Form labels: left-aligned, single column on mobile, two-column on desktop; validation states use border highlight and error messaging

### Catalog Discoverability
- Product cards: mobile-first, stacked layout on `sm:`, two-column on `md:`, three-column on `lg:`; touch targets ≥48px
- Pricing breakdown: hierarchy — unit price (label + value), then per-package, then comparison price (optional, muted)
- Package progress indicator: visual bar showing units ordered vs units per package; text label ("2/6 units") below
- Image placeholder: neutral muted background, clear aspect ratio (4:3 or 1:1), product name overlay if no image
- Search/filter bar: sticky on mobile, persistent on desktop; filters: category (product_group), brand, availability

### Motion & Interaction
- Form inputs: focus ring smooth transition (0.15s), error states highlight border + bottom message
- Cards: hover state elevates shadow, soft transition (0.3s)
- Table rows: hover state background shift (muted/40), no scale effect
- Badges & buttons: no scale or glow effects; only color and opacity changes

## Signature Detail
Warm cooperative palette (teal + amber) signals sustainable, community-driven value without eco-cliché. Pricing transparency — all computed fields visible at a glance. Dense admin tables paired with spacious mobile catalog creates distinct user vs admin affordance. Role badge in header builds trust signal across all screens.
