import { Image, Rect, Svg, View } from "@react-pdf/renderer";
import type { NumberedResource } from "@/lib/guide/filters";
import { DistrictMap } from "@/lib/pdf/DistrictMap";
import { MapMarkers } from "@/lib/pdf/MapMarkers";
import { markerRadius } from "@/lib/pdf/map-size";
import { spreadMarkers, type Bounds } from "@/lib/pdf/project";
import { INK } from "@/lib/pdf/styles";
import type { PrintPosition } from "@/lib/validation/print-position";
import type { TileImages, TileView } from "@/lib/pdf/tiles";

/** A real street map, when its tiles could be fetched. */
export type StreetMap = { view: TileView; images: TileImages };

type Props = {
  items: NumberedResource[];
  width: number;
  height: number;
  streetMap?: StreetMap | null;
  /** Marker size. By default it depends on how crowded the map is. */
  radius?: number;
  /** An area to outline on the map, such as the part shown enlarged elsewhere. */
  frame?: Bounds | null;
  /** For the vector map: how many times larger than on the A4 page to draw it. */
  zoom?: number;
  /** For the vector map: the area to show, when it is not the area around the places. */
  bounds?: Bounds;
  /**
   * For the vector map: "you are here", when the visitor chose to include it.
   * The tile map (PRINT_MAP=tiles) does not draw it yet.
   */
  position?: PrintPosition | null;
  youAreHere?: string;
};

/**
 * The map of the printed guide. By default it is the vector city map drawn
 * from data stored in the repository (DistrictMap): sharp at any print size and
 * needing no network. When street map tiles are passed in (PRINT_MAP=tiles) it
 * is drawn from those instead, with the same numbered markers on top.
 */
export function PrintMap({
  items,
  width,
  height,
  streetMap,
  radius: wantedRadius,
  frame,
  zoom = 1,
  bounds,
  position,
  youAreHere,
}: Props) {
  if (!streetMap) {
    return (
      <DistrictMap
        items={items}
        width={width}
        height={height}
        // The vector map scales its own sizes, markers included.
        radius={wantedRadius === undefined ? undefined : wantedRadius / zoom}
        zoom={zoom}
        bounds={bounds}
        frame={frame}
        position={position}
        youAreHere={youAreHere}
      />
    );
  }

  const { view, images } = streetMap;
  const radius = wantedRadius ?? markerRadius(items.length);
  const markers = spreadMarkers(
    items.flatMap((item) =>
      item.resource.lat === null || item.resource.lng === null
        ? []
        : [{ item, point: view.project(item.resource.lat, item.resource.lng) }],
    ),
    radius * 2 + 1.5,
    { width, height },
  );

  let frameBox: { x: number; y: number; width: number; height: number } | null = null;
  if (frame) {
    const topLeft = view.project(frame.maxLat, frame.minLng);
    const bottomRight = view.project(frame.minLat, frame.maxLng);
    frameBox = { x: topLeft.x, y: topLeft.y, width: bottomRight.x - topLeft.x, height: bottomRight.y - topLeft.y };
  }

  return (
    <View style={{ width, height, position: "relative", overflow: "hidden" }}>
      {view.tiles.map((tile) => (
        // eslint-disable-next-line jsx-a11y/alt-text -- this is a PDF image, not an HTML one
        <Image
          key={tile.key}
          src={images[tile.key]}
          style={{ position: "absolute", left: tile.left, top: tile.top, width: tile.size, height: tile.size }}
        />
      ))}
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", left: 0, top: 0 }}>
        {frameBox ? (
          <>
            <Rect x={frameBox.x} y={frameBox.y} width={frameBox.width} height={frameBox.height} fill="none" stroke="#ffffff" strokeWidth={5} />
            <Rect x={frameBox.x} y={frameBox.y} width={frameBox.width} height={frameBox.height} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="8 5" />
          </>
        ) : null}
        <MapMarkers markers={markers} radius={radius} />
      </Svg>
    </View>
  );
}
