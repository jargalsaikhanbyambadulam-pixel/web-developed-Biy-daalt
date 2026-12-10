(function () {
  function vName(val) {
    const s = String(val || '').trim();
    if (!s) return 'Нэр хоосон байна.';
    if (s.length < 2 || s.length > 50) return 'Нэр 2–50 тэмдэгт байна.';
    if (/\d/.test(s)) return 'Нэр тоо агуулахгүй.';
    return '';
  }

  function vEmail(val) {
    const s = String(val || '').trim();
    if (!s || /\s/.test(s) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) {
      return 'И-мэйл «нэр@домэйн.өргөтгөл» хэлбэртэй, зайгүй байна.';
    }
    return '';
  }

  function vPass(val) {
    const p = String(val || '');
    if (/\s/.test(p)) return 'Нууц үг зай агуулахгүй.';
    if (p.length < 8) return 'Нууц үг дор хаяж 8 тэмдэгт.';
    if (!/[A-Za-zА-Яа-яЁёӨөҮү]/.test(p) || !/\d/.test(p)) {
      return 'Нууц үг үсэг ба тоо агуулна.';
    }
    return '';
  }

  function vMsg(val) {
    const s = String(val || '').trim();
    if (s.length < 10 || s.length > 500) return 'Мессеж 10–500 тэмдэгт байна.';
    return '';
  }

  function hookLab9Forms() {
    document.querySelectorAll('form').forEach((form) => {
      if (form.dataset.lab9Bound === '1') return;
      const nameInp = form.querySelector('input[name*="name" i], input[placeholder*="нэр" i]');
      const emailInp = form.querySelector('input[type="email"], input[name*="email" i], input[placeholder*="имэйл" i]');
      const passInp = form.querySelector('input[type="password"]');
      const msgInp = form.querySelector('textarea, input[name*="message" i], input[placeholder*="мессеж" i], input[placeholder*="санал" i]');

      if (!nameInp && !emailInp && !passInp && !msgInp) return;
      form.dataset.lab9Bound = '1';

      let errBox = form.querySelector('.lab9-validation-errors');
      if (!errBox) {
        errBox = document.createElement('div');
        errBox.className = 'lab9-validation-errors';
        errBox.style.cssText = 'margin-top:8px;font-size:12px;font-weight:700;color:#dc2626;display:grid;gap:4px;';
        form.appendChild(errBox);
      }

      form.addEventListener('submit', (e) => {
        const errors = [];
        if (nameInp) {
          const r = vName(nameInp.value);
          if (r) errors.push(r);
        }
        if (emailInp) {
          const r = vEmail(emailInp.value);
          if (r) errors.push(r);
        }
        if (passInp) {
          const r = vPass(passInp.value);
          if (r) errors.push(r);
        }
        if (msgInp) {
          const r = vMsg(msgInp.value);
          if (r) errors.push(r);
        }

        if (errors.length > 0) {
          e.preventDefault();
          e.stopPropagation();
          errBox.innerHTML = errors.map((m) => `<div>• ${m}</div>`).join('');
        } else {
          errBox.innerHTML = '<div style="color:#16a34a;">✓ Бүх талбар зөв бөглөгдлөө.</div>';
        }
      });
    });
  }

  function renderMissingSearchSection() {
    if (document.getElementById('biligMissingSearchBox')) return;

    const sec = document.createElement('section');
    sec.id = 'biligMissingSearchBox';
    sec.style.cssText = [
      'max-width:1120px',
      'margin:16px auto',
      'padding:18px 20px',
      'border-radius:20px',
      'background:linear-gradient(135deg,rgba(255,255,255,0.88),rgba(243,238,255,0.88),rgba(255,240,249,0.88))',
      'border:1px solid rgba(139,92,246,0.25)',
      'box-shadow:0 12px 28px rgba(99,102,241,0.12)',
      'color:#1e293b',
      'font-family:system-ui,-apple-system,sans-serif',
    ].join(';');

    sec.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
        <strong>🔍 Хайлт (Бүтээгдэхүүн / Шүүлтүүр / Хэрэглэгч)</strong>
        <span id="biligSearchCountLabel" style="font-size:12px;font-weight:700;color:#6d28d9;"></span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input id="biligLiveSearchInput" type="search" placeholder="Түлхүүр үгээр хайх (жишээ нь: RO, шүүлтүүр, Бат)..." style="flex:1;min-width:220px;padding:9px 12px;border-radius:11px;border:1px solid rgba(124,58,237,0.3);background:#fff;color:#0f172a;" />
        <button id="biligLiveSearchClearBtn" type="button" style="padding:9px 14px;border-radius:11px;border:1px solid rgba(124,58,237,0.3);background:#fff;color:#1e293b;font-weight:700;cursor:pointer;">Цэвэрлэх</button>
      </div>
      <div id="biligLiveSearchResults" style="margin-top:12px;display:grid;gap:8px;font-size:13px;"></div>
    `;

    document.body.appendChild(sec);

    const input = document.getElementById('biligLiveSearchInput');
    const clearBtn = document.getElementById('biligLiveSearchClearBtn');
    const out = document.getElementById('biligLiveSearchResults');
    const countLbl = document.getElementById('biligSearchCountLabel');

    function updateSearch() {
      const q = (input.value || '').trim().toLowerCase();
      if (!q) {
        out.innerHTML = '';
        countLbl.textContent = '';
        return;
      }

      const candidates = Array.from(document.querySelectorAll('article, .card, li, tr, .row, section > div'))
        .filter((el) => !el.closest('#biligMissingSearchBox'))
        .map((el) => (el.innerText || '').trim())
        .filter((txt) => txt.length > 3 && txt.length < 400);

      const unique = Array.from(new Set(candidates)).filter((txt) => txt.toLowerCase().includes(q)).slice(0, 8);
      countLbl.textContent = `Олдсон: ${unique.length}`;

      out.innerHTML =
        unique.length === 0
          ? '<div style="color:#64748b;">Тохирох илэрц олдсонгүй.</div>'
          : unique
              .map(
                (line) =>
                  `<div style="padding:9px 12px;border-radius:11px;background:rgba(255,255,255,0.85);border:1px solid rgba(139,92,246,0.2);">${line.replace(/\n+/g, ' · ')}</div>`
              )
              .join('');
    }

    input.addEventListener('input', updateSearch);
    clearBtn.addEventListener('click', () => {
      input.value = '';
      updateSearch();
    });
  }

  const mo = new MutationObserver(() => {
    hookLab9Forms();
    renderMissingSearchSection();
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => {
    hookLab9Forms();
    renderMissingSearchSection();
  });
  (function () {
  const REVIEW_STORAGE_KEY = 'bilig_product_reviews_v1';

  function loadReviews() {
    try {
      const data = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) || '{}');
      return data && typeof data === 'object' ? data : {};
    } catch {
      return {};
    }
  }

  function saveReviews(all) {
    localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(all));
  }

  function getCardKey(card, idx) {
    const titleEl = card.querySelector('h2, h3, h4, .title, [class*="title"]');
    const title = (titleEl?.textContent || '').trim() || `product_${idx}`;
    return title.toLowerCase().replace(/\s+/g, '_');
  }

  function findProductCards() {
    const cards = [];
    document.querySelectorAll('article, .product-card, .card, [class*="product"], [class*="card"]').forEach((el) => {
      if (el.closest('#biligReviewWidgetsHost')) return;
      const hasImg = !!el.querySelector('img');
      const hasPrice = (el.textContent || '').includes('₮');
      if (hasImg && hasPrice && el.offsetHeight > 180 && el.offsetWidth > 160) {
        cards.push(el);
      }
    });
    return cards;
  }

  function attachReviewsToAllCards() {
    const allReviews = loadReviews();
    const cards = findProductCards();

    cards.forEach((card, idx) => {
      const key = getCardKey(card, idx);
      if (!allReviews[key]) {
        allReviews[key] = {
          rating: 5,
          comments: [],
        };
      }

      let widget = card.querySelector('.bilig-card-review-box');
      if (!widget) {
        widget = document.createElement('div');
        widget.className = 'bilig-card-review-box';
        widget.style.cssText = [
          'margin-top:12px',
          'padding:10px 12px',
          'border-radius:14px',
          'background:rgba(255,255,255,0.06)',
          'border:1px solid rgba(168,85,247,0.28)',
          'font-size:12px',
        ].join(';');
        card.appendChild(widget);
      }

      // Картын доторх холбоос/товчлуур дээр дарахад дэлгэрэнгүй цонх руу үсрэхээс сэргийлэх
      if (!widget.dataset.stopBubble) {
        widget.dataset.stopBubble = '1';
        ['click', 'mousedown', 'pointerdown', 'keydown'].forEach((evt) => {
          widget.addEventListener(evt, (e) => e.stopPropagation());
        });
      }

      const item = allReviews[key];
      const currentRating = Number(item.rating || 5);
      const comments = Array.isArray(item.comments) ? item.comments : [];

      const starsHtml = [1, 2, 3, 4, 5]
        .map(
          (star) => `
          <button type="button" data-star="${star}" title="${star} од"
            style="background:none;border:none;padding:0 2px;font-size:17px;line-height:1;cursor:pointer;color:${
              star <= currentRating ? '#facc15' : '#94a3b8'
            };">★</button>
        `
        )
        .join('');

      const commentsHtml =
        comments.length === 0
          ? '<div style="opacity:0.7;font-size:11px;margin-top:6px;">Одоогоор сэтгэгдэл алга. Анхны үнэлгээг үлдээгээрэй!</div>'
          : `<div style="margin-top:7px;max-height:86px;overflow-y:auto;display:grid;gap:5px;">
              ${comments
                .slice()
                .reverse()
                .map(
                  (c) => `
                  <div style="padding:5px 8px;border-radius:8px;background:rgba(139,92,246,0.12);font-size:11px;line-height:1.35;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong style="color:#e879f9;">${c.author || 'Хэрэглэгч'}</strong>
                      <span style="color:#facc15;font-size:11px;">${'★'.repeat(c.stars || 5)}</span>
                    </div>
                    <div style="margin-top:2px;">${c.text}</div>
                  </div>
                `
                )
                .join('')}
            </div>`;

      widget.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <div style="display:flex;align-items:center;">${starsHtml}</div>
          <span style="font-size:11px;font-weight:700;opacity:0.85;">${currentRating}.0 / 5 (${comments.length})</span>
        </div>

        <form class="bilig-comment-form" style="display:flex;gap:5px;margin-top:8px;">
          <input type="text" placeholder="Коммент бичих..." required
            style="flex:1;min-width:0;padding:6px 9px;border-radius:9px;border:1px solid rgba(168,85,247,0.35);background:rgba(15,23,42,0.55);color:inherit;font-size:12px;" />
          <button type="submit"
            style="padding:6px 10px;border-radius:9px;border:none;background:linear-gradient(135deg,#8b5cf6,#ec4899);color:#fff;font-weight:700;font-size:11px;cursor:pointer;white-space:nowrap;">
            Илгээх
          </button>
        </form>

        ${commentsHtml}
      `;

      widget.querySelectorAll('[data-star]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const chosen = Number(btn.getAttribute('data-star'));
          const latest = loadReviews();
          if (!latest[key]) latest[key] = { rating: chosen, comments: [] };
          latest[key].rating = chosen;
          saveReviews(latest);
          attachReviewsToAllCards();
        });
      });

      const form = widget.querySelector('.bilig-comment-form');
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const input = form.querySelector('input');
        const text = (input?.value || '').trim();
        if (!text) return;

        const latest = loadReviews();
        if (!latest[key]) latest[key] = { rating: currentRating, comments: [] };
        latest[key].comments.push({
          author: 'Хэрэглэгч',
          stars: latest[key].rating || 5,
          text,
          date: new Date().toISOString().slice(0, 10),
        });
        saveReviews(latest);
        attachReviewsToAllCards();
      });
    });
  }

  const observer = new MutationObserver(attachReviewsToAllCards);
  observer.observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachReviewsToAllCards);
  } else {
    attachReviewsToAllCards();
  }
})();
})();