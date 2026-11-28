import admin from "@/i18n/admin.es.json";
import { requireStaff } from "@/lib/auth";
import { format } from "@/lib/i18n";

// Placeholder until Phase 1 builds the review queue (PLAN task 11).
export default async function AdminHomePage() {
  const session = await requireStaff();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">{admin.nav.queue}</h1>
      <p>{format(admin.dashboard.greeting, { name: session.name })}</p>
      <p className="text-muted-foreground">{admin.dashboard.empty}</p>
    </div>
  );
}
