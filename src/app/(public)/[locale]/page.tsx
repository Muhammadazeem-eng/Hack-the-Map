import { ArrowRight, Building2, HeartHandshake, Landmark, Map as MapIcon, Navigation, Phone, Printer } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NeedPicker } from "@/components/guide/NeedPicker";
import { buttonClasses } from "@/components/ui/Button";
import { districts } from "@/data/districts";
import { needs } from "@/data/needs";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/dates";
import { googleMapsUrl, hoursSummary } from "@/lib/guide/hours";
import { getGuideOverview } from "@/lib/guide/queries";
import { format, getDictionary, isLocale, localeTags, pick } from "@/lib/i18n";
import { qrShape } from "@/lib/qr";
import { siteUrl } from "@/lib/site-url";

/** Where people who want to help someone living on the street are sent: Arrels' own page. */
const HOW_TO_HELP_URL = "https://www.arrelsfundacio.org/es/colaborar/localizador/";

const cardLink = "inline-flex min-h-11 items-center gap-2 font-bold underline";

/** The front door of the guide: say what you need, or go straight to the map. */
export default async function LandingPage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);
  const { site, landing, guide, weekdaysShort } = dictionary;
  const overview = await getGuideOverview();

  // On a large screen, a code to carry the guide over to a phone. Built here, from our own address only.
  const origin = siteUrl();
  const qr = origin ? qrShape(`${origin}/${locale}`) : null;
  const QUIET = 4;

  const stats = [
    { value: overview.resourceCount, label: landing.statResources },
    { value: overview.serviceCount, label: landing.statServices },
    { value: 0, label: landing.statReferrals, accent: true },
  ];

  const professional = [
    { icon: Printer, title: landing.pro1Title, text: landing.pro1Text, link: landing.pro1Link, href: `/${locale}/guia`, outside: false },
    { icon: Building2, title: landing.pro2Title, text: landing.pro2Text, link: landing.pro2Link, href: `/${locale}/submit`, outside: false },
    { icon: HeartHandshake, title: landing.pro3Title, text: landing.pro3Text, link: landing.pro3Link, href: HOW_TO_HELP_URL, outside: true },
  ];

  return (
    <>
      <section className="hero-band border-b-2 border-ink">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 lg:grid-cols-2 lg:py-16">
          <div className="flex flex-col items-start gap-6">
            <p className="-rotate-1 bg-ink px-3 py-1 font-heading text-lg font-bold text-on-ink">{site.slogan}</p>
            <h1 className="text-5xl font-bold leading-none md:text-6xl">
              {landing.titleStart}
              <br />
              {landing.titleCity.split(" ").slice(0, -1).join(" ")}{" "}
              <span className="text-primary">{landing.titleCity.split(" ").at(-1)}</span>
            </h1>
            <p className="max-w-xl text-xl">{landing.intro}</p>
            <dl className="flex flex-wrap gap-x-6 gap-y-4">
              {stats.map((stat, index) => (
                <div key={stat.label} className={cn("flex flex-col-reverse", index > 0 && "border-l-2 border-ink pl-6")}>
                  <dt className="text-base">{stat.label}</dt>
                  <dd className={cn("font-heading text-4xl font-bold tabular-nums", stat.accent && "text-primary")}>{stat.value}</dd>
                </div>
              ))}
            </dl>
            {overview.lastReviewedAt ? (
              <p className="flex items-center gap-2 text-base">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-success" />
                {format(landing.validated, { date: formatDate(new Date(overview.lastReviewedAt), localeTags[locale]) })}
              </p>
            ) : null}
            {qr ? (
              <div className="hidden items-center gap-4 rounded-xl border-2 border-ink bg-card p-3 lg:flex">
                <svg
                  role="img"
                  aria-label={landing.qrAlt}
                  viewBox={`${-QUIET} ${-QUIET} ${qr.size + QUIET * 2} ${qr.size + QUIET * 2}`}
                  className="size-28 shrink-0 bg-card fill-ink"
                  shapeRendering="crispEdges"
                >
                  <path d={qr.path} />
                </svg>
                <div>
                  <p className="font-heading text-xl font-bold">{landing.qrTitle}</p>
                  <p className="text-muted-foreground">{landing.qrText}</p>
                </div>
              </div>
            ) : null}
          </div>

          <NeedPicker
            locale={locale}
            index={overview.index}
            needs={needs.map((need) => ({ slug: need.slug, name: pick(need.name, locale), icon: need.icon }))}
            districts={districts.map(({ slug, name }) => ({ slug, name }))}
            labels={{
              title: landing.pickerTitle,
              hint: landing.pickerHint,
              condition: landing.condition,
              zone: landing.zone,
              anyZone: landing.anyZone,
              see: landing.see,
              seeOne: landing.seeOne,
              forWomen: guide.forWomen,
              withPet: guide.withPet,
              openNow: guide.openNow,
            }}
          />
        </div>
      </section>

      <section aria-labelledby="map-teaser" className="map-pattern border-b-2 border-ink">
        <div className="mx-auto max-w-7xl px-4 py-12 md:py-16">
          <div className="max-w-md rounded-xl border-2 border-ink bg-card p-5 shadow-card md:p-6">
            <h2 id="map-teaser" className="text-2xl font-bold">
              {landing.mapTitle}
            </h2>
            <p className="mt-2 text-muted-foreground">{landing.mapText}</p>
            <Link href={`/${locale}/guia?view=map`} className={cn(cardLink, "mt-2")}>
              <MapIcon aria-hidden="true" className="size-5" />
              {landing.mapLink}
              <ArrowRight aria-hidden="true" className="size-5" />
            </Link>
          </div>
        </div>
      </section>

      {overview.socialServices.length ? (
        <section aria-labelledby="always-heading">
          <h2 id="always-heading" className="sr-only">
            {guide.socialServices}
          </h2>
          <ul>
            {overview.socialServices.map((resource, index) => {
              // The first band is filled; the wording, not the colour, says what it is.
              const filled = index === 0;
              const hours = resource.services.map((service) => hoursSummary(service.hours, weekdaysShort)).find(Boolean);
              return (
                <li key={resource.id} className={cn("border-b-2", filled ? "border-ink bg-primary text-on-primary" : "border-primary bg-card")}>
                  <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4">
                    <span
                      className={cn(
                        "flex size-12 shrink-0 items-center justify-center rounded-md border-2",
                        filled ? "border-on-primary" : "border-primary text-primary",
                      )}
                    >
                      <Landmark aria-hidden="true" className="size-6" />
                    </span>
                    <div className="min-w-0 flex-1 basis-64">
                      <p className={cn("text-base font-bold uppercase tracking-wide", !filled && "text-primary")}>{landing.always}</p>
                      <Link href={`/${locale}/resource/${resource.slug}`} className="font-heading text-xl font-bold underline-offset-4 hover:underline">
                        {resource.name}
                      </Link>
                    </div>
                    <p className="min-w-0 basis-64 text-base">
                      {resource.address} · {districts.find((district) => district.slug === resource.district)?.name}
                      {hours ? (
                        <>
                          <br />
                          <span className="tabular-nums">{hours}</span>
                        </>
                      ) : null}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {resource.phone ? (
                        <a
                          href={`tel:${resource.phone.replace(/[^\d+]/g, "")}`}
                          className={buttonClasses("secondary", "tabular-nums")}
                        >
                          <Phone aria-hidden="true" className="size-5" />
                          {resource.phone}
                        </a>
                      ) : null}
                      <a href={googleMapsUrl(resource)} rel="noopener noreferrer" className={buttonClasses("secondary")}>
                        <Navigation aria-hidden="true" className="size-5" />
                        {landing.howToGet}
                        <span className="sr-only">: {resource.name}</span>
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="pro-heading" className="mx-auto max-w-7xl px-4 py-12">
        <h2 id="pro-heading" className="text-3xl font-bold">
          {landing.proTitle}
        </h2>
        <ul className="mt-6 grid gap-5 md:grid-cols-3">
          {professional.map(({ icon: Icon, title, text, link, href, outside }) => (
            <li key={title} className="flex flex-col gap-2 rounded-xl border-2 border-ink bg-card p-5">
              <span className="flex size-11 items-center justify-center rounded-md bg-surface">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="flex-1 text-muted-foreground">{text}</p>
              {outside ? (
                <a href={href} rel="noopener noreferrer" className={cardLink}>
                  {link}
                  <ArrowRight aria-hidden="true" className="size-5" />
                </a>
              ) : (
                <Link href={href} className={cardLink}>
                  {link}
                  <ArrowRight aria-hidden="true" className="size-5" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
