import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it("leaves plain values alone", () => {
    expect(csvCell("Centre Obert")).toBe("Centre Obert");
    expect(csvCell(12)).toBe("12");
    expect(csvCell(true)).toBe("true");
    expect(csvCell(null)).toBe("");
  });
  it("quotes commas, semicolons, quotes and line breaks", () => {
    expect(csvCell("c/ Riereta, 24")).toBe('"c/ Riereta, 24"');
    expect(csvCell('El "Raval"')).toBe('"El ""Raval"""');
    expect(csvCell("uno\ndos")).toBe('"uno\ndos"');
    expect(csvCell("a;b")).toBe('"a;b"');
  });
  it("never lets typed text run as a spreadsheet formula", () => {
    expect(csvCell("=HYPERLINK(\"http://evil\")")).toBe('"\'=HYPERLINK(""http://evil"")"');
    expect(csvCell("+34 934 412 990")).toBe("'+34 934 412 990");
    expect(csvCell("-1+1")).toBe("'-1+1");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });
  it("keeps real numbers as numbers", () => {
    expect(csvCell(-3)).toBe("-3");
  });
});

describe("toCsv", () => {
  it("starts with a byte-order mark and uses CRLF", () => {
    expect(toCsv(["a", "b"], [["1", "x,y"]])).toBe('\uFEFFa,b\r\n1,"x,y"\r\n');
  });
});
