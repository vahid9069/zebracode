# ZebraCode Design System & 3-Site Design Patterns

## 1. Shared Foundation Tokens

### Color System (Restrained Ink & Paper + Signal Teal)

**Light Mode (Primary Editorial Surface)**
- `bg.canvas`: `#F8F8F6` (Warm alabaster paper — softer and more human than sterile `#FFFFFF`)
- `bg.surface`: `#FFFFFF` (Elevated cards, editors, panels)
- `bg.subtle`: `#F1F1EE` (Toolbar wells, inactive tabs, code background)
- `border.subtle`: `#E4E4DF` (Crisp 1px structural dividers — prefer crisp 1px borders over muddy drop shadows)
- `border.strong`: `#CFCFC7` (Interactive inputs, hover borders)
- `text.primary`: `#111315` (Deep ink — high contrast, crisp readability)
- `text.secondary`: `#4B525A` (Supporting descriptions, metadata)
- `text.muted`: `#737B84` (Placeholders, timestamps)
- `brand.ink`: `#111315` (Primary CTA in Light mode — iconic Zebra high-contrast signature)
- `brand.accent`: `#0D9488` (Signal Teal — active states, focus rings, key highlights)
- `brand.accentSoft`: `#E6F7F5` (Subtle tinted highlight background)
- `semantic.success`: `#15803D` / `#DCFCE7`
- `semantic.warning`: `#B45309` / `#FEF3C7`
- `semantic.danger`: `#B91C1C` / `#FEE2E2`

**Dark Mode (Studio Obsidian)**
- `bg.canvas`: `#0B0D0F`
- `bg.surface`: `#13161A`
- `bg.subtle`: `#1B2026`
- `border.subtle`: `#262C34`
- `text.primary`: `#F3F4F6`
- `text.secondary`: `#9CA3AF`
- `brand.accent`: `#2DD4BF` (Teal 400 — luminous but restrained)

### Typography Scale
- **Display / Page Title**: `32px` (Desktop) / `24px` (Mobile), Weight `700`, Line-height `1.3` (EN) / `1.45` (FA)
- **Section Heading (H2)**: `22px`, Weight `650/700`, Line-height `1.35` (EN) / `1.5` (FA)
- **Card / Panel Title (H3)**: `16px`, Weight `600`, Line-height `1.4` (EN) / `1.55` (FA)
- **Body**: `15px` (Tools) / `17px` (Blog), Weight `400`, Line-height `1.6` (EN) / `1.8` (FA)
- **UI Label / Button**: `13px–14px`, Weight `500–600`
- **Code / Monospace**: `13px`, JetBrains Mono / Fira Code, Line-height `1.6`, always `dir="ltr"`

### Spacing & Radius
- **Spacing Scale**: `4, 8, 12, 16, 20, 24, 32, 48, 64` px
- **Radius**: `6px` (chips/badges), `8px` (inputs/buttons), `12px` (workbench panels), `16px` (feature/result cards)

---

## 2. Site Pattern A — Developer Tools (`Dev Tools`)

- **Goal**: Zero-friction utility. The user lands and immediately pastes/transforms code.
- **Above-the-fold**: Compact header (`56px`) with logo, quick switcher (`Dev` / `General` / `Blog`), `Ctrl+K` tool search, `FA/EN` toggle, Theme toggle.
- **Tool Header**: Compact breadcrumb + H1 title + 1-line description + instant `Sample` / `Clear` / `Privacy: Local` indicator (no giant marketing banner).
- **Split Workbench**: 2 equal panes (`Input` + `Output`) with dedicated top action bars (`Paste`, `Upload`, `Format` on input; `Copy`, `Download`, `Wrap`, `Stats` on output), crisp `1px` borders, and live validation status bar at the bottom.
- **Below Workbench**: Related tools strip + concise FAQ / keyboard shortcuts.

## 3. Site Pattern B — General Tools (`General Tools`)

- **Goal**: Calm, clear, trustworthy experience for everyday users (password, QR, text, date/time, converters).
- **Layout**: Centered Task Canvas (`max-width: 820px`) with generous padding (`32px–40px`).
- **Structure**: Friendly H1 + plain-language subtitle → Clear Input/Controls Card (large touch targets, sliders/toggles with live labels) → Prominent Result Card with big one-click `Copy` / `Download` action and instant feedback.
- **Discovery**: Clean categorized directory with search and 1-line human descriptions (no jargon).

## 4. Site Pattern C — Blog (`WordPress Editorial`)

- **Goal**: Authoritative, calm reading experience that naturally connects readers to ZebraCode tools.
- **Article Layout**:
  - Top bar shared with ZebraCode shell for unified brand feel.
  - Editorial Header: Category label (plain uppercase/muted, not loud neon pill) + strong H1 + metadata (author, reading time, date).
  - 2-Column Reading Grid: Main article column (`680px–720px` max-width) + sticky Table of Contents (`240px`) on the reading-end side.
  - Rich Blocks: Clean code blocks with language label & copy button, left/right-accented editorial Callouts, and an **Interactive Tool Promo Card** linking directly to the relevant ZebraCode tool.
