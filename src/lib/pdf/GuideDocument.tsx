import { existsSync } from "node:fs";
import path from "node:path";
import { Document, Font, Image, Page, Text, View } from "@react-pdf/renderer";
import { districtName } from "@/data/districts";
import { formatDate } from "@/lib/dates";
import type { GuideFilters, NumberedResource } from "@/lib/guide/filters";
import { hasFilters } from "@/lib/guide/filters";
import { needs as allNeeds } from "@/data/needs";
import { closesNextDay, formatTime, groupHours } from "@/lib/guide/hours";
import type { PublicService, ServiceTypeInfo } from "@/lib/guide/public-resource";
import { format, localeTags, pick, type Dictionary, type Locale } from "@/lib/i18n";
import { a4MapHeight, MAP_WIDTH } from "@/lib/pdf/map-size";
import { A4Map } from "@/lib/pdf/A4Map";
import type { StreetMap } from "@/lib/pdf/PrintMap";
import { formatDistance } from "@/lib/guide/nearby";
import { styles } from "@/lib/pdf/styles";
import type { PrintPosition } from "@/lib/validation/print-position";

const publicFile = (...parts: string[]) => path.join(process.cwd(), "public", ...parts);

Font.register({
  family: "Atkinson",
  fonts: [
    { src: publicFile("fonts", "AtkinsonHyperlegible-Regular.ttf"), fontWeight: 400 },
    { src: publicFile("fonts", "AtkinsonHyperlegible-Bold.ttf"), fontWeight: 700 },
  ],
});
// Never split a word across lines: broken words are hard to read and the
// built-in rules are for English only.
Font.registerHyphenationCallback((word) => [word]);

const LOGO = publicFile("brand", "arrels-logo.png");
const hasLogo = existsSync(LOGO);


export type GuideDocumentProps = {
  locale: Locale;
  dictionary: Dictionary;
  /** In list order. With a starting point each carries its distance (arrangeNearby). */
  items: ListItem[];
  filters: GuideFilters;
  serviceTypes: ServiceTypeInfo[];
  generatedAt: Date;
  /** Address of the live guide, printed so people can find the current version. */
  guideUrl: string;
  /** Street map tiles for the map. Without them the outline map is drawn. */
  streetMap?: StreetMap | null;
  /** "You are here" on the map, only when the visitor chose to include it. Never stored. */
  position?: PrintPosition | null;
  /** Set when the list is ordered by distance from the starting point (arrangeNearby). */
  nearby?: { radiusKm: number | null } | null;
};

/** "Lunes a viernes: 9:00 a 12:00 y 15:30 a 18:30", one line per group of days. */
function hoursLines(service: PublicService, dictionary: Dictionary): string[] {
  const { weekdays, common, pdf, resource } = dictionary;
  const names: Record<string, string> = weekdays;
  return groupHours(service.hours)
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
    });
}

function ServiceBlock({ service, locale, dictionary }: { service: PublicService; locale: Locale; dictionary: Dictionary }) {
  const { resource } = dictionary;
  const lines = hoursLines(service, dictionary);
  const description = pick(service.description, locale);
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

  return (
    <View style={styles.service} wrap={false}>
      <Text style={styles.serviceName}>
        {pick(service.type.name, locale)}
        {description ? <Text style={{ fontWeight: 400 }}>{`. ${description}`}</Text> : null}
      </Text>
      {lines.map((line) => (
        <Text key={line} style={styles.line}>
          {line}
        </Text>
      ))}
      {hoursNote ? <Text style={styles.line}>{hoursNote}</Text> : null}
      {lines.length === 0 && !hoursNote ? <Text style={styles.line}>{resource.checkHours}</Text> : null}
      {access ? (
        <Text style={styles.line}>
          <Text style={styles.label}>{resource.accessConditions}: </Text>
          {access}
        </Text>
      ) : null}
      {service.requiresAppointment ? (
        <Text style={styles.line}>
          <Text style={styles.label}>{resource.appointmentRequired}. </Text>
          {appointment}
        </Text>
      ) : null}
      {womenText ? (
        <Text style={styles.line}>
          <Text style={styles.label}>{resource.women}: </Text>
          {womenText}
          {women ? `. ${women}` : ""}
        </Text>
      ) : null}
      {petsText ? (
        <Text style={styles.line}>
          <Text style={styles.label}>{resource.pets}: </Text>
          {petsText}
        </Text>
      ) : null}
    </View>
  );
}

type ListItem = NumberedResource & { distanceKm?: number | null };

