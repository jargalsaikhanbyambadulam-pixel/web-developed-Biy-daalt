// Lightbox доторх зургийн индексийг алхмаар шилжүүлнэ
export const stepIndex = (currentIndex, delta, totalCount) => {
  const total = Number(totalCount) || 0;
  if (total <= 0) return 0;
  const cur = Number(currentIndex) || 0;
  const step = Number(delta) || 0;
  return (((cur + step) % total) + total) % total;
};

// Зургийн тайлбар (caption)-ийг нэг стандартаар бэлтгэнэ
export const captionText = (photo, index = 0, total = 0) => {
  const title = String(photo?.title ?? "Гарчиггүй зураг").trim() || "Гарчиггүй зураг";
  const place = String(photo?.place ?? "").trim();
  const date = String(photo?.date ?? "").trim();
  const metaParts = [place, date].filter(Boolean).join(" • ");
  const posText = total > 0 ? ` (${Number(index) + 1}/${total})` : "";
  return metaParts ? `${title} — ${metaParts}${posText}` : `${title}${posText}`;
};

// <dialog> дээр суурилсан keyboard-д ээлтэй Lightbox
export const createLightbox = ({ dialogId = "photoLightbox", onStep } = {}) => {
  const dialog = document.getElementById(dialogId);
  if (!dialog) {
    return {
      open: () => {},
      close: () => {},
      update: () => {}
    };
  }

  const imgEl = dialog.querySelector("[data-lightbox-img]") || dialog.querySelector("img");
  const captionEl = dialog.querySelector("[data-lightbox-caption]");
  const prevBtn = dialog.querySelector("[data-lightbox-prev]");
  const nextBtn = dialog.querySelector("[data-lightbox-next]");
  const closeBtn = dialog.querySelector("[data-lightbox-close]");

  let lastTriggerEl = null;
  let currentIndex = 0;
  let currentTotal = 0;

  const renderSlide = (photo, index, total) => {
    currentIndex = index;
    currentTotal = total;
    if (imgEl && photo) {
      imgEl.src = photo.src || photo.url || "";
      imgEl.alt = photo.title || "Цомгийн зураг";
    }
    if (captionEl) {
      captionEl.textContent = captionText(photo, index, total);
    }
  };

  const shiftBy = (delta) => {
    if (currentTotal <= 0) return;
    const nextIdx = stepIndex(currentIndex, delta, currentTotal);
    if (typeof onStep === "function") {
      onStep(nextIdx, (photo) => renderSlide(photo, nextIdx, currentTotal));
    }
  };

  prevBtn?.addEventListener("click", () => shiftBy(-1));
  nextBtn?.addEventListener("click", () => shiftBy(1));
  closeBtn?.addEventListener("click", () => dialog.close("close-btn"));

  // Dialog доторх сум болон Esc товч
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      shiftBy(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      shiftBy(1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      dialog.close("escape");
    }
  });

  // Хаагдахад нээсэн товч/элемент рүү focus буцаана
  dialog.addEventListener("close", () => {
    const trigger = lastTriggerEl;
    lastTriggerEl = null;
    if (trigger && typeof trigger.focus === "function") {
      requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
    }
  });

  return {
    open: (photo, index = 0, total = 1, triggerEl = null) => {
      lastTriggerEl = triggerEl || document.activeElement;
      renderSlide(photo, index, total);
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
      (closeBtn || nextBtn || dialog)?.focus?.();
    },
    update: (photo, index, total) => renderSlide(photo, index, total),
    close: () => {
      if (dialog.open) {
        dialog.close("programmatic");
      }
    }
  };
};