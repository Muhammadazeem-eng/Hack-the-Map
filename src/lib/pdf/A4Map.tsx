import { Text, View } from "@react-pdf/renderer";
import { barcelonaBounds } from "@/data/districts";
import type { NumberedResource } from "@/lib/guide/filters";
import { DistrictMap } from "@/lib/pdf/DistrictMap";
import { emptiestCorner } from "@/lib/pdf/inset";
import { planDetailMap } from "@/lib/pdf/map-layers";
import { markerRadius } from "@/lib/pdf/map-size";
import { PrintMap, type StreetMap } from "@/lib/pdf/PrintMap";
import { createProjection, type Bounds } from "@/lib/pdf/project";
import { INK } from "@/lib/pdf/styles";
import type { PrintPosition } from "@/lib/validation/print-position";

/** The small map of the whole city, in a corner of the large one. */
export const OVERVIEW = { width: 190, height: 160, margin: 8, titleHeight: 11 };

type Props = {
  items: NumberedResource[];
  width: number;
  height: number;
  streetMap?: StreetMap | null;
  position?: PrintPosition | null;
  youAreHere: string;
  /** Title of the small map ("Resto de lugares"). */
  overviewTitle: string;
};

type Place = { item: NumberedResource; lat: number; lng: number };

/**
 * The map on an A4 page. The large map is a detail map at a fixed scale, so
 * streets can be found on foot, centred on "you are here" or, without a
 * position, on the part of the city with most of what was asked for. Places
 * too far away for it, often the Social Services that every selection
 * includes, are shown on a small map of the whole city in the emptiest corner,
 * with the area of the large map outlined. With PRINT_MAP=tiles the street
 * tile map is drawn instead, as before.
 */
export function A4Map({ items, width, height, streetMap, position, youAreHere, overviewTitle }: Props) {
  if (streetMap) {
    return <PrintMap items={items} width={width} height={height} streetMap={streetMap} />;
  }

  const places: Place[] = items.flatMap((item) =>
    item.resource.lat === null || item.resource.lng === null ? [] : [{ item, lat: item.resource.lat, lng: item.resource.lng }],
  );
  const radius = markerRadius(items.length);
  const plan = planDetailMap(places, position ?? null, width, height, radius + 8, (place) => place.item.kind === "match");
  if (!plan) {
    return <DistrictMap items={items} width={width} height={height} position={position} youAreHere={youAreHere} />;
  }

  const inside = plan.inside.map((place) => place.item);
  const outside = plan.outside.map((place) => place.item);
  const large = (
    <DistrictMap
      items={inside}
      width={width}
      height={height}
      bounds={plan.bounds}
      exact
      radius={radius}
      position={position}
      youAreHere={youAreHere}
    />
  );
  if (outside.length === 0) return large;

  // The corner of the large map that hides the fewest places.
  const projection = createProjection(plan.bounds, width, height, 0);
  // The scale bar (bottom left) and the credits (bottom right) count as places to keep clear.
  const furniture = [
    { x: 40, y: height - 8 },
    { x: width - 120, y: height - 5 },
    { x: width - 40, y: height - 5 },
  ];
  const corner = emptiestCorner(
    [...[...plan.inside, ...(position ? [position] : [])].map((p) => projection.project(p.lat, p.lng)), ...furniture],
    { width, height },
    { width: OVERVIEW.width + 3, height: OVERVIEW.height + OVERVIEW.titleHeight + 3 },
    OVERVIEW.margin,
  );
  // The whole city, and anything listed just outside it.
  const city: Bounds = {
    minLat: Math.min(barcelonaBounds.minLat, ...plan.outside.map((p) => p.lat)),
    maxLat: Math.max(barcelonaBounds.maxLat, ...plan.outside.map((p) => p.lat)),
    minLng: Math.min(barcelonaBounds.minLng, ...plan.outside.map((p) => p.lng)),
    maxLng: Math.max(barcelonaBounds.maxLng, ...plan.outside.map((p) => p.lng)),
  };

  return (
    <View style={{ width, height, position: "relative" }}>
      {large}
      <View
        style={{
          position: "absolute",
          left: corner.left,
          top: corner.top,
          borderWidth: 1.5,
          borderColor: INK,
          backgroundColor: "#ffffff",
        }}
      >
        <Text
          style={{
            fontSize: 7,
            fontFamily: "Atkinson",
            fontWeight: 700,
            color: "#ffffff",
            backgroundColor: INK,
            paddingHorizontal: 4,
            height: OVERVIEW.titleHeight,
            paddingTop: 2,
          }}
        >
          {overviewTitle}
        </Text>
        <DistrictMap
          items={outside}
          width={OVERVIEW.width}
          height={OVERVIEW.height}
          bounds={city}
          frame={plan.bounds}
          radius={4.8}
          position={position}
          simple
        />
      </View>
    </View>
  );
}
