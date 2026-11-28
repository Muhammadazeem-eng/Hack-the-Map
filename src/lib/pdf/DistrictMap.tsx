import { Circle, ClipPath, Defs, G, Line, Path, Rect, Svg, Text } from "@react-pdf/renderer";
import { districtOutlines } from "@/data/district-outlines";
import { barcelonaBounds, districts } from "@/data/districts";
import type { NumberedResource } from "@/lib/guide/filters";
import { basemap, type RoadClass } from "@/lib/pdf/basemap";
import {
  distanceM,
  labelSpots,
  layerPath,
  pointInRing,
  Occupancy,
  roadClassesFor,
  roadLabel,
  scaleBar,
  spanKm,
  textWidth,
  visibleBounds,
  type Box,
  type LngLat,
  type RoadLabel,
} from "@/lib/pdf/map-layers";
import { boundsFor, createProjection, spreadMarkers, type Bounds, type Point } from "@/lib/pdf/project";
import { INK } from "@/lib/pdf/styles";

type Props = {
  items: NumberedResource[];
  width: number;
  height: number;
  /** Marker size. By default it depends on how crowded the map is. */
  radius?: number;
  /**
   * Enlarges everything: lines, names and markers. The map was designed for the
   * A4 page; on the large printed sheet it is drawn at twice the size so it can
   * be read from the same distance. Sizes inside this file stay as designed.
   */
  zoom?: number;
  /** The area to show. By default, the area around the places. */
  bounds?: Bounds;
  /** An area to outline, such as the part shown enlarged elsewhere on the sheet. */
  frame?: Bounds | null;
};

/**
 * Colours of the printed map. Sea, parks and neighbouring towns differ from the
 * city in lightness too, so they still read on a greyscale print, and nothing is
 * understood through colour alone: metro stations carry their line numbers as
 * text, markers carry numbers and shapes.
 */
const COLOURS = {
  sea: "#c9dde9",
  town: "#efebe4",
  city: "#ffffff",
  green: "#d3e7c6",
  townBorder: "#a89f93",
  district: "#6e5f57",
  label: "#4b4039",
  townLabel: "#7d7268",
  halo: "#ffffff",
};
const ROADS: Record<RoadClass, { colour: string; width: number }> = {
  minor: { colour: "#dcd6cd", width: 0.45 },
  tertiary: { colour: "#cbc3b7", width: 0.7 },
  secondary: { colour: "#b3a998", width: 0.95 },
  primary: { colour: "#e0a64a", width: 1.5 },
  major: { colour: "#d07f36", width: 2 },
};
const ROAD_ORDER: RoadClass[] = ["minor", "tertiary", "secondary", "primary", "major"];
const FONT = "Atkinson";
const CREDIT = `${basemap.source} · Distritos: Ajuntament de Barcelona (CC BY 4.0)`;

type PlacedText = { text: string; box: Box; at: Point };

/**
 * The map for print: a real city map drawn as vectors from OpenStreetMap data
 * stored in the repository (sea, parks, streets, metro, neighbouring towns),
 * with the districts and the numbered markers on top. It needs no map service,
 * stays sharp, and reads in black and white. Social Services are filled
 * squares, the rest open circles.
 */
export function DistrictMap({ items, width: outerWidth, height: outerHeight, radius, zoom = 1, bounds: wantedBounds, frame: outlined }: Props) {
  // Everything below is laid out in the designed size and scaled up by the viewBox.
  const width = outerWidth / zoom;
  const height = outerHeight / zoom;
  // A bigger drawing has room for more: it shows the detail of a map this many times narrower.
  const detail = Math.max(1, width / 521);
  // Slightly smaller markers when the map is crowded.
  const RADIUS = radius ?? (items.length > 25 ? 6.5 : 7.5);
  const placed = items.flatMap((item) =>
    item.resource.lat === null || item.resource.lng === null
      ? []
      : [{ item, lat: item.resource.lat, lng: item.resource.lng }],
  );

  const bounds = wantedBounds ?? boundsFor(placed, barcelonaBounds);
  const projection = createProjection(bounds, width, height, RADIUS + 4);
  const view = visibleBounds(projection, bounds);
  const km = spanKm(view);
  const detailKm = km.width / detail;
  const toPage = ([lng, lat]: LngLat): Point => projection.project(lat, lng);
  const frame = { width, height };

  const markers = spreadMarkers(
    placed.map(({ item, lat, lng }) => ({ item, point: projection.project(lat, lng) })),
    RADIUS * 2 + 1.5,
    frame,
  );

  // Names are placed in order of importance; each one must fit where nothing else is.
  const room = new Occupancy(frame);
  for (const { position } of markers) {
    room.add({ x: position.x - RADIUS - 1, y: position.y - RADIUS - 1, width: 2 * RADIUS + 2, height: 2 * RADIUS + 2 });
  }
  const credit = { width: textWidth(CREDIT, 5) + 8, height: 9 };
  room.add({ x: width - credit.width, y: height - credit.height, width: credit.width, height: credit.height });
  const bar = scaleBar(km.width, width);
  room.add({ x: 0, y: height - 16, width: bar.points + 30, height: 16 });

  // District names: at their centre if free, otherwise a little beside it.
  const districtLabels: PlacedText[] = [];
  for (const district of districts) {
    const centre = projection.project(district.centroid.lat, district.centroid.lng);
    const text = district.name.toUpperCase();
    const w = textWidth(text, 7, true);
    const offsets = [[0, 0], [0, -11], [0, 11], [-w / 2 - 8, 0], [w / 2 + 8, 0], [0, -22], [0, 22]];
    for (const [dx, dy] of [...offsets, ...offsets.slice(1).map(([x, y]) => [x * 2, y * 2]), [-w / 2 - 8, -11], [w / 2 + 8, 11]]) {
      const at = { x: centre.x + dx, y: centre.y + dy };
      const box = { x: at.x - w / 2 - 1, y: at.y - 7, width: w + 2, height: 10 };
      // A district name must stay inside its district, never in the sea or the next one.
      const inside = districtOutlines[district.slug].some((ring) => pointInRing(at, (ring as LngLat[]).map(toPage)));
      if (inside && room.claim(box)) {
        districtLabels.push({ text, box, at });
        break;
      }
    }
  }

  // Metro stations near the places get their name and lines; the others only a symbol.
  const stationsInView = basemap.metro.stations.filter(
    ({ point: [lng, lat] }) => lng > view.minLng && lng < view.maxLng && lat > view.minLat && lat < view.maxLat,
  );
  const distanceToPlaces = (point: LngLat) => Math.min(Infinity, ...placed.map((p) => distanceM(point, [p.lng, p.lat])));
  const stationLabels: (PlacedText & { symbol: Point })[] = [];
  for (const station of [...stationsInView].sort((a, b) => distanceToPlaces(a.point) - distanceToPlaces(b.point))) {
    if (distanceToPlaces(station.point) > (detailKm < 8 ? 900 : 500) || stationLabels.length >= 14 * detail * detail) break;
    const text = `${station.name} ${station.lines.join(" ")}`;
    const p = toPage(station.point);
    const w = textWidth(text, 5.5, true);
    for (const [dx, dy, anchor] of [[4, 2, "start"], [-4, 2, "end"], [0, -4, "middle"], [0, 8, "middle"]] as const) {
      const x = anchor === "start" ? p.x + dx : anchor === "end" ? p.x + dx - w : p.x - w / 2;
      const box = { x: x - 1, y: p.y + dy - 5, width: w + 2, height: 7 };
      if (room.claim(box)) {
        stationLabels.push({ text, box, at: { x, y: p.y + dy }, symbol: p });
        break;
      }
    }
  }
  const showAllStations = detailKm <= 16;

  // Street names: main streets first, then the longest visible ones.
  const roadClasses = roadClassesFor(detailKm);
  const namedRoads = basemap.roads
    .filter((r) => r.name && r.cls !== "minor" && roadClasses.includes(r.cls))
    .map((r) => {
      const lines = r.lines.map((l) => l.map(toPage));
      const visible = lines.flat().filter((p) => p.x > 0 && p.y > 0 && p.x < width && p.y < height).length;
      return { name: r.name ?? "", lines, visible, rank: ROAD_ORDER.indexOf(r.cls) };
    })
    .filter((r) => r.visible > 1)
    .sort((a, b) => b.rank - a.rank || b.visible - a.visible);
  const roadLabels: RoadLabel[] = [];
  for (const { name, lines } of namedRoads) {
    if (roadLabels.length >= 16 * detail * detail) break;
    const label = roadLabel(name, lines, 5.5, frame);
    if (label && room.claim(label.box)) roadLabels.push(label);
  }

  // Neighbouring towns: grey, only where their name has room.
  const townLabels: { text: string; at: Point }[] = [];
  for (const town of basemap.towns) {
    if (town.name === "Barcelona") continue;
    const w = textWidth(town.name, 6.5);
    for (const { point, room: space } of labelSpots(town.rings.map((ring) => ring.map(toPage)), frame, 16)) {
      if (space < 8) break;
      if (room.claim({ x: point.x - w / 2 - 1, y: point.y - 6, width: w + 2, height: 9 })) {
        townLabels.push({ text: town.name, at: point });
        break;
      }
    }
  }

  let outlineBox: Box | null = null;
  if (outlined) {
    const topLeft = projection.project(outlined.maxLat, outlined.minLng);
    const bottomRight = projection.project(outlined.minLat, outlined.maxLng);
    outlineBox = { x: topLeft.x, y: topLeft.y, width: bottomRight.x - topLeft.x, height: bottomRight.y - topLeft.y };
  }

  const barcelona = basemap.towns.filter((t) => t.name === "Barcelona").flatMap((t) => t.rings);
  const otherTowns = basemap.towns.filter((t) => t.name !== "Barcelona").flatMap((t) => t.rings);
  const districtRings = districts.flatMap((d) => districtOutlines[d.slug]) as LngLat[][];
  const stationSymbol = (p: Point, key: string) => (
    <Circle key={key} cx={p.x} cy={p.y} r={1.7} fill="#ffffff" stroke={INK} strokeWidth={0.6} />
  );

  return (
    <Svg width={outerWidth} height={outerHeight} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <ClipPath id="map-frame">
          <Rect x={0} y={0} width={width} height={height} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#map-frame)">
        <Rect x={0} y={0} width={width} height={height} fill={COLOURS.sea} />
        <Path d={layerPath(otherTowns, projection, view, true)} fill={COLOURS.town} />
        <Path d={layerPath(barcelona, projection, view, true)} fill={COLOURS.city} />
        <Path d={layerPath(basemap.green, projection, view, true)} fill={COLOURS.green} />
        <Path d={layerPath(basemap.water, projection, view, true)} fill={COLOURS.sea} />
        <Path
          d={layerPath(otherTowns, projection, view, true)}
          fill="none"
          stroke={COLOURS.townBorder}
          strokeWidth={0.5}
          strokeDasharray="2 1.5"
        />

        {ROAD_ORDER.filter((cls) => roadClasses.includes(cls)).map((cls) => (
          <Path
            key={cls}
            d={layerPath(basemap.roads.filter((r) => r.cls === cls).flatMap((r) => r.lines), projection, view, false)}
            fill="none"
            stroke={ROADS[cls].colour}
            strokeWidth={ROADS[cls].width}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {basemap.metro.lines.map((metro) => (
          <Path
            key={metro.ref}
            d={layerPath(metro.paths, projection, view, false)}
            fill="none"
            stroke={metro.colour}
            strokeWidth={1.3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        <Path
          d={layerPath(districtRings, projection, view, true)}
          fill="none"
          stroke={COLOURS.district}
          strokeWidth={0.8}
          strokeDasharray="3 1.5"
        />

        {showAllStations
          ? stationsInView.map((station, i) => stationSymbol(toPage(station.point), `station-${i}`))
          : stationLabels.map((label, i) => stationSymbol(label.symbol, `station-${i}`))}

        {townLabels.map(({ text, at }) => (
          <Text key={`town-${text}`} x={at.x} y={at.y} textAnchor="middle" fill={COLOURS.townLabel} style={{ fontSize: 6.5, fontFamily: FONT }}>
            {text}
          </Text>
        ))}

        {roadLabels.map(({ text, at, angle }) => {
          const w = textWidth(text, 5.5);
          return (
            <G key={`road-${text}`} transform={`rotate(${angle.toFixed(1)}, ${at.x.toFixed(1)}, ${at.y.toFixed(1)})`}>
              <Rect x={at.x - w / 2 - 1} y={at.y - 4} width={w + 2} height={6} fill={COLOURS.halo} fillOpacity={0.75} />
              <Text x={at.x} y={at.y + 1.6} textAnchor="middle" fill={COLOURS.label} style={{ fontSize: 5.5, fontFamily: FONT }}>
                {text}
              </Text>
            </G>
          );
        })}

        {stationLabels.map(({ text, box, at }) => (
          <G key={`station-label-${text}`}>
            <Rect x={box.x} y={box.y} width={box.width} height={box.height} fill={COLOURS.halo} fillOpacity={0.8} />
            <Text x={at.x} y={at.y} fill={INK} style={{ fontSize: 5.5, fontFamily: FONT, fontWeight: 700 }}>
              {text}
            </Text>
          </G>
        ))}

        {districtLabels.map(({ text, box, at }) => (
          <G key={`district-${text}`}>
            <Rect x={box.x} y={box.y} width={box.width} height={box.height} fill={COLOURS.halo} fillOpacity={0.7} />
            <Text x={at.x} y={at.y} textAnchor="middle" fill={COLOURS.label} style={{ fontSize: 7, fontFamily: FONT, fontWeight: 700 }}>
              {text}
            </Text>
          </G>
        ))}

        {outlineBox ? (
          <>
            <Rect x={outlineBox.x} y={outlineBox.y} width={outlineBox.width} height={outlineBox.height} fill="none" stroke="#ffffff" strokeWidth={2.4} />
            <Rect x={outlineBox.x} y={outlineBox.y} width={outlineBox.width} height={outlineBox.height} fill="none" stroke={INK} strokeWidth={1} strokeDasharray="4 3" />
          </>
        ) : null}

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
                <Rect
                  x={position.x - RADIUS}
                  y={position.y - RADIUS}
                  width={RADIUS * 2}
                  height={RADIUS * 2}
                  rx={2}
                  fill={INK}
                  stroke="#ffffff"
                  strokeWidth={0.8}
                />
              ) : (
                <Circle cx={position.x} cy={position.y} r={RADIUS} fill="#ffffff" stroke={INK} strokeWidth={1.2} />
              )}
              <Text
                x={position.x}
                y={position.y + 2.8}
                textAnchor="middle"
                style={{ fontSize: item.number > 99 ? 6 : RADIUS + 0.5, fontFamily: FONT, fontWeight: 700 }}
                fill={social ? "#ffffff" : INK}
              >
                {String(item.number)}
              </Text>
            </G>
          );
        })}

        <Rect x={4} y={height - 13} width={bar.points + 24} height={10} fill={COLOURS.halo} fillOpacity={0.85} />
        <Rect x={7} y={height - 9} width={bar.points} height={2.5} fill={INK} />
        <Text x={bar.points + 10} y={height - 6} fill={INK} style={{ fontSize: 5.5, fontFamily: FONT }}>
          {bar.label}
        </Text>
        <Rect x={width - credit.width} y={height - credit.height} width={credit.width} height={credit.height} fill={COLOURS.halo} fillOpacity={0.85} />
        <Text x={width - 4} y={height - 3} textAnchor="end" fill={COLOURS.label} style={{ fontSize: 5, fontFamily: FONT }}>
          {CREDIT}
        </Text>
      </G>
      <Rect x={0} y={0} width={width} height={height} fill="none" stroke={COLOURS.district} strokeWidth={0.6} />
    </Svg>
  );
}
