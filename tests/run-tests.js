import { sleep, withTimeout, retry } from "../assets/js/labs/asyncPrimitives.js";
import { checkLotteryNumberApi } from "../assets/js/labs/mockApi.js";
import { checkOne, mapLimit, checkMany } from "../assets/js/labs/lotteryChecker.js";
import { setBusy, showResult, createOnSubmit } from "../assets/js/labs/lotteryPage.js";

let passed = 0;
let failed = 0;

const assert = (cond, msg) => {
  if (cond) {
    passed += 1;
  } else {
    failed += 1;
    console.error("FAIL:", msg);
  }
};

const assertRejects = async (fn, msg) => {
  try {
    await fn();
    failed += 1;
    console.error("FAIL (expected rejection):", msg);
  } catch (_) {
    passed += 1;
  }
};

const makeMockEl = (tag = "div") => {
  const children = [];
  const listeners = {};
  return {
    tagName: tag.toUpperCase(),
    value: "",
    textContent: "",
    disabled: false,
    className: "",
    children,
    setAttribute(k, v) {
      this[k] = String(v);
    },
    addEventListener(type, cb) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(cb);
    },
    replaceChildren() {
      children.length = 0;
    },
    appendChild(child) {
      children.push(child);
    }
  };
};

// 1) sleep, withTimeout, retry (12 тест)
assert(typeof sleep === "function", "1.1 sleep функц байна");
assert((await sleep(10)) === 10, "1.2 sleep хугацаа буцаана");
const ac1 = new AbortController();
ac1.abort();
await assertRejects(() => sleep(20, ac1.signal), "1.3 sleep aborted үед reject хийнэ");

assert((await withTimeout(Promise.resolve("ok"), 50)) === "ok", "1.4 withTimeout амжилттай утга буцаана");
await assertRejects(() => withTimeout(sleep(80), 15), "1.5 withTimeout хугацаа хэтэрвэл reject хийнэ");
const ac2 = new AbortController();
setTimeout(() => ac2.abort(), 5);
await assertRejects(() => withTimeout(sleep(80), 200, ac2.signal), "1.6 withTimeout abort үед reject хийнэ");

let rTry = 0;
const rOk = await retry(
  async () => {
    rTry += 1;
    if (rTry < 3) throw new Error("temp");
    return "done";
  },
  { retries: 3, baseDelayMs: 5 }
);
assert(rOk === "done" && rTry === 3, "1.7 retry амжилттай болтол дахин оролдоно");

await assertRejects(
  () =>
    retry(
      async () => {
        throw new Error("perm");
      },
      { retries: 2, baseDelayMs: 5 }
    ),
  "1.8 retry хязгаар дуусахад reject хийнэ"
);

let rStopped = 0;
await assertRejects(
  () =>
    retry(
      async () => {
        rStopped += 1;
        throw new Error("no-retry");
      },
      { retries: 3, baseDelayMs: 5, shouldRetry: () => false }
    ),
  "1.9 shouldRetry=false үед зогсоно"
);
assert(rStopped === 1, "1.10 shouldRetry=false үед 1 удаа л ажиллана");

const ac3 = new AbortController();
ac3.abort();
await assertRejects(() => retry(async () => "x", { retries: 2, signal: ac3.signal }), "1.11 retry signal aborted");
assert((await withTimeout(() => 42, 50)) === 42, "1.12 withTimeout функц хүлээн авна");

// 2) checkOne (12 тест)
const cInvalid1 = await checkOne("123");
assert(!cInvalid1.ok && cInvalid1.status === "invalid", "2.1 богино дугаар invalid");
const cInvalid2 = await checkOne("abcdef");
assert(!cInvalid2.ok && cInvalid2.status === "invalid", "2.2 үсэгтэй дугаар invalid");
const cInvalid3 = await checkOne("");
assert(!cInvalid3.ok && cInvalid3.status === "invalid", "2.3 хоосон дугаар invalid");

const cWin = await checkOne("104829", { apiOptions: { delayMs: 5 } });
assert(cWin.ok && cWin.status === "ok" && cWin.data.won === true, "2.4 хожсон дугаар ok");

const cLose = await checkOne("200001", { apiOptions: { delayMs: 5 } });
assert(cLose.ok && cLose.status === "ok" && cLose.data.won === false, "2.5 хожоогүй дугаар ok");

const cTimeout = await checkOne("200002", {
  timeoutMs: 10,
  retries: 0,
  apiFn: () => sleep(60)
});
assert(!cTimeout.ok && cTimeout.status === "timeout", "2.6 timeout ангилал");

const cErr = await checkOne("200003", {
  retries: 0,
  apiFn: () => checkLotteryNumberApi("200003", { delayMs: 1, forceMode: "error" })
});
assert(!cErr.ok && cErr.status === "error", "2.7 error ангилал");

const ac4 = new AbortController();
ac4.abort();
const cAbort = await checkOne("200004", { signal: ac4.signal });
assert(!cAbort.ok && cAbort.status === "aborted", "2.8 aborted ангилал");

let didNotThrow = true;
try {
  await checkOne("999999", {
    retries: 0,
    apiFn: async () => {
      throw new Error("boom");
    }
  });
} catch (_) {
  didNotThrow = false;
}
assert(didNotThrow, "2.9 checkOne хэзээ ч шидэхгүй");

