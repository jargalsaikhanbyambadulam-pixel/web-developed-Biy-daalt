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

  // 8. Нэвтрэх цэс (Modal байвал нээх/хаах) ба нэвтрэх форм шалгалт
  const loginModal = document.getElementById("loginModal");
  const openLoginBtn = document.getElementById("openLoginBtn");
  const closeLoginBtn = document.getElementById("closeLoginBtn");
  const loginBackdrop = document.getElementById("loginBackdrop");
  const loginForm = document.getElementById("loginForm");
  const loginFeedback = document.getElementById("loginFeedback");

  const setLoginOpen = (open) => {
    if (!loginModal) return;
    loginModal.classList.toggle("is-open", open);
    loginModal.setAttribute("aria-hidden", String(!open));
    if (open) {
      document.getElementById("loginEmail")?.focus();
    } else if (loginFeedback) {
      loginFeedback.textContent = "";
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

  loginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const emailEl = document.getElementById("loginEmail");
    const passEl = document.getElementById("loginPassword");

    const emailRes = checkEmail(emailEl?.value ?? "");
    const passRes = checkPassword(passEl?.value ?? "");

    markField(emailEl, !emailRes.valid);
    markField(passEl, !passRes.valid);

    if (!emailRes.valid) {
      showFeedback(loginFeedback, emailRes.message, true);
      emailEl?.focus();
      return;
    }
    if (!passRes.valid) {
      showFeedback(loginFeedback, passRes.message, true);
      passEl?.focus();
      return;
    }

    showFeedback(loginFeedback, "Амжилттай нэвтэрлээ!", false);
    loginForm.reset();
  });
});