import { Circle, G, Line, Rect, Text } from "@react-pdf/renderer";
import type { NumberedResource } from "@/lib/guide/filters";
import type { Marker } from "@/lib/pdf/project";
import { INK } from "@/lib/pdf/styles";

type Props = { markers: Marker<NumberedResource>[]; radius: number };

/**
 * The numbered markers of the printed map, drawn inside an <Svg>.
 * Social Services are filled squares, the rest open circles, as on screen.
 * A marker moved aside to avoid an overlap keeps a thin line to its true spot.
 * Lines and circles have a white edge so they stay readable on a coloured map.
 */
export function MapMarkers({ markers, radius }: Props) {
  return (
    <>
      {markers.map(({ item, anchor, position }) =>
        Math.hypot(anchor.x - position.x, anchor.y - position.y) > 2 ? (
          <G key={`lead-${item.number}`}>
            <Line x1={anchor.x} y1={anchor.y} x2={position.x} y2={position.y} stroke="#ffffff" strokeWidth={2.2} />
            <Line x1={anchor.x} y1={anchor.y} x2={position.x} y2={position.y} stroke={INK} strokeWidth={0.8} />
            <Circle cx={anchor.x} cy={anchor.y} r={2.2} fill="#ffffff" />
            <Circle cx={anchor.x} cy={anchor.y} r={1.5} fill={INK} />
          </G>
        ) : null,
      )}
      {markers.map(({ item, position }) => {
        const social = item.kind === "social";
        return (
          <G key={`marker-${item.number}`}>
            {social ? (
              <Rect
                x={position.x - radius}
                y={position.y - radius}
                width={radius * 2}
                height={radius * 2}
                rx={2}
                fill={INK}
                stroke="#ffffff"
                strokeWidth={1}
              />
            ) : (
              <>
                <Circle cx={position.x} cy={position.y} r={radius + 1} fill="#ffffff" />
                <Circle cx={position.x} cy={position.y} r={radius} fill="#ffffff" stroke={INK} strokeWidth={1.4} />
              </>
            )}
            <Text
              x={position.x}
              y={position.y + 2.8}
              textAnchor="middle"
              style={{ fontSize: item.number > 99 ? 6 : radius + 0.5, fontFamily: "Atkinson", fontWeight: 700 }}
              fill={social ? "#ffffff" : INK}
            >
              {String(item.number)}
            </Text>
          </G>
        );
      })}
    </>
  );
}
