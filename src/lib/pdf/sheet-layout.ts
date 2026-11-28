/**
 * Measurements of the large printed sheet: the full guide on two sides, like
 * Arrels' current folded map. All values are in points (72 per inch).
 *
 * The size matches the sheet Arrels prints today, about 76 by 60 cm. To print
 * on another size, change SHEET_WIDTH and SHEET_HEIGHT; everything else follows.
 */
export const SHEET_WIDTH = 2160;
export const SHEET_HEIGHT = 1698;
export const SHEET_MARGIN = 30;

/** The sheet is divided into equal columns. The last one is the cover panel. */
export const SHEET_COLUMNS = 8;
export const COLUMN_GAP = 16;
export const COLUMN_WIDTH = (SHEET_WIDTH - 2 * SHEET_MARGIN - (SHEET_COLUMNS - 1) * COLUMN_GAP) / SHEET_COLUMNS;
export const COLUMN_HEIGHT = SHEET_HEIGHT - 2 * SHEET_MARGIN;

/** Columns available for the list once the cover panel has taken one. */
export const LIST_COLUMNS = SHEET_COLUMNS - 1;

/**
 * Text sizes tried in turn, largest first, until the list fits its columns.
 * Below the last one the text is too small to read, so the list is allowed to
 * run onto an extra page instead.
 */
export const SHEET_FONT_SIZES = [11, 10.5, 10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6, 5.5];

/**
 * The vector map was designed for the A4 page. On the sheet it is drawn this
 * many times larger, and the enlarged city centre a little less.
 */
export const SHEET_MAP_ZOOM = 2;
export const INSET_MAP_ZOOM = 1.6;

/** Radius of the numbered markers on the map side. */
export const SHEET_MARKER_RADIUS = 17;

/** The enlarged view of the city centre placed in an empty corner of the map. */
export const INSET_WIDTH = 700;
export const INSET_HEIGHT = 560;
export const INSET_MARGIN = 36;

/** Left edge of a column, counted from zero. */
export function columnLeft(index: number): number {
  return SHEET_MARGIN + index * (COLUMN_WIDTH + COLUMN_GAP);
}
