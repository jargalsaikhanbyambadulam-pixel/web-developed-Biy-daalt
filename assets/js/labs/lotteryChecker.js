import { withTimeout, retry } from "./asyncPrimitives.js";
import { checkLotteryNumberApi } from "./mockApi.js";

const classifyError = (err, signal) => {
  if (signal?.aborted || err?.code === "aborted" || err?.name === "AbortError") {
    return "aborted";
  }
  if (err?.code === "timeout" || /timeout|timed out/i.test(String(err?.message ?? ""))) {
    return "timeout";
  }
  if (err?.code === "invalid") {
    return "invalid";
  }
  return "error";
};

export const checkOne = async (code, options = {}) => {
  const {
    apiFn = checkLotteryNumberApi,
    timeoutMs = 500,
    retries = 1,
    baseDelayMs = 30,
    signal,
    apiOptions = {}
  } = options ?? {};

  const normalizedCode = String(code ?? "").trim();

  if (!/^\d{6}$/.test(normalizedCode)) {
    return {
      ok: false,
      code: normalizedCode,
      status: "invalid",
      data: null,
      error: "Сугалааны дугаар 6 оронтой тоо байх ёстой."
    };
  }

  try {
    const data = await retry(
      () =>
        withTimeout(
          () => apiFn(normalizedCode, { ...apiOptions, signal }),
          timeoutMs,
          signal
        ),
      {
        retries,
        baseDelayMs,
        signal,
        shouldRetry: (err) => {
          const kind = classifyError(err, signal);
          return kind === "timeout" || kind === "error";
        }
      }
    );

    return {
      ok: true,
      code: normalizedCode,
      status: "ok",
      data,
      error: null
    };
  } catch (err) {
    const status = classifyError(err, signal);
    return {
      ok: false,
      code: normalizedCode,
      status,
      data: null,
      error: err?.message || `Алдаа (${status})`
    };
  }
};

export const mapLimit = async (items, limit, workerFn) => {
  const list = Array.isArray(items) ? items : [];
  const concurrency = Math.max(1, Math.floor(Number(limit) || 1));
  const results = new Array(list.length);
  let nextIndex = 0;

  const runWorker = async () => {
    while (true) {
      const idx = nextIndex++;
      if (idx >= list.length) break;
      results[idx] = await workerFn(list[idx], idx);
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, list.length) }, () => runWorker());
  await Promise.all(workers);
  return results;
};

export const checkMany = async (codes, options = {}) => {
  const list = Array.isArray(codes) ? codes : [];
  const { concurrency = 3, ...oneOptions } = options ?? {};
  return mapLimit(list, concurrency, (code) => checkOne(code, oneOptions));
};