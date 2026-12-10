export const sleep = (ms, signal) => {
  const delay = Math.max(0, Number(ms) || 0);
  if (signal?.aborted) {
    const err = new Error("Aborted");
    err.code = "aborted";
    return Promise.reject(err);
  }

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      resolve(delay);
    }, delay);

    const onAbort = () => {
      clearTimeout(timer);
      cleanup();
      const err = new Error("Aborted");
      err.code = "aborted";
      reject(err);
    };

    const cleanup = () => {
      if (signal) {
        signal.removeEventListener("abort", onAbort);
      }
    };

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
};

export const withTimeout = async (promiseOrFn, timeoutMs, signal) => {
  const limit = Math.max(0, Number(timeoutMs) || 0);
  if (signal?.aborted) {
    const err = new Error("Aborted");
    err.code = "aborted";
    throw err;
  }

  let timerId = null;
  let onAbort = null;

  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error(`Timed out after ${limit}ms`);
      err.code = "timeout";
      reject(err);
    }, limit);
  });

  const abortPromise = signal
    ? new Promise((_, reject) => {
        if (signal.aborted) {
          const err = new Error("Aborted");
          err.code = "aborted";
          reject(err);
          return;
        }
        onAbort = () => {
          const err = new Error("Aborted");
          err.code = "aborted";
          reject(err);
        };
        signal.addEventListener("abort", onAbort, { once: true });
      })
    : null;

  try {
    const target = typeof promiseOrFn === "function" ? promiseOrFn() : promiseOrFn;
    const racers = abortPromise
      ? [Promise.resolve(target), timeoutPromise, abortPromise]
      : [Promise.resolve(target), timeoutPromise];
    return await Promise.race(racers);
  } finally {
    if (timerId !== null) clearTimeout(timerId);
    if (signal && onAbort) signal.removeEventListener("abort", onAbort);
  }
};

export const retry = async (fn, options = {}) => {
  const {
    retries = 2,
    baseDelayMs = 50,
    shouldRetry = () => true,
    signal
  } = options ?? {};

  const maxRetries = Math.max(0, Number(retries) || 0);
  let attempt = 0;

  while (true) {
    if (signal?.aborted) {
      const err = new Error("Aborted");
      err.code = "aborted";
      throw err;
    }

    try {
      return await fn(attempt);
    } catch (err) {
      const isAborted = signal?.aborted || err?.code === "aborted" || err?.name === "AbortError";
      if (isAborted) {
        const abortErr = new Error("Aborted");
        abortErr.code = "aborted";
        throw abortErr;
      }

      if (attempt >= maxRetries || !shouldRetry(err, attempt)) {
        throw err;
      }

      const waitMs = (Number(baseDelayMs) || 0) * Math.pow(2, attempt);
      attempt += 1;
      await sleep(waitMs, signal);
    }
  }
};