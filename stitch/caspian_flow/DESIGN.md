# Design System Documentation: The Financial Sentinel

## 1. Overview & Creative North Star

### Creative North Star: "The Architectural Sanctuary"
This design system moves beyond the cold, spreadsheet-driven nature of traditional finance. It is built on the concept of **Architectural Sanctuary**—a digital space that feels as secure as a vault but as airy and intentional as a modern gallery. 

We break the "template" look by rejecting rigid grids in favor of **intentional asymmetry** and **tonal layering**. The experience is defined by expansive white space (breathing room), sophisticated editorial typography, and the use of depth to guide the user’s eye. We don't use lines to contain data; we use light, shadow, and soft shifts in surface temperature to create a sense of organized calm.

---

## 2. Colors & Surface Philosophy

The palette balances the gravitas of `primary` (#003461 - Deep Navy) with the innovative energy of `secondary` (#006a62 - Teal). 

### The "No-Line" Rule
**Borders are a failure of hierarchy.** Within this system, 1px solid borders are strictly prohibited for sectioning. Structural boundaries must be defined solely through background color shifts. For example, a `surface-container-low` (#f2f4f6) side panel should sit flush against a `surface` (#f7f9fb) main content area.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers. Use the Material tiers to create "nested" depth:
*   **Base Level:** `surface` (#f7f9fb) – The canvas.
*   **Secondary Level:** `surface-container-low` (#f2f4f6) – For large structural areas (Sidebars).
*   **Interaction Level:** `surface-container-lowest` (#ffffff) – Used for high-priority cards and interactive modules to make them "pop" against the gray background.
*   **Floating Level:** Use `surface-bright` with a 60% opacity and a 20px backdrop-blur to create Glassmorphism for overlays and modals.

### The "Glass & Gradient" Rule
To inject "soul" into the professional interface:
*   **CTAs:** Use a subtle linear gradient (135°) from `primary` (#003461) to `primary_container` (#004b87).
*   **Data Accents:** Use `secondary_fixed` (#57fae9) for growth indicators to provide a vibrant, "glowing" contrast against navy backgrounds.

---

## 3. Typography: Editorial Authority

We use a dual-sans-serif approach to create an editorial feel that communicates both precision and accessibility.

*   **Display & Headlines (Manrope):** Chosen for its geometric modernism. Use `display-lg` (3.5rem) with tight letter-spacing (-0.02em) for hero moments. This conveys a bold, "bank-of-the-future" authority.
*   **Body & Labels (Inter):** The workhorse. Inter provides maximum legibility for dense financial data. Use `body-md` (0.875rem) for primary data points.
*   **Scale Contrast:** Always pair a `headline-sm` title with a `label-md` uppercase subtitle (using `on_surface_variant` #424750) to create a clear, sophisticated information hierarchy.

---

## 4. Elevation & Depth

### The Layering Principle
Depth is achieved through "Tonal Stacking."
*   **Example:** Place a `surface-container-lowest` (#ffffff) card on top of a `surface-container` (#eceef0) background. The 2-step jump in brightness creates a natural lift that feels premium and tactile without the "clutter" of shadows.

### Ambient Shadows
Shadows must feel like natural light, not digital effects.
*   **Token:** Use a 32px blur, 8px Y-offset, and 4% opacity of the `on_surface` (#191c1e) color. 
*   **Tinting:** For cards sitting on navy backgrounds, the shadow should be a darker shade of the navy (`on_primary_fixed` #001c38) at 15% opacity to maintain color harmony.

### The "Ghost Border" Fallback
If contrast ratios require a boundary (e.g., a white card on a white background), use a **Ghost Border**: `outline_variant` (#c2c6d1) at **15% opacity**. It should be felt, not seen.

---

## 5. Components

### Buttons
*   **Primary:** `primary` fill, `on_primary` text. `xl` (1.5rem) corner radius. Use the signature gradient on hover.
*   **Secondary:** `surface-container-high` fill with no border. Text in `primary`.
*   **Tertiary:** Ghost style. No fill. `primary` text. Use only for low-priority actions like "Cancel."

### Input Fields
*   **Style:** `surface-container-lowest` (#ffffff) fill. 
*   **Border:** Ghost Border (15% `outline_variant`). 
*   **Focus State:** 2px solid `secondary` (#006a62) with a soft outer glow (4px spread) of the same color at 10% opacity.

### Cards & Lists
*   **Strict Rule:** No dividers. Use `spacing-6` (2rem) of vertical white space to separate list items.
*   **Progressive Disclosure:** For financial transactions, use a `surface-container-low` background on hover to indicate interactivity.

### Featured Financial Component: The "Vault Card"
A high-end container for account balances. Use a `primary` (#003461) background with a glassmorphic overlay (`surface_variant` at 10% opacity) and a `secondary_fixed` (#57fae9) accent line (3px height) at the top to denote "Active" status.

---

## 6. Do’s and Don’ts

### Do
*   **Do** use `xl` (1.5rem) rounding for large containers and `md` (0.75rem) for internal components like buttons.
*   **Do** embrace asymmetry. Align a headline to the left but offset the data visualization to the right to create a "custom-built" feel.
*   **Do** use `secondary` (#006a62) sparingly as a "vibrancy anchor" for call-to-actions and success states.

### Don't
*   **Don't** use black (#000000). Always use `on_background` (#191c1e) for text to maintain a soft, premium feel.
*   **Don't** use "Drop Shadows" from standard UI kits. Stick to the Ambient Shadow spec (high blur, low opacity).
*   **Don't** crowd the interface. If you feel like you need a divider line, you actually need more `spacing` (e.g., move from `spacing-4` to `spacing-8`).