function Entry({ item, locale, dictionary }: { item: ListItem; locale: Locale; dictionary: Dictionary }) {
  const { resource: text, pdf, guide } = dictionary;
  const distance =
    item.distanceKm === undefined || item.distanceKm === null
      ? ""
      : ` · ${format(guide.distanceAway, { distance: formatDistance(item.distanceKm, locale) })}`;
  const { resource, number, kind } = item;
  const how = pick(resource.howToGetThere, locale);
  const notes = pick(resource.notes, locale);
  const social = kind === "social";

  return (
    <View style={styles.entry}>
      {/* The number, name and address stay together. This short row is the only
          side-by-side layout: a tall row split across two pages crashes the PDF
          library, so the services sit below it as ordinary blocks. */}
      <View style={styles.entryHead} wrap={false}>
        <View style={[styles.badge, social ? styles.badgeSquare : styles.badgeRound]}>
          <Text style={social ? [styles.badgeText, styles.badgeTextInverse] : styles.badgeText}>{String(number)}</Text>
        </View>
        <View style={styles.entryBody}>
          <Text style={styles.name}>{resource.name}</Text>
          <Text style={styles.line}>
            {resource.address}
            {resource.postalCode ? `, ${resource.postalCode}` : ""} · {districtName(resource.district)}
            {distance}
          </Text>
          {how ? (
            <Text style={styles.line}>
              <Text style={styles.label}>{text.howToGetThere}: </Text>
              {how}
            </Text>
          ) : null}
          {resource.phone ? (
            <Text style={styles.line}>
              <Text style={styles.label}>{text.phone}: </Text>
              {resource.phone}
            </Text>
          ) : null}
          {resource.lat === null || resource.lng === null ? <Text style={styles.small}>{pdf.noPosition}</Text> : null}
        </View>
      </View>
      <View style={styles.entryServices}>
        {resource.services.map((service) => (
          <ServiceBlock key={service.id} service={service} locale={locale} dictionary={dictionary} />
        ))}
        {notes ? (
          <Text style={[styles.line, { marginTop: 3 }]}>
            <Text style={styles.label}>{text.notes}: </Text>
            {notes}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/**
 * The printable guide. Everything in it comes from the same validated data as
 * the digital guide, with the same numbering as the list and the map.
 */
export function GuideDocument({
  locale,
  dictionary,
  items,
  filters,
  serviceTypes,
  generatedAt,
  guideUrl,
  streetMap,
  position,
  nearby,
}: GuideDocumentProps) {
  const { site, guide, pdf } = dictionary;
  const social = items.filter((item) => item.kind === "social");
  const matches = items.filter((item) => item.kind === "match");
  const date = formatDate(generatedAt, localeTags[locale]);

  const typeNames = filters.types.map((slug) => {
    const type = serviceTypes.find((item) => item.slug === slug);
    return type ? pick(type.name, locale) : slug;
  });
  const needNames = allNeeds.filter((need) => filters.needs?.includes(need.slug)).map((need) => pick(need.name, locale));
  const chosen = filters.only?.length ? matches.map((item) => item.resource.name) : [];
  // Selected districts are not a filter: they set the starting point of the map.
  const filterText = [
    [...needNames, ...typeNames].join(", "),
    filters.women ? guide.forWomen : "",
    filters.pets ? guide.withPet : "",
    chosen.join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
  const centredOn = filters.districts.map(districtName).join(", ");
  const nearbyText = nearby
    ? nearby.radiusKm === null
      ? guide.nearestFirst
      : format(guide.nearestWithin, { distance: formatDistance(nearby.radiusKm, locale) })
    : "";
  const nearbyLine = nearbyText.charAt(0).toUpperCase() + nearbyText.slice(1);
  const personalised = hasFilters(filters);

  return (
    <Document title={`${site.title} - ${site.organisation}`} author={site.organisation} language={locale}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- this is a PDF image, not an HTML one */}
          {hasLogo ? <Image src={LOGO} style={styles.logo} /> : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{site.title}</Text>
            <Text style={styles.tagline}>
              {site.organisation} · {site.slogan}
            </Text>
          </View>
        </View>

        <View style={styles.meta}>
          <Text style={styles.metaStrong}>{personalised ? pdf.selection : pdf.complete}</Text>
          {personalised ? <Text>{format(pdf.filters, { filters: filterText })}</Text> : null}
          {centredOn ? <Text>{format(pdf.centredOn, { districts: centredOn })}</Text> : null}
          {nearby ? <Text>{nearbyLine}</Text> : null}
          <Text>{format(pdf.generated, { date })}</Text>
        </View>
        <Text style={styles.notice}>{site.directAccess}</Text>

        <Text style={styles.sectionTitle} minPresenceAhead={90}>{pdf.mapTitle}</Text>
        <View style={styles.mapFrame}>
          <A4Map
            items={items}
            width={MAP_WIDTH}
            height={streetMap ? streetMap.view.height : a4MapHeight(items, position)}
            streetMap={streetMap}
            position={position}
            youAreHere={pdf.youAreHere}
            overviewTitle={pdf.overviewTitle}
          />
        </View>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.badge, styles.badgeSquare, { width: 11, height: 11 }]} />
            <Text>{pdf.legendSocial}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.badge, styles.badgeRound, { width: 11, height: 11 }]} />
            <Text>{pdf.legendOther}</Text>
          </View>
          {position ? (
            <View style={styles.legendItem}>
              <View style={[styles.badge, styles.badgeRound, { width: 11, height: 11, borderWidth: 3 }]} />
              <Text>{pdf.youAreHere}</Text>
            </View>
          ) : null}
          <Text>{pdf.legendNote}</Text>
        </View>
        {streetMap ? <Text style={styles.small}>{pdf.mapCredit}</Text> : null}

        {social.length ? (
          <>
            <Text style={styles.sectionTitle} minPresenceAhead={90}>
              {guide.socialServices}
            </Text>
            <Text style={styles.sectionNote}>{guide.socialServicesNote}</Text>
            {social.map((item) => (
              <Entry key={item.resource.id} item={item} locale={locale} dictionary={dictionary} />
            ))}
          </>
        ) : null}

        <Text style={styles.sectionTitle} minPresenceAhead={90}>
          {pdf.resourcesTitle} ({matches.length})
        </Text>
        {matches.length ? (
          matches.map((item) => <Entry key={item.resource.id} item={item} locale={locale} dictionary={dictionary} />)
        ) : (
          <Text>{guide.noResults}</Text>
        )}

        <View style={styles.footer} fixed>
          <Text>
            {format(pdf.generated, { date })} · {pdf.upToDate} {guideUrl}
          </Text>
        </View>
        {/* Placement matters: see the note on styles.pageNumber. */}
        <Text
          style={styles.pageNumber}
          fixed
          render={({ pageNumber, totalPages }) => format(pdf.page, { page: pageNumber, total: totalPages })}
        />
      </Page>
    </Document>
  );
}
