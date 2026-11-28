import { ArrowRight, DoorOpen, Info, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ServiceIcon } from "@/components/guide/ServiceIcon";
import { serviceTypeSeeds } from "@/data/service-types";
import { getDictionary, isLocale, pick } from "@/lib/i18n";

// Introduction and service shortcuts. The filters, list and map are added in
// Phase 2 (PLAN tasks 14 to 18); until then the shortcuts only set the address.
export default async function GuidePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { site, guide } = await getDictionary(locale);

  const highlights = [
    { icon: DoorOpen, text: guide.noReferral },
    { icon: ShieldCheck, text: guide.validated },
    { icon: MapPin, text: guide.districtsCount },
  ];

  return (
    <>
      <section className="hero-band border-b border-border-soft">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:py-16">
          <p className="text-base font-bold uppercase tracking-wide text-primary">{site.tagline}</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight text-foreground md:text-6xl">
            {guide.heading}
          </h1>
          <p className="max-w-2xl text-xl text-foreground">{site.directAccess}</p>
          <ul className="flex flex-wrap gap-3">
            {highlights.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="inline-flex items-center gap-2 rounded-full border border-cardboard bg-card px-4 py-2 text-base font-bold"
              >
                <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="services-heading" className="mx-auto max-w-6xl px-4 py-10">
        <h2 id="services-heading" className="text-2xl font-bold md:text-3xl">
          {guide.chooseService}
        </h2>
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {serviceTypeSeeds.map((type) => (
            <li key={type.slug}>
              <Link
                href={`/${locale}?types=${type.slug}`}
                className="group flex min-h-20 items-center gap-4 rounded-2xl border border-border-soft bg-card p-4 shadow-card transition-[box-shadow,border-color] duration-150 hover:border-primary hover:shadow-card-hover"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary transition-colors duration-150 group-hover:bg-primary group-hover:text-on-primary">
                  <ServiceIcon name={type.icon} className="size-6" />
                </span>
                <span className="flex-1 text-lg font-bold">{pick(type.name, locale)}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-1 group-hover:text-primary"
                />
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-8 flex items-start gap-3 rounded-2xl border border-cardboard bg-surface p-4">
          <Info aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
          <span>{guide.comingSoon}</span>
        </p>
      </section>
    </>
  );
}
