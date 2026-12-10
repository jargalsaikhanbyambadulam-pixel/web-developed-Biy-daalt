export const createCounter = (initialCount = 0) => {
  let count = Number(initialCount) || 0;

  return {
    inc: (step = 1) => {
      count += Number(step) || 1;
      return count;
    },
    dec: (step = 1) => {
      count -= Number(step) || 1;
      return count;
    },
    set: (nextVal) => {
      count = Number(nextVal) || 0;
      return count;
    },
    get: () => count
  };
};

// Оролтын Set-ийг өөрчлөхгүйгээр элементийг нэмэх/хасах шинэ Set буцаана
export const toggleInSet = (sourceSet, itemId) => {
  const next = new Set(sourceSet instanceof Set ? sourceSet : []);
  const key = String(itemId);
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  return next;
};

// Render дууссаны дараа тухайн like товч руу focus-ийг буцаана
export const restoreLikeFocus = (container, itemId, fallbackEl = null) => {
  const targetId = String(itemId ?? "");
  requestAnimationFrame(() => {
    const selector = `[data-like-id="${CSS.escape(targetId)}"]`;
    const nextBtn = container?.querySelector(selector);
    if (nextBtn && typeof nextBtn.focus === "function") {
      nextBtn.focus({ preventScroll: true });
      return;
    }
    if (fallbackEl && typeof fallbackEl.focus === "function") {
      fallbackEl.focus({ preventScroll: true });
    }
  });
};