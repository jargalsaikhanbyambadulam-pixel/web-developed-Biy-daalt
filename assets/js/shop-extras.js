/* =====================================================================
   Билэг ус — shop-extras.js  (хуучин нэр: bilig-nav-inject.js)
   • ♡ дарахад «Таалагдсан» гэж бичигдэж, зүрх улаан болно
   • Админ / Хэрэглэгч товчнууд сайтын загварт тааруулж байрлуулсан
   • Хямдралын виджет болон таалагдсан барааны самбар хуудасны дотор байрлана
   ===================================================================== */
(function () {
  'use strict';

  const API = './php-lab14/api/store_extended.php';
  const SAVED_KEY = 'bilig_saved_products_v1';
  const HEART_KEY = 'bilig_heart_saved_v1';

  const fmtMnt = (n) => Number(n || 0).toLocaleString('mn-MN') + ' ₮';
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function readJSON(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v == null ? fallback : v;
    } catch {
      return fallback;
    }
  }
  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  /* ---------- Жижиг мэдэгдэл (toast) ---------- */
  if (!window.biligToast) {
    window.biligToast = function (msg, type) {
      let box = document.getElementById('biligToastBox');
      if (!box) {
        box = document.createElement('div');
        box.id = 'biligToastBox';
        box.className = 'bilig-toast-box';
        box.setAttribute('aria-live', 'polite');
        document.body.appendChild(box);
      }
      const t = document.createElement('div');
      t.className = 'bilig-toast ' + (type || 'ok');
      t.textContent = msg;
      box.appendChild(t);
      setTimeout(() => t.classList.add('out'), 2600);
      setTimeout(() => t.remove(), 3000);
    };
  }
  const toast = (m, t) => window.biligToast(m, t);

  /* ---------- Цэсэнд Хэрэглэгч / Админ товч ---------- */
  function injectTopNav() {
    const nav = document.querySelector('.nav-links') || document.querySelector('header nav');
    if (!nav) return;
    const items = [
      { href: './user-portal.html', label: '👤 Хэрэглэгч', cls: 'nav-portal' },
      { href: './admin-login.html', label: '🛡️ Админ', cls: 'nav-admin' },
    ];
    const loginBtn = nav.querySelector('#openLoginBtn');
    items.forEach((item) => {
      const file = item.href.replace('./', '');
      if (nav.querySelector(`a[href*="${file}"]`)) return;
      const a = document.createElement('a');
      a.href = item.href;
      a.textContent = item.label;
      a.className = `nav-a ${item.cls}`;
      nav.insertBefore(a, loginBtn && loginBtn.parentNode === nav ? loginBtn : null);
    });
  }

  /* ---------- Нэвтрэх / Бүртгүүлэх табын хажууд Админ ---------- */
  function injectAdminTab() {
    if (document.getElementById('biligAdminTabBtn')) return;
    const sw = document.querySelector('.auth-switch');
    if (!sw) return;
    const a = document.createElement('a');
    a.id = 'biligAdminTabBtn';
    a.href = './admin-login.html';
    a.className = 'auth-tab auth-tab-admin';
    a.textContent = '🛡️ Админ';
    sw.appendChild(a);
    sw.classList.add('has-admin');
  }

  /* ---------- ♡ Таалагдсан ---------- */
  const HEART_SELECTOR = '.fav-btn, [data-heart]';

  function getHearts() {
    const raw = readJSON(HEART_KEY, []);
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    // Хуучин түлхүүрийг («гарчиг__үнэ__индекс») гарчиг руу хөрвүүлнэ
    return raw
      .map((it) => ({ ...it, key: it.title || it.key }))
      .filter((it) => it.key && !seen.has(it.key) && seen.add(it.key));
  }

  function cardInfo(btn) {
    const card = btn.closest('.prod-card, article, [class*="card"]');
    const title = (card?.dataset.title || card?.querySelector('h3, h2, h4')?.textContent || 'Бүтээгдэхүүн').trim();
    return {
      key: title,
      title,
      price: card?.dataset.price || card?.querySelector('.prod-price')?.textContent.trim() || '',
      img: card?.querySelector('img')?.getAttribute('src') || '',
    };
  }

  function paintHeart(btn, liked) {
    btn.classList.toggle('is-liked', liked);
    btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
    btn.setAttribute('aria-label', liked ? 'Таалагдсан — дахин дарж болиулна' : 'Таалагдсан гэж тэмдэглэх');
    btn.title = liked ? 'Таалагдсан' : 'Таалагдсан гэж тэмдэглэх';
    btn.innerHTML = liked
      ? '<span class="fav-ico" aria-hidden="true">♥</span><span class="fav-txt">Таалагдсан</span>'
      : '<span class="fav-ico" aria-hidden="true">♡</span>';
  }

  function syncHearts() {
    const keys = new Set(getHearts().map((h) => h.key));
    document.querySelectorAll(HEART_SELECTOR).forEach((btn) => paintHeart(btn, keys.has(cardInfo(btn).key)));
  }

  function onHeartClick(e) {
    const btn = e.target.closest(HEART_SELECTOR);
    if (!btn || btn.closest('#biligHeartSavedPanel')) return;
    // capture үед зогсоож, картын эргэлт болон бусад скриптийн давхар toggle-оос сэргийлнэ
    e.preventDefault();
    e.stopPropagation();

    const info = cardInfo(btn);
    const list = getHearts();
    const idx = list.findIndex((x) => x.key === info.key);
    const liked = idx < 0;
    if (liked) list.push(info);
    else list.splice(idx, 1);
    writeJSON(HEART_KEY, list);

    syncHearts();
    btn.classList.remove('pop');
    void btn.offsetWidth;
    btn.classList.add('pop');
    renderHeartPanel();
    toast(liked ? `♥ «${info.title}» таалагдсан жагсаалтад нэмэгдлээ` : `«${info.title}» жагсаалтаас хасагдлаа`, liked ? 'ok' : 'info');
  }

  function renderHeartPanel() {
    let wrap = document.getElementById('biligHeartSavedWrap');
    if (!wrap) {
      const products = document.getElementById('products');
      if (!products) return;
      wrap = document.createElement('section');
      wrap.id = 'biligHeartSavedWrap';
      wrap.className = 'sub-section heart-wrap';
      wrap.innerHTML = '<div id="biligHeartSavedPanel" class="bilig-panel"></div>';
      products.insertAdjacentElement('afterend', wrap);

      wrap.addEventListener('click', (e) => {
        const rm = e.target.closest('[data-remove-heart]');
        const clear = e.target.closest('#clearHeartSavedBtn');
        const order = e.target.closest('[data-order-title]');
        if (rm) {
          writeJSON(HEART_KEY, getHearts().filter((h) => h.key !== rm.dataset.removeHeart));
        } else if (clear) {
          writeJSON(HEART_KEY, []);
        } else if (order) {
          window.BiligLoyalty?.selectProduct?.(order.dataset.orderTitle);
          return;
        } else return;
        syncHearts();
        renderHeartPanel();
      });
    }

    const panel = wrap.firstElementChild;
    const items = getHearts();
    if (!items.length) {
      panel.innerHTML = `
        <div class="heart-head">
          <strong>♥ Таалагдсан бүтээгдэхүүн (0)</strong>
          <span class="loy-muted">Барааны зураг дээрх ♡ товчийг дарж таалагдсанаа тэмдэглээрэй.</span>
        </div>`;
      return;
    }
    panel.innerHTML = `
      <div class="heart-head">
        <strong>♥ Таалагдсан бүтээгдэхүүн (${items.length})</strong>
        <button id="clearHeartSavedBtn" type="button" class="bw-btn ghost">Бүгдийг цэвэрлэх</button>
      </div>
      <div class="heart-grid">
        ${items
          .map(
            (it) => `
          <div class="heart-item">
            ${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy">` : '<span class="heart-noimg">♥</span>'}
            <div class="heart-info">
              <strong>${esc(it.title)}</strong>
              <span>${esc(it.price)}</span>
              <a href="#order-section" data-order-title="${esc(it.title)}">Захиалах →</a>
            </div>
            <button type="button" class="heart-rm" data-remove-heart="${esc(it.key)}" aria-label="Хасах">✕</button>
          </div>`
          )
          .join('')}
      </div>`;
  }

  /* ---------- Хямдрал & шүүлтүүрийн виджет ---------- */
  async function injectQuickWidget() {
    const page = location.pathname.toLowerCase();
    if (/(user-portal|admin-portal|admin-login|lottery)\.html$/.test(page)) return;
    if (document.getElementById('biligQuickWidget')) return;

    const sec = document.createElement('section');
    sec.className = 'sub-section';
    sec.id = 'biligQuickWidgetWrap';
    sec.innerHTML = `
      <div id="biligQuickWidget" class="bilig-panel">
        <div class="bw-head">
          <div>
            <span class="badge-pill">ХЯМДРАЛ & ХЭМНЭЛТ</span>
            <h3>Шүүлтүүр солих хугацаа, хадгалсан бараа & сануулга</h3>
          </div>
          <div class="bw-actions">
            <a href="./user-portal.html" class="bw-btn primary">👤 Хэрэглэгчийн хэсэг</a>
            <a href="./admin-login.html" class="bw-btn admin">🛡️ Админ нэвтрэх</a>
          </div>
        </div>

        <div class="bw-controls">
          <label>Тоо <input id="bwQty" class="bw-input sm" type="number" min="1" max="20" value="2"></label>
          <label>Хямдрал (%) <input id="bwDisc" class="bw-input sm" type="number" min="0" max="70" value="15"></label>
          <strong id="bwSavingsText" class="bw-savings"></strong>
        </div>

        <div id="bwProducts" class="bw-grid"></div>

        <div class="bw-box">
          <strong>Хадгалсан шүүлтүүр (<span id="bwSavedCount">0</span>)</strong>
          <div id="bwSavedList" class="bw-chips"></div>
        </div>

        <div class="bw-box">
          <strong>Шүүлтүүр солих хугацаа шалгах (нэвтрэхгүйгээр)</strong>
          <div class="bw-row">
            <input id="bwLookup" class="bw-input" type="text" placeholder="Утас эсвэл имэйл...">
            <button id="bwLookupBtn" type="button" class="bw-btn primary">Хугацаа харах</button>
            <button id="bwTryBtn" type="button" class="bw-btn ghost">Сануулга илгээх (туршилт)</button>
          </div>
          <div id="bwRecords" class="bw-records"></div>
        </div>
      </div>`;

    const anchor = document.getElementById('order-section') || document.querySelector('footer');
    if (anchor) anchor.parentNode.insertBefore(sec, anchor);
    else document.body.appendChild(sec);

    let state = null;
    try {
      const res = await fetch(API);
      if (res.ok) {
        const data = await res.json();
        if (data.ok) state = data.state;
      }
    } catch {}

    const products = state?.products || [
      { id: 1, title: 'RO 5-Үе шаттай Ус Шүүгч Картриж', price_mnt: 85000, discount_percent: 15 },
      { id: 2, title: 'Идэвхжүүлсэн Нүүрсний Шүүлтүүр', price_mnt: 42000, discount_percent: 20 },
    ];
    const $ = (id) => document.getElementById(id);
    const getSavedIds = () => {
      const d = readJSON(SAVED_KEY, []);
      return Array.isArray(d) ? d.map(Number) : [];
    };

    function calcSavings() {
      const qty = Math.min(20, Math.max(1, Number($('bwQty').value || 1)));
      const disc = Math.min(70, Math.max(0, Number($('bwDisc').value || 0)));
      const total = Number(products[0]?.price_mnt || 85000) * qty;
      const saved = Math.round((total * disc) / 100);
      $('bwSavingsText').textContent = `Үндсэн: ${fmtMnt(total)} → Хямдарсан: ${fmtMnt(total - saved)} (${fmtMnt(saved)} хэмнэлт)`;
    }

    function renderSaved() {
      const ids = getSavedIds();
      const matched = products.filter((p) => ids.includes(Number(p.id)));
      $('bwSavedCount').textContent = String(matched.length);
      $('bwSavedList').innerHTML = matched.length
        ? matched.map((p) => `<span class="bw-chip">${esc(p.title)} (${fmtMnt(p.price_mnt)})</span>`).join('')
        : '<span class="loy-muted">Хадгалсан бүтээгдэхүүн алга.</span>';
    }

    function renderProducts() {
      const ids = getSavedIds();
      $('bwProducts').innerHTML = products
        .map((p) => {
          const pct = Number(p.discount_percent || 0);
          const finalP = Math.round((Number(p.price_mnt) * (100 - pct)) / 100);
          const isSaved = ids.includes(Number(p.id));
          return `
            <div class="bw-item">
              <div class="bw-item-tag">-${pct}% · ${fmtMnt(Number(p.price_mnt) - finalP)} хэмнэнэ</div>
              <div class="bw-item-title">${esc(p.title)}</div>
              <div class="bw-item-price">${fmtMnt(finalP)} <s>${fmtMnt(p.price_mnt)}</s></div>
              <button type="button" class="bw-btn ${isSaved ? 'saved' : 'ghost'}" data-save-id="${esc(p.id)}">
                ${isSaved ? '✓ Хадгалсан' : 'Хадгалах'}
              </button>
            </div>`;
        })
        .join('');
    }

    function renderRecs(recs) {
      const box = $('bwRecords');
      if (!recs || !recs.length) {
        box.innerHTML = '<div class="loy-muted">Бүртгэл олдсонгүй.</div>';
        return;
      }
      box.innerHTML = recs
        .map(
          (r) => `
          <div class="bw-rec">
            <span><strong>${esc(r.user_name)}</strong> — ${esc(r.filter_title)} · Солих огноо: <strong>${esc(r.next_replace_date)}</strong></span>
            <span class="bw-status ${r.status === 'replaced' ? 'ok' : 'due'}">${r.status === 'replaced' ? 'Сольсон' : 'Солиогүй / Хугацаатай'}</span>
          </div>`
        )
        .join('');
    }

    $('bwQty').addEventListener('input', calcSavings);
    $('bwDisc').addEventListener('input', calcSavings);
    $('bwProducts').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-save-id]');
      if (!btn) return;
      const n = Number(btn.dataset.saveId);
      const list = getSavedIds();
      const i = list.indexOf(n);
      if (i >= 0) list.splice(i, 1);
      else list.push(n);
      writeJSON(SAVED_KEY, list);
      renderProducts();
      renderSaved();
    });

    $('bwLookupBtn').addEventListener('click', async () => {
      const q = $('bwLookup').value.trim();
      if (!q) return toast('Утас эсвэл имэйлээ оруулна уу', 'error');
      try {
        const res = await fetch(`${API}?lookup=${encodeURIComponent(q)}`);
        const d = await res.json();
        if (d.ok) renderRecs(d.records);
        else toast('Бүртгэл олдсонгүй', 'info');
      } catch {
        toast('Сервертэй холбогдож чадсангүй', 'error');
      }
    });

    $('bwTryBtn').addEventListener('click', async () => {
      try {
        const res = await fetch(API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'try_due_notifications' }),
        });
        const d = await res.json();
        if (d.ok) {
          renderRecs(d.state?.filter_records || []);
          toast(`Туршилт амжилттай: ${d.dispatched_count} мэдэгдэл илгээгдлээ`);
        } else toast('Мэдэгдэл илгээж чадсангүй', 'error');
      } catch {
        toast('Сервертэй холбогдож чадсангүй', 'error');
      }
    });

    calcSavings();
    renderProducts();
    renderSaved();
    renderRecs(state?.filter_records || []);
  }

  /* ---------- Хэрэглэгчийн хуудасны календарийн өнгө ---------- */
  function injectSmallStyles() {
    if (document.getElementById('biligInjectedGradientStyle')) return;
    const style = document.createElement('style');
    style.id = 'biligInjectedGradientStyle';
    style.textContent = `
      .cal-day.replaced { background: rgba(34,197,94,0.16) !important; border-color: rgba(22,163,74,0.55) !important; }
      .cal-day.overdue  { background: rgba(239,68,68,0.16) !important; border-color: rgba(220,38,38,0.55) !important; }`;
    document.head.appendChild(style);
  }

  /* ---------- Эхлүүлэх (нэг л удаа) ---------- */
  let started = false;
  function init() {
    if (started) return;
    started = true;
    injectSmallStyles();
    // injectTopNav(); — толгой цэс HTML дотор бэлэн байгаа тул шаардлагагүй
    injectAdminTab();
    syncHearts();
    renderHeartPanel();
    injectQuickWidget();
  }

  document.addEventListener('click', onHeartClick, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
