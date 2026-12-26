---
name: zebracode-design
description: >-
  Human-grade product design, anti-AI-slop redesign, bilingual RTL/LTR (Persian & English)
  craft, and FigCraft MCP workflow for the three ZebraCode properties: Developer Tools,
  General Tools, and Blog. Use whenever designing, auditing, critiquing, or redesigning
  ZebraCode UI, design systems, components, or FigCraft design files.
---

# ZebraCode Product Design & Anti-AI-Slop Skill

This skill enforces human product-designer craft across all three ZebraCode surfaces—**Developer Tools**, **General Tools**, and **Blog**—eliminating generic "AI slop" and coordinating visual design in **FigCraft MCP** before any frontend code is written.

## Core Philosophy: One Brand, Three Distinct Personalities

ZebraCode is a single cohesive brand built on **Editorial Precision & High-Contrast Craft** (inspired by zebra-stripe contrast: crisp ink on warm paper in Light mode, obsidian/slate with restrained emerald-teal signal accents in Dark mode—never generic purple/indigo neon gradients).

| Surface | Audience & Feel | Layout Pattern | Density |
| :--- | :--- | :--- | :--- |
| **Developer Tools** | Engineers, fast daily utility | Split Workbench (Input/Output), top command bar (`Ctrl+K`), compact toolbars, monospace precision | High (structured, zero fluff) |
| **General Tools** | Everyday users, non-technical | Single-focus Task Canvas, generous breathing room, guided step/form, clear shareable result card | Medium-Low (calm, approachable) |
| **Blog (WordPress)** | Readers & learners | Editorial Magazine, 65–72ch reading column, sticky TOC, refined typography, organic tool embeds | Low (editorial rhythm) |

For full color tokens, typography scales, spacing, and per-site patterns, read [references/design-patterns.md](./references/design-patterns.md).

## Anti-AI-Slop Guardrails (Mandatory)

Never ship or design any of the following clichés:
1. **No generic AI purple/cyan neon gradients** or glowing glassmorphic blobs behind hero text.
2. **No uniform 3-column icon-in-circle feature card grids** repeated on every page.
3. **No weak gray-on-gray text**—enforce WCAG AA minimum contrast (`>= 4.5:1` body, `>= 3:1` large/UI).
4. **No decorative badges/pills/sparkles** that don't carry real functional meaning.
5. **No fake symmetry at the cost of usability**—let the primary tool/content dominate the viewport above the fold (tools should be usable immediately without scrolling past a giant marketing hero).
6. **No missing UI states**—every tool and pattern must account for `Default`, `Empty`, `Active/Typing`, `Error/Validation`, `Copied/Success`, and `Mobile`.

## Bilingual RTL (Persian) & LTR (English) Craft

1. **Directional Integrity**: Mirror layout flow, paddings, chevrons, back/forward icons, and alignment—never mirror code editors, JSON/CSS/SQL blocks, URLs, or technical monospaced output (keep code `dir="ltr"`).
2. **Persian Typography**: Increase line-height (`1.7–1.85` for body, `1.35–1.45` for headings), avoid tight negative letter-spacing on Persian glyphs (breaks cursive connections), and use **Vazirmatn** paired with **Inter** and **JetBrains Mono** for code.
3. **Numerals, Calendar & BiDi**: Use consistent Persian numerals (`۰-۹`) in Persian prose and Latin numerals (`0-9`) inside code, hex values, and technical readouts. Support **Jalali (Shamsi)** calendar in Persian date/blog metadata and polite, actionable Persian validation errors.
4. **Audience Balance (Iranian + Global)**:
   - **Dev Tools**: Prioritize **Dark Mode** parity (`#0B0D0F`), `Ctrl+K` command palette, keyboard shortcuts, and immediate zero-fluff workbench access (Linear/Raycast craft).
   - **General Tools**: Prioritize **Mobile-First (`390px`)** ergonomics, one-tap copy, ready-to-click sample inputs, and clear local-privacy trust notes so non-technical Iranian and global users feel confident immediately.
   - **Blog**: Prioritize editorial calm, `680–720px` reading width, sticky TOC on desktop, and organic contextual links to relevant ZebraCode tools.

## Design Workflow (Code-First Audit → One Page at a Time → Critique → Polish)

