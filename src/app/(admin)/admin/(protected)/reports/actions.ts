"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireReviewer } from "@/lib/auth";
import { resolveReport } from "@/lib/reports";

export async function resolveReportAction(formData: FormData): Promise<void> {
  const session = await requireReviewer();
  const id = z.uuid().safeParse(formData.get("reportId"));
  if (!id.success) return;
  await resolveReport(id.data, session.staffId);
  revalidatePath("/admin/reports");
}
