# Taste

## Workflow / collaboration

- Expects written specs (formulas, business rules) to be implemented literally; silently reinterpreting a spec is treated as a bug to correct. If a deviation seems better, surface it as a proposal instead of shipping it. Confidence: 0.55

## Design / UI style

- Wants the app UI to be a fixed light theme, not a dark one: white canvas (#FFFFFF), near-white gray cards (#F9FAFB) with gray-200 borders, dark ink text (#111827); the UI must stay light even when the OS is set to dark mode (lock `color-scheme: light` / hardcode hex values rather than letting `prefers-color-scheme` flip it). Confidence: 0.7
- Buttons, links, and menu items must never blend into the background: give them clear contrast (filled or bordered, plus visible hover/active states) instead of same-color-on-same-color. Confidence: 0.6
- Rejects sparse/"wireframe-like" screens: information-dense, high-contrast layouts are wanted (card headers with dividers, count badges, colored status pills, real data tables, boxed schedule entries) rather than plain 1-line lists — density and scannability over minimalism. Confidence: 0.55
- Prefers restrained, product-grade UI in the spirit of Linear/Vercel, explicitly rejecting "AI-template" looks: grayscale-dominant (Zinc/Slate) palette with a single accent color, no blue–purple gradients, no neon colors, no decorative emoji/icons, no wrapping every element in a card (use whitespace, subtle background-value shifts, and typographic hierarchy instead), no pill-shaped (`rounded-full`) buttons (6–8px radius), and clickable targets of at least 40px height (44px for primary) with clear hover/active affordances. Confidence: 0.7
