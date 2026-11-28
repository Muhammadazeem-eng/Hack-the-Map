import { format } from "@/lib/format";
import { formatTime } from "@/lib/guide/hours";
import type { OpenStatus } from "@/lib/guide/open-now";

type Texts = {
  statusOpen: string;
  statusLater: string;
  statusTomorrow: string;
  statusClosed: string;
  statusUnknown: string;
};

/** The words for an open status: "Abierto · hasta las 19:00", "Cerrado · mañana 8:00". */
export function statusLabel(status: OpenStatus, texts: Texts, weekdays: Record<string, string>): string {
  switch (status.state) {
    case "open":
      return format(texts.statusOpen, { time: formatTime(status.closes) });
    case "later":
      return format(texts.statusLater, { time: formatTime(status.opens) });
    case "closed":
      return status.tomorrow
        ? format(texts.statusTomorrow, { time: formatTime(status.opens) })
        : format(texts.statusClosed, { day: weekdays[String(status.weekday)].toLowerCase(), time: formatTime(status.opens) });
    default:
      return texts.statusUnknown;
  }
}
