import { describe, expect, it } from "vitest";
import { resourceInputSchema } from "@/lib/validation/resource";
import { diffInputs } from "./revision-diff";

const base = {
  name: "Centro de prueba",
  address: "c/ Riereta, 24",
  district: "ciutat-vella",
  phone: "934 000 000",
  services: [{ type: "shower", hours: [{ weekday: 1, opens: "09:00", closes: "12:00" }] }],
};

const parse = (value: unknown) => resourceInputSchema.parse(value);

describe("diffInputs", () => {
  it("reports nothing when the content is the same", () => {
    expect(diffInputs(parse(base), parse(base))).toEqual([]);
  });

  it("reports a changed field with both values", () => {
    const changes = diffInputs(parse(base), parse({ ...base, phone: "934 111 111" }));
    expect(changes).toEqual([{ path: "phone", before: "934 000 000", after: "934 111 111" }]);
  });

  it("reports added and removed fields", () => {
    const changes = diffInputs(parse(base), parse({ ...base, phone: "", email: "a@example.org" }));
    expect(changes).toContainEqual({ path: "phone", before: "934 000 000", after: "" });
    expect(changes).toContainEqual({ path: "email", before: "", after: "a@example.org" });
  });

  it("reports changed hours as one line per service", () => {
    const changes = diffInputs(
      parse(base),
      parse({ ...base, services: [{ type: "shower", hours: [{ weekday: 1, opens: "09:00", closes: "13:00" }] }] }),
    );
    expect(changes).toEqual([{ path: "services[1].hours", before: "1 09:00-12:00", after: "1 09:00-13:00" }]);
  });
});
