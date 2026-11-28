import type { ResourceInput } from "@/lib/validation/resource";

export type FieldChange = { path: string; before: string; after: string };

function flatten(value: unknown, prefix: string, out: Map<string, string>): void {
  if (value === undefined || value === null || value === "") return;
  if (Array.isArray(value)) {
    value.forEach((item, index) => flatten(item, `${prefix}[${index + 1}]`, out));
    return;
  }
  if (typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, prefix ? `${prefix}.${key}` : key, out);
    }
    return;
  }
  out.set(prefix, String(value));
}

function flattenInput(input: ResourceInput): Map<string, string> {
  const out = new Map<string, string>();
  const { services, ...rest } = input;
  flatten(rest, "", out);
  services.forEach((service, index) => {
    const { hours, ...serviceRest } = service;
    const prefix = `services[${index + 1}]`;
    flatten(serviceRest, prefix, out);
    // Hours are compared as one readable line, not row by row.
    const line = hours.map((h) => `${h.weekday} ${h.opens}-${h.closes}`).join(", ");
    if (line) out.set(`${prefix}.hours`, line);
  });
  return out;
}

/**
 * Lists what a proposed revision changes compared with the published version.
 * Used on the review screen so staff can see exactly what they are validating.
 */
export function diffInputs(published: ResourceInput, proposed: ResourceInput): FieldChange[] {
  const before = flattenInput(published);
  const after = flattenInput(proposed);
  const paths = [...new Set([...before.keys(), ...after.keys()])];
  return paths
    .filter((path) => (before.get(path) ?? "") !== (after.get(path) ?? ""))
    .map((path) => ({ path, before: before.get(path) ?? "", after: after.get(path) ?? "" }));
}
