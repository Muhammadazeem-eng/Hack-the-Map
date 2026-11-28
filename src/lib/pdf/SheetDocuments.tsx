import { existsSync } from "node:fs";
import path from "node:path";
import { Document, Image, Page, Text, View } from "@react-pdf/renderer";
import { districtName } from "@/data/districts";
import { formatDate } from "@/lib/dates";
import type { NumberedResource } from "@/lib/guide/filters";
import { closesNextDay, formatTime, groupHours } from "@/lib/guide/hours";
import type { PublicService } from "@/lib/guide/public-resource";
import { format, localeTags, pick, type Dictionary, type Locale } from "@/lib/i18n";
// Importing GuideDocument registers the fonts used here.
import "@/lib/pdf/GuideDocument";
import { PrintMap, type StreetMap } from "@/lib/pdf/PrintMap";
import type { PrintPosition } from "@/lib/validation/print-position";
import type { Corner } from "@/lib/pdf/inset";
import type { Bounds } from "@/lib/pdf/project";
import {
  COLUMN_HEIGHT,
  COLUMN_WIDTH,
  INSET_HEIGHT,
  INSET_MAP_ZOOM,
  INSET_WIDTH,
  SHEET_HEIGHT,
  SHEET_MAP_ZOOM,
  SHEET_MARKER_RADIUS,
  SHEET_WIDTH,
} from "@/lib/pdf/sheet-layout";
import { GREY, INK, MAROON, RULE } from "@/lib/pdf/styles";

const LOGO = path.join(process.cwd(), "public", "brand", "arrels-logo.png");
const hasLogo = existsSync(LOGO);

type Common = { locale: Locale; dictionary: Dictionary };

