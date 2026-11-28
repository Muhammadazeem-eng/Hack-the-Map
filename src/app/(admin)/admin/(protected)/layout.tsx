import { Bell, Download, ExternalLink, FileText, Inbox, List, LogOut, MessageSquareWarning, Phone } from "lucide-react";
import Link from "next/link";
import { Suspense, type ComponentType, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import admin from "@/i18n/admin.es.json";
import { getMenuCounts } from "@/lib/admin-queries";
import { requireStaff } from "@/lib/auth";
import { signOutAction } from "./actions";

const item = "flex min-h-11 items-center gap-3 rounded-md px-3 font-bold hover:bg-surface-strong";

function Count({ value }: { value: number }) {
  if (value === 0) return null;
  return <span className="ml-auto rounded-full bg-primary px-2 text-base font-bold tabular-nums text-on-primary">{value}</span>;
}

type Entry = { href: string; label: string; icon: ComponentType<{ className?: string }>; count?: number; plain?: boolean };

async function Protected({ children }: { children: ReactNode }) {
  // Redirects to the sign-in page when there is no valid session.
  const session = await requireStaff();
  const counts = await getMenuCounts();

  const entries: Entry[] = [
    { href: "/admin/resources", label: admin.nav.resources, icon: List, count: counts.resources },
    { href: "/admin", label: admin.nav.queue, icon: Inbox, count: counts.pending },
    { href: "/admin/call", label: admin.nav.call, icon: Phone },
    { href: "/admin/reports", label: admin.nav.reports, icon: MessageSquareWarning, count: counts.reports },
    { href: "/admin/resources?filter=expired", label: admin.nav.expired, icon: Bell },
    // Files and pages outside the back office need a full page load.
    { href: "/admin/export", label: admin.nav.export, icon: Download, plain: true },
    { href: "/es/submit", label: admin.nav.form, icon: FileText, plain: true },
    { href: "/es", label: admin.nav.publicGuide, icon: ExternalLink, plain: true },
  ];

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <header className="flex flex-col gap-4 border-b-2 border-ink bg-surface p-4 lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r-2">
        <p className="self-start bg-ink px-3 py-1 font-heading text-base font-bold uppercase tracking-wide text-on-ink">{admin.nav.badge}</p>
        <nav aria-label={admin.nav.menu}>
          <ul className="flex flex-col gap-1 sm:flex-row sm:flex-wrap lg:flex-col">
            {entries.map(({ href, label, icon: Icon, count, plain }) => (
              <li key={href}>
                {plain ? (
                  <a href={href} className={item}>
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    {label}
                  </a>
                ) : (
                  <Link href={href} className={item}>
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    {label}
                    {count === undefined ? null : <Count value={count} />}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-3 lg:mt-auto">
          <p className="font-bold">
            {session.name}
            <span className="block text-base font-normal text-muted-foreground">{admin.roles[session.role]}</span>
          </p>
          <form action={signOutAction}>
            <Button type="submit" variant="secondary">
              <LogOut aria-hidden="true" className="size-5" />
              {admin.nav.signOut}
            </Button>
          </form>
        </div>
      </header>
      <main id="main" className="w-full min-w-0 max-w-6xl flex-1 px-4 py-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  // The session check reads a cookie, so it has to sit inside Suspense.
  return (
    <Suspense fallback={null}>
      <Protected>{children}</Protected>
    </Suspense>
  );
}
