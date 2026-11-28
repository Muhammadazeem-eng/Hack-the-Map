"use client";

import { Download } from "lucide-react";
import { useId, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { RADIUS_FIELD, radiusToField } from "@/lib/guide/nearby";
import { useMyLocation } from "@/lib/my-location";
import { PRINT_POSITION_FIELDS, roundPrintPosition } from "@/lib/validation/print-position";

type Props = {
  /** The plain download link, with the filters in the query. Used whenever no position is sent. */
  href: string;
  /** The same filters as form fields, for the POST that carries the position. */
  fields: Record<string, string>;
  label: string;
  hint: string;
  includeLabel: string;
  /** The full guide also comes as A4 pages. Its link, and its label. Sent with `layout=a4`. */
  a4?: { href: string; label: string };
};

const a4Classes = "inline-flex min-h-11 cursor-pointer items-center font-bold text-primary underline";

/**
 * The PDF download. Normally a plain link, so the file can be cached and the
 * button works without JavaScript. Once the visitor has a position on the map,
 * they can tick "include my position": the download is then a POST form, so
 * the position travels in the body, never in the URL. It is rounded here,
 * before it leaves the browser. See src/lib/validation/print-position.ts.
 */
export function PdfDownload({ href, fields, label, hint, includeLabel, a4 }: Props) {
  const { position, radiusKm } = useMyLocation();
  const [include, setInclude] = useState(false);
  const checkboxId = useId();
  // A district centre is no more personal than the districts already in the address,
  // so it always goes along. A device or hand-set point only when the visitor ticks the box.
  const fromDistricts = position?.source === "district";
  const sent = position && (fromDistricts || include) ? roundPrintPosition(position) : null;

  const content = (
    <>
      <Download aria-hidden="true" className="size-5" />
      {label}
    </>
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      {position && !fromDistricts ? (
        <div className="flex min-h-11 items-center gap-2">
          <input
            id={checkboxId}
            type="checkbox"
            checked={include}
            onChange={(event) => setInclude(event.target.checked)}
            className="size-6 accent-primary"
          />
          <label htmlFor={checkboxId} className="text-base">
            {includeLabel}
          </label>
        </div>
      ) : null}
      {sent ? (
        <form method="post" action="/api/guide/pdf" className="flex flex-wrap items-center gap-3">
          {Object.entries(fields).map(([name, value]) =>
            value ? <input key={name} type="hidden" name={name} value={value} /> : null,
          )}
          <input type="hidden" name={PRINT_POSITION_FIELDS.lat} value={String(sent.lat)} />
          <input type="hidden" name={PRINT_POSITION_FIELDS.lng} value={String(sent.lng)} />
          {/* The PDF leaves out the same far places as the screen; see src/lib/guide/nearby.ts. */}
          <input type="hidden" name={RADIUS_FIELD} value={radiusToField(radiusKm)} />
          <button type="submit" className={buttonClasses("primary")} title={hint}>
            {content}
          </button>
          {/* Only this button adds layout=a4 to the form it sends. */}
          {a4 ? (
            <button type="submit" name="layout" value="a4" className={a4Classes}>
              {a4.label}
            </button>
          ) : null}
        </form>
      ) : (
        <>
          <a href={href} className={buttonClasses("primary")} title={hint}>
            {content}
          </a>
          {a4 ? (
            <a href={a4.href} className={a4Classes}>
              {a4.label}
            </a>
          ) : null}
        </>
      )}
    </div>
  );
}
