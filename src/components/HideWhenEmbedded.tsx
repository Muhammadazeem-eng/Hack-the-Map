"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";

function Inner({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  if (params.get("embed") === "1") return null;
  return <>{children}</>;
}

/**
 * Hides the site header and footer when the guide is embedded in another site
 * with ?embed=1, so the host page's own header is not repeated.
 */
export function HideWhenEmbedded({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={children}>
      <Inner>{children}</Inner>
    </Suspense>
  );
}
