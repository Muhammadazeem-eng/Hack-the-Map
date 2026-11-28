import { StyleSheet } from "@react-pdf/renderer";

/**
 * Print styles. Black text on white, with the Arrels maroon only for headings
 * and rules; it prints as dark grey, so nothing depends on colour.
 * No background fills behind text. Body text is 10pt, never smaller than 8.5pt.
 */
export const INK = "#1a1a1a";
export const MAROON = "#8a2003";
export const GREY = "#555555";
export const RULE = "#999999";

/** Distance of the page number from the top edge of an A4 page, in points. */
export const PAGE_NUMBER_TOP = 812;

export const styles = StyleSheet.create({
  page: {
    fontFamily: "Atkinson",
    fontSize: 10,
    lineHeight: 1.35,
    color: INK,
    paddingTop: 34,
    // Room for a footer of up to two lines.
    paddingBottom: 62,
    paddingHorizontal: 36,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 2, borderBottomColor: MAROON, paddingBottom: 8 },
  logo: { height: 34, width: 62, objectFit: "contain" },
  title: { fontSize: 20, fontWeight: 700, color: MAROON, lineHeight: 1.15 },
  tagline: { fontSize: 10 },
  meta: { marginTop: 8, gap: 2 },
  metaStrong: { fontWeight: 700, fontSize: 11 },
  notice: { marginTop: 8, borderWidth: 1, borderColor: INK, padding: 6, fontSize: 10.5 },
  sectionTitle: { marginTop: 14, marginBottom: 6, fontSize: 14, fontWeight: 700, color: MAROON, borderBottomWidth: 1, borderBottomColor: RULE, paddingBottom: 2 },
  sectionNote: { fontSize: 9, color: GREY, marginBottom: 4 },
  mapFrame: { borderWidth: 1, borderColor: INK, marginTop: 4 },
  legend: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, marginTop: 4, fontSize: 9 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  entry: { paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: RULE },
  entryHead: { flexDirection: "row", gap: 8 },
  // Lines up with the text beside the number badge (22pt badge and 8pt gap).
  entryServices: { paddingLeft: 30 },
  badge: { width: 22, height: 22, borderWidth: 1.5, borderColor: INK, alignItems: "center", justifyContent: "center" },
  badgeRound: { borderRadius: 11 },
  badgeSquare: { borderRadius: 3, backgroundColor: INK },
  badgeText: { fontSize: 10, fontWeight: 700, lineHeight: 1 },
  badgeTextInverse: { color: "#ffffff" },
  entryBody: { flex: 1 },
  name: { fontSize: 12, fontWeight: 700, lineHeight: 1.2 },
  line: { fontSize: 10 },
  label: { fontWeight: 700 },
  service: { marginTop: 4, paddingLeft: 8, borderLeftWidth: 1.5, borderLeftColor: INK },
  serviceName: { fontWeight: 700, fontSize: 10.5 },
  small: { fontSize: 9, color: GREY },
  // The rule spans the page; the text leaves room on the right for the page number.
  footer: { position: "absolute", left: 36, right: 36, paddingRight: 114, bottom: 18, fontSize: 8.5, color: GREY, borderTopWidth: 0.5, borderTopColor: RULE, paddingTop: 4 },
  /*
   * The page number. Two things matter here, both found by testing
   * @react-pdf/renderer 4.9 (see page-number.test.tsx):
   * - it is positioned from the top. Anchored with `bottom`, rendering throws
   *   "unsupported number" once a document reaches about eleven pages;
   * - it has no `height`. With a fixed height the text is silently not drawn.
   * A4 is 841.89pt tall, so this sits on the footer line.
   */
  pageNumber: { position: "absolute", top: PAGE_NUMBER_TOP, right: 36, width: 104, textAlign: "right", fontSize: 8.5, color: GREY },
});
