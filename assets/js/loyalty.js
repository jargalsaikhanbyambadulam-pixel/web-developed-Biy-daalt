/* =====================================================================
   Билэг ус — loyalty.js  (хуучин нэр: bilig-loyalty.js)
   Худалдан авалт → ОНОО → КУПОН → ХӨНГӨЛӨЛТ
   • Захиалга өгөхөд үнийн дүнгээс оноо бодогдоно
   • Оноогоо купон болгон солино
   • Купоноо захиалгад сонгоход хөнгөлөлт шууд тооцогдоно
   • window.BiligLoyalty — сугалааны хуудас мөн үүнийг ашиглана
   ===================================================================== */
(function () {
  'use strict';

  /* ---- ТОХИРГОО: эндээс дүрмээ өөрчилнө ---- */
  const CONFIG = {
    pointsPer: 1000, // 1,000₮ = 1 оноо
    bigPurchase: 1000000, // 1 сая ₮-с дээш = сайн худалдан авалт
    bigMultiplier: 1.5, // сайн худалдан авалтад оноо ×1.5
    spinCost: 100, // сугалаа 1 удаа эргүүлэх үнэ
    rewards: [
      { id: 'c5', cost: 500, percent: 5, label: '5% хөнгөлөлтийн купон' },
      { id: 'c10', cost: 1000, percent: 10, label: '10% хөнгөлөлтийн купон' },
      { id: 'c15', cost: 2000, percent: 15, label: '15% хөнгөлөлтийн купон' },
    ],
  };

  const DB_KEY = 'bilig_loyalty_v1';
  const CUR_KEY = 'bilig_loyalty_phone';

  const fmt = (n) => Number(n || 0).toLocaleString('mn-MN') + ' ₮';
  const num = (n) => Number(n || 0).toLocaleString('mn-MN');
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const parsePrice = (s) => Number(String(s || '').replace(/[^\d]/g, '')) || 0;
  const normPhone = (s) => String(s || '').replace(/\D/g, '');
  const validPhone = (p) => /^\d{8}$/.test(p);
  const dateStr = (iso) => {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('mn-MN') + ' ' + d.toLocaleTimeString('mn-MN', { hour: '2-digit', minute: '2-digit' });
  };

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

  /* ---- Өгөгдөл ---- */
  const blankUser = () => ({ name: '', points: 0, spent: 0, coupons: [], history: [] });
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(DB_KEY));
      if (d && d.users) return d;
    } catch {}
    return { users: {} };
  }
  function save(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
      return true;
    } catch {
      toast('Хадгалах зай дүүрсэн байна', 'error');
      return false;
    }
  }
  function userOf(db, phone) {
    if (!db.users[phone]) db.users[phone] = blankUser();
    return db.users[phone];
  }
  function log(u, text, delta) {
    u.history.unshift({ date: new Date().toISOString(), text, delta });
    u.history = u.history.slice(0, 60);
  }
  function newCoupon(u, { percent, label, source }) {
    const c = {
      code: 'BLG-' + Math.random().toString(36).slice(2, 6).toUpperCase() + Date.now().toString(36).slice(-3).toUpperCase(),
      percent: Number(percent) || 0,
      label,
      source,
      used: false,
      createdAt: new Date().toISOString(),
    };
    u.coupons.unshift(c);
    return c;
  }
  const emit = () => document.dispatchEvent(new CustomEvent('bilig:loyalty'));
  function earnFor(amount) {
    let p = Math.floor(amount / CONFIG.pointsPer);
    if (amount >= CONFIG.bigPurchase) p = Math.round(p * CONFIG.bigMultiplier);
    return p;
  }

  const API = {
    config: CONFIG,
    earnFor,
    current() {
      return normPhone(localStorage.getItem(CUR_KEY));
    },
    setCurrent(phone) {
      phone = normPhone(phone);
      if (!validPhone(phone)) return false;
      localStorage.setItem(CUR_KEY, phone);
      emit();
      return true;
    },
    get(phone) {
      const u = load().users[normPhone(phone)];
      return { ...blankUser(), ...(u ? JSON.parse(JSON.stringify(u)) : {}) };
    },
    addPoints(phone, pts, text) {
      if (!validPhone(phone)) return false;
      const db = load();
      const u = userOf(db, phone);
      u.points += pts;
      log(u, text, pts);
      const ok = save(db);
      emit();
      return ok;
    },
    spendPoints(phone, pts, text) {
      if (!validPhone(phone)) return false;
      const db = load();
      const u = userOf(db, phone);
      if (u.points < pts) return false;
      u.points -= pts;
      log(u, text, -pts);
      const ok = save(db);
      emit();
      return ok;
    },
    addCoupon(phone, opts) {
      if (!validPhone(phone)) return null;
      const db = load();
      const u = userOf(db, phone);
      const c = newCoupon(u, opts);
      log(u, `${opts.label} авав (${opts.source})`, 0);
      if (!save(db)) return null;
      emit();
      return c;
    },
    redeem(phone, rewardId) {
      const r = CONFIG.rewards.find((x) => x.id === rewardId);
      if (!r || !validPhone(phone)) return null;
      const db = load();
      const u = userOf(db, phone);
      if (u.points < r.cost) {
        toast('Оноо хүрэлцэхгүй байна', 'error');
        return null;
      }
      u.points -= r.cost;
      const c = newCoupon(u, { percent: r.percent, label: r.label, source: 'Оноо солилт' });
      log(u, `${r.label} болгон солив`, -r.cost);
      if (!save(db)) return null;
      emit();
      return c;
    },
    recordPurchase(phone, { name, title, price, couponCode }) {
      const db = load();
      const u = userOf(db, phone);
      if (name) u.name = name;
      let pct = 0;
      const c = couponCode && u.coupons.find((x) => x.code === couponCode && !x.used && x.percent > 0);
      if (c) {
        pct = c.percent;
        c.used = true;
        c.usedAt = new Date().toISOString();
      }
      const discount = Math.round((price * pct) / 100);
      const final = price - discount;
      const earned = earnFor(final);
      u.points += earned;
      u.spent = (u.spent || 0) + final;
      if (c) log(u, `Купон ${c.code} ашиглав (−${pct}%, −${fmt(discount)})`, 0);
      log(u, `Худалдан авалт: ${title} (${fmt(final)})`, earned);
      if (!save(db)) return null;
      localStorage.setItem(CUR_KEY, phone);
      emit();
      return { discount, final, earned, total: u.points, percent: pct };
    },
    selectProduct() {}, // нүүр хуудсанд доор дахин тодорхойлогдоно
  };
  window.BiligLoyalty = API;
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY || e.key === CUR_KEY) emit();
  });

  /* =================== НҮҮР ХУУДАСНЫ UI =================== */

  function productsFromCards() {
    return Array.from(document.querySelectorAll('.prod-card')).map((c, i) => ({
      i,
      title: (c.dataset.title || c.querySelector('h3')?.textContent || `Бараа ${i + 1}`).trim(),
      price: parsePrice(c.dataset.price),
      type: c.dataset.orderType || '',
    }));
  }

  function buildLoyaltySection() {
    const order = document.getElementById('order-section');
    if (!order || document.getElementById('loyalty')) return;
    const sec = document.createElement('section');
    sec.id = 'loyalty';
    sec.className = 'sub-section';
    sec.innerHTML = `
      <div class="center-head">
        <span class="badge-pill">ОНОО • КУПОН • ХӨНГӨЛӨЛТ</span>
        <h2>Худалдан авалт бүрээс оноо цуглуул</h2>
        <p>${num(CONFIG.pointsPer)}₮ = 1 оноо · ${num(CONFIG.bigPurchase)}₮-с дээш худалдан авалтад оноо ×${CONFIG.bigMultiplier}.
           Оноогоо купон болгон солиод дараагийн захиалгадаа хөнгөлөлт эдлээрэй.</p>
      </div>
      <div class="bilig-panel loy-panel">
        <form id="loyForm" class="loy-lookup" novalidate>
          <input id="loyPhone" class="bw-input" type="tel" inputmode="numeric" maxlength="8" placeholder="Утасны дугаар (8 орон)" aria-label="Утасны дугаар">
          <button type="submit" class="bw-btn primary">Оноогоо харах</button>
        </form>
        <div id="loyBody"></div>
      </div>`;
    order.parentNode.insertBefore(sec, order);

    const input = sec.querySelector('#loyPhone');
    input.value = API.current();
    sec.querySelector('#loyForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!API.setCurrent(input.value)) toast('8 оронтой утасны дугаар оруулна уу', 'error');
    });
    sec.addEventListener('click', (e) => {
      const r = e.target.closest('[data-redeem]');
      if (r) {
        const c = API.redeem(API.current(), r.dataset.redeem);
        if (c) toast(`🎟️ ${c.label} авлаа! Код: ${c.code}`);
        return;
      }
      const cp = e.target.closest('[data-copy]');
      if (cp && navigator.clipboard) {
        navigator.clipboard.writeText(cp.dataset.copy).then(() => toast('Купоны код хуулагдлаа'), () => {});
      }
    });
    renderLoyalty();
  }

  function renderLoyalty() {
    const body = document.getElementById('loyBody');
    if (!body) return;
    const phone = API.current();
    const input = document.getElementById('loyPhone');
    if (input && document.activeElement !== input) input.value = phone;

    if (!validPhone(phone)) {
      body.innerHTML = `<p class="loy-empty">Утасны дугаараа оруулбал цуглуулсан оноо, купонууд чинь энд харагдана.
        «Захиалга өгөх» хэсгээс захиалахад оноо автоматаар нэмэгдэнэ.</p>`;
      return;
    }
    const u = API.get(phone);
    const active = u.coupons.filter((c) => !c.used);
    const next = CONFIG.rewards.find((r) => r.cost > u.points);
    const pct = next ? Math.min(100, Math.round((u.points / next.cost) * 100)) : 100;

    body.innerHTML = `
      <div class="loy-stats">
        <div class="loy-stat"><span>Миний оноо</span><strong>${num(u.points)}</strong></div>
        <div class="loy-stat"><span>Идэвхтэй купон</span><strong>${active.length}</strong></div>
        <div class="loy-stat"><span>Нийт худалдан авалт</span><strong>${fmt(u.spent)}</strong></div>
      </div>

      <div class="loy-progress">
        <div class="loy-progress-top">
          <span>${next ? `«${esc(next.label)}» хүртэл ${num(next.cost - u.points)} оноо дутуу` : 'Бүх купоныг авах боломжтой! 🎉'}</span>
          <span>${pct}%</span>
        </div>
        <div class="f-progress-wrap"><div class="f-progress-bar" style="width:${pct}%"></div></div>
      </div>

      <h4 class="loy-sub">Оноогоо купон болгох</h4>
      <div class="loy-rewards">
        ${CONFIG.rewards
          .map(
            (r) => `
          <div class="loy-reward ${u.points >= r.cost ? 'can' : ''}">
            <strong>${r.percent}%</strong>
            <span>${esc(r.label)}</span>
            <em>${num(r.cost)} оноо</em>
            <button type="button" class="bw-btn primary" data-redeem="${r.id}" ${u.points < r.cost ? 'disabled' : ''}>
              ${u.points < r.cost ? 'Оноо хүрэлцэхгүй' : 'Купон авах'}
            </button>
          </div>`
          )
          .join('')}
      </div>

      <h4 class="loy-sub">Миний купонууд</h4>
      ${
        u.coupons.length
          ? `<div class="loy-coupons">${u.coupons
              .map(
                (c) => `
            <div class="loy-coupon ${c.used ? 'is-used' : ''}">
              <div class="loy-coupon-val">${c.percent ? c.percent + '%' : '🎁'}</div>
              <div class="loy-coupon-info">
                <strong>${esc(c.label)}</strong>
                <small>${esc(c.source)} · ${dateStr(c.createdAt)}</small>
                <button type="button" class="loy-code" data-copy="${esc(c.code)}" title="Хуулах">${esc(c.code)}</button>
              </div>
              <span class="loy-coupon-status">${c.used ? 'Ашигласан' : 'Идэвхтэй'}</span>
            </div>`
              )
              .join('')}</div>`
          : '<p class="loy-empty">Одоогоор купон алга. Оноогоо солих эсвэл сугалаанаас хожоорой.</p>'
      }

      <div class="loy-foot">
        <a href="./lottery.html" class="bw-btn admin">🎰 Сугалаа эргүүлэх (${CONFIG.spinCost} оноо)</a>
      </div>

      <h4 class="loy-sub">Онооны түүх</h4>
      ${
        u.history.length
          ? `<ul class="loy-history">${u.history
              .slice(0, 8)
              .map(
                (h) => `
            <li><span>${esc(h.text)}<small>${dateStr(h.date)}</small></span>
              ${h.delta ? `<b class="${h.delta > 0 ? 'plus' : 'minus'}">${h.delta > 0 ? '+' : ''}${num(h.delta)}</b>` : ''}
            </li>`
              )
              .join('')}</ul>`
          : '<p class="loy-empty">Түүх хоосон байна.</p>'
      }`;
  }

  function enhanceOrderForm() {
    const form = document.getElementById('orderForm');
    if (!form || document.getElementById('orderProduct')) return;
    const products = productsFromCards();
    const submit = form.querySelector('button[type="submit"]');
    const phoneI = document.getElementById('orderPhone');
    const typeSel = document.getElementById('orderType');

    const groups = {};
    products.forEach((p) => (groups[p.type || 'Бусад'] = groups[p.type || 'Бусад'] || []).push(p));

    const html = `
      <div class="two-col">
        <div class="form-field">
          <label for="orderProduct">БҮТЭЭГДЭХҮҮН</label>
          <select id="orderProduct">
            <option value="">— Бараа сонгоно уу —</option>
            ${Object.entries(groups)
              .map(
                ([g, list]) =>
                  `<optgroup label="${esc(g)}">${list
                    .map((p) => `<option value="${p.i}">${esc(p.title)} — ${fmt(p.price)}</option>`)
                    .join('')}</optgroup>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-field">
          <label for="orderCoupon">КУПОН</label>
          <select id="orderCoupon"></select>
        </div>
      </div>
      <div id="orderSummary" class="order-summary"></div>`;
    form.insertBefore(document.createRange().createContextualFragment(html), submit);

    const note = document.createElement('p');
    note.id = 'loyaltyOrderNote';
    note.className = 'form-note loy-note';
    note.setAttribute('aria-live', 'polite');
    form.appendChild(note);

    const sel = document.getElementById('orderProduct');
    const cSel = document.getElementById('orderCoupon');
    const box = document.getElementById('orderSummary');
    const selected = () => (sel.value === '' ? null : products[Number(sel.value)]);

    function fillCoupons() {
      const phone = normPhone(phoneI?.value);
      const prev = cSel.value;
      if (!validPhone(phone)) {
        cSel.innerHTML = '<option value="">Утсаа оруулбал купон харагдана</option>';
        return;
      }
      const list = API.get(phone).coupons.filter((c) => !c.used && c.percent > 0);
      cSel.innerHTML =
        `<option value="">${list.length ? 'Купон ашиглахгүй' : 'Ашиглах купон алга'}</option>` +
        list.map((c) => `<option value="${esc(c.code)}">${c.percent}% хөнгөлөлт — ${esc(c.code)}</option>`).join('');
      if (list.some((c) => c.code === prev)) cSel.value = prev;
      else if (list.length && prev === '' && !cSel.dataset.touched) {
        // хамгийн өндөр хувьтай купоныг автоматаар санал болгоно
        cSel.value = list.slice().sort((a, b) => b.percent - a.percent)[0].code;
      }
    }

    function summary() {
      const p = selected();
      if (!p) {
        box.innerHTML = '<span class="loy-muted">Бараа сонговол үнэ, купоны хөнгөлөлт, авах оноо энд бодогдоно.</span>';
        return;
      }
      const phone = normPhone(phoneI?.value);
      const c = validPhone(phone) && API.get(phone).coupons.find((x) => x.code === cSel.value && !x.used);
      const pct = c ? c.percent : 0;
      const disc = Math.round((p.price * pct) / 100);
      const final = p.price - disc;
      const pts = earnFor(final);
      box.innerHTML = `
        <div><span>Үнэ</span><b>${pct ? `<s>${fmt(p.price)}</s>` : fmt(p.price)}</b></div>
        ${pct ? `<div class="disc"><span>Купоны хөнгөлөлт (${pct}%)</span><b>−${fmt(disc)}</b></div>` : ''}
        <div class="total"><span>Төлөх дүн</span><b>${fmt(final)}</b></div>
        <div class="pts"><span>Авах оноо${final >= CONFIG.bigPurchase ? ` <em>×${CONFIG.bigMultiplier} бонус</em>` : ''}</span><b>+${num(pts)}</b></div>`;
    }

    API.selectProduct = (title) => {
      const p = products.find((x) => x.title === title);
      if (!p) return;
      sel.value = String(p.i);
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById('order-section')?.scrollIntoView({ behavior: 'smooth' });
    };

    sel.addEventListener('change', () => {
      const p = selected();
      if (p && typeSel && Array.from(typeSel.options).some((o) => o.value === p.type)) {
        typeSel.value = p.type;
        typeSel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      summary();
    });
    cSel.addEventListener('change', () => {
      cSel.dataset.touched = '1';
      summary();
    });
    phoneI?.addEventListener('input', () => {
      fillCoupons();
      summary();
    });
    if (phoneI && !phoneI.value && validPhone(API.current())) phoneI.value = API.current();
    document.addEventListener('bilig:loyalty', () => {
      fillCoupons();
      summary();
    });
    form.addEventListener('reset', () =>
      setTimeout(() => {
        delete cSel.dataset.touched;
        fillCoupons();
        summary();
      })
    );

    let lock = false;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (lock) return;
      const name = document.getElementById('orderName')?.value.trim();
      const phone = normPhone(phoneI?.value);
      const p = selected();
      if (!name || !validPhone(phone)) {
        note.textContent = '';
        return; // алдааны мессежийг main.js харуулна
      }
      if (!p) {
        note.textContent = 'ℹ️ Оноо авахын тулд «Бүтээгдэхүүн» талбараас бараагаа сонгоно уу.';
        return;
      }
      const res = API.recordPurchase(phone, { name, title: p.title, price: p.price, couponCode: cSel.value });
      if (!res) return;
      lock = true;
      setTimeout(() => (lock = false), 4000);
      note.innerHTML =
        `✅ Захиалга бүртгэгдлээ. ${res.discount ? `Купоны хөнгөлөлт: <b>−${fmt(res.discount)}</b>. ` : ''}` +
        `Төлөх дүн: <b>${fmt(res.final)}</b> · <b>+${num(res.earned)} оноо</b> нэмэгдлээ (нийт ${num(res.total)} оноо).`;
      toast(`🎉 +${num(res.earned)} оноо цуглууллаа!`);
      sel.value = '';
      delete cSel.dataset.touched;
      fillCoupons();
      summary();
    });

    // Картын ар талын «Захиалах» дарахад бараа автоматаар сонгогдоно
    document.addEventListener('click', (e) => {
      const a = e.target.closest('.btn-back-order');
      const card = a?.closest('.prod-card');
      if (card) setTimeout(() => API.selectProduct((card.dataset.title || '').trim()), 0);
    });

    fillCoupons();
    summary();
  }

  function initPage() {
    buildLoyaltySection();
    enhanceOrderForm();
    document.addEventListener('bilig:loyalty', renderLoyalty);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPage);
  else initPage();
})();
