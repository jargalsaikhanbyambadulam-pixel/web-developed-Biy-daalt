// Индексийг [0, length - 1] хязгаарт эргүүлж олно
export const wrapIndex = (index, length) => {
  const len = Number(length) || 0;
  if (len <= 0) return 0;
  const i = Number(index) || 0;
  return ((i % len) + len) % len;
};

// Дарсан товчноос хамааран дараагийн tab-ийн индексийг тооцоолно
export const tabIndexFromKey = (key, currentIndex, length) => {
  const len = Number(length) || 0;
  if (len <= 0) return 0;
  const cur = wrapIndex(currentIndex, len);

  if (key === "ArrowRight" || key === "ArrowDown") {
    return wrapIndex(cur + 1, len);
  }
  if (key === "ArrowLeft" || key === "ArrowUp") {
    return wrapIndex(cur - 1, len);
  }
  if (key === "Home") {
    return 0;
  }
  if (key === "End") {
    return len - 1;
  }
  return cur;
};

// Идэвхтэй tab-аар зургийн жагсаалтыг шүүх цэвэр функц
export const filterByTab = (items, activeTab) => {
  const list = Array.isArray(items) ? items : [];
  const tab = String(activeTab ?? "all").trim().toLowerCase();
  if (!tab || tab === "all" || tab === "бүгд") {
    return [...list];
  }
  return list.filter((item) => {
    const categoryMatch = String(item?.category ?? "").toLowerCase() === tab;
    const tagsMatch =
      Array.isArray(item?.tags) && item.tags.some((t) => String(t).toLowerCase() === tab);
    return categoryMatch || tagsMatch;
  });
};

// DOM дээрх tab-уудыг keyboard + click-ээр холбох
export const initTabsDOM = ({ tabSelector = '[role="tab"]', onSelect } = {}) => {
  const tabs = Array.from(document.querySelectorAll(tabSelector));
  if (tabs.length === 0) return;

  const activateAt = (idx, shouldFocus = false) => {
    const safeIdx = wrapIndex(idx, tabs.length);
    tabs.forEach((tab, i) => {
      const selected = i === safeIdx;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    const activeTabEl = tabs[safeIdx];
    if (shouldFocus) {
      activeTabEl.focus();
    }

    const tabValue =
      activeTabEl.dataset.tab ??
      activeTabEl.dataset.category ??
      activeTabEl.textContent?.trim() ??
      "all";

    if (typeof onSelect === "function") {
      onSelect(tabValue, safeIdx, activeTabEl);
    }
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateAt(index, false));

    tab.addEventListener("keydown", (e) => {
      if (["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
        e.preventDefault();
        const nextIdx = tabIndexFromKey(e.key, index, tabs.length);
        activateAt(nextIdx, true);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activateAt(index, true);
      }
    });
  });
};