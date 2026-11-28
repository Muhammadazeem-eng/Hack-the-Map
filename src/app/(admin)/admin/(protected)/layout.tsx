import { LogOut } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import admin from "@/i18n/admin.es.json";
import { requireStaff } from "@/lib/auth";
import { signOutAction } from "./actions";

const navLink = "inline-flex min-h-11 items-center px-2 font-bold text-primary underline";

async function Protected({ children }: { children: ReactNode }) {
  // Redirects to the sign-in page when there is no valid session.
  const session = await requireStaff();

  return (
    <>
      <header className="border-b border-border-soft bg-card">
        <div aria-hidden="true" className="h-1.5 bg-primary" />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xl font-bold">{admin.title}</p>
            <p className="text-base text-muted-foreground">{session.name}</p>
          </div>
          <nav aria-label={admin.title}>
            <ul className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/admin" className={navLink}>
                  {admin.nav.queue}
                </Link>
              </li>
              <li>
                <Link href="/admin/resources" className={navLink}>
                  {admin.nav.resources}
                </Link>
              </li>
              <li>
                {/* The public guide has its own root layout, so this needs a full page load. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a href="/es" className={navLink}>
                  {admin.nav.publicGuide}
                </a>
              </li>
              <li>
                <form action={signOutAction}>
                  <Button type="submit" variant="secondary">
                    <LogOut aria-hidden="true" className="size-5" />
                    {admin.nav.signOut}
                  </Button>
                </form>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </main>
    </>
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
