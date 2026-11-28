import { describe, expect, it } from "vitest";
import { canManage, canValidate } from "./permissions";

const editor = { staffId: "e1", role: "editor" as const };
const reviewer = { staffId: "r1", role: "reviewer" as const };

describe("canManage", () => {
  it("is for reviewers only", () => {
    expect(canManage(reviewer)).toBe(true);
    expect(canManage(editor)).toBe(false);
  });
});

describe("canValidate", () => {
  it("never lets an editor publish, whoever wrote the change", () => {
    expect(canValidate(editor, { createdBy: "r1" }, 2)).toBe(false);
    expect(canValidate(editor, { createdBy: null }, 1)).toBe(false);
    expect(canValidate(editor, { createdBy: "e1" }, 1)).toBe(false);
  });
  it("lets a reviewer publish what someone else wrote, or what came from outside", () => {
    expect(canValidate(reviewer, { createdBy: "e1" }, 2)).toBe(true);
    expect(canValidate(reviewer, { createdBy: null }, 2)).toBe(true);
  });
  it("stops a reviewer publishing their own change when a second reviewer exists", () => {
    expect(canValidate(reviewer, { createdBy: "r1" }, 2)).toBe(false);
    expect(canValidate(reviewer, { createdBy: "r1" }, 5)).toBe(false);
  });
  it("does not lock out a team with a single reviewer", () => {
    expect(canValidate(reviewer, { createdBy: "r1" }, 1)).toBe(true);
  });
});
