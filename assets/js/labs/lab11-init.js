import { createCounter, toggleInSet, restoreLikeFocus } from "./likeStore.js";
import { initTabsDOM, filterByTab } from "./tabs.js";
import { createLightbox } from "./lightbox.js";
import { initSafeSearchEcho } from "./echo.js";

document.addEventListener("DOMContentLoaded", () => {
  const likedSetState = { current: new Set() };
  const totalLikesCounter = createCounter(0);

  const lightbox = createLightbox({
    dialogId: "photoLightbox",
    onStep: (nextIdx, applyPhoto) => {
      const list = window.__lab11Photos || [];
      if (list[nextIdx]) {
        applyPhoto(list[nextIdx]);
      }
    }
  });

  // Like товч (хулгана болон Enter / Space-ээр ажиллана)
  document.addEventListener("click", (e) => {
    const likeBtn = e.target.closest("[data-like-id]");
    if (!likeBtn) return;

    const id = likeBtn.dataset.likeId;
    const prevSet = likedSetState.current;
    const wasLiked = prevSet.has(String(id));
    likedSetState.current = toggleInSet(prevSet, id);
    totalLikesCounter.inc(wasLiked ? -1 : 1);

    if (typeof window.__onLab11Like === "function") {
      window.__onLab11Like(id, likedSetState.current);
    }

    const container = likeBtn.closest("[data-cards-container]") || document;
    restoreLikeFocus(container, id, likeBtn);
  });

  // Tab холболт
  initTabsDOM({
    tabSelector: '[role="tab"]',
    onSelect: (tabValue) => {
      if (typeof window.__onLab11FilterChange === "function") {
        const baseList = window.__lab11AllPhotos || [];
        window.__onLab11FilterChange(tabValue, filterByTab(baseList, tabValue));
      }
    }
  });

  // Аюулгүй хайлт холболт
  initSafeSearchEcho({
    inputId: "safeSearchInput",
    outputId: "safeSearchEcho",
    onSearch: (query) => {
      if (typeof window.__onLab11Search === "function") {
        window.__onLab11Search(query);
      }
    }
  });

  // Lightbox нээх товч
  document.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-lightbox-open]");
    if (!openBtn) return;
    const idx = Number(openBtn.dataset.lightboxIndex) || 0;
    const list = window.__lab11Photos || [];
    if (list[idx]) {
      lightbox.open(list[idx], idx, list.length, openBtn);
    }
  });
});