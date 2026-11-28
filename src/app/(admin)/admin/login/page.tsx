import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import admin from "@/i18n/admin.es.json";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: admin.signIn.heading };

export default function LoginPage() {
  return (
    <main className="hero-band flex flex-1 items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-md flex-col gap-3">
        {/* A link, not "history back": people often open this page directly. The back office is in Spanish. */}
        <Link href="/es" className="inline-flex min-h-11 items-center gap-2 self-start font-bold text-primary underline">
          <ArrowLeft aria-hidden="true" className="size-5" />
          {admin.signIn.backToGuide}
        </Link>
        <div className="flex flex-col gap-6 rounded-2xl border border-border-soft bg-card p-6 shadow-card md:p-8">
          <div className="flex flex-col gap-1">
            <p className="text-base font-bold uppercase tracking-wide text-primary">Arrels Fundació</p>
            <h1 className="text-3xl font-bold">{admin.signIn.heading}</h1>
            <p className="text-muted-foreground">{admin.title}</p>
          </div>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
