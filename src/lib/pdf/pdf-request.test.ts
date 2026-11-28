import { describe, expect, it } from "vitest";
import { parsePrintPosition } from "@/lib/validation/print-position";
import { formFields, pdfSelection } from "./pdf-request";

function form(entries: [string, string][]): FormData {
  const data = new FormData();
  for (const [key, value] of entries) data.append(key, value);
  return data;
}

describe("formFields", () => {
  it("turns the download form into the same fields as the GET query", () => {
    const fields = formFields(form([["locale", "ca"], ["types", "shower,food"], ["districts", "ciutat-vella"], ["lat", "41.385"], ["lng", "2.17"]]));
    expect(fields).toMatchObject({ locale: "ca", types: "shower,food", districts: "ciutat-vella", lat: "41.385", lng: "2.17" });
  });

  it("keeps a repeated field as a list", () => {
    expect(formFields(form([["types", "shower"], ["types", "food"]]))).toMatchObject({ types: ["shower", "food"] });
  });

  it("ignores uploaded files", () => {
    const data = form([["locale", "es"]]);
    data.append("lat", new Blob(["41.38"]), "lat.txt");
    expect(formFields(data)).toMatchObject({ locale: "es" });
  });
});

describe("pdfSelection", () => {
  it("reads language and filters, sorted, so equal selections share a cache entry", () => {
    expect(pdfSelection({ locale: "en", types: "shower,food", districts: "sant-marti,ciutat-vella" })).toMatchObject({
      locale: "en",
      filters: { types: ["food", "shower"], districts: ["ciutat-vella", "sant-marti"] },
    });
  });

  it("falls back to Spanish and no filters for unknown values", () => {
    expect(pdfSelection({ locale: "xx", types: "nonsense" })).toMatchObject({ locale: "es", filters: { types: [], districts: [] } });
  });

  it("gives no position when the form has none, so the PDF is the usual one", () => {
    expect(parsePrintPosition(formFields(form([["locale", "es"], ["types", "shower"]])))).toBeNull();
    expect(parsePrintPosition(formFields(form([["lat", "41.385"], ["lng", "2.170"]])))).toMatchObject({ lat: 41.385, lng: 2.17 });
  });
});
