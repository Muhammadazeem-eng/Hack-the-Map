import { describe, expect, it } from "vitest";
import { cleanConnectionString } from "./connection-string";

const url = "postgresql://user:secret@ep-example-pooler.eu-west-2.aws.neon.tech/neondb?sslmode=require";

describe("cleanConnectionString", () => {
  it("leaves a correct address alone", () => {
    expect(cleanConnectionString(url)).toBe(url);
    expect(cleanConnectionString(url.replace("postgresql", "postgres"))).toMatch(/^postgres:\/\//);
  });
  it("removes quotes, spaces and the variable name pasted along with it", () => {
    expect(cleanConnectionString(`"${url}"`)).toBe(url);
    expect(cleanConnectionString(`  '${url}'\n`)).toBe(url);
    expect(cleanConnectionString(`DATABASE_URL="${url}"`)).toBe(url);
  });
  it("says so when it is missing or not an address, without repeating the value", () => {
    expect(() => cleanConnectionString(undefined)).toThrow("DATABASE_URL is not set.");
    expect(() => cleanConnectionString('""')).toThrow("is not set");
    expect(() => cleanConnectionString("psql 'postgresql://user:secret@host/db'")).toThrow(/must be a full address/);
    expect(() => cleanConnectionString("my database secret")).not.toThrow(/secret/);
  });
});
