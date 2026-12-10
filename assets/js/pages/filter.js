/* =====================================================================
   Билэг ус — pages/filter.js  (filter.html)
   3 давхар шүүлтүүрийн солих хугацаа, мэдэгдэл, localStorage-д хадгална.
   ===================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const userEmail =
    params.get("user") ||
    sessionStorage.getItem("biligUserEmail") ||
    localStorage.getItem("biligLastUser") ||
    "Зочин хэрэглэгч";

  localStorage.setItem("biligLastUser", userEmail);

  const FILTER_STEPS = [
    { id: "f1", step: "1-Р ШҮҮЛТҮҮР", name: "Тунадас шүүгч (Sediment)", months: 1 },
    { id: "f2", step: "2-Р ШҮҮЛТҮҮР", name: "Идэвхжүүлсэн нүүрс (Pre-Carbon)", months: 3 },
    { id: "f3", step: "3-Р ШҮҮЛТҮҮР", name: "RO / Эрдэсжүүлэгч (Post-Carbon)", months: 6 }
  ];

  const baseDateInput = document.getElementById("filterBaseDate");
  const filterCardsGrid = document.getElementById("filterCardsGrid");
  const filterStatusLog = document.getElementById("filterStatusLog");
  const loggedUserTitle = document.getElementById("loggedUserTitle");
  const loggedUserSummary = document.getElementById("loggedUserSummary");
  const userAlertBanner = document.getElementById("userAlertBanner");
  const logoutBtn = document.getElementById("logoutBtn");
  const renewAllBtn = document.getElementById("renewAllBtn");

  const toInputDate = (d) => d.toISOString().slice(0, 10);
  const addMonths = (dateStr, months) => {
    const d = new Date(dateStr + "T00:00:00");
    d.setMonth(d.getMonth() + months);
    return d;
  };

  const storageKey = `biligFilterState_${userEmail}`;
  const defaultPastDate = new Date();
  defaultPastDate.setDate(defaultPastDate.getDate() - 40);
  const fallbackDateStr = toInputDate(defaultPastDate);

  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || "null");
  } catch (_) {
    saved = null;
  }

  const state = {
    baseDate: saved?.baseDate || fallbackDateStr,
    lastChanged: saved?.lastChanged || {
      f1: fallbackDateStr,
      f2: fallbackDateStr,
      f3: fallbackDateStr
    },
    renewed: saved?.renewed || { f1: false, f2: false, f3: false },
    user: userEmail
  };

  const saveState = () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        baseDate: state.baseDate,
        lastChanged: state.lastChanged,
        renewed: state.renewed
      })
    );
  };

  if (baseDateInput) baseDateInput.value = state.baseDate;

  const render = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueList = [];
    const scheduleList = [];

    if (loggedUserTitle) loggedUserTitle.textContent = `Хэрэглэгч: ${state.user}`;

    filterCardsGrid.innerHTML = FILTER_STEPS.map((item) => {
      const startStr = state.lastChanged[item.id] || state.baseDate;
      const startDate = new Date(startStr + "T00:00:00");
      const dueDate = addMonths(startStr, item.months);

      const totalDays = Math.max(1, Math.round((dueDate - startDate) / (1000 * 60 * 60 * 24)));
      const elapsedDays = Math.max(0, Math.round((today - startDate) / (1000 * 60 * 60 * 24)));
      const usedPercent = Math.min(100, Math.round((elapsedDays / totalDays) * 100));
      const diffDays = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

      let cardClass = "ok";
      let pillClass = "ok";
      let pillText = `${item.months} сар тутам`;
      let msg = `Энэ үед солино: ${dueDate.toLocaleDateString("mn-MN")} (${diffDays} хоног үлдсэн)`;

      if (diffDays <= 0) {
        cardClass = "is-due";
        pillClass = "due";
        pillText = "Солих болсон!";
        msg = `Одоо солих болсон байна (${Math.abs(diffDays)} хоног хэтэрсэн)`;
        dueList.push(`${item.step} — ${item.name}`);
      } else if (diffDays <= 10) {
        cardClass = "is-soon";
        pillClass = "soon";
        pillText = `${diffDays} хоног үлдсэн`;
        msg = `Удахгүй солино: ${dueDate.toLocaleDateString("mn-MN")}`;
      }

      scheduleList.push(`${item.step}: ${dueDate.toLocaleDateString("mn-MN")}`);

      return `
        <article class="f-card ${cardClass}">
          <div>
            <div class="f-card-top">
              <span class="f-step">${item.step} • ${item.months} САР</span>
              <span class="f-status-pill ${pillClass}">${pillText}</span>
            </div>
            <h3>${item.name}</h3>
            <p class="f-meta">Сүүлд тооцсон: ${startStr} • Ашиглалт: ${usedPercent}%</p>
            <div class="f-progress-wrap">
              <div class="f-progress-bar ${diffDays <= 0 ? "is-due" : ""}" style="width: ${usedPercent}%"></div>
            </div>
            <p class="f-msg">${msg}</p>
          </div>
          <div class="f-card-actions">
            <button type="button" class="btn-renew-filter" data-id="${item.id}">
              ✓ Шүүлтүүр сольсон гэж тэмдэглэх
            </button>
            <a href="index.html#order-section" class="btn-order-filter">
              Шүүлтүүр солих захиалга өгөх
            </a>
          </div>
        </article>
      `;
    }).join("");

    filterCardsGrid.querySelectorAll(".btn-renew-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        state.lastChanged[id] = toInputDate(new Date());
        state.renewed[id] = true;
        saveState();
        render();
      });
    });

    if (loggedUserSummary) {
      loggedUserSummary.textContent =
        dueList.length > 0
          ? `Одоо солих болсон ${dueList.length} шүүлтүүр байна.`
          : "Одоогоор яаралтай солих шүүлтүүр алга байна.";
    }

    if (userAlertBanner) {
      if (dueList.length > 0) {
        userAlertBanner.className = "alert-banner is-due";
        userAlertBanner.textContent = `Мэдэгдэл — Одоо солих болсон: ${dueList.join(", ")}`;
      } else {
        userAlertBanner.className = "alert-banner is-ok";
        userAlertBanner.textContent = `Дараагийн солих хугацаа: ${scheduleList.join(" | ")}`;
      }
    }

    if (filterStatusLog) {
      filterStatusLog.innerHTML = FILTER_STEPS.map((item) => {
        const startStr = state.lastChanged[item.id] || state.baseDate;
        const dueDate = addMonths(startStr, item.months);
        const isDue = dueDate <= today;

        if (state.renewed[item.id] && !isDue) {
          return `<li><strong>${item.step}</strong> (${item.name}) — <strong>Солисон</strong> (${startStr}) · Дараагийнх: <strong>${dueDate.toLocaleDateString("mn-MN")}</strong></li>`;
        }
        if (isDue) {
          return `<li><strong>${item.step}</strong> (${item.name}) — <strong>Одоо солих болсон</strong> (хугацаа: ${dueDate.toLocaleDateString("mn-MN")})</li>`;
        }
        return `<li><strong>${item.step}</strong> (${item.name}) — <strong>Энэ үед солино:</strong> <strong>${dueDate.toLocaleDateString("mn-MN")}</strong></li>`;
      }).join("");
    }
  };

  baseDateInput?.addEventListener("change", (e) => {
    const val = e.target.value;
    if (!val) return;
    state.baseDate = val;
    state.lastChanged = { f1: val, f2: val, f3: val };
    state.renewed = { f1: false, f2: false, f3: false };
    saveState();
    render();
  });

  renewAllBtn?.addEventListener("click", () => {
    const todayStr = toInputDate(new Date());
    state.lastChanged = { f1: todayStr, f2: todayStr, f3: todayStr };
    state.renewed = { f1: true, f2: true, f3: true };
    saveState();
    render();
  });

  logoutBtn?.addEventListener("click", () => {
    sessionStorage.removeItem("biligUserEmail");
    window.location.href = "./index.html#login-section";
  });

  render();
});
