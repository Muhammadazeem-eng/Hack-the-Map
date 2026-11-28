# Design system: Hack the Map

Global source of truth for the interface. A file in `design-system/hack-the-map/pages/` overrides this one for that page.

Built from the UI/UX Pro Max recommendation for an accessibility-critical public service directory (style "Minimalism & Swiss Style", typeface Atkinson Hyperlegible, low variance, minimal motion), with Arrels' brand colours in place of the suggested navy palette.

## Principles

1. Useful information comes before decoration.
2. A person with a cracked phone screen in daylight, little data and limited reading in this language must still be able to use it.
3. Nothing is understood through colour alone.
4. Everything must survive being printed in black and white.

## Style

Minimal, warm and high contrast, grid based. White cards on warm paper with a soft shadow and rounded corners. No glass effects and no decorative gradients outside the introduction band. Generous spacing. One accent colour.

## Colour tokens

Define these in `@theme` in `src/app/globals.css` and use the token names in components. Do not write raw hex values in components.

| Token | Value | Use |
| --- | --- | --- |
| `--color-primary` | `#8A2003` | Arrels maroon. Primary buttons, links, selected states, icons. |
| `--color-primary-hover` | `#6B1802` | Hover state of maroon buttons. |
| `--color-primary-soft` | `#F6E4DD` | Tint behind icons and on hover of secondary buttons. |
| `--color-on-primary` | `#FFFFFF` | Text on maroon. Contrast is about 9:1. |
| `--color-background` | `#FBF8F3` | Warm paper page background. |
| `--color-card` | `#FFFFFF` | Cards, inputs and the header. |
| `--color-surface` | `#F3E7D6` | Cardboard tint for the introduction band, notices and the Social Services block. |
| `--color-surface-strong` | `#E6D2B5` | Deeper cardboard for decoration, and for accent text on the dark footer. |
| `--color-cardboard` | `#C8A67A` | Decorative rules and borders only. Never behind text. |
| `--color-foreground` | `#231815` | Warm ink for body text. |
| `--color-muted-foreground` | `#5C4A42` | Secondary text. |
| `--color-ink` / `--color-on-ink` | `#2A1612` / `#FFFFFF` | Footer background and its text. |
| `--color-border` | `#8C7B6E` | Input borders, which need 3:1 against the card. |
| `--color-border-soft` | `#E2D5C3` | Card outlines and dividers, where the border is not the only cue. |
| `--color-danger` | `#B00020` | Errors and destructive actions, always with an icon and text. |
| `--color-success` | `#1B5E20` | Confirmations, always with an icon and text. |
| `--color-ring` | `#231815` | Focus ring. |

The brief describes a cardboard texture. The introduction band (`.hero-band` in `globals.css`) suggests it with a faint corrugated stripe drawn in CSS. Keep any texture this light, and keep body text on it dark ink.

Check any new colour pair with a contrast tool before using it. Text needs 4.5:1; large text and interface borders need 3:1.

There is no dark mode in the MVP.

## Typography

Arrels' brand typefaces are Stag Sans and Stag, with Tw Cen MT for long text. They are commercial and no licence files were provided, so the app uses **Atkinson Hyperlegible**, which was designed for low-vision readers and is free.

- Load it with `next/font/google` and expose it as `--font-sans`. Swapping in Stag Sans later means changing that one variable.
- Body 16px minimum, 18px on the public guide. Line height 1.5.
- Headings: bold, 28px for the page title, 22px for sections, 18px for card titles.
- Never set body text below 16px. Never use light font weights.
- Phone numbers and times use tabular figures.

## Layout

- Mobile first. Breakpoints at 375, 768, 1024 and 1440px.
- Phones: one column, with a toggle between list and map.
- From 1024px: list on the left, map on the right, both visible.
- Maximum text width 70 characters.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64px.
- No horizontal scrolling at any width. Never disable zoom.

## Components

| Component | Rules |
| --- | --- |
| Button | Minimum 44px high. Primary is maroon with white text. Secondary is white with a maroon border. Label is a verb. |
| Filter chip | A `<button>` with `aria-pressed`. Icon and text. Selected state changes the fill, adds a check icon and a thicker border. Minimum 44px high, 8px gap. |
| Status badge | Text label and icon: Draft, Pending review, Published, Rejected, Inactive. Colour is extra. |
| Resource card | Number, name, address, district, service icons with text labels, link to the sheet. The whole card is one link target. |
| Map marker | Numbered circle that matches the list number. Social Services markers are squares. |
| Form field | Visible label above the input. Helper text below. Error text below with an icon, linked with `aria-describedby`. Never rely on a placeholder as the label. |
| Error summary | At the top of a form after a failed submit, focused, with a link to each invalid field. |
| Hours table | One row per day with the day name written out. "Closed" is written, not left blank. |

## Icons

`lucide-react` only, 20 or 24px, 2px stroke. Every icon that carries meaning sits next to a text label. Decorative icons get `aria-hidden="true"`. Never use emoji as icons.

## Motion

Almost none. Hover and focus transitions of 150 to 200ms. No scroll animations, no parallax. Respect `prefers-reduced-motion`.

## Language

- Short sentences and common words. "Showers", not "Hygiene facilities".
- Say what the person needs to do: "Go on Monday at 9:00 to book for the week."
- Times in 24 hour form: 9:00 to 13:00.
- Every string comes from `src/i18n/`. No text is hard coded in components.

## Print and PDF

- Black text on white. Maroon only for headings and rules, and it must still read as dark grey in greyscale.
- No background fills behind text.
- Body 10pt minimum, headings 14pt.
- The map uses outlines, labels and numbers, not colour fills.
- Every page shows the generation date in the footer.

## Before delivering a screen

- [ ] Text contrast at least 4.5:1
- [ ] Works at 375px with no horizontal scroll
- [ ] Every control reachable by keyboard, with a visible focus ring
- [ ] Touch targets at least 44 by 44px with 8px between them
- [ ] No meaning carried by colour alone
- [ ] Icons have text labels; no emoji
- [ ] Form errors appear next to the field and are announced
- [ ] All text comes from the dictionaries, in es, ca and en
- [ ] `prefers-reduced-motion` respected
