---
name: Modern Academic
colors:
  surface: '#f7fafc'
  surface-dim: '#d7dadc'
  surface-bright: '#f7fafc'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f4f6'
  surface-container: '#ebeef0'
  surface-container-high: '#e5e9eb'
  surface-container-highest: '#e0e3e5'
  on-surface: '#181c1e'
  on-surface-variant: '#43474e'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eef1f3'
  outline: '#74777f'
  outline-variant: '#c4c6cf'
  surface-tint: '#455f88'
  primary: '#002045'
  on-primary: '#ffffff'
  primary-container: '#1a365d'
  on-primary-container: '#86a0cd'
  inverse-primary: '#adc7f7'
  secondary: '#3b6090'
  on-secondary: '#ffffff'
  secondary-container: '#a5c8ff'
  on-secondary-container: '#2e5484'
  tertiary: '#002713'
  on-tertiary: '#ffffff'
  tertiary-container: '#003f23'
  on-tertiary-container: '#4bb278'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d6e3ff'
  primary-fixed-dim: '#adc7f7'
  on-primary-fixed: '#001b3c'
  on-primary-fixed-variant: '#2d476f'
  secondary-fixed: '#d4e3ff'
  secondary-fixed-dim: '#a5c8ff'
  on-secondary-fixed: '#001c3a'
  on-secondary-fixed-variant: '#204877'
  tertiary-fixed: '#91f8b8'
  tertiary-fixed-dim: '#74db9d'
  on-tertiary-fixed: '#002110'
  on-tertiary-fixed-variant: '#00522f'
  background: '#f7fafc'
  on-background: '#181c1e'
  surface-variant: '#e0e3e5'
typography:
  headline-xl:
    fontFamily: Source Serif 4
    fontSize: 40px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Source Serif 4
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.3'
  headline-md:
    fontFamily: Source Serif 4
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.4'
  headline-sm:
    fontFamily: Source Serif 4
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1'
  headline-lg-mobile:
    fontFamily: Source Serif 4
    fontSize: 28px
    fontWeight: '600'
    lineHeight: '1.3'
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 8px
  container-max: 1280px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 48px
---

## Brand & Style
The design system is engineered for high-level educational environments, specifically mathematical question databases and academic repositories. The aesthetic direction is **Modern Academic**, a hybrid of traditional scholarly publishing and contemporary digital toolsets. 

The UI must evoke feelings of rigor, precision, and focus. By prioritizing high readability and intentional whitespace, the design system minimizes cognitive load for students and educators. It leans into a refined **Minimalist** style with **Corporate/Modern** structural integrity, ensuring that complex LaTeX formulas and data-heavy tables remain the focal point of the user experience.

## Colors
The palette is rooted in deep, authoritative blues to establish trust and institutional stability.
- **Primary (University Blue):** Used for brand elements, primary actions, and navigational headers.
- **Secondary (Oxford Blue):** Used for sub-navigation, active states, and emphasis in interactive components.
- **Surface (Light Gray/White):** A generous use of `#F7FAFC` provides soft containment for question cards, while pure white is reserved for the primary work surface.
- **Semantic Colors:** "Logic Green" and "Error Red" are utilized strictly for feedback loops (correct/incorrect states) and status indicators, ensuring high accessibility and clarity.

## Typography
The typographic strategy balances academic tradition with digital utility. 
- **Headlines:** Use **Source Serif 4**. This font provides the authoritative, "printed paper" feel essential for academic contexts. It mimics the elegance of LaTeX rendering used in mathematics.
- **UI & Body:** Use **Inter**. A highly legible, systematic sans-serif that handles technical data, labels, and instructional text with precision.
- **Mathematical Expressions:** Should be rendered via KaTeX or MathJax, aligned with the body text's baseline, using the serif family for variables to maintain visual harmony.

## Layout & Spacing
The design system employs a **Fixed Grid** layout for desktop to mimic the structure of a standardized exam or research paper. 
- **Desktop (1280px+):** 12-column grid with a 24px gutter. Content is centered with wide margins to promote focus.
- **Sidebar:** A fixed 280px sidebar on the left manages filters and database navigation.
- **Spacing Rhythm:** Based on an 8px base unit. Question elements use `32px` (4 units) of vertical padding to ensure distinct separation between multiple-choice options.
- **Mobile:** Content reflows to a single column with 16px horizontal margins. Interactive elements (buttons/inputs) maintain a minimum 44px tap target.

## Elevation & Depth
To maintain a professional and "flat" academic aesthetic, this design system avoids heavy shadows and skeuomorphism.
- **Tonal Layers:** Depth is created primarily through color blocking. Question cards sit on `#F7FAFC` backgrounds using a pure white fill.
- **Low-Contrast Outlines:** Components like cards and input fields use a 1px solid border in a soft neutral (e.g., `#E2E8F0`).
- **Focus States:** High-contrast 2px outlines in "Oxford Blue" are used to indicate keyboard focus, essential for accessibility in educational tools.
- **Subtle Elevation:** Only "Active" or "Hovered" cards may use a very soft, diffused ambient shadow (0px 4px 12px rgba(0,0,0,0.05)) to provide tactile feedback.

## Shapes
The shape language is **Soft (0.25rem)**. This subtle rounding removes the harshness of sharp corners while maintaining the structured, serious tone of a professional database.
- **Buttons and Inputs:** Use a 4px corner radius.
- **Badges:** Difficulty level badges (e.g., Easy, Medium, Hard) use slightly more rounding (8px) to differentiate them as metadata tags rather than structural elements.
- **Question Cards:** 8px (rounded-lg) radius to create a distinct container feel without appearing overly casual.

## Components
- **Question Cards:** White background, 1px border, 24px internal padding. The "Question Stem" uses the serif font, while "Options" use the sans-serif font.
- **Multiple Choice Options:** Custom radio buttons. When selected, the background shifts to a very light tint of the primary blue with a 1px primary-colored border.
- **Badges:** High-contrast labels for difficulty. Use `primary_color` for "Hard", `secondary_color` for "Medium", and a neutral slate for "Easy".
- **Sidebar Filters:** Clean vertical lists with small `label-md` headers. Use checkboxes with the 4px border radius.
- **Buttons:** 
  - *Primary:* Solid "University Blue" with white text for main actions (e.g., "Submit Answer").
  - *Secondary:* Ghost style with "Oxford Blue" border and text for secondary actions (e.g., "Save to Library").
- **Feedback States:** Correct answers highlight the container in "Logic Green" with a 10% opacity fill; incorrect answers use "Error Red" similarly.