document.addEventListener("DOMContentLoaded", () => {
  // 1. Dark / Light Mode солих
  const themeToggle = document.getElementById("themeToggle");
  const darkLabel = themeToggle?.querySelector(".dark-label");
  themeToggle?.addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light-mode");
    themeToggle.setAttribute("aria-pressed", String(isLight));
    if (darkLabel) darkLabel.textContent = isLight ? "Dark" : "Light";
  });

  // 2. Бүтээгдэхүүний ангилал шүүх
  const tabs = document.querySelectorAll(".cat-tab");
  const cards = document.querySelectorAll(".prod-card");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("is-active"));
      tab.classList.add("is-active");
      const category = tab.dataset.category;
      cards.forEach((card) => {
        const match = category === "all" || card.dataset.category === category;
        card.classList.toggle("is-hidden", !match);
      });
    });
  });

  // 3. 3D Flip Card удирдлага
  const orderTypeSelect = document.getElementById("orderType");
  document.querySelectorAll(".flip-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest(".fav-btn") || e.target.closest(".btn-back-order")) return;
      if (e.target.closest(".btn-back-flip")) {
        card.classList.remove("is-flipped");
        return;
      }
      card.classList.toggle("is-flipped");
    });
  });

  document.querySelectorAll(".btn-back-order").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (orderTypeSelect && btn.dataset.selectType) {
        orderTypeSelect.value = btn.dataset.selectType;
      }
    });
  });

  // 4. Хадгалах (Зүрх) товч
  document.querySelectorAll(".fav-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const liked = btn.classList.toggle("is-liked");
      btn.textContent = liked ? "♥" : "♡";
    });
  });

  // 5. Байршил ба зай тооцоолох
  const detectBtn = document.getElementById("detectLocationBtn");
  const locInfo = document.getElementById("userLocationInfo");
  const storeMap = document.getElementById("storeMap");
  const STORE_LAT = 47.9035;
  const STORE_LON = 106.9130;

  function calcDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2);
  }

  detectBtn?.addEventListener("click", () => {
    if (!navigator.geolocation) {
      if (locInfo) locInfo.textContent = "Таны хөтөч байршил тодорхойлохыг дэмжихгүй байна.";
      return;
    }
    if (locInfo) locInfo.textContent = "Таны байршлыг тодорхойлж байна...";

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const dist = calcDistanceKm(latitude, longitude, STORE_LAT, STORE_LON);
        if (locInfo) {
          locInfo.textContent = `📍 Таны байршил: ${latitude.toFixed(4)}, ${longitude.toFixed(4)} • Манай оффисоос ~${dist} км зайтай`;
        }
        if (storeMap) {
          const minLon = Math.min(longitude, STORE_LON) - 0.01;
          const maxLon = Math.max(longitude, STORE_LON) + 0.01;
          const minLat = Math.min(latitude, STORE_LAT) - 0.01;
          const maxLat = Math.max(latitude, STORE_LAT) + 0.01;
          storeMap.src = `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik&marker=${latitude}%2C${longitude}`;
        }
      },
      () => {
        if (locInfo) {
          locInfo.textContent = "Байршил авах зөвшөөрөл хаалттай байна. Хөтчийн Location тохиргоог нээнэ үү.";
        }
      }
    );
  });

  // Туслах функц: талбарын алдаа & мессеж харуулах
  const markField = (el, isErr) => {
    if (!el) return;
    el.style.borderColor = isErr ? "#fb7185" : "";
  };

  const showFeedback = (el, message, isError) => {
    if (!el) return;
    el.textContent = message;
    el.className = isError ? "form-note err" : "form-note ok";
    el.style.color = isError ? "#fb7185" : "#f0abfc";
  };

  const checkName = (val) => {
    if (typeof validateName === "function") return validateName(val);
    const trimmed = String(val ?? "").trim();
    if (trimmed.length < 2 || trimmed.length > 50) {
      return { valid: false, message: "Нэр 2–50 тэмдэгтийн хооронд байна." };
    }
    if (/\d/.test(trimmed)) {
      return { valid: false, message: "Нэр тоо агуулахгүй байна." };
    }
    return { valid: true, message: "" };
  };

  const checkEmail = (val) => {
    if (typeof validateEmail === "function") return validateEmail(val);
    const raw = String(val ?? "");
    if (!raw.trim() || /\s/.test(raw) || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw)) {
      return { valid: false, message: 'И-мэйл "нэр@домэйн.өргөтгөл" хэлбэртэй, зайгүй байна.' };
    }
    return { valid: true, message: "" };
  };

  const checkPassword = (val) => {
    if (typeof validatePassword === "function") return validatePassword(val);
    const raw = String(val ?? "");
    if (raw.length < 8) {
      return { valid: false, message: "Нууц үг дор хаяж 8 тэмдэгттэй байна." };
    }
    if (/\s/.test(raw)) {
      return { valid: false, message: "Нууц үг хоосон зай агуулахгүй байна." };
    }
    const hasLetter = /[A-Za-zА-Яа-яЁёӨөҮү]/.test(raw);
    const hasDigit = /\d/.test(raw);
    if (!hasLetter || !hasDigit) {
      return { valid: false, message: "Нууц үг заавал үсэг болон тоо агуулсан байна." };
    }
    return { valid: true, message: "" };
  };

  const checkMessage = (val) => {
    if (typeof validateMessage === "function") return validateMessage(val);
    const trimmed = String(val ?? "").trim();
    if (trimmed.length < 10 || trimmed.length > 500) {
      return { valid: false, message: "Мессеж 10–500 тэмдэгтийн хооронд байна." };
    }
    return { valid: true, message: "" };
  };

  // 6. Захиалга өгөх форм шалгалт
  const orderForm = document.getElementById("orderForm");
  const orderFeedback = document.getElementById("orderFeedback");
  orderForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameEl = document.getElementById("orderName");
    const phoneEl = document.getElementById("orderPhone");
    const typeEl = document.getElementById("orderType");

    const nameRes = checkName(nameEl?.value ?? "");
    const phone = phoneEl?.value.trim() ?? "";
    const type = typeEl?.value ?? "";

    markField(nameEl, !nameRes.valid);
    markField(phoneEl, !phone);
    markField(typeEl, !type);

    if (!nameRes.valid) {
      showFeedback(orderFeedback, nameRes.message, true);
      nameEl?.focus();
      return;
    }
    if (!phone) {
      showFeedback(orderFeedback, "Утасны дугаараа заавал оруулна уу.", true);
      phoneEl?.focus();
      return;
    }
    if (!type) {
      showFeedback(orderFeedback, "Захиалгын төрлөө сонгоно уу.", true);
      typeEl?.focus();
      return;
    }

    showFeedback(orderFeedback, "Захиалга амжилттай илгээгдлээ! Бид удахгүй холбогдоно.", false);
    orderForm.reset();
  });

  // 7. Мессеж илгээх форм шалгалт
  const contactForm = document.getElementById("contactForm");
  const contactFeedback = document.getElementById("contactFeedback");
  contactForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameEl = document.getElementById("contactName");
    const phoneEl = document.getElementById("contactPhone");
    const emailEl = document.getElementById("contactEmail");
    const msgEl = document.getElementById("contactMessage");

    const nameRes = checkName(nameEl?.value ?? "");
    const phone = phoneEl?.value.trim() ?? "";
    const emailRes = checkEmail(emailEl?.value ?? "");
    const msgRes = checkMessage(msgEl?.value ?? "");

    markField(nameEl, !nameRes.valid);
    markField(phoneEl, !phone);
    markField(emailEl, !emailRes.valid);
    markField(msgEl, !msgRes.valid);

    if (!nameRes.valid) {
      showFeedback(contactFeedback, nameRes.message, true);
      nameEl?.focus();
      return;
    }
    if (!phone) {
      showFeedback(contactFeedback, "Утасны дугаараа заавал оруулна уу.", true);
      phoneEl?.focus();
      return;
    }
    if (!emailRes.valid) {
      showFeedback(contactFeedback, emailRes.message, true);
      emailEl?.focus();
      return;
    }
    if (!msgRes.valid) {
      showFeedback(contactFeedback, msgRes.message, true);
      msgEl?.focus();
      return;
    }

    showFeedback(contactFeedback, "Таны мессеж амжилттай илгээгдлээ.", false);
    contactForm.reset();
  });

  // 8. 3 давхар шүүлтүүр (1 сар / 3 сар / 6 сар)
  const FILTER_STEPS = [
    { id: "f1", step: "1-Р ШҮҮЛТҮҮР", name: "Тунадас шүүгч (Sediment)", months: 1 },
    { id: "f2", step: "2-Р ШҮҮЛТҮҮР", name: "Идэвхжүүлсэн нүүрс (Pre-Carbon)", months: 3 },
    { id: "f3", step: "3-Р ШҮҮЛТҮҮР", name: "RO / Эрдэсжүүлэгч (Post-Carbon)", months: 6 }
  ];

  const baseDateInput = document.getElementById("filterBaseDate");
  const filterCardsGrid = document.getElementById("filterCardsGrid");
  const filterStatusLog = document.getElementById("filterStatusLog");
  const userDash = document.getElementById("userFilterDashboard");
  const loggedUserTitle = document.getElementById("loggedUserTitle");
  const loggedUserSummary = document.getElementById("loggedUserSummary");
  const userAlertBanner = document.getElementById("userAlertBanner");
  const logoutBtn = document.getElementById("logoutBtn");

  const toInputDate = (d) => d.toISOString().slice(0, 10);
  const addMonths = (dateStr, months) => {
    const d = new Date(dateStr + "T00:00:00");
    d.setMonth(d.getMonth() + months);
    return d;
  };

  const defaultPastDate = new Date();
  defaultPastDate.setDate(defaultPastDate.getDate() - 40);

  const state = {
    baseDate: toInputDate(defaultPastDate),
    lastChanged: {
      f1: toInputDate(defaultPastDate),
      f2: toInputDate(defaultPastDate),
      f3: toInputDate(defaultPastDate)
    },
    currentUser: null,
    history: []
  };

  if (baseDateInput) baseDateInput.value = state.baseDate;

  const renderFilters = () => {
    if (!filterCardsGrid) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueItems = [];
    const upcomingItems = [];

    filterCardsGrid.innerHTML = FILTER_STEPS.map((item) => {
      const startStr = state.lastChanged[item.id] || state.baseDate;
      const dueDate = addMonths(startStr, item.months);
      const diffDays = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

      let statusClass = "ok";
      let pillClass = "ok";
      let statusLabel = `${item.months} сар тутам`;
      let statusMsg = `Дараагийн солих огноо: ${dueDate.toLocaleDateString("mn-MN")} (${diffDays} хоног үлдсэн)`;

      if (diffDays <= 0) {
        statusClass = "is-due";
        pillClass = "due";
        statusLabel = "Солих болсон!";
        statusMsg = `⚠️ Одоо солих болсон байна! (Хугацаа ${Math.abs(diffDays)} хоног хэтэрсэн)`;
        dueItems.push(`${item.step} — ${item.name}`);
      } else if (diffDays <= 10) {
        statusClass = "is-soon";
        pillClass = "soon";
        statusLabel = `${diffDays} хоног үлдсэн`;
        statusMsg = `Удахгүй солино (${dueDate.toLocaleDateString("mn-MN")})`;
        upcomingItems.push(`${item.step} (${diffDays} хоног)`);
      } else {
        upcomingItems.push(`${item.step} (${dueDate.toLocaleDateString("mn-MN")})`);
      }

      return `
        <article class="f-card ${statusClass}">
          <div>
            <div class="f-card-top">
              <span class="f-step">${item.step} • ${item.months} САР</span>
              <span class="f-status-pill ${pillClass}">${statusLabel}</span>
            </div>
            <h3>${item.name}</h3>
            <p class="f-meta">Сүүлд тооцсон: ${startStr}</p>
            <p class="f-msg">${statusMsg}</p>
          </div>
          <button type="button" class="btn-renew-filter" data-filter-id="${item.id}">
            ✓ Шүүлтүүр сольсон гэж тэмдэглэх
          </button>
        </article>
      `;
    }).join("");

    filterCardsGrid.querySelectorAll(".btn-renew-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fid = btn.dataset.filterId;
        const stepObj = FILTER_STEPS.find((x) => x.id === fid);
        const nowStr = toInputDate(new Date());
        state.lastChanged[fid] = nowStr;
        const nextDue = addMonths(nowStr, stepObj.months).toLocaleDateString("mn-MN");
        state.history.unshift(
          `✅ ${stepObj.step} (${stepObj.name}) — ${nowStr} өдөр солисон. Дараагийн солих хугацаа: ${nextDue}.`
        );
        renderFilters();
      });
    });

    if (userDash) {
      if (state.currentUser) {
        userDash.classList.remove("is-hidden");
        if (loggedUserTitle) {
          loggedUserTitle.textContent = `Хэрэглэгч: ${state.currentUser}`;
        }
        if (loggedUserSummary) {
          loggedUserSummary.textContent =
            dueItems.length > 0
              ? `Одоо солих шаардлагатай ${dueItems.length} шүүлтүүр байна.`
              : "Одоогоор яаралтай солих шүүлтүүр алга байна.";
        }
        if (userAlertBanner) {
          if (dueItems.length > 0) {
            userAlertBanner.className = "alert-banner is-due";
            userAlertBanner.textContent = `🔔 Мэдэгдэл: "${dueItems.join(", ")}" — ОДОО СОЛИХ БОЛСОН ШҮҮ!`;
          } else {
            userAlertBanner.className = "alert-banner is-ok";
            userAlertBanner.textContent = `✨ Бүх шүүлтүүр хэвийн. Дараагийн хуваарь: ${upcomingItems.join(" | ")}`;
          }
        }
      } else {
        userDash.classList.add("is-hidden");
      }
    }

    if (filterStatusLog) {
      const autoLines = FILTER_STEPS.map((item) => {
        const startStr = state.lastChanged[item.id] || state.baseDate;
        const dueDate = addMonths(startStr, item.months);
        const isDue = dueDate <= today;
        return isDue
          ? `🔴 <strong>${item.step}</strong> (${item.months} сар): <strong>Одоо солих болсон</strong> (хугацаа: ${dueDate.toLocaleDateString("mn-MN")})`
          : `🟣 <strong>${item.step}</strong> (${item.months} сар): Энэ үед солино — <strong>${dueDate.toLocaleDateString("mn-MN")}</strong>`;
      });

      filterStatusLog.innerHTML = [...state.history, ...autoLines]
        .slice(0, 6)
        .map((line) => `<li>${line}</li>`)
        .join("");
    }
  };

  baseDateInput?.addEventListener("change", (e) => {
    const val = e.target.value;
    if (!val) return;
    state.baseDate = val;
    state.lastChanged = { f1: val, f2: val, f3: val };
    state.history.unshift(`📅 Суурилуулсан огноог ${val} болгож шинэчиллээ.`);
    renderFilters();
  });

  logoutBtn?.addEventListener("click", () => {
    state.currentUser = null;
    renderFilters();
  });

  // 9. Нэвтрэх modal, нэвтрэх форм ба бүртгүүлэх форм
  const loginModal = document.getElementById("loginModal");
  const openLoginBtn = document.getElementById("openLoginBtn");
  const closeLoginBtn = document.getElementById("closeLoginBtn");
  const loginBackdrop = document.getElementById("loginBackdrop");

  const setLoginOpen = (open) => {
    if (!loginModal) return;
    loginModal.classList.toggle("is-open", open);
    loginModal.setAttribute("aria-hidden", String(!open));
    if (open) {
      (document.getElementById("modalLoginEmail") || document.getElementById("loginEmail"))?.focus();
    }
  };

  if (loginModal) {
    openLoginBtn?.addEventListener("click", () => setLoginOpen(true));
    closeLoginBtn?.addEventListener("click", () => setLoginOpen(false));
    loginBackdrop?.addEventListener("click", () => setLoginOpen(false));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && loginModal.classList.contains("is-open")) {
        setLoginOpen(false);
      }
    });
  }

  const openFilterPage = (email, name = "") => {
    const cleanEmail = email.trim();
    sessionStorage.setItem("biligUserEmail", cleanEmail);
    localStorage.setItem("biligLastUser", cleanEmail);
    if (name.trim()) {
      sessionStorage.setItem("biligUserName", name.trim());
      localStorage.setItem("biligLastUserName", name.trim());
    }
    const targetUrl = `filter.html?user=${encodeURIComponent(cleanEmail)}`;
    const popup = window.open(targetUrl, "_blank", "noopener,noreferrer");
    if (!popup) {
      window.location.href = targetUrl;
    }
  };

  const tabLogin = document.getElementById("tabLogin");
  const tabRegister = document.getElementById("tabRegister");
  const loginFormEl = document.getElementById("loginForm");
  const registerFormEl = document.getElementById("registerForm");
  const authTitle = document.getElementById("authTitle");
  const authSubtitle = document.getElementById("authSubtitle");
  const loginFeedbackEl = document.getElementById("loginFeedback");
  const registerFeedbackEl = document.getElementById("registerFeedback");

  const setAuthMode = (mode) => {
    const isReg = mode === "register";
    tabLogin?.classList.toggle("is-active", !isReg);
    tabRegister?.classList.toggle("is-active", isReg);
    tabLogin?.setAttribute("aria-selected", String(!isReg));
    tabRegister?.setAttribute("aria-selected", String(isReg));

    loginFormEl?.classList.toggle("is-hidden", isReg);
    registerFormEl?.classList.toggle("is-hidden", !isReg);

    if (authTitle) authTitle.textContent = isReg ? "Бүртгүүлэх" : "Нэвтрэх";
    if (authSubtitle) {
      authSubtitle.textContent = isReg
        ? "Шинэ хэрэглэгчээр бүртгүүлж өөрийн усны шүүлтүүрийн хяналтын цонх руу орно уу."
        : "Бүртгэлтэй и-мэйл болон нууц үгээ оруулж шүүлтүүрийн хяналтын цонх руу орно уу.";
    }
  };

  tabLogin?.addEventListener("click", () => setAuthMode("login"));
  tabRegister?.addEventListener("click", () => setAuthMode("register"));

  const getUsers = () => {
    try {
      return JSON.parse(localStorage.getItem("biligRegisteredUsers") || "[]");
    } catch (_) {
      return [];
    }
  };

  const saveUsers = (users) => {
    localStorage.setItem("biligRegisteredUsers", JSON.stringify(users));
  };

  loginFormEl?.addEventListener("submit", (e) => {
    e.preventDefault();
    const emailEl = document.getElementById("loginEmail");
    const passEl = document.getElementById("loginPassword");

    const emailRaw = emailEl?.value ?? "";
    const passRaw = passEl?.value ?? "";

    const emailRes = checkEmail(emailRaw);
    const passRes = checkPassword(passRaw);

    markField(emailEl, !emailRes.valid);
    markField(passEl, !passRes.valid);

    if (!emailRes.valid) {
      showFeedback(loginFeedbackEl, emailRes.message, true);
      emailEl?.focus();
      return;
    }
    if (!passRes.valid) {
      showFeedback(loginFeedbackEl, passRes.message, true);
      passEl?.focus();
      return;
    }

    const foundUser = getUsers().find(
      (u) => u.email.toLowerCase() === emailRaw.trim().toLowerCase()
    );
    showFeedback(
      loginFeedbackEl,
      "Амжилттай нэвтэрлээ! Шүүлтүүрийн цонх руу орж байна...",
      false
    );
    loginFormEl.reset();
    setLoginOpen(false);
    openFilterPage(emailRaw, foundUser?.name || "");
  });

  const modalLoginForm = document.getElementById("modalLoginForm");
  const modalLoginFeedback = document.getElementById("modalLoginFeedback");
  modalLoginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const emailEl = document.getElementById("modalLoginEmail");
    const passEl = document.getElementById("modalLoginPassword");

    const emailRaw = emailEl?.value ?? "";
    const passRaw = passEl?.value ?? "";

    const emailRes = checkEmail(emailRaw);
    const passRes = checkPassword(passRaw);

    markField(emailEl, !emailRes.valid);
    markField(passEl, !passRes.valid);

    if (!emailRes.valid) {
      showFeedback(modalLoginFeedback, emailRes.message, true);
      emailEl?.focus();
      return;
    }
    if (!passRes.valid) {
      showFeedback(modalLoginFeedback, passRes.message, true);
      passEl?.focus();
      return;
    }

    const foundUser = getUsers().find(
      (u) => u.email.toLowerCase() === emailRaw.trim().toLowerCase()
    );
    showFeedback(
      modalLoginFeedback,
      "Амжилттай нэвтэрлээ! Шүүлтүүрийн цонх руу орж байна...",
      false
    );
    modalLoginForm.reset();
    setLoginOpen(false);
    openFilterPage(emailRaw, foundUser?.name || "");
  });

  registerFormEl?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameEl = document.getElementById("regName");
    const phoneEl = document.getElementById("regPhone");
    const emailEl = document.getElementById("regEmail");
    const passEl = document.getElementById("regPassword");
    const confirmEl = document.getElementById("regPasswordConfirm");

    const nameRes = checkName(nameEl?.value ?? "");
    const phoneVal = (phoneEl?.value ?? "").trim();
    const emailRes = checkEmail(emailEl?.value ?? "");
    const passRes = checkPassword(passEl?.value ?? "");
    const confirmVal = confirmEl?.value ?? "";

    markField(nameEl, !nameRes.valid);
    markField(phoneEl, !/^\d{8}$/.test(phoneVal.replace(/\s+/g, "")));
    markField(emailEl, !emailRes.valid);
    markField(passEl, !passRes.valid);
    markField(confirmEl, !confirmVal || (passEl?.value ?? "") !== confirmVal);

    if (!nameRes.valid) {
      showFeedback(registerFeedbackEl, nameRes.message, true);
      nameEl?.focus();
      return;
    }
    if (!/^\d{8}$/.test(phoneVal.replace(/\s+/g, ""))) {
      showFeedback(registerFeedbackEl, "Утасны дугаар 8 оронтой тоо байх ёстой.", true);
      phoneEl?.focus();
      return;
    }
    if (!emailRes.valid) {
      showFeedback(registerFeedbackEl, emailRes.message, true);
      emailEl?.focus();
      return;
    }
    if (!passRes.valid) {
      showFeedback(registerFeedbackEl, passRes.message, true);
      passEl?.focus();
      return;
    }
    if ((passEl?.value ?? "") !== confirmVal) {
      showFeedback(registerFeedbackEl, "Давтан нууц үг таарахгүй байна.", true);
      confirmEl?.focus();
      return;
    }

    const cleanName = nameEl.value.trim();
    const cleanEmail = emailEl.value.trim();
    const users = getUsers().filter((u) => u.email.toLowerCase() !== cleanEmail.toLowerCase());
    users.push({
      name: cleanName,
      phone: phoneVal,
      email: cleanEmail,
      password: passEl.value,
      createdAt: new Date().toISOString()
    });
    saveUsers(users);

    showFeedback(
      registerFeedbackEl,
      "Амжилттай бүртгэгдлээ! Шүүлтүүрийн цонх нээгдэж байна...",
      false
    );
    registerFormEl.reset();
    openFilterPage(cleanEmail, cleanName);
  });

  renderFilters();
});