1. **Code-First Feature & Content Audit (Mandatory Before Designing Any Page)**:
   - Always read the **ENTIRE** route (`page.tsx`), layout (`AppLayout.tsx` — including the collapsible tool sidebar, Recent Tools, and OptionalAuthButton), the **full** tool component (`src/components/tools/<Tool>.tsx` from line 1 to the last line, never truncated), AND `<DeveloperToolGuide />` before creating a single FigCraft frame.
   - **Never reduce or drop page content**: preserve 100% of real controls, stats, secondary panels (e.g., separate editors + diff preview), keyboard shortcuts, AND all server-rendered SEO/educational sections (`Overview`, `Steps`, `Use Cases`, `Input/Output Example`, `Limitations`, `FAQ`, `Related Tools`, `References`, `ToolReportButton`, and `Footer`).
2. **One Page at a Time — Full-Page Completeness & Clean File Structure**:
   - **Never create a separate FigCraft page per tool**: keep exactly 4 top-level pages (`01 · Design System`, `02 · Dev Tools Pattern`, `03 · General Tools Pattern`, `04 · Blog Editorial Pattern`). Place every Developer Tool artboard pair (Desktop 1440px + Mobile 390px) cleanly inside **`02 · Dev Tools Pattern`**, every General Tool inside **`03 · General Tools Pattern`**, and Blog layouts inside **`04 · Blog Editorial Pattern`**.
   - Never batch-generate 5–6 superficial pages at once. Design **one tool (Desktop 1440px + Mobile 390px) per pass** at full realistic scroll height (no half-empty dead canvas at the bottom).
   - Every complete page design **must** include:
     - Unified Top Header (with real `1.5px` vector icons, 3-site switcher, `Ctrl+K` search, theme & language controls)
     - Page/Tool Header (breadcrumb, H1, 1-line description, privacy indicator, quick actions)
     - Complete Interactive Workspace (100% of real tool controls, toggles, stats, status bar, and realistic Persian/English content—never "Lorem ipsum")
     - Supporting Sections below the fold (Related Tools, Developer Guide / FAQ Accordion, `Report Issue` action)
     - Unified ZebraCode Footer (brand, 3-site links, local-privacy trust note, support & language)
3. **Build in FigCraft**:
   - Use **Auto Layout** frames (`layout: "vertical" | "horizontal"`) with `4px/8px` spacing, `fills: []` on transparent layout wrappers, **`Vazirmatn`** for Persian, **`Inter`** for English UI, **`JetBrains Mono`** for code, and **`1.5px` Lucide-style vector icons** (never raw Unicode symbols like `👁`, `⛶`, `⚑` in toolbars).
   - **Standard Reusable Tool Page Blocks (Mandatory Reuse from Board 10)**:
     - **Collapsible Tool Sidebar (`AppLayout`)**: Present on all internal tool pages (search filter, Recent Tools with format badges, collapsible categories, collapse toggle).
     - **Code Editor Panel**: Always includes a dedicated **line-number gutter** (`dir="ltr"`, muted monospace numbers separated by a crisp `1px` divider), header with version/language badge + vector Copy/Upload icons, and footer with lines/chars/`UTF-8`/delta stats.
     - **Diff & Feedback Primitives**: 3-state diff (`+` added green, `−` removed red, `~` modified amber with real inline word-highlight background pills—never bracketed `[text]`), inline progress bars (`74%`), and `Kbd` shortcut chips (`Ctrl+↵`, `Alt+P/N`, `Alt+F`).
     - **Full `<DeveloperToolGuide />` + `ToolReportButton` + Unified Footer**: Always rendered in full on **both Desktop (`1440px`) and Mobile (`390px`)** with 100% parity (never summarized into 2–3 bullets on mobile).
   - Bind colors to the live `Theme` variables (`VariableCollectionId:1`) so Light/Dark and brand updates stay synchronized.
4. **Mandatory Visual Critique & Polish**:
   - Call `screenshot` on **every** created artboard (both Desktop and Mobile) and inspect every pixel for alignment, contrast, RTL wrapping, overflow, and vertical balance before presenting to the user.
   - Save the `.figcraft` file after every verified page and wait for user feedback before moving to the next page.
