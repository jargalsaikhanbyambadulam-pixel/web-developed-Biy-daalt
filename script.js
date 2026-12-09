document.addEventListener("DOMContentLoaded", () => {
  // 1. Dark / Light Mode (CSS-тэйгээ яг нэг нэртэй байлгаарай)
  const themeToggle = document.getElementById("themeToggle");
  const darkLabel = themeToggle?.querySelector(".dark-label");
  themeToggle?.addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light-mode");
    themeToggle.setAttribute("aria-pressed", String(isLight));
    if (darkLabel) darkLabel.textContent = isLight ? "Dark" : "Light";
  });

  // 2. Ангилал шүүх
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

  // 3. 3D Flip Card (дарж эргүүлэх, Буцах товч ба Захиалах товч)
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

  // 4. Зүрх дарах (Favorite)
  document.querySelectorAll(".fav-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const liked = btn.classList.toggle("is-liked");
      btn.textContent = liked ? "♥" : "♡";
    });
  });

  // 5. Байршил заагч (Geolocation + Зай тооцох)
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

  // 6. Захиалга ба Мессеж формын шалгалт
  const orderForm = document.getElementById("orderForm");
  const orderFeedback = document.getElementById("orderFeedback");
  orderForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameRaw = document.getElementById("orderName")?.value ?? "";
    const phone = document.getElementById("orderPhone")?.value.trim() ?? "";
    const type = document.getElementById("orderType")?.value ?? "";

    const nameCheck = typeof validateName === "function"
      ? validateName(nameRaw)
      : { valid: nameRaw.trim().length >= 2, message: "Нэрээ зөв оруулна уу." };

    if (!nameCheck.valid || !phone || !type) {
      if (orderFeedback) {
        orderFeedback.textContent = !nameCheck.valid
          ? nameCheck.message
          : "Нэр, утас болон захиалгын төрлийг бөглөнө үү.";
        orderFeedback.className = "form-note err";
      }
      return;
    }

    if (orderFeedback) {
      orderFeedback.textContent = "Захиалга амжилттай илгээгдлээ! Бид удахгүй холбогдоно.";
      orderFeedback.className = "form-note ok";
    }
    orderForm.reset();
  });

  const contactForm = document.getElementById("contactForm");
  const contactFeedback = document.getElementById("contactFeedback");
  contactForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameRaw = document.getElementById("contactName")?.value ?? "";
    const phone = document.getElementById("contactPhone")?.value.trim() ?? "";
    const emailRaw = document.getElementById("contactEmail")?.value ?? "";
    const msgRaw = document.getElementById("contactMessage")?.value ?? "";

    const nameCheck = typeof validateName === "function"
      ? validateName(nameRaw)
      : { valid: Boolean(nameRaw.trim()), message: "Нэрээ оруулна уу." };
    const emailCheck = typeof validateEmail === "function"
      ? validateEmail(emailRaw)
      : { valid: Boolean(emailRaw.trim()), message: "И-мэйлээ зөв оруулна уу." };
    const msgCheck = typeof validateMessage === "function"
      ? validateMessage(msgRaw)
      : { valid: Boolean(msgRaw.trim()), message: "Мессежээ оруулна уу." };

    if (!nameCheck.valid || !phone || !emailCheck.valid || !msgCheck.valid) {
      const firstErr = !nameCheck.valid
        ? nameCheck.message
        : !phone
          ? "Утасны дугаараа оруулна уу."
          : !emailCheck.valid
            ? emailCheck.message
            : msgCheck.message;

      if (contactFeedback) {
        contactFeedback.textContent = firstErr;
        contactFeedback.className = "form-note err";
      }
      return;
    }

    if (contactFeedback) {
      contactFeedback.textContent = "Таны мессеж амжилттай илгээгдлээ.";
      contactFeedback.className = "form-note ok";
    }
    contactForm.reset();
  });
});