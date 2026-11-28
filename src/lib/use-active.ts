import { useLayoutEffect, useState } from "react";

/**
 * True while the component is on screen as part of the current page.
 *
 * Next.js keeps a page mounted but hidden when you navigate away, and runs its
 * effects again when you come back with the Back button. A Leaflet map cannot
 * be started twice on the same element, so it crashed on return. Rendering the
 * map only while this is true gives it a fresh element every time.
 */
export function useActive(): boolean {
  const [active, setActive] = useState(false);

  useLayoutEffect(() => {
    // Deliberate: this state mirrors the effect lifecycle itself.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(true);
    return () => setActive(false);
  }, []);

  return active;
}
