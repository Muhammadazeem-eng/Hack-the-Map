import { describe, expect, it } from "vitest";
import { createLimiter, TooBusyError } from "./limiter";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("createLimiter", () => {
  it("never runs more jobs at once than allowed, and finishes them all", async () => {
    const run = createLimiter(2, 10, 1000);
    let running = 0;
    let peak = 0;
    const results = await Promise.all(
      [1, 2, 3, 4, 5, 6].map((n) =>
        run(async () => {
          running += 1;
          peak = Math.max(peak, running);
          await wait(15);
          running -= 1;
          return n;
        }),
      ),
    );
    expect(peak).toBe(2);
    expect(results).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("refuses at once when too many are already waiting", async () => {
    const run = createLimiter(1, 1, 1000);
    const first = run(() => wait(30));
    const second = run(() => wait(1));
    await expect(run(() => wait(1))).rejects.toBeInstanceOf(TooBusyError);
    await Promise.all([first, second]);
  });

  it("gives up on a job that waits too long, and keeps working afterwards", async () => {
    const run = createLimiter(1, 5, 10);
    const slow = run(() => wait(60));
    await expect(run(() => wait(1))).rejects.toBeInstanceOf(TooBusyError);
    await slow;
    await expect(run(async () => "ok")).resolves.toBe("ok");
  });

  it("frees the slot when a job fails", async () => {
    const run = createLimiter(1, 5, 1000);
    await expect(run(async () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    await expect(run(async () => "ok")).resolves.toBe("ok");
  });
});
