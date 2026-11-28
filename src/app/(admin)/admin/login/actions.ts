"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import admin from "@/i18n/admin.es.json";
import { signIn } from "@/lib/auth";

export type SignInState = { error?: string; email?: string };

const credentials = z.object({
  email: z.email().max(200),
  password: z.string().min(1).max(200),
});

export async function signInAction(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "");
  const parsed = credentials.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) {
    return { error: admin.signIn.missing, email };
  }

  const ok = await signIn(parsed.data.email, parsed.data.password);
  if (!ok) {
    // Same message whether the email is unknown or the password is wrong.
    return { error: admin.signIn.error, email };
  }

  redirect("/admin");
}
