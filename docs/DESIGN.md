# Design System Specification: The Modern Archivist (v2.0)

## 1. Overview & Creative North Star
**Creative North Star: The Digital Curator**
This design system is a bridge between the tactile weight of a physical archive and the frictionless velocity of high-end digital publishing. It is intentional, editorial, and sophisticated, moving away from standard SaaS templates toward a curated, magazine-like experience.

**Core Principles:**
- **Intentional Asymmetry:** Layouts should feel composed, not just placed on a grid.
- **Tonal Depth over Borders:** Use color shifts and elevation instead of lines.
- **Typographic Authority:** High-contrast pairings to balance heritage and modern utility.
- **Breathing Room:** Generous use of whitespace to direct focus and reduce cognitive load.

---

## 2. Visual Foundation: Colors & Surface Logic
The palette is rooted in scholarship and warmth.

### Primary Palette
- **Primary (Deep Emerald):** `#002d20` - The anchor. Used for brand presence and primary actions.
- **Surface (Warm Cream):** `#fbf9f4` - The base. Mimics the feel of archival paper.
- **Secondary (Burnt Orange):** `#a83900` - The pulse. Used sparingly for secondary actions and rhythmic highlights.
- **Error (Terracotta):** `#ba1a1a` - Academic and serious, used for overdue alerts and critical states.

### Surface Hierarchy (The "No-Line" Rule)
Boundaries are defined by background shifts, never by 1px solid lines.
- **Base Layer:** `surface` (#fbf9f4)
- **Secondary Zone:** `surface-container-low` (#f5f3ee)
- **High Emphasis Zone:** `surface-container-high` (#eae8e3)
- **Highest Emphasis/Inputs:** `surface-container-highest` (#e4e2dd)

---

## 3. Typography
A high-contrast pairing that balances authority with readability.

- **Headlines & Display (Newsreader):** 
  - *Voice:* Editorial, trusted, historical.
  - *Usage:* Page titles, large metrics, and book titles.
- **UI & Technical Data (Public Sans):** 
  - *Voice:* Crisp, modern, functional.
  - *Usage:* Body text, navigation links, metadata, and form labels.

**Scale:**
- **Display Large:** 3.5rem (Newsreader) - For main page headers.
- **Headline Medium:** 1.75rem (Newsreader) - For section headers.
- **Body Large:** 1.125rem (Public Sans) - For reading synopses.
- **Label Small:** 0.6875rem (Public Sans, Uppercase) - For technical archival metadata.

---

## 4. Layout & Spacing
- **Responsive Mindset:** Designs must adapt from rich desktop grids to focused, vertically-stacked mobile views.
- **Asymmetrical Margins:** Use varying padding (e.g., more on the left than the right) to create a sense of curation.
- **Glassmorphism:** Use 80% opacity on surfaces with `backdrop-blur` (12px-20px) for navigation bars to add depth and modernize the classic palette.

---

## 5. Component Guidelines

### Navigation
- **Desktop:** A fixed side navigation with a clear profile section.
- **Mobile:** A floating bottom bar for members and a clean top bar for brand presence.
- **Style:** Glassy backgrounds, no borders, clear active states using primary/secondary colors.

### Buttons
- **Primary:** Solid Deep Emerald. Corner radius: `md` (0.5rem).
- **Secondary:** Solid Burnt Orange for high-energy actions.
- **Tertiary/Ghost:** Text-only, used for "Discard" or "Cancel" actions.

### Cards & Lists
- Never use divider lines.
- Use `surface-container-low` to separate list items.
- Ensure large touch targets (min 44px) for mobile-friendly interaction.

---

## 6. Do’s and Don’ts

### Do
- **Do** allow the Deep Emerald to act as a heavy anchor for the Cream surface.
- **Do** use "Breathing Room." If a layout feels cramped, double the padding.
- **Do** use `body-lg` for descriptions to ensure an effortless reading experience.

### Don’t
- **Don’t** use 1px solid lines to separate content blocks.
- **Don’t** use pure black for text; always use `#1b1c19` (On-Surface).
- **Don’t** use harsh shadows. Blur should be between 24px-40px at 4%-8% opacity.
