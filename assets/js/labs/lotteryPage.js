import { checkMany } from "./lotteryChecker.js";
import { checkLotteryNumberApi } from "./mockApi.js";

const createEl = (tag) => {
  if (typeof document !== "undefined" && typeof document.createElement === "function") {
    return document.createElement(tag);
  }
  const children = [];
  return {
    tagName: String(tag).toUpperCase(),
    className: "",
    textContent: "",
    children,
    appendChild(child) {
      children.push(child);
    }
  };
};

const setAttrSafe = (el, attr, value) => {
  if (!el) return;
  if (typeof el.setAttribute === "function") {
    el.setAttribute(attr, String(value));
  } else {
    el[attr] = String(value);
  }
};

export const setBusy = (isBusy, { submitBtn, cancelBtn, inputEl } = {}) => {
  const busy = Boolean(isBusy);
  if (submitBtn) {
    submitBtn.disabled = busy;
    setAttrSafe(submitBtn, "aria-busy", busy);
  }
  if (cancelBtn) {
    cancelBtn.disabled = !busy;
  }
  if (inputEl) {
    setAttrSafe(inputEl, "aria-disabled", busy);
  }
};

export const showResult = (container, results = [], summaryText = "") => {
  if (!container) return;
  container.replaceChildren();

  if (summaryText) {
    const summaryEl = createEl("p");
    summaryEl.className = "lot-summary";
    summaryEl.textContent = summaryText;
    container.appendChild(summaryEl);
  }

  const ul = createEl("ul");
  ul.className = "lot-list";

  for (const item of results) {
    const li = createEl("li");
    li.className = `lot-item status-${item.status}`;

    const codeSpan = createEl("strong");
    codeSpan.textContent = item.code || "(хоосон)";

    const detailSpan = createEl("span");
    if (item.ok) {
      detailSpan.textContent = item.data?.won
        ? ` — ХОЖСОН (${item.data.prize}₮)`
        : " — Хожоогүй";
    } else {
      detailSpan.textContent = ` — [${item.status}] ${item.error}`;
    }

    li.appendChild(codeSpan);
    li.appendChild(detailSpan);
    ul.appendChild(li);
  }

  container.appendChild(ul);
};

export const measureFiveCodes = async (
  codes = ["104829", "200001", "773910", "200002", "200003"],
  perDelayMs = 100
) => {
  const runMode = async (concurrency) => {
    const t0 = performance.now();
    await checkMany(codes, {
      concurrency,
      timeoutMs: 1000,
      retries: 0,
      apiFn: (c, opts) => checkLotteryNumberApi(c, { ...opts, delayMs: perDelayMs })
    });
    const elapsedMs = Number((performance.now() - t0).toFixed(1));
    const batches = Math.ceil(codes.length / concurrency);
    const theoreticalMs = batches * perDelayMs;
    return { concurrency, elapsedMs, theoreticalMs };
  };

  const sequential = await runMode(1);
  const batchThree = await runMode(3);
  const parallelAll = await runMode(codes.length);

  return { sequential, batchThree, parallelAll };
};

export const createOnSubmit = ({
  inputEl,
  resultEl,
  benchEl,
  submitBtn,
  cancelBtn,
  getController,
  setController
}) => {
  return async (event) => {
    event?.preventDefault?.();
    const rawText = inputEl?.value ?? "";
    const codes = rawText
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (codes.length === 0) {
      showResult(resultEl, [], "Шалгах сугалааны дугаар оруулна уу.");
      return;
    }

    const controller = new AbortController();
    setController?.(controller);
    setBusy(true, { submitBtn, cancelBtn, inputEl });
    showResult(resultEl, [], `${codes.length} дугаарыг шалгаж байна...`);

    try {
      const results = await checkMany(codes, {
        concurrency: 3,
        timeoutMs: 800,
        retries: 1,
        baseDelayMs: 40,
        signal: controller.signal
      });

      const okCount = results.filter((r) => r.ok).length;
      const winCount = results.filter((r) => r.ok && r.data?.won).length;
      showResult(
        resultEl,
        results,
        `Нийт: ${results.length}, амжилттай: ${okCount}, хожсон: ${winCount}`
      );

      if (benchEl) {
        const stats = await measureFiveCodes();
        benchEl.textContent =
          `5 дугаар (тус бүр ~100ms): дараалан=${stats.sequential.elapsedMs}ms (онол ~${stats.sequential.theoreticalMs}ms) | ` +
          `3-аар=${stats.batchThree.elapsedMs}ms (онол ~${stats.batchThree.theoreticalMs}ms) | ` +
          `зэрэг=${stats.parallelAll.elapsedMs}ms (онол ~${stats.parallelAll.theoreticalMs}ms)`;
      }
    } finally {
      setBusy(false, { submitBtn, cancelBtn, inputEl });
      if (getController?.() === controller) {
        setController?.(null);
      }
    }
  };
};

export const initLotteryPage = () => {
  const form = document.getElementById("lotteryForm");
  const inputEl = document.getElementById("lotteryCodesInput");
  const submitBtn = document.getElementById("lotterySubmitBtn");
  const cancelBtn = document.getElementById("lotteryCancelBtn");
  const resultEl = document.getElementById("lotteryResult");
  const benchEl = document.getElementById("lotteryBench");

  if (!form) return;

  let activeController = null;
  const getController = () => activeController;
  const setController = (c) => {
    activeController = c;
  };

  const handleSubmit = createOnSubmit({
    inputEl,
    resultEl,
    benchEl,
    submitBtn,
    cancelBtn,
    getController,
    setController
  });

  form.addEventListener("submit", handleSubmit);

  cancelBtn?.addEventListener("click", () => {
    activeController?.abort();
    setBusy(false, { submitBtn, cancelBtn, inputEl });
  });
};

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initLotteryPage);
}