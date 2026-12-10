export const clamp = (n, min, max) => {
  const num = Number(n);
  const low = Number(min);
  const high = Number(max);
  if (num < low) return low;
  if (num > high) return high;
  return num;
};

export const average = (...nums) => {
  const flat = nums.flat(Infinity).filter((v) => typeof v === "number" && Number.isFinite(v));
  if (flat.length === 0) return 0;
  const sum = flat.reduce((acc, cur) => acc + cur, 0);
  return sum / flat.length;
};

export const greet = (name = "Зочин") => {
  const clean = String(name ?? "").trim();
  return `Сайн байна уу, ${clean || "Зочин"}!`;
};

export const makeCounter = (start = 0) => {
  let count = Number(start) || 0;
  return {
    inc: () => {
      count += 1;
      return count;
    },
    dec: () => {
      count -= 1;
      return count;
    },
    reset: () => {
      count = Number(start) || 0;
      return count;
    },
    value: () => count
  };
};

export const applyN = (fn, n, x) => {
  if (typeof fn !== "function") return x;
  const times = Math.max(0, Math.floor(Number(n) || 0));
  return Array.from({ length: times }).reduce((acc) => fn(acc), x);
};

export const compose = (f, g) => (x) => {
  const gx = typeof g === "function" ? g(x) : x;
  return typeof f === "function" ? f(gx) : gx;
};