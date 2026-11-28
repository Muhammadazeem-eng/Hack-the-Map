"use client";

import { useEffect } from "react";
import type { DistrictSlug } from "@/data/districts";
import { districtCentre } from "@/lib/guide/filters";
import { followDistricts } from "@/lib/my-location";

/** Makes the centre of the selected districts the "you are here" position. Renders nothing. */
export function DistrictPosition({ districts }: { districts: DistrictSlug[] }) {
  const key = [...districts].sort().join(",");

  useEffect(() => {
    followDistricts(key, districtCentre(districts));
    // The key stands for the selection; the array itself is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}
