import { describe, expect, it } from "vitest";
import { REPORT_MESSAGE_MAX, reportInputSchema } from "./report";

const parse = (value: unknown) => reportInputSchema.safeParse(value);

describe("reportInputSchema", () => {
  it("accepts a kind with or without a message", () => {
    expect(parse({ slug: "centre-obert", kind: "hours", message: "  Hoy cerraban a las 12  " })).toMatchObject({
      success: true,
      data: { kind: "hours", message: "Hoy cerraban a las 12" },
    });
    expect(parse({ slug: "centre-obert", kind: "closed", message: "" }).success).toBe(true);
  });

  it("refuses an unknown kind", () => {
    expect(parse({ slug: "centre-obert", kind: "resolved", message: "" }).success).toBe(false);
    expect(parse({ slug: "centre-obert", message: "" }).success).toBe(false);
  });

  it("refuses a slug that is not a slug", () => {
    for (const slug of ["", "../admin", "a b", "A", "x".repeat(91), "' or 1=1 --"]) {
      expect(parse({ slug, kind: "other", message: "" }).success).toBe(false);
    }
  });

  it("limits the length of the message", () => {
    expect(parse({ slug: "a", kind: "other", message: "x".repeat(REPORT_MESSAGE_MAX) }).success).toBe(true);
    expect(parse({ slug: "a", kind: "other", message: "x".repeat(REPORT_MESSAGE_MAX + 1) }).success).toBe(false);
  });

  it("keeps markup as plain text and drops control characters", () => {
    const result = parse({ slug: "a", kind: "other", message: "<script>alert(1)</script>\u0000\u0007 ok" });
    expect(result.success && result.data.message).toBe("<script>alert(1)</script> ok");
  });

  it("ignores extra fields such as a status or a resource id", () => {
    const result = parse({ slug: "a", kind: "other", message: "", resolvedAt: "2020-01-01", resourceId: "x", status: "resolved" });
    expect(result.success && Object.keys(result.data).sort()).toEqual(["kind", "message", "slug"]);
  });
});
