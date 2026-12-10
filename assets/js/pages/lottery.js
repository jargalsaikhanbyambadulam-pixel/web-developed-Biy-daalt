/* =====================================================================
   Билэг ус — pages/lottery.js  (lottery.html)
   Оноогоор сугалаа эргүүлэх, шагнал, админ засварлагч (?admin=1).
   loyalty.js-ийн window.BiligLoyalty-г ашиглана.
   ===================================================================== */
(function () {
  'use strict';
  const L = window.BiligLoyalty;
  const CFG = L.config;
  const COST = CFG.spinCost;
  const toast = (m, t) => window.biligToast(m, t);
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => Number(n || 0).toLocaleString('mn-MN');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Админ горим: lottery.html?admin=1  (эсвэл admin-login амжилттай болоход
  // localStorage.setItem('bilig_admin_logged_in','1') гэж тэмдэглэнэ)
  const isAdmin =
    new URLSearchParams(location.search).has('admin') || localStorage.getItem('bilig_admin_logged_in') === '1';

  const PRIZE_KEY = 'bilig_lottery_prizes_v1';
  const TYPES = {
    points: 'Оноо',
    coupon: 'Хөнгөлөлтийн купон (%)',
    voucher: 'Үйлчилгээний эрх',
    none: 'Хоосон',
  };
  const DEFAULTS = [
    { name: '+50 оноо', type: 'points', value: 50, weight: 30, emoji: '⭐', img: '' },
    { name: '+200 оноо', type: 'points', value: 200, weight: 12, emoji: '💎', img: '' },
    { name: '5% хөнгөлөлтийн купон', type: 'coupon', value: 5, weight: 18, emoji: '🎟️', img: '' },
    { name: '10% хөнгөлөлтийн купон', type: 'coupon', value: 10, weight: 8, emoji: '🎁', img: '' },
    { name: 'Шүүлтүүр үнэгүй солих', type: 'voucher', value: 0, weight: 4, emoji: '💧', img: '' },
    { name: 'Дахин оролдоорой', type: 'none', value: 0, weight: 28, emoji: '🍀', img: '' },
  ];

  const grid = document.getElementById('lotGrid');
  const adminBox = document.getElementById('lotAdmin');
  const phoneI = document.getElementById('lotPhone');
  const pointsEl = document.getElementById('lotPoints');
  const spinBtn = document.getElementById('lotSpin');
  const hint = document.getElementById('lotHint');
  const result = document.getElementById('lotResult');

  let prizes = loadPrizes();
  let spinning = false;

  function loadPrizes() {
    try {
      const p = JSON.parse(localStorage.getItem(PRIZE_KEY));
      if (Array.isArray(p) && p.length) return p;
    } catch {}
    return DEFAULTS.map((x) => ({ ...x }));
  }
  function savePrizes() {
    try {
      localStorage.setItem(PRIZE_KEY, JSON.stringify(prizes));
      return true;
    } catch {
      toast('Хадгалах зай хүрэлцсэнгүй — жижиг зураг сонгоно уу', 'error');
      return false;
    }
  }
  const weightOf = (p) => Math.max(0, Number(p.weight) || 0);
  function chance(p) {
    const total = prizes.reduce((s, x) => s + weightOf(x), 0) || 1;
    return Math.round((weightOf(p) / total) * 100);
  }
  const visual = (p) =>
    p.img ? `<img src="${esc(p.img)}" alt="${esc(p.name)}">` : `<span class="lot-emoji">${esc(p.emoji || '🎁')}</span>`;

  /* ---- Шагналын картууд ---- */
  function renderGrid() {
    grid.innerHTML = prizes
      .map(
        (p, i) => `
      <div class="lot-card" data-i="${i}">
        <div class="lot-img">${visual(p)}</div>
        <div class="lot-info">
          <strong>${esc(p.name)}</strong>
          <small>Магадлал ${chance(p)}%</small>
        </div>
        ${
          isAdmin
            ? `<div class="lot-edit">
                <label class="bw-btn ghost">📷 Зураг нэмэх<input type="file" accept="image/*" data-img="${i}" hidden></label>
                ${p.img ? `<button type="button" class="bw-btn danger" data-rmimg="${i}">Зураг хасах</button>` : ''}
              </div>`
            : ''
        }
      </div>`
      )
      .join('');
  }

  /* ---- Зураг жижигрүүлж хадгалах ---- */
  function compress(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const max = 480;
          const s = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s);
          c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          let url = c.toDataURL('image/webp', 0.85);
          if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', 0.85);
          resolve(url);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  grid.addEventListener('change', async (e) => {
    const input = e.target.closest('[data-img]');
    if (!input || !input.files[0]) return;
    const i = Number(input.dataset.img);
    if (!input.files[0].type.startsWith('image/')) return toast('Зөвхөн зургийн файл сонгоно уу', 'error');
    try {
      const old = prizes[i].img;
      prizes[i].img = await compress(input.files[0]);
      if (!savePrizes()) prizes[i].img = old;
      else toast('📷 Зураг нэмэгдлээ');
      renderGrid();
    } catch {
      toast('Зургийг уншиж чадсангүй', 'error');
    }
  });
  grid.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rmimg]');
    if (!rm) return;
    prizes[Number(rm.dataset.rmimg)].img = '';
    savePrizes();
    renderGrid();
  });

  /* ---- Админ засварлагч ---- */
  function renderAdmin() {
    if (!isAdmin) return;
    adminBox.hidden = false;
    adminBox.innerHTML = `
      <div class="bw-head">
        <div>
          <span class="badge-pill">АДМИН</span>
          <h3>Шагнал засах</h3>
          <p class="loy-muted">Зургийг карт дээрх «📷 Зураг нэмэх» товчоор оруулна. Өөрчлөлт шууд хадгалагдана.</p>
        </div>
        <div class="bw-actions">
          <button type="button" class="bw-btn primary" id="lotAdd">+ Шагнал нэмэх</button>
          <button type="button" class="bw-btn ghost" id="lotReset">Анхны төлөвт</button>
        </div>
      </div>
      <div class="lot-admin-list">
        <div class="lot-admin-row head"><span>Нэр</span><span>Төрөл</span><span>Утга</span><span>Жин</span><span>Эможи</span><span></span></div>
        ${prizes
          .map(
            (p, i) => `
          <div class="lot-admin-row" data-row="${i}">
            <input class="bw-input" data-f="name" value="${esc(p.name)}" placeholder="Нэр" aria-label="Нэр">
            <select class="bw-input" data-f="type" aria-label="Төрөл">
              ${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${p.type === k ? 'selected' : ''}>${v}</option>`).join('')}
            </select>
            <input class="bw-input sm" type="number" min="0" data-f="value" value="${esc(p.value)}" title="Оноо эсвэл хувь" aria-label="Утга">
            <input class="bw-input sm" type="number" min="0" data-f="weight" value="${esc(p.weight)}" title="Жин — их байх тусам гарах магадлал өндөр" aria-label="Жин">
            <input class="bw-input sm" data-f="emoji" value="${esc(p.emoji || '')}" maxlength="4" title="Зураггүй үед харагдана" aria-label="Эможи">
            <button type="button" class="bw-btn danger" data-del="${i}" aria-label="Устгах">✕</button>
          </div>`
          )
          .join('')}
      </div>`;
  }

  adminBox.addEventListener('input', (e) => {
    const row = e.target.closest('[data-row]');
    const f = e.target.dataset.f;
    if (!row || !f) return;
    const p = prizes[Number(row.dataset.row)];
    p[f] = f === 'value' || f === 'weight' ? Math.max(0, Number(e.target.value) || 0) : e.target.value;
    savePrizes();
    renderGrid();
  });
  adminBox.addEventListener('click', (e) => {
    if (spinning) return;
    if (e.target.closest('#lotAdd')) {
      prizes.push({ name: 'Шинэ шагнал', type: 'points', value: 20, weight: 10, emoji: '🎉', img: '' });
    } else if (e.target.closest('#lotReset')) {
      if (!confirm('Бүх шагналыг анхны төлөвт оруулах уу? Нэмсэн зургууд устна.')) return;
      prizes = DEFAULTS.map((x) => ({ ...x }));
    } else if (e.target.closest('[data-del]')) {
      if (prizes.length <= 2) return toast('Хамгийн багадаа 2 шагнал байх ёстой', 'error');
      prizes.splice(Number(e.target.closest('[data-del]').dataset.del), 1);
    } else return;
    savePrizes();
    renderGrid();
    renderAdmin();
  });

  /* ---- Хэрэглэгч ---- */
  function refresh() {
    const phone = L.current();
    if (document.activeElement !== phoneI) phoneI.value = phone;
    if (!/^\d{8}$/.test(phone)) {
      pointsEl.textContent = '—';
      hint.textContent = 'Утасны дугаараа оруулж оноогоо ашиглана уу.';
      spinBtn.textContent = '🎰 Сугалаа эргүүлэх';
      return;
    }
    const pts = L.get(phone).points;
    pointsEl.textContent = num(pts);
    spinBtn.textContent = `🎰 Эргүүлэх (−${COST} оноо)`;
    spinBtn.disabled = spinning || pts < COST;
    hint.textContent =
      pts < COST ? `${num(COST - pts)} оноо дутуу байна. Худалдан авалт хийж оноо цуглуулаарай.` : `${Math.floor(pts / COST)} удаа эргүүлэх боломжтой.`;
  }

  document.getElementById('lotPhoneForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!L.setCurrent(phoneI.value)) toast('8 оронтой утасны дугаар оруулна уу', 'error');
  });
  document.addEventListener('bilig:loyalty', refresh);

  /* ---- Эргүүлэх ---- */
  function pick() {
    const ws = prizes.map(weightOf);
    const total = ws.reduce((a, b) => a + b, 0);
    if (!total) return Math.floor(Math.random() * prizes.length);
    let r = Math.random() * total;
    for (let i = 0; i < ws.length; i++) {
      r -= ws[i];
      if (r < 0) return i;
    }
    return ws.length - 1;
  }

  function award(phone, p) {
    let msg;
    const v = Number(p.value) || 0;
    if (p.type === 'points' && v > 0) {
      L.addPoints(phone, v, `Сугалаа: ${p.name}`);
      msg = `+${num(v)} оноо хожлоо!`;
    } else if (p.type === 'coupon' && v > 0) {
      const c = L.addCoupon(phone, { percent: Math.min(v, 100), label: `${v}% хөнгөлөлтийн купон`, source: 'Сугалаа' });
      msg = `${v}% купон хожлоо! Код: ${c ? c.code : ''}. Захиалга өгөхдөө сонгоорой.`;
    } else if (p.type === 'voucher') {
      const c = L.addCoupon(phone, { percent: 0, label: p.name, source: 'Сугалаа' });
      msg = `«${p.name}» эрх хожлоо! Код: ${c ? c.code : ''}. Ажилтанд кодоо хэлээрэй.`;
    } else {
      msg = 'Энэ удаад хожсонгүй. Дахин оролдоорой! 🍀';
    }
    const lose = p.type === 'none' || ((p.type === 'points' || p.type === 'coupon') && v <= 0);
    result.innerHTML = `
      <div class="lot-result-card ${lose ? 'lose' : 'win'}">
        <div class="lot-result-img">${visual(p)}</div>
        <div><strong>${lose ? esc(p.name) : '🎉 ' + esc(p.name)}</strong><p>${esc(msg)}</p></div>
      </div>`;
    toast(msg, lose ? 'info' : 'ok');
  }

  spinBtn.addEventListener('click', async () => {
    if (spinning) return;
    const phone = L.current();
    if (!/^\d{8}$/.test(phone)) {
      toast('Эхлээд утасны дугаараа оруулна уу', 'error');
      phoneI.focus();
      return;
    }
    if (!L.spendPoints(phone, COST, 'Сугалаа эргүүлэв')) {
      toast(`Оноо хүрэлцэхгүй — ${COST} оноо хэрэгтэй`, 'error');
      return;
    }
    spinning = true;
    refresh();
    result.innerHTML = '';
    const target = pick();
    const cards = Array.from(grid.querySelectorAll('.lot-card'));
    const n = cards.length;
    cards.forEach((c) => c.classList.remove('is-win', 'is-active'));
    const steps = n * 3 + target;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      for (let s = 0; s <= steps; s++) {
        cards.forEach((c) => c.classList.remove('is-active'));
        cards[s % n].classList.add('is-active');
        const t = s / steps;
        await sleep(45 + Math.pow(t, 3) * 300);
      }
    }
    cards.forEach((c) => c.classList.remove('is-active'));
    cards[target].classList.add('is-win');
    award(phone, prizes[target]);
    spinning = false;
    refresh();
  });

  document.getElementById('lotCostText').textContent = COST;
  document.getElementById('lotRules').innerHTML = `
    <li>Нэг удаа эргүүлэхэд ${COST} оноо</li>
    <li>${num(CFG.pointsPer)}₮ худалдан авалт = 1 оноо</li>
    <li>${num(CFG.bigPurchase)}₮-с дээш худалдан авалтад оноо ×${CFG.bigMultiplier}</li>
    <li>Хожсон купон «Захиалга өгөх» хэсэгт автоматаар гарч ирнэ</li>`;

  renderGrid();
  renderAdmin();
  refresh();
})();
