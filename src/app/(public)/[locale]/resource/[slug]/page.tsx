import { ArrowLeft, CalendarCheck2, Globe, Mail, MapPin, Navigation, Phone, TrainFront } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { GuideMapLoader } from "@/components/guide/GuideMapLoader";
import { ServiceSection } from "@/components/guide/ServiceSection";
import { buttonClasses } from "@/components/ui/Button";
import { districtName } from "@/data/districts";
import { formatDate } from "@/lib/dates";
import { filtersToQuery, parseFilters } from "@/lib/guide/filters";
import { googleMapsUrl } from "@/lib/guide/hours";
import { getPublicResource } from "@/lib/guide/queries";
import { format, getDictionary, isLocale, localeTags, pick } from "@/lib/i18n";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function Line({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 shrink-0 text-primary">{icon}</span>
      <div className="min-w-0">
        <dt className="font-bold">{label}</dt>
        <dd className="break-words">{children}</dd>
      </div>
    </div>
  );
}

const link = "font-bold text-primary underline";

async function Sheet({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);
  const { resource: text, guide } = dictionary;

  // Only validated, active resources exist here. Anything else is "not found".
  const resource = await getPublicResource(slug);
  if (!resource) notFound();

  const back = `/${locale}${filtersToQuery(parseFilters(await searchParams))}#results`;
  const how = pick(resource.howToGetThere, locale);
  const notes = pick(resource.notes, locale);
  const hasPosition = resource.lat !== null && resource.lng !== null;

  return (
    <article className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <Link href={back} className={`inline-flex min-h-11 items-center gap-2 ${link}`}>
        <ArrowLeft aria-hidden="true" className="size-5" />
        {text.backToGuide}
      </Link>

      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold leading-tight md:text-5xl">{resource.name}</h1>
        {resource.lastReviewedAt ? (
          <p className="flex items-center gap-2 text-base text-muted-foreground">
            <CalendarCheck2 aria-hidden="true" className="size-5 shrink-0" />
            {format(text.lastReviewed, { date: formatDate(new Date(resource.lastReviewedAt), localeTags[locale]) })}
          </p>
        ) : null}
      </header>

      <section className="grid gap-6 rounded-2xl border border-border-soft bg-card p-4 shadow-card md:grid-cols-2 md:p-6">
        <dl className="flex flex-col gap-4">
          <Line icon={<MapPin aria-hidden="true" className="size-6" />} label={text.address}>
            {resource.address}
            {resource.postalCode ? `, ${resource.postalCode}` : ""}
            <br />
            {text.district}: {districtName(resource.district)}
          </Line>
          {how ? (
            <Line icon={<TrainFront aria-hidden="true" className="size-6" />} label={text.howToGetThere}>
              {how}
            </Line>
          ) : null}
          {resource.phone ? (
            <Line icon={<Phone aria-hidden="true" className="size-6" />} label={text.phone}>
              <a href={`tel:${resource.phone.replace(/[^\d+]/g, "")}`} className={`${link} tabular-nums`}>
                {resource.phone}
              </a>
            </Line>
          ) : null}
          {resource.email ? (
            <Line icon={<Mail aria-hidden="true" className="size-6" />} label={text.email}>
              <a href={`mailto:${resource.email}`} className={link}>
                {resource.email}
              </a>
            </Line>
          ) : null}
          {resource.website ? (
            <Line icon={<Globe aria-hidden="true" className="size-6" />} label={text.website}>
              <a href={resource.website} rel="noopener noreferrer" className={link}>
                {resource.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </a>
            </Line>
          ) : null}
          <div>
            <a href={googleMapsUrl(resource)} rel="noopener noreferrer" className={buttonClasses("primary")}>
              <Navigation aria-hidden="true" className="size-5" />
              {text.openInMaps}
            </a>
          </div>
        </dl>
        {hasPosition ? (
          <GuideMapLoader
            className="h-72 md:h-full md:min-h-72"
            label={guide.mapHeading}
            detailsLabel={text.openInMaps}
            points={[
              {
                id: resource.id,
                number: 1,
                kind: "match",
                name: resource.name,
                address: resource.address,
                lat: resource.lat as number,
                lng: resource.lng as number,
                href: googleMapsUrl(resource),
                services: [...new Set(resource.services.map((service) => pick(service.type.name, locale)))],
              },
            ]}
          />
        ) : null}
      </section>

      {notes ? (
        <section className="rounded-2xl border border-cardboard bg-surface p-4">
          <h2 className="text-xl font-bold">{text.notes}</h2>
          <p className="whitespace-pre-line">{notes}</p>
        </section>
      ) : null}

      <section aria-labelledby="services-heading" className="flex flex-col gap-4">
        <h2 id="services-heading" className="text-2xl font-bold md:text-3xl">
          {text.services}
        </h2>
        {resource.services.map((service) => (
          <ServiceSection key={service.id} service={service} locale={locale} dictionary={dictionary} />
        ))}
      </section>
    </article>
  );
}

/** The information sheet of one resource. */
export default function ResourcePage(props: Props) {
  // Which resource this is depends on the address, so the sheet streams in.
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-4xl px-4 py-8" />}>
      <Sheet {...props} />
    </Suspense>
  );
}
