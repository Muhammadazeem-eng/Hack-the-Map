/** Barcelona's ten districts. Names are proper nouns and are not translated. */
export const districtSlugs = [
  "ciutat-vella",
  "eixample",
  "sants-montjuic",
  "les-corts",
  "sarria-sant-gervasi",
  "gracia",
  "horta-guinardo",
  "nou-barris",
  "sant-andreu",
  "sant-marti",
] as const;

export type DistrictSlug = (typeof districtSlugs)[number];

export type District = {
  slug: DistrictSlug;
  name: string;
  /** Approximate centre, used to label the print map. */
  centroid: { lat: number; lng: number };
};

export const districts: District[] = [
  { slug: "ciutat-vella", name: "Ciutat Vella", centroid: { lat: 41.3803, lng: 2.1774 } },
  { slug: "eixample", name: "Eixample", centroid: { lat: 41.3915, lng: 2.1649 } },
  { slug: "sants-montjuic", name: "Sants-Montjuïc", centroid: { lat: 41.3631, lng: 2.1462 } },
  { slug: "les-corts", name: "Les Corts", centroid: { lat: 41.3852, lng: 2.1196 } },
  { slug: "sarria-sant-gervasi", name: "Sarrià-Sant Gervasi", centroid: { lat: 41.4062, lng: 2.1218 } },
  { slug: "gracia", name: "Gràcia", centroid: { lat: 41.4096, lng: 2.1527 } },
  { slug: "horta-guinardo", name: "Horta-Guinardó", centroid: { lat: 41.4289, lng: 2.1563 } },
  { slug: "nou-barris", name: "Nou Barris", centroid: { lat: 41.4416, lng: 2.1774 } },
  { slug: "sant-andreu", name: "Sant Andreu", centroid: { lat: 41.4354, lng: 2.1953 } },
  { slug: "sant-marti", name: "Sant Martí", centroid: { lat: 41.4103, lng: 2.2012 } },
];

export function isDistrictSlug(value: string): value is DistrictSlug {
  return (districtSlugs as readonly string[]).includes(value);
}

export function districtName(slug: DistrictSlug): string {
  return districts.find((d) => d.slug === slug)?.name ?? slug;
}

/** Rough bounds of the city, used to reject coordinates that are clearly wrong. */
export const barcelonaBounds = { minLat: 41.3, maxLat: 41.48, minLng: 2.05, maxLng: 2.24 };
