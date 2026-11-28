# Design and accessibility

Read `design-system/hack-the-map/MASTER.md` before building or changing any screen. For a design question it does not answer, use the `ui-ux-pro-max` skill with the `nextjs` stack.

The rules that are checked on every screen:

- Use colour tokens from `globals.css`. No raw hex values in components.
- Text contrast at least 4.5:1. Body text at least 16px.
- Never signal anything by colour alone. Add text, an icon, a number or a shape.
- Every interactive element is a real `<button>`, `<a>` or form control, reachable by keyboard, with a visible focus ring. Do not remove outlines.
- Touch targets at least 44 by 44px, with 8px between them.
- Every form field has a visible `<label>`. Errors appear next to the field, use `aria-describedby`, and are announced with `role="alert"`.
- Icons come from `lucide-react` and sit beside a text label. No emoji.
- Set `lang` on `<html>` from the locale.
- Build for 375px first. No horizontal scrolling. Never block zoom.
- Motion is limited to short hover and focus transitions, and respects `prefers-reduced-motion`.
- The map is never the only way to reach information. The list view carries everything the map does.
- Anything that can be printed must be legible in black and white.