let flakyCount = 0;
const cRecovered = await checkOne("200005", {
  timeoutMs: 100,
  retries: 2,
  baseDelayMs: 5,
  apiFn: async (code) => {
    flakyCount += 1;
    if (flakyCount === 1) throw new Error("temporary fail");
    return { code, won: false, prize: 0 };
  }
});
assert(cRecovered.ok && flakyCount === 2, "2.10 checkOne алдааг retry хийж сэргээнэ");
assert(cWin.code === "104829", "2.11 checkOne code талбарыг хадгална");
assert(cLose.error === null, "2.12 амжилттай үед error нь null байна");

// 3) mapLimit ба checkMany (16 тест)
let activeWorkers = 0;
let peakWorkers = 0;
const mlRes = await mapLimit([1, 2, 3, 4, 5], 2, async (n) => {
  activeWorkers += 1;
  peakWorkers = Math.max(peakWorkers, activeWorkers);
  await sleep(15);
  activeWorkers -= 1;
  return n * 10;
});
assert(peakWorkers <= 2, "3.1 mapLimit зэрэгцээ ажиллах хязгаарыг хэтрүүлэхгүй");
assert(JSON.stringify(mlRes) === JSON.stringify([10, 20, 30, 40, 50]), "3.2 mapLimit дарааллыг хадгална");
assert((await mapLimit([], 3, async (x) => x)).length === 0, "3.3 хоосон массив дээр хоосон буцаана");
assert((await mapLimit([2, 4], 0, async (x) => x + 1))[0] === 3, "3.4 limit < 1 үед дор хаяж 1 worker ажиллана");

const manyRes = await checkMany(["104829", "bad", "200001", "773910"], {
  concurrency: 2,
  timeoutMs: 200,
  retries: 0,
  apiOptions: { delayMs: 5 }
});
assert(manyRes.length === 4, "3.5 checkMany бүх дугаарын хариуг буцаана");
assert(manyRes[0].ok && manyRes[0].data.won === true, "3.6 checkMany 1-р дугаар хожсон");
assert(!manyRes[1].ok && manyRes[1].status === "invalid", "3.7 checkMany 2-р дугаар invalid");
assert(manyRes[2].ok && manyRes[2].data.won === false, "3.8 checkMany 3-р дугаар хожоогүй");
assert(manyRes[3].ok && manyRes[3].data.won === true, "3.9 checkMany 4-р дугаар хожсон");
assert((await checkMany([])).length === 0, "3.10 checkMany хоосон оролт дээр хоосон буцаана");

const manyMixed = await checkMany(["200001", "200002"], {
  concurrency: 2,
  retries: 0,
  apiFn: async (code) => {
    if (code === "200002") {
      const e = new Error("fail");
      e.code = "error";
      throw e;
    }
    return { code, won: false, prize: 0 };
  }
});
assert(manyMixed[0].ok && !manyMixed[1].ok && manyMixed[1].status === "error", "3.11 зарим хүсэлт алдсан ч бусад нь амжилттай");

const p1 = mapLimit([1, 2, 3], 3, async (x) => x);
const p2 = mapLimit([4, 5, 6], 3, async (x) => x);
const [rA, rB] = await Promise.all([p1, p2]);
assert(rA[0] === 1 && rB[0] === 4, "3.12 зэрэг дуудагдсан mapLimit-үүд тусдаа ажиллана");
assert(typeof checkMany === "function", "3.13 checkMany экспортлогдсон");
assert(manyRes.every((r) => "status" in r && "ok" in r), "3.14 бүх элемент стандарт бүтэцтэй");
assert(manyRes[0].code === "104829", "3.15 дугаарын утга зөв хадгалагдсан");
assert(manyRes[2].code === "200001", "3.16 гурав дахь дугаарын утга зөв");

// 4) хуудас (5 тест)
const subBtn = makeMockEl("button");
const canBtn = makeMockEl("button");
const inpEl = makeMockEl("input");
setBusy(true, { submitBtn: subBtn, cancelBtn: canBtn, inputEl: inpEl });
assert(subBtn.disabled === true && canBtn.disabled === false, "4.1 setBusy(true) төлөв");
setBusy(false, { submitBtn: subBtn, cancelBtn: canBtn, inputEl: inpEl });
assert(subBtn.disabled === false && canBtn.disabled === true, "4.2 setBusy(false) төлөв");

const resBox = makeMockEl("section");
const xssPayload = `<img src=x onerror="window.__xss=1">104829`;
showResult(resBox, [{ ok: true, code: xssPayload, status: "ok", data: { won: true, prize: 500000 } }], "Шалгав");
const listEl = resBox.children[1];
const firstLi = listEl.children[0];
assert(firstLi.children[0].textContent === xssPayload && !("innerHTML" in firstLi.children[0]), "4.3 хэрэглэгчийн дугаарыг textContent-оор аюулгүй гаргана");

let ctrlRef = null;
const onSub = createOnSubmit({
  inputEl: { value: "104829 200001" },
  resultEl: resBox,
  submitBtn: subBtn,
  cancelBtn: canBtn,
  getController: () => ctrlRef,
  setController: (c) => {
    ctrlRef = c;
  }
});
await onSub({ preventDefault() {} });
assert(resBox.children.length === 2 && resBox.children[1].children.length === 2, "4.4 onSubmit үр дүнг харуулна");

const emptyBox = makeMockEl("section");
const onSubEmpty = createOnSubmit({
  inputEl: { value: "   " },
  resultEl: emptyBox,
  submitBtn: subBtn,
  cancelBtn: canBtn
});
await onSubEmpty({ preventDefault() {} });
assert(emptyBox.children[0].textContent.includes("оруулна уу"), "4.5 хоосон оролтод сануулга өгнө");

console.log(`Нийт шалгасан тест: ${passed + failed} | Амжилттай: ${passed} | Амжилтгүй: ${failed}`);