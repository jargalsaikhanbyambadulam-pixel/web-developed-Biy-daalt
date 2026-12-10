// Аюултай HTML тэмдэгтүүдийг escape хийж XSS нүхийг хаана
export const escapeHtml = (value) => {
  const str = String(value ?? "");
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
    "`": "&#96;"
  };
  return str.replace(/[&<>"'`]/g, (ch) => map[ch]);
};

// Оролтыг түр хүлээлгэж сүүлийн утгаар нь дуудах debounce функц
export const debounce = (fn, delay = 250) => {
  let timerId = null;
  const wait = Math.max(0, Number(delay) || 0);

  const debounced = (...args) => {
    if (timerId !== null) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(() => {
      timerId = null;
      fn(...args);
    }, wait);
  };

  debounced.cancel = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  return debounced;
};

// Аюулгүй хайлт & echo дэлгэц (innerHTML биш textContent ашиглана)
export const initSafeSearchEcho = ({
  inputId = "safeSearchInput",
  outputId = "safeSearchEcho",
  onSearch,
  delay = 200
} = {}) => {
  const inputEl = document.getElementById(inputId);
  const outputEl = document.getElementById(outputId);
  if (!inputEl) return;

  const runSearch = debounce((rawQuery) => {
    const cleanQuery = String(rawQuery ?? "").trim();
    if (outputEl) {
      // XSS хамгаалалт: escapeHtml + textContent
      outputEl.textContent = cleanQuery
        ? `Хайлтын утга: ${escapeHtml(cleanQuery)}`
        : "Бүх зураг харагдаж байна.";
    }
    if (typeof onSearch === "function") {
      onSearch(cleanQuery);
    }
  }, delay);

  inputEl.addEventListener("input", (e) => {
    runSearch(e.target.value);
  });

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      inputEl.value = "";
      runSearch.cancel();
      if (outputEl) {
        outputEl.textContent = "Бүх зураг харагдаж байна.";
      }
      if (typeof onSearch === "function") {
        onSearch("");
      }
    }
  });
};