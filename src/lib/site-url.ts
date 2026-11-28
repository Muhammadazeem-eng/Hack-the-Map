/**
 * The public address of the site, without a trailing slash, or null when it is
 * not known. SITE_URL wins; on Vercel the production address is used otherwise.
 */
export function siteUrl(env: Record<string, string | undefined> = process.env): string | null {
  const explicit = env.SITE_URL?.trim().replace(/\/+$/, "");
  if (explicit && /^https?:\/\/[^\s]+$/.test(explicit)) return explicit;
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim().replace(/\/+$/, "");
  if (vercel && /^[a-z0-9.-]+$/i.test(vercel)) return `https://${vercel}`;
  return null;
}
