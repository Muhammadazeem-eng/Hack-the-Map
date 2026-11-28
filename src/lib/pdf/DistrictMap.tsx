import { Circle, ClipPath, Defs, G, Line, Path, Rect, Svg, Text } from "@react-pdf/renderer";
import { districtOutlines } from "@/data/district-outlines";
import { barcelonaBounds, districts } from "@/data/districts";
import type { NumberedResource } from "@/lib/guide/filters";
import { basemap, landmarks, type RoadClass } from "@/lib/pdf/basemap";
import {
  detailBounds,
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
import type { PrintPosition } from "@/lib/validation/print-position";

type Props = {
  items: NumberedResource[];
  width: number;
  height: number;
  /** Where the visitor is, when they chose to include it. Never stored or logged. */
  position?: PrintPosition | null;
  /** Text next to the starting-point marker, in the reader's language ("Punto de partida"). */
  youAreHere?: string;
  /** Marker size. By default it depends on how crowded the map is. */
  radius?: number;
  /**
   * Enlarges everything: lines, names and markers. The map was designed for the
   * A4 page; on the large printed sheet it is drawn at twice the size so it can
   * be read from the same distance. Sizes inside this file stay as designed.
   */
  zoom?: number;
  /** The area to show. By default the detail map or the area around the places. */
  bounds?: Bounds;
  /** An area to outline, such as the part shown enlarged elsewhere on the sheet. */
  frame?: Bounds | null;
  /** Show exactly `bounds` (no margin), so a detail map keeps its fixed scale. */
  exact?: boolean;
  /**
   * A small overview: places, outlines and "you are here", but no names, metro,
   * landmarks, scale bar or credits (the large map next to it carries those).
   */
  simple?: boolean;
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
  metro: "#d52b1e",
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

/** Five-pointed star for a landmark. */
function starPath(c: Point, r: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${i === 0 ? "M" : "L"}${(c.x + radius * Math.cos(angle)).toFixed(1)} ${(c.y + radius * Math.sin(angle)).toFixed(1)}`;
  });
  return `${points.join(" ")} Z`;
}

/** Where a short text can go beside a symbol: right, left, above or below. */
function besideSymbol(p: Point, w: number, size: number, gap: number): { at: Point; box: Box; anchor: "start" | "end" | "middle" }[] {
  const h = size + 2;
  return [
    { at: { x: p.x + gap, y: p.y + size * 0.35 }, box: { x: p.x + gap - 1, y: p.y - h / 2, width: w + 2, height: h }, anchor: "start" },
    { at: { x: p.x - gap, y: p.y + size * 0.35 }, box: { x: p.x - gap - w - 1, y: p.y - h / 2, width: w + 2, height: h }, anchor: "end" },
    { at: { x: p.x, y: p.y - gap - 1 }, box: { x: p.x - w / 2 - 1, y: p.y - gap - h, width: w + 2, height: h }, anchor: "middle" },
    { at: { x: p.x, y: p.y + gap + size }, box: { x: p.x - w / 2 - 1, y: p.y + gap, width: w + 2, height: h }, anchor: "middle" },
  ];
}

/**
 * The map for print: a real city map drawn as vectors from OpenStreetMap data
 * stored in the repository (sea, parks, streets, metro, neighbouring towns),
 * with the districts and the numbered markers on top. It needs no map service,
 * stays sharp, and reads in black and white. Social Services are filled
 * squares, the rest open circles.
 *
 * When the places (and the visitor's position) are within walking distance,
 * the map is a detail map at a fixed scale (1:12,500), so streets can be
 * found; otherwise it shows the part of the city that holds them. Few words
 * are written, because some readers cannot read: main streets, well-known
 * landmarks with a star, and metro stations with the usual "M" and their lines.
 */
export function DistrictMap({
  items,
  width: outerWidth,
  height: outerHeight,
  position,
  youAreHere = "Punto de partida",
  radius,
  zoom = 1,
  bounds: wantedBounds,
  frame: outlined,
  exact = false,
  simple = false,
}: Props) {
  // Everything below is laid out in the designed size and scaled up by the viewBox.
  const width = outerWidth / zoom;
  const height = outerHeight / zoom;
  // A bigger drawing has room for more: it shows the detail of a map this many
  // times narrower, and as many names as that many A4 maps.
  const scaleUp = Math.max(1, width / 521);
  const room2 = scaleUp ** 2;
  // Slightly smaller markers when the map is crowded.
  const RADIUS = radius ?? (items.length > 25 ? 6.5 : 7.5);
  const placed = items.flatMap((item) =>
    item.resource.lat === null || item.resource.lng === null
      ? []
      : [{ item, lat: item.resource.lat, lng: item.resource.lng }],
  );

  const MARGIN = RADIUS + 8;
  const positions = [...placed.map(({ lat, lng }) => ({ lat, lng })), ...(position ? [position] : [])];
  // The fixed-scale detail map is for the A4 page; the large sheet sets its own area.
  const detail = wantedBounds || zoom !== 1 ? null : detailBounds(positions, width, height, MARGIN);
  // On A4, places just too far apart for the detail scale are fitted tightly
  // (still close to it), rather than with the guide's wide minimum area.
  const fitted =
    zoom === 1 && positions.length > 1
      ? {
          minLat: Math.min(...positions.map((p) => p.lat)),
          maxLat: Math.max(...positions.map((p) => p.lat)),
          minLng: Math.min(...positions.map((p) => p.lng)),
          maxLng: Math.max(...positions.map((p) => p.lng)),
        }
      : null;
  const bounds = wantedBounds ?? detail ?? fitted ?? boundsFor(zoom !== 1 ? placed : positions, barcelonaBounds);
  // A detail map, planned here or handed in with `exact`: more names and every station.
  const detailLike = detail !== null || (wantedBounds !== undefined && exact);
  const padding = detailLike ? 0 : fitted && !wantedBounds ? MARGIN : RADIUS + 4;
  const projection = createProjection(bounds, width, height, padding);
  const view = visibleBounds(projection, bounds);
  const km = spanKm(view);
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

  // "You are here" comes first: it must never be hidden by a name.
  const projected = position ? projection.project(position.lat, position.lng) : null;
  // Drawn only when it is on this map (the enlarged window shows only the old town).
  const here = projected && projected.x > 0 && projected.y > 0 && projected.x < width && projected.y < height ? projected : null;
  let hereLabel: { at: Point; box: Box; anchor: "start" | "end" | "middle" } | null = null;
  if (here && !simple) {
    room.add({ x: here.x - 8, y: here.y - 8, width: 16, height: 16 });
    const w = textWidth(youAreHere, 8, true) + 4;
    // Its words are never left out: try further away, and if nothing is free, cover what is there.
    const options = [11, 20, 30].flatMap((gap) => besideSymbol(here, w, 8, gap));
    const insideFrame = (b: Box) => b.x >= 2 && b.y >= 2 && b.x + b.width <= width - 2 && b.y + b.height <= height - 2;
    hereLabel = options.find((option) => room.claim(option.box)) ?? options.find((option) => insideFrame(option.box)) ?? null;
    if (hereLabel) room.add(hereLabel.box);
  }

  // District names: at their centre if free, otherwise a little beside it.
  const districtLabels: PlacedText[] = [];
  for (const district of simple ? [] : districts) {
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

  // Metro stations: the "M" symbol; near the places also their line numbers (no names).
  const stationsInView = basemap.metro.stations.filter(
    ({ point: [lng, lat] }) => lng > view.minLng && lng < view.maxLng && lat > view.minLat && lat < view.maxLat,
  );
  const distanceToPlaces = (point: LngLat) => Math.min(Infinity, ...placed.map((p) => distanceM(point, [p.lng, p.lat])));
  const stationLabels: (PlacedText & { symbol: Point })[] = [];
  for (const station of simple ? [] : [...stationsInView].sort((a, b) => distanceToPlaces(a.point) - distanceToPlaces(b.point))) {
    if (distanceToPlaces(station.point) > (detailLike ? 700 : 400) || stationLabels.length >= 8 * room2) break;
    const text = station.lines.join(" ");
    const p = toPage(station.point);
    room.add({ x: p.x - 5, y: p.y - 5, width: 10, height: 10 });
    const option = besideSymbol(p, textWidth(text, 6, true), 6, 7).find((o) => room.claim(o.box));
    if (option) {
      const x = option.anchor === "start" ? option.at.x : option.anchor === "end" ? option.at.x - textWidth(text, 6, true) : option.at.x - textWidth(text, 6, true) / 2;
      stationLabels.push({ text, box: option.box, at: { x, y: option.at.y }, symbol: p });
    }
  }
  // Every station only on maps of a few kilometres; on wider maps just those near the places.
  const showAllStations = !simple && (detailLike || km.width / scaleUp <= 4);

  // Well-known places: a star and a short name.
  const landmarkLabels: (PlacedText & { symbol: Point; anchor: "start" | "end" | "middle" })[] = [];
  for (const landmark of simple ? [] : landmarks) {
    const [lng, lat] = landmark.point;
    if (lng < view.minLng || lng > view.maxLng || lat < view.minLat || lat > view.maxLat || landmarkLabels.length >= 8 * room2) continue;
    const p = toPage(landmark.point);
    const starBox = { x: p.x - 5, y: p.y - 5, width: 10, height: 10 };
    if (!room.fits(starBox)) continue;
    const option = besideSymbol(p, textWidth(landmark.label, 6.5, true), 6.5, 7).find(
      (o) => room.fits(o.box) && !(o.box.x < starBox.x + starBox.width && starBox.x < o.box.x + o.box.width && o.box.y < starBox.y + starBox.height && starBox.y < o.box.y + o.box.height),
    );
    if (!option) continue;
    room.add(starBox);
    room.add(option.box);
    landmarkLabels.push({ text: landmark.label, box: option.box, at: option.at, symbol: p, anchor: option.anchor });
  }

  // Street names: main streets first, then the longest visible ones.
  const roadClasses = roadClassesFor(km.width / scaleUp);
  const labelledClasses: RoadClass[] = detailLike ? ["major", "primary", "secondary"] : ["major", "primary"];
  const namedRoads = basemap.roads
    .filter((r) => r.name && labelledClasses.includes(r.cls))
    .map((r) => {
      const lines = r.lines.map((l) => l.map(toPage));
      const visible = lines.flat().filter((p) => p.x > 0 && p.y > 0 && p.x < width && p.y < height).length;
      return { name: r.name ?? "", lines, visible, rank: ROAD_ORDER.indexOf(r.cls) };
    })
    .filter((r) => r.visible > 1)
    .sort((a, b) => b.rank - a.rank || b.visible - a.visible);
  const roadLabels: RoadLabel[] = [];
  for (const { name, lines } of simple ? [] : namedRoads) {
    if (roadLabels.length >= 6 * room2) break;
    const label = roadLabel(name, lines, 5.5, frame);
    if (label && room.claim(label.box)) roadLabels.push(label);
  }

  // Neighbouring towns: grey, only where their name has room.
  const townLabels: { text: string; at: Point }[] = [];
  for (const town of simple ? [] : basemap.towns) {
    if (town.name === "Barcelona") continue;
    const w = textWidth(town.name, 6.5);
    for (const { point, room: space } of labelSpots(town.rings.map((ring) => ring.map(toPage)), frame, 16)) {
      if (space < 14 || townLabels.length >= 5 * room2) break;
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
  // The metro sign everybody in Barcelona knows: a red diamond with a white "M".
  const stationSymbol = (p: Point, key: string) => (
    <G key={key}>
      <Path
        d={`M${p.x} ${p.y - 4.2} L${p.x + 4.2} ${p.y} L${p.x} ${p.y + 4.2} L${p.x - 4.2} ${p.y} Z`}
        fill={COLOURS.metro}
        stroke="#ffffff"
        strokeWidth={0.6}
      />
      <Text x={p.x} y={p.y + 1.7} textAnchor="middle" fill="#ffffff" style={{ fontSize: 4.6, fontFamily: FONT, fontWeight: 700 }}>
        M
      </Text>
    </G>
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

        {/* The small overview shows no streets or metro: at that size they only blur the places. */}
        {ROAD_ORDER.filter((cls) => !simple && roadClasses.includes(cls)).map((cls) => (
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

        {(simple ? [] : basemap.metro.lines).map((metro) => (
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

        {landmarkLabels.map(({ text, box, at, symbol, anchor }) => (
          <G key={`landmark-${text}`}>
            <Path d={starPath(symbol, 4.6)} fill={INK} stroke="#ffffff" strokeWidth={0.6} />
            <Rect x={box.x} y={box.y} width={box.width} height={box.height} fill={COLOURS.halo} fillOpacity={0.8} />
            <Text x={at.x} y={at.y} textAnchor={anchor} fill={INK} style={{ fontSize: 6.5, fontFamily: FONT, fontWeight: 700 }}>
              {text}
            </Text>
          </G>
        ))}

        {stationLabels.map(({ text, box, at, symbol }, i) => (
          <G key={`station-label-${i}`}>
            <Rect x={box.x} y={box.y} width={box.width} height={box.height} fill={COLOURS.halo} fillOpacity={0.8} />
            <Text x={at.x} y={at.y} fill={INK} style={{ fontSize: 6, fontFamily: FONT, fontWeight: 700 }}>
              {text}
            </Text>
            {stationSymbol(symbol, `station-top-${i}`)}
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

        {/* "You are here": a target, not a numbered marker, with its words beside it. */}
        {here ? (
          <G>
            <Circle cx={here.x} cy={here.y} r={7.5} fill="#ffffff" stroke={INK} strokeWidth={1.6} />
            <Circle cx={here.x} cy={here.y} r={4.2} fill="#ffffff" stroke={INK} strokeWidth={1.2} />
            <Circle cx={here.x} cy={here.y} r={2} fill={INK} />
            {hereLabel ? (
              <G>
                <Rect
                  x={hereLabel.box.x}
                  y={hereLabel.box.y}
                  width={hereLabel.box.width}
                  height={hereLabel.box.height}
                  rx={2}
                  fill="#ffffff"
                  stroke={INK}
                  strokeWidth={0.8}
                />
                <Text
                  x={hereLabel.anchor === "start" ? hereLabel.at.x + 2 : hereLabel.anchor === "end" ? hereLabel.at.x - 2 : hereLabel.at.x}
                  y={hereLabel.at.y}
                  textAnchor={hereLabel.anchor}
                  fill={INK}
                  style={{ fontSize: 8, fontFamily: FONT, fontWeight: 700 }}
                >
                  {youAreHere}
                </Text>
              </G>
            ) : null}
          </G>
        ) : null}

        {simple ? null : (
          <>
            <Rect x={4} y={height - 13} width={bar.points + 24} height={10} fill={COLOURS.halo} fillOpacity={0.85} />
            <Rect x={7} y={height - 9} width={bar.points} height={2.5} fill={INK} />
            <Text x={bar.points + 10} y={height - 6} fill={INK} style={{ fontSize: 5.5, fontFamily: FONT }}>
              {bar.label}
            </Text>
            <Rect x={width - credit.width} y={height - credit.height} width={credit.width} height={credit.height} fill={COLOURS.halo} fillOpacity={0.85} />
            <Text x={width - 4} y={height - 3} textAnchor="end" fill={COLOURS.label} style={{ fontSize: 5, fontFamily: FONT }}>
              {CREDIT}
            </Text>
          </>
        )}
      </G>
      <Rect x={0} y={0} width={width} height={height} fill="none" stroke={COLOURS.district} strokeWidth={0.6} />
    </Svg>
  );
}
