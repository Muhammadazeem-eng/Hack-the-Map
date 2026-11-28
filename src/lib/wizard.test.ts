import { describe, expect, it } from "vitest";
import { lookupMatches, stepForField, stepsFor } from "./wizard";

describe("stepsFor", () => {
  it("starts with the search for a new organisation", () => {
    expect(stepsFor(true)).toEqual(["lookup", "entity", "services", "send"]);
  });
  it("skips the search for an organisation that came with its own link", () => {
    expect(stepsFor(false)).toEqual(["entity", "services", "send"]);
  });
});

describe("stepForField", () => {
  it("sends each field to the step that shows it", () => {
    expect(stepForField("f-name")).toBe("entity");
    expect(stepForField("f-district")).toBe("entity");
    expect(stepForField("f-website")).toBe("entity");
    expect(stepForField("f-services")).toBe("services");
    expect(stepForField("f-services-0-type")).toBe("services");
    expect(stepForField("f-services-2-hours-1-closes")).toBe("services");
    expect(stepForField("submitterEmail")).toBe("send");
  });
});

describe("lookupMatches", () => {
  const entries = [
    { name: "Fundació Sostre Comú", address: "c/ Tapineries, 8" },
    { name: "Centre Obert Arrels", address: "c/ Riereta, 24" },
    { name: "Banc dels Aliments", address: "c/ Motors, 122" },
  ];
  it("waits for three letters", () => {
    expect(lookupMatches(entries, "so")).toEqual([]);
    expect(lookupMatches(entries, "  ")).toEqual([]);
  });
  it("finds by part of the name, ignoring accents and case", () => {
    expect(lookupMatches(entries, "sostre comu").map((entry) => entry.name)).toEqual(["Fundació Sostre Comú"]);
    expect(lookupMatches(entries, "FUNDACIO").length).toBe(1);
  });
  it("does not search addresses, and limits the list", () => {
    expect(lookupMatches(entries, "riereta")).toEqual([]);
    const many = Array.from({ length: 20 }, (_, i) => ({ name: `Centro ${i}`, address: "" }));
    expect(lookupMatches(many, "centro").length).toBe(6);
  });
  it("treats what is typed as text", () => {
    expect(lookupMatches(entries, ".*.*")).toEqual([]);
  });
});
