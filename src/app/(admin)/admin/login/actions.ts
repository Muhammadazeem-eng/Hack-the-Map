"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import admin from "@/i18n/admin.es.json";
import { signIn } from "@/lib/auth";
import { clientAddress, limits, withinLimit } from "@/lib/rate-limit";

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

  // Slow down password guessing, both from one address and against one account.
  const address = clientAddress(await headers());
  const allowed =
    (await withinLimit("signin-address", address, limits.signIn)) &&
    (await withinLimit("signin-account", parsed.data.email, limits.signIn));
  if (!allowed) return { error: admin.signIn.tooMany, email };

  const ok = await signIn(parsed.data.email, parsed.data.password);
  if (!ok) {
    // Same message whether the email is unknown or the password is wrong.
    return { error: admin.signIn.error, email };
  }

  redirect("/admin");
}
