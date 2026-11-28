import { Circle, G, Line, Path, Rect, Svg, Text } from "@react-pdf/renderer";
import { districtOutlines } from "@/data/district-outlines";
import { barcelonaBounds, districts } from "@/data/districts";
import type { NumberedResource } from "@/lib/guide/filters";
import { boundsFor, createProjection, ringToPath, spreadMarkers } from "@/lib/pdf/project";
import { GREY, INK } from "@/lib/pdf/styles";

type Props = { items: NumberedResource[]; width: number; height: number };


/**
 * The map for print: district outlines, district names and numbered markers.
 * Drawn as vectors, so it needs no map service and stays sharp and legible in
 * black and white. Social Services are filled squares, the rest open circles.
 */
export function DistrictMap({ items, width, height }: Props) {
  // Slightly smaller markers when the map is crowded.
  const RADIUS = items.length > 25 ? 6.5 : 7.5;
  const placed = items.flatMap((item) =>
    item.resource.lat === null || item.resource.lng === null
      ? []
      : [{ item, lat: item.resource.lat, lng: item.resource.lng }],
  );

  const projection = createProjection(boundsFor(placed, barcelonaBounds), width, height, RADIUS + 4);
  const markers = spreadMarkers(
    placed.map(({ item, lat, lng }) => ({ item, point: projection.project(lat, lng) })),
    RADIUS * 2 + 1.5,
    { width, height },
  );
  const inView = (x: number, y: number) => x > 20 && x < width - 20 && y > 8 && y < height - 8;

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Rect x={0} y={0} width={width} height={height} fill="#ffffff" />
      {districts.map((district) =>
        districtOutlines[district.slug].map((ring, index) => (
          <Path
            key={`${district.slug}-${index}`}
            d={ringToPath(ring, projection)}
            fill="#f4f4f4"
            stroke={GREY}
            strokeWidth={0.8}
          />
        )),
      )}
      {districts.map((district) => {
        const { x, y } = projection.project(district.centroid.lat, district.centroid.lng);
        return inView(x, y) ? (
          <Text key={district.slug} x={x} y={y} textAnchor="middle" style={{ fontSize: 7.5, fontFamily: "Atkinson", fontWeight: 700 }} fill={GREY}>
            {district.name.toUpperCase()}
          </Text>
        ) : null;
      })}
      {/* A thin line from a moved marker back to the true position. */}
      {markers.map(({ item, anchor, position }) =>
        Math.hypot(anchor.x - position.x, anchor.y - position.y) > 2 ? (
          <G key={`lead-${item.number}`}>
            <Line x1={anchor.x} y1={anchor.y} x2={position.x} y2={position.y} stroke={INK} strokeWidth={0.6} />
            <Circle cx={anchor.x} cy={anchor.y} r={1.4} fill={INK} />
          </G>
        ) : null,
      )}
      {markers.map(({ item, position }) => {
        const social = item.kind === "social";
        return (
          <G key={`marker-${item.number}`}>
            {social ? (
              <Rect x={position.x - RADIUS} y={position.y - RADIUS} width={RADIUS * 2} height={RADIUS * 2} rx={2} fill={INK} stroke={INK} strokeWidth={1} />
            ) : (
              <Circle cx={position.x} cy={position.y} r={RADIUS} fill="#ffffff" stroke={INK} strokeWidth={1.2} />
            )}
            <Text
              x={position.x}
              y={position.y + 2.8}
              textAnchor="middle"
              style={{ fontSize: item.number > 99 ? 6 : RADIUS + 0.5, fontFamily: "Atkinson", fontWeight: 700 }}
              fill={social ? "#ffffff" : INK}
            >
              {String(item.number)}
            </Text>
          </G>
        );
      })}
    </Svg>
  );
}
