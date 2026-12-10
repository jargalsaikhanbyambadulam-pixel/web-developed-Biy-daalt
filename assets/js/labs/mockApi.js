import { sleep } from "./asyncPrimitives.js";

const WINNING_NUMBERS = new Set(["104829", "773910", "550128", "882014", "319405"]);

export const checkLotteryNumberApi = async (rawCode, options = {}) => {
  const { delayMs = 120, forceMode = null, signal } = options ?? {};
  const code = String(rawCode ?? "").trim();

  if (signal?.aborted || forceMode === "aborted") {
    const err = new Error("Хүсэлт цуцлагдлаа");
    err.code = "aborted";
    throw err;
  }

  await sleep(delayMs, signal);

  if (signal?.aborted || forceMode === "aborted") {
    const err = new Error("Хүсэлт цуцлагдлаа");
    err.code = "aborted";
    throw err;
  }

  if (forceMode === "timeout") {
    const err = new Error("Серверийн хариу удааширлаа");
    err.code = "timeout";
    throw err;
  }

  if (forceMode === "error") {
    const err = new Error("Жишиг серверийн дотоод алдаа");
    err.code = "error";
    throw err;
  }

  if (!/^\d{6}$/.test(code) || forceMode === "invalid") {
    const err = new Error("Сугалааны дугаар 6 оронтой тоо байх ёстой");
    err.code = "invalid";
    throw err;
  }

  const isWinner = WINNING_NUMBERS.has(code);
  return {
    code,
    won: isWinner,
    prize: isWinner ? 500000 : 0,
    checkedAt: new Date().toISOString()
  };
};