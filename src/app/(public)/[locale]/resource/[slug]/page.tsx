import { CalendarCheck2, Check, ChevronLeft, Globe, Mail, MapPin, Navigation, PawPrint, Phone, Printer, TrainFront, Venus, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { GuideShell } from "@/components/guide/GuideShell";
import { OpenBadge } from "@/components/guide/OpenBadge";
import { ReportProblem } from "@/components/guide/ReportProblem";
import { ServiceSection } from "@/components/guide/ServiceSection";
import { buttonClasses } from "@/components/ui/Button";
import { districtName } from "@/data/districts";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/dates";
import { filtersToQuery, numberGuide, parseFilters, printFilters, wantedTypes, type NumberedResource } from "@/lib/guide/filters";
import { googleMapsUrl } from "@/lib/guide/hours";
import { barcelonaNow, resourceStatus, sortByOpen } from "@/lib/guide/open-now";
import { getGuide, getPublicResource } from "@/lib/guide/queries";
import { REPORT_MESSAGE_MAX } from "@/lib/validation/report";
import { format, getDictionary, isLocale, localeTags, pick } from "@/lib/i18n";

type Props = PageProps<"/[locale]/resource/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const resource = await getPublicResource(slug);
  return { title: resource?.name ?? (await getDictionary(locale)).resource.pageTitle };
}

function Line({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <dt className="sr-only">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

/** A yes or no fact. The icon and the words carry it; the dashed edge only repeats "no". */
function Fact({ yes, icon, children }: { yes: boolean; icon: ReactNode; children: ReactNode }) {
  const Mark = yes ? Check : X;
  return (
    <li className={cn("flex min-h-11 items-center gap-2 rounded-md border-2 px-3 font-bold", yes ? "border-ink bg-card" : "border-dashed border-ink")}>
      {icon}
      <span className="flex-1">{children}</span>
      <Mark aria-hidden="true" className="size-5 shrink-0" />
    </li>
  );
}

const link = "font-bold underline";

async function Sheet({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);
  const { resource: text, guide, report } = dictionary;

  // Only validated, active resources exist here. Anything else is "not found".
  const resource = await getPublicResource(slug);
  if (!resource) notFound();

  const filters = { ...parseFilters(await searchParams), only: [] };
  const now = barcelonaNow();
  const types = wantedTypes(filters);
  const [found, printed] = await Promise.all([getGuide(filters, now), getGuide(printFilters(filters))]);
  // The same order and numbers as the list this sheet was opened from.
  const results = numberGuide({
    socialServices: found.socialServices,
    matches: sortByOpen(found.matches, (item) => resourceStatus(item, now, types)),
  });
  const inResults = results.some((item) => item.resource.id === resource.id);
  // Reached by a direct link with filters that leave it out: the map shows it alone.
  const items: NumberedResource[] = inResults ? results : [{ number: 1, kind: "match", resource }];

  const how = pick(resource.howToGetThere, locale);
  const notes = pick(resource.notes, locale);
  const booking = resource.services.some((service) => service.requiresAppointment);
  const women = resource.services.find((service) => service.womenSpecific !== "none");
  const womenInfo = women ? pick(women.womenInfo, locale) : "";
  const pets = resource.services.some((service) => service.petsPolicy === "allowed")
    ? "allowed"
    : resource.services.some((service) => service.petsPolicy === "at_door")
      ? "at_door"
      : resource.services.some((service) => service.petsPolicy === "not_allowed")
        ? "not_allowed"
        : "unknown";

  return (
    <GuideShell
      locale={locale}
      dictionary={dictionary}
      filters={filters}
      items={items}
      printCount={printed.socialServices.length + printed.matches.length}
      selectedId={resource.id}
    >
      <article className="flex flex-col gap-4">
        <Link href={`/${locale}/guia${filtersToQuery(filters)}`} className={`inline-flex min-h-11 items-center gap-1 self-start ${link}`}>
          <ChevronLeft aria-hidden="true" className="size-5" />
          {results.length === 1 ? guide.backToResultsOne : format(guide.backToResults, { count: results.length })}
        </Link>

        <header className="flex flex-col items-start gap-2">
          <h1 className="text-3xl font-bold leading-tight">{resource.name}</h1>
          <OpenBadge status={resourceStatus(resource, now)} dictionary={dictionary} />
        </header>

        <dl className="flex flex-col gap-2">
          <Line icon={<MapPin aria-hidden="true" className="size-5" />} label={text.address}>
            {resource.address}
            {resource.postalCode ? `, ${resource.postalCode}` : ""} · {districtName(resource.district)}
          </Line>
          {how ? (
            <Line icon={<TrainFront aria-hidden="true" className="size-5" />} label={text.howToGetThere}>
              {how}
            </Line>
          ) : null}
          {resource.phone ? (
            <Line icon={<Phone aria-hidden="true" className="size-5" />} label={text.phone}>
              <span className="tabular-nums">{resource.phone}</span>
            </Line>
          ) : null}
          {resource.email ? (
            <Line icon={<Mail aria-hidden="true" className="size-5" />} label={text.email}>
              <a href={`mailto:${resource.email}`} className={link}>
                {resource.email}
              </a>
            </Line>
          ) : null}
          {resource.website ? (
            <Line icon={<Globe aria-hidden="true" className="size-5" />} label={text.website}>
              <a href={resource.website} rel="noopener noreferrer" className={link}>
                {resource.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </a>
            </Line>
          ) : null}
        </dl>

        <div className="flex flex-wrap gap-2">
          <a href={googleMapsUrl(resource)} rel="noopener noreferrer" className={buttonClasses("primary", "flex-1")}>
            <Navigation aria-hidden="true" className="size-5" />
            {text.howToGetThere}
          </a>
          {resource.phone ? (
            <a href={`tel:${resource.phone.replace(/[^\d+]/g, "")}`} className={buttonClasses("secondary")}>
              <Phone aria-hidden="true" className="size-5" />
              {guide.call}
            </a>
          ) : null}
          {/* A plain link: the PDF is a file, not a page of the app. */}
          <a
            href={`/api/guide/pdf${filtersToQuery({ types: [], districts: [], only: [resource.slug] }, { locale })}`}
            className={buttonClasses("secondary")}
            title={guide.printOne}
          >
            <Printer aria-hidden="true" className="size-5" />
            {guide.print}
          </a>
        </div>

        <p className="flex items-start gap-2 rounded-md bg-ink px-3 py-2 font-bold text-on-ink">
          <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          {booking ? guide.directAccessBooking : guide.directAccess}
        </p>

        {notes ? <p className="whitespace-pre-line break-words rounded-md border-2 border-ink bg-surface p-3">{notes}</p> : null}

        <section aria-labelledby="services-heading" className="flex flex-col gap-3">
          <h2 id="services-heading" className="sr-only">
            {text.services}
          </h2>
          {resource.services.map((service) => (
            <ServiceSection key={service.id} service={service} today={now.weekday} locale={locale} dictionary={dictionary} />
          ))}
        </section>

        <ul className="grid gap-2 sm:grid-cols-2">
          <Fact yes={Boolean(women)} icon={<Venus aria-hidden="true" className="size-5 shrink-0" />}>
            {women ? guide.womenYes : guide.womenNo}
          </Fact>
          {/* Unknown is left out: saying "no" without knowing would turn people away. */}
          {pets === "unknown" ? null : (
            <Fact yes={pets !== "not_allowed"} icon={<PawPrint aria-hidden="true" className="size-5 shrink-0" />}>
              {pets === "allowed" ? guide.petsYes : pets === "at_door" ? guide.petsDoor : guide.petsNo}
            </Fact>
          )}
        </ul>
        {womenInfo ? <p className="whitespace-pre-line break-words">{womenInfo}</p> : null}

        {resource.lastReviewedAt ? (
          <p className="flex items-center gap-2 text-base text-muted-foreground">
            <CalendarCheck2 aria-hidden="true" className="size-5 shrink-0" />
            {format(guide.validatedOn, { date: formatDate(new Date(resource.lastReviewedAt), localeTags[locale]) })}
          </p>
        ) : null}

        <ReportProblem
          locale={locale}
          slug={resource.slug}
          resourceName={resource.name}
          maxLength={REPORT_MESSAGE_MAX}
          labels={{
            open: report.open,
            title: report.title,
            intro: report.intro,
            kinds: [
              { value: "closed", label: report.kindClosed },
              { value: "hours", label: report.kindHours },
              { value: "conditions", label: report.kindConditions },
              { value: "address", label: report.kindAddress },
              { value: "other", label: report.kindOther },
            ],
            message: report.message,
            messageHint: report.messageHint,
            anonymous: report.anonymous,
            send: report.send,
            sending: report.sending,
            close: report.close,
            thanks: report.thanks,
          }}
        />
      </article>
    </GuideShell>
  );
}

/** The information sheet of one resource, beside the map. */
export default function ResourcePage(props: Props) {
  // Which resource this is depends on the address, so the sheet streams in.
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Sheet {...props} />
    </Suspense>
  );
}
