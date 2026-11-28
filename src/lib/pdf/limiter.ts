/**
 * Lets only a few jobs run at once and makes the rest wait their turn.
 *
 * Building a PDF takes about half a second of processor time and needs no
 * sign-in, so without this a burst of requests could tie up the server. It
 * identifies nobody: it only counts how many jobs are running.
 */
export class TooBusyError extends Error {
  constructor() {
    super("Too many jobs are waiting");
    this.name = "TooBusyError";
  }
}

export function createLimiter(maxRunning: number, maxWaiting: number, maxWaitMs: number) {
  let running = 0;
  const waiting: Array<{ start: () => void; timer: ReturnType<typeof setTimeout> }> = [];

  const release = () => {
    const next = waiting.shift();
    if (next) {
      clearTimeout(next.timer);
      next.start();
    } else {
      running -= 1;
    }
  };

  return async function run<T>(job: () => Promise<T>): Promise<T> {
    if (running < maxRunning) {
      running += 1;
    } else {
      if (waiting.length >= maxWaiting) throw new TooBusyError();
      await new Promise<void>((resolve, reject) => {
        const entry = {
          start: resolve,
          timer: setTimeout(() => {
            waiting.splice(waiting.indexOf(entry), 1);
            reject(new TooBusyError());
          }, maxWaitMs),
        };
        waiting.push(entry);
      });
      // The slot was handed over by the job that just finished; running is unchanged.
    }
    try {
      return await job();
    } finally {
      release();
    }
  };
}