/** One service as a single compact paragraph: the sheet has no room for one fact per line. */
function serviceText(service: PublicService, locale: Locale, dictionary: Dictionary): string {
  const { weekdays, common, pdf, resource } = dictionary;
  const names: Record<string, string> = weekdays;
  const hours = groupHours(service.hours)
    .filter((group) => group.periods.length > 0)
    .map((group) => {
      const days =
        group.from === group.to
          ? names[String(group.from)]
          : format(pdf.daysRange, { from: names[String(group.from)], to: names[String(group.to)].toLowerCase() });
      const times = group.periods
        .map(
          (period) =>
            `${formatTime(period.opens)} ${common.to} ${formatTime(period.closes)}${closesNextDay(period) ? ` ${resource.nextDay}` : ""}`,
        )
        .join(` ${pdf.and} `);
      return `${days}: ${times}`;
    })
    .join("; ");

  const hoursNote = pick(service.hoursNote, locale);
  const access = pick(service.accessConditions, locale);
  const appointment = pick(service.appointmentInfo, locale);
  const women = pick(service.womenInfo, locale);
  const womenText =
    service.womenSpecific === "exclusive" ? resource.womenExclusive : service.womenSpecific === "separate" ? resource.womenSeparate : "";
  const petsText =
    service.petsPolicy === "allowed"
      ? resource.petsAllowed
      : service.petsPolicy === "at_door"
        ? resource.petsAtDoor
        : service.petsPolicy === "not_allowed"
          ? resource.petsNotAllowed
          : "";

  const sentence = (text: string) => (text ? (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`) : "");
  const plain = (text: string) => text.toLowerCase().replace(/[.\s]+$/, "").trim();

  // The source data often says the same thing in two fields. On a sheet where
  // every line costs space, a detail already printed is not printed again.
  const said = [pick(service.description, locale), hoursNote, access].map(plain).join(" | ");
  const fresh = (detail: string) => (detail && !said.includes(plain(detail)) ? detail : "");
  const appointmentDetail = fresh(appointment);
  const womenDetail = fresh(women);

  return [
    sentence(pick(service.description, locale)),
    sentence(hours),
    sentence(hoursNote),
    !hours && !hoursNote ? sentence(resource.checkHours) : "",
    access ? sentence(`${resource.accessConditions}: ${access}`) : "",
    service.requiresAppointment
      ? sentence(`${resource.appointmentRequired}${appointmentDetail ? `: ${appointmentDetail}` : ""}`)
      : "",
    womenText ? sentence(`${womenText}${womenDetail ? `: ${womenDetail}` : ""}`) : "",
    sentence(petsText),
  ]
    .filter(Boolean)
    .join(" ");
}

function Entry({ item, locale, dictionary, size }: Common & { item: NumberedResource; size: number }) {
  const { resource, number, kind } = item;
  const { resource: text } = dictionary;
  const social = kind === "social";
  const badge = size * 1.9;
  const how = pick(resource.howToGetThere, locale);
  const notes = pick(resource.notes, locale);

  return (
    <View style={{ paddingVertical: size * 0.45, borderBottomWidth: 0.4, borderBottomColor: RULE }}>
      {/* The number and name stay together; the rest may continue in the next column. */}
      <View style={{ flexDirection: "row", gap: size * 0.6 }} wrap={false}>
        <View
          style={{
            width: badge,
            height: badge,
            borderWidth: 0.9,
            borderColor: INK,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: social ? 1.5 : badge / 2,
            backgroundColor: social ? INK : "#ffffff",
          }}
        >
          <Text style={{ fontSize: size, fontWeight: 700, lineHeight: 1, color: social ? "#ffffff" : INK }}>{String(number)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: size + 1.2, fontWeight: 700, lineHeight: 1.15 }}>{resource.name}</Text>
          <Text>
            {resource.address} · {districtName(resource.district)}
            {how ? ` · ${how}` : ""}
            {resource.phone ? ` · ${text.phone}: ${resource.phone}` : ""}
          </Text>
        </View>
      </View>
      {resource.services.map((service) => (
        <Text key={service.id} style={{ marginTop: size * 0.25 }}>
          <Text style={{ fontWeight: 700 }}>{pick(service.type.name, locale)}. </Text>
          {serviceText(service, locale, dictionary)}
        </Text>
      ))}
      {notes ? (
        <Text style={{ marginTop: size * 0.25 }}>
          <Text style={{ fontWeight: 700 }}>{text.notes}: </Text>
          {notes}
        </Text>
      ) : null}
    </View>
  );
}

function Heading({ children, size }: { children: string; size: number }) {
  return (
    <Text
      style={{ fontSize: size + 3.5, fontWeight: 700, color: MAROON, borderBottomWidth: 1, borderBottomColor: MAROON, marginTop: size * 0.6, paddingBottom: 1 }}
      minPresenceAhead={size * 6}
    >
      {children}
    </Text>
  );
}

/**
 * The list of the sheet, laid out as pages exactly one column wide. Each page
 * of this document becomes one column of the sheet (see sheet.ts): that is how
 * the text flows from column to column, which the PDF library cannot do itself.
 */
export function ColumnsDocument({ items, locale, dictionary, size }: Common & { items: NumberedResource[]; size: number }) {
  const { guide, pdf } = dictionary;
  const social = items.filter((item) => item.kind === "social");
  const others = items.filter((item) => item.kind === "match");

  return (
    <Document>
      <Page size={[COLUMN_WIDTH, COLUMN_HEIGHT]} style={{ fontFamily: "Atkinson", fontSize: size, lineHeight: 1.22, color: INK }}>
        {social.length ? <Heading size={size}>{guide.socialServices}</Heading> : null}
        {social.map((item) => (
          <Entry key={item.resource.id} item={item} locale={locale} dictionary={dictionary} size={size} />
        ))}
        <Heading size={size}>{`${pdf.resourcesTitle} (${others.length})`}</Heading>
        {others.map((item) => (
          <Entry key={item.resource.id} item={item} locale={locale} dictionary={dictionary} size={size} />
        ))}
      </Page>
    </Document>
  );
}

/** The cover panel: what the sheet is, when it was made and how to read it. */
export function CoverDocument({
  locale,
  dictionary,
  generatedAt,
  guideUrl,
  count,
  hasStreetMap,
}: Common & { generatedAt: Date; guideUrl: string; count: number; hasStreetMap: boolean }) {
  const { site, pdf, guide } = dictionary;
  const date = formatDate(generatedAt, localeTags[locale]);
  const mark = { width: 16, height: 16, borderWidth: 1.4, borderColor: INK };

  return (
    <Document>
      <Page size={[COLUMN_WIDTH, COLUMN_HEIGHT]} style={{ fontFamily: "Atkinson", fontSize: 11, lineHeight: 1.35, color: INK }}>
        <View style={{ flex: 1, borderWidth: 2, borderColor: MAROON, padding: 16, justifyContent: "space-between" }}>
          <View style={{ gap: 12 }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- this is a PDF image, not an HTML one */}
            {hasLogo ? <Image src={LOGO} style={{ width: 150, height: 82, objectFit: "contain" }} /> : null}
            <Text style={{ fontSize: 30, fontWeight: 700, color: MAROON, lineHeight: 1.1 }}>{site.title}</Text>
            <Text style={{ fontSize: 13, fontWeight: 700 }}>{site.tagline}</Text>
            <Text style={{ borderWidth: 1, borderColor: INK, padding: 8, fontSize: 12 }}>{site.directAccess}</Text>
            <Text style={{ fontSize: 13, fontWeight: 700 }}>
              {pdf.complete} · {format(guide.results, { count })}
            </Text>
            <Text>{format(pdf.generated, { date })}</Text>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: 700, color: MAROON }}>{pdf.mapTitle}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={[mark, { borderRadius: 2, backgroundColor: INK }]} />
              <Text>{pdf.legendSocial}</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={[mark, { borderRadius: 8 }]} />
              <Text>{pdf.legendOther}</Text>
            </View>
            <Text>{pdf.legendNote}</Text>
            <Text>{pdf.mapOtherSide}</Text>
            {hasStreetMap ? <Text style={{ fontSize: 9, color: GREY }}>{pdf.mapCredit}</Text> : null}
          </View>

          <View style={{ gap: 6 }}>
            <Text>{pdf.upToDate}</Text>
            <Text style={{ fontWeight: 700 }}>{guideUrl}</Text>
            <Text style={{ fontSize: 16, fontWeight: 700, color: MAROON }}>{site.slogan}</Text>
            <Text style={{ fontSize: 9, color: GREY }}>{site.footerNote}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

/** The enlarged city centre shown in a corner of the map. */
export type Inset = { bounds: Bounds; corner: Corner; items: NumberedResource[]; streetMap: StreetMap | null; title: string };

/**
 * The other side of the sheet: the map, edge to edge, with the numbered
 * markers. Most resources are in the old town, where markers crowd each other,
 * so that area is shown again, enlarged, in the emptiest corner.
 */
export function MapSheetDocument({
  items,
  streetMap,
  inset,
  position,
  youAreHere,
}: {
  items: NumberedResource[];
  streetMap: StreetMap | null;
  inset: Inset | null;
  /** "You are here", drawn on the city map and, when it is in the old town, on the enlarged part. */
  position?: PrintPosition | null;
  youAreHere?: string;
}) {
  return (
    <Document>
      <Page size={[SHEET_WIDTH, SHEET_HEIGHT]} style={{ fontFamily: "Atkinson" }}>
        <PrintMap
          items={items}
          width={SHEET_WIDTH}
          height={SHEET_HEIGHT}
          streetMap={streetMap}
          radius={SHEET_MARKER_RADIUS}
          frame={inset?.bounds}
          zoom={SHEET_MAP_ZOOM}
          position={position}
          youAreHere={youAreHere}
        />
        {inset ? (
          <View style={{ position: "absolute", left: inset.corner.left, top: inset.corner.top, borderWidth: 4, borderColor: INK, backgroundColor: "#ffffff" }}>
            <Text style={{ fontSize: 20, fontWeight: 700, color: "#ffffff", backgroundColor: INK, paddingHorizontal: 10, paddingVertical: 4 }}>
              {inset.title}
            </Text>
            <PrintMap
              items={inset.items}
              width={INSET_WIDTH}
              height={INSET_HEIGHT}
              streetMap={inset.streetMap}
              radius={SHEET_MARKER_RADIUS}
              zoom={INSET_MAP_ZOOM}
              bounds={inset.bounds}
              position={position}
              youAreHere={youAreHere}
            />
          </View>
        ) : null}
      </Page>
    </Document>
  );
}
