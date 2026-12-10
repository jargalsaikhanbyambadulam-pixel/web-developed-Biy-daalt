(function () {
  const HEART_KEY = 'bilig_heart_saved_v1';
  const USERS_KEY = 'bilig_registered_users_v1';

  function getSavedHearts() {
    try {
      const data = JSON.parse(localStorage.getItem(HEART_KEY) || '[]');
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function setSavedHearts(items) {
    localStorage.setItem(HEART_KEY, JSON.stringify(items));
  }

  function getRegisteredUsers() {
    try {
      const data = JSON.parse(localStorage.getItem(USERS_KEY) || 'null');
      if (Array.isArray(data) && data.length > 0) return data;
    } catch {}

    const defaults = [
      {
        id: 1,
        name: 'Бат-Эрдэнэ',
        phone: '99112233',
        email: 'bat@example.mn',
        filter: 'RO 5-Үе шаттай Ус Шүүгч Картриж',
        replacedDate: '2026-12-05',
        status: 'replaced',
      },
      {
        id: 2,
        name: 'Сарантуяа',
        phone: '88004455',
        email: 'saraa@example.mn',
        filter: 'Идэвхжүүлсэн Нүүрсний Шүүлтүүр',
        replacedDate: '2026-12-10',
        status: 'pending',
      },
      {
        id: 3,
        name: 'Тэмүүлэн',
        phone: '99887766',
        email: 'temuulen@example.mn',
        filter: 'Эрдэсжүүлэгч Шүүлтүүр',
        replacedDate: '2026-12-12',
        status: 'pending',
      },
    ];
    localStorage.setItem(USERS_KEY, JSON.stringify(defaults));
    return defaults;
  }

  function setRegisteredUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function injectTopBarLinks() {
    if (document.getElementById('biligPatchTopBar')) return;

    const bar = document.createElement('div');
    bar.id = 'biligPatchTopBar';
    bar.style.cssText = [
      'position:sticky',
      'top:0',
      'z-index:99999',
      'display:flex',
      'flex-wrap:wrap',
      'justify-content:space-between',
      'align-items:center',
      'gap:8px',
      'padding:8px 18px',
      'background:linear-gradient(90deg, rgba(37,56,140,0.95), rgba(110,66,193,0.95), rgba(219,74,152,0.95))',
      'backdrop-filter:blur(12px)',
      'border-bottom:1px solid rgba(255,255,255,0.2)',
      'font-family:system-ui,-apple-system,sans-serif',
    ].join(';');

    bar.innerHTML = `
      <span style="color:#fff;font-size:13px;font-weight:700;">Билиг Ус — Хэрэглэгч & Админ портал</span>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        <a href="./user-portal.html" style="padding:6px 12px;border-radius:999px;background:rgba(255,255,255,0.18);color:#fff;text-decoration:none;font-size:12px;font-weight:700;">Хэрэглэгчийн хэсэг</a>
        <a href="./admin-login.html" style="padding:6px 12px;border-radius:999px;background:#fff;color:#6d28d9;text-decoration:none;font-size:12px;font-weight:800;">🛡️ Админаар нэвтрэх</a>
        <a href="./admin-portal.html" style="padding:6px 12px;border-radius:999px;background:rgba(255,255,255,0.18);color:#fff;text-decoration:none;font-size:12px;font-weight:700;">Админ самбар</a>
      </div>
    `;

    document.body.prepend(bar);
  }

  function injectAdminButtonBesideAuth() {
    if (document.getElementById('biligPatchAdminBesideBtn')) return;
    const btns = Array.from(document.querySelectorAll('button, a'));
    const regBtn = btns.find((el) => (el.textContent || '').replace(/\s+/g, ' ').trim().includes('Бүртгүүлэх'));
    const loginBtn = btns.find((el) => (el.textContent || '').replace(/\s+/g, ' ').trim().includes('Нэвтрэх'));
    const target = regBtn || loginBtn;
    if (!target || !target.parentElement) return;

    const a = document.createElement('a');
    a.id = 'biligPatchAdminBesideBtn';
    a.href = './admin-login.html';
    a.textContent = '🛡️ Админаар нэвтрэх';
    a.style.cssText = [
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      'padding:11px 16px',
      'border-radius:14px',
      'background:linear-gradient(135deg,#ec4899,#8b5cf6)',
      'color:#fff',
      'text-decoration:none',
      'font-weight:700',
      'font-size:13px',
      'white-space:nowrap',
      'box-shadow:0 6px 18px rgba(236,72,153,0.3)',
    ].join(';');

    target.parentElement.style.display = 'flex';
    target.parentElement.style.flexWrap = 'wrap';
    target.parentElement.style.gap = '10px';
    target.insertAdjacentElement('afterend', a);
  }

  function getCardMeta(el, idx) {
    const card =
      el.closest('article, .card, .product-card, .item, [class*="card"]') ||
      el.parentElement?.parentElement ||
      document.body;
    const heading = card.querySelector('h1, h2, h3, h4, .title, [class*="title"]');
    const title = (heading?.textContent || '').trim() || `Бүтээгдэхүүн #${idx + 1}`;
    const lines = (card.innerText || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const price = lines.find((l) => l.includes('₮')) || '';
    return { key: `${title}__${price}__${idx}`, title, price };
  }

  function findHearts() {
    const result = [];
    document.querySelectorAll('button, [role="button"], span, i, svg, a').forEach((el) => {
      if (el.closest('#biligPatchTopBar, #biligPatchSavedBox, #biligPatchUsersBox')) return;
      const t = (el.textContent || '').trim();
      const meta = ((el.getAttribute('aria-label') || '') + ' ' + (el.className || '')).toLowerCase();
      if (t === '♡' || t === '♥' || t === '❤' || meta.includes('heart') || meta.includes('wish') || meta.includes('fav')) {
        const clickable =
          el.tagName.toLowerCase() === 'svg' || el.tagName.toLowerCase() === 'path'
            ? el.closest('button, [role="button"], a') || el.parentElement
            : el;
        if (clickable && !result.includes(clickable)) {
          result.push(clickable);
        }
      }
    });
    return result;
  }

  function renderSavedBox() {
    const items = getSavedHearts();
    let box = document.getElementById('biligPatchSavedBox');
    if (!box) {
      box = document.createElement('section');
      box.id = 'biligPatchSavedBox';
      box.style.cssText = [
        'max-width:1180px',
        'margin:20px auto',
        'padding:18px 20px',
        'border-radius:18px',
        'background:linear-gradient(135deg, rgba(240,244,255,0.96), rgba(250,238,252,0.96))',
        'color:#1e2442',
        'border:1px solid rgba(139,92,246,0.3)',
        'box-shadow:0 12px 30px rgba(45,35,95,0.16)',
        'font-family:system-ui,-apple-system,sans-serif',
      ].join(';');
      document.body.appendChild(box);
    }

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong>♥ Хадгалсан бүтээгдэхүүн (${items.length})</strong>
        <button id="biligClearHeartsBtn" type="button" style="padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#1e2442;cursor:pointer;font-weight:700;font-size:12px;">Цэвэрлэх</button>
      </div>
      ${
        items.length === 0
          ? '<div style="font-size:13px;color:#556080;">Зүрх (♡) дүрс дээр дарж хүссэн бүтээгдэхүүнээ хадгална уу.</div>'
          : `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
              ${items
                .map(
                  (it, idx) => `
                  <div style="padding:10px 12px;border-radius:12px;background:#fff;border:1px solid rgba(139,92,246,0.2);display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <div>
                      <div style="font-weight:700;font-size:13px;">${it.title}</div>
                      <div style="font-size:12px;color:#8b5cf6;font-weight:700;">${it.price || ''}</div>
                    </div>
                    <button type="button" data-del-heart="${idx}" style="padding:4px 8px;border-radius:8px;border:none;background:#ffe3e3;color:#c92a2a;cursor:pointer;font-weight:700;">✕</button>
                  </div>
                `
                )
                .join('')}
            </div>`
      }
    `;

    document.getElementById('biligClearHeartsBtn')?.addEventListener('click', () => {
      setSavedHearts([]);
      bindHearts();
      renderSavedBox();
    });

    box.querySelectorAll('[data-del-heart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-del-heart'));
        setSavedHearts(getSavedHearts().filter((_, idx) => idx !== i));
        bindHearts();
        renderSavedBox();
      });
    });
  }

  function bindHearts() {
    const savedKeys = new Set(getSavedHearts().map((x) => x.key));
    const hearts = findHearts();

    hearts.forEach((btn, idx) => {
      const meta = getCardMeta(btn, idx);
      const active = savedKeys.has(meta.key);
      btn.style.cursor = 'pointer';
      btn.style.color = active ? '#ec4899' : '';
      if (btn.textContent && (btn.textContent.trim() === '♡' || btn.textContent.trim() === '♥')) {
        btn.textContent = active ? '♥' : '♡';
      }

      if (!btn.dataset.patchHeartBound) {
        btn.dataset.patchHeartBound = '1';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const cur = getSavedHearts();
          const pos = cur.findIndex((x) => x.key === meta.key);
          if (pos >= 0) cur.splice(pos, 1);
          else cur.push(meta);
          setSavedHearts(cur);
          bindHearts();
          renderSavedBox();
        });
      }
    });
  }

  function renderRegisteredUsersPanel() {
    if (document.getElementById('biligPatchUsersBox')) return;
    const box = document.createElement('section');
    box.id = 'biligPatchUsersBox';
    box.style.cssText = [
      'max-width:1180px',
      'margin:20px auto 40px',
      'padding:18px 20px',
      'border-radius:18px',
      'background:linear-gradient(135deg, rgba(240,244,255,0.96), rgba(250,238,252,0.96))',
      'color:#1e2442',
      'border:1px solid rgba(139,92,246,0.3)',
      'box-shadow:0 12px 30px rgba(45,35,95,0.16)',
      'font-family:system-ui,-apple-system,sans-serif',
    ].join(';');

    document.body.appendChild(box);

    function draw() {
      const users = getRegisteredUsers();
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <div>
            <strong>Бүртгэлтэй хэрэглэгчид & Шүүлтүүр солих бүртгэл (${users.length})</strong>
            <div style="font-size:12px;color:#556080;">Ногоон = Сольсон · Улаан = Солиогүй / Сануулга илгээх</div>
          </div>
          <a href="./admin-login.html" style="padding:7px 12px;border-radius:10px;background:linear-gradient(135deg,#ec4899,#8b5cf6);color:#fff;text-decoration:none;font-size:12px;font-weight:700;">Админаар нэвтрэх</a>
        </div>

        <form id="biligAddUserForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px;">
          <input id="buName" type="text" placeholder="Хэрэглэгчийн нэр" required style="padding:8px;border-radius:8px;border:1px solid #cbd5e1;" />
          <input id="buPhone" type="text" placeholder="Утас" required style="padding:8px;border-radius:8px;border:1px solid #cbd5e1;" />
          <input id="buEmail" type="email" placeholder="Имэйл" required style="padding:8px;border-radius:8px;border:1px solid #cbd5e1;" />
          <input id="buFilter" type="text" placeholder="Шүүлтүүрийн нэр" value="RO 5-Үе шаттай шүүлтүүр" style="padding:8px;border-radius:8px;border:1px solid #cbd5e1;" />
          <button type="submit" style="padding:8px 12px;border-radius:8px;border:none;background:#5568e8;color:#fff;font-weight:700;cursor:pointer;">+ Бүртгэл нэмэх</button>
        </form>

        <div style="display:grid;gap:8px;">
          ${users
            .map((u, idx) => {
              const isReplaced = u.status === 'replaced';
              return `
                <div style="padding:10px 12px;border-radius:12px;background:${isReplaced ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)'};border:1px solid ${isReplaced ? 'rgba(22,163,74,0.35)' : 'rgba(220,38,38,0.35)'};display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                  <div>
                    <strong>${u.name}</strong> (${u.phone} · ${u.email}) — <em>${u.filter}</em> · Огноо: <strong>${u.replacedDate}</strong> ·
                    <strong style="color:${isReplaced ? '#15803d' : '#b91c1c'}">${isReplaced ? 'Сольсон' : 'Солиогүй'}</strong>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button type="button" data-toggle-user="${idx}" style="padding:6px 10px;border-radius:8px;border:none;background:#1e2442;color:#fff;cursor:pointer;font-size:12px;font-weight:700;">Төлөв сэлгэх</button>
                    <button type="button" data-remind-user="${idx}" style="padding:6px 10px;border-radius:8px;border:none;background:#8b5cf6;color:#fff;cursor:pointer;font-size:12px;font-weight:700;">Сануулах</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;

      document.getElementById('biligAddUserForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const list = getRegisteredUsers();
        list.push({
          id: Date.now(),
          name: document.getElementById('buName').value.trim(),
          phone: document.getElementById('buPhone').value.trim(),
          email: document.getElementById('buEmail').value.trim(),
          filter: document.getElementById('buFilter').value.trim() || 'Ус шүүгч',
          replacedDate: new Date().toISOString().slice(0, 10),
          status: 'pending',
        });
        setRegisteredUsers(list);
        draw();
      });

      box.querySelectorAll('[data-toggle-user]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.getAttribute('data-toggle-user'));
          const list = getRegisteredUsers();
          if (list[i]) {
            list[i].status = list[i].status === 'replaced' ? 'pending' : 'replaced';
            setRegisteredUsers(list);
            draw();
          }
        });
      });

      box.querySelectorAll('[data-remind-user]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.getAttribute('data-remind-user'));
          const u = getRegisteredUsers()[i];
          if (u) {
            alert(`${u.name} хэрэглэгчийн ${u.email} болон ${u.phone} дугаар руу дараагийн солих сануулга илгээгдлээ!`);
          }
        });
      });
    }

    draw();
  }

  function runAll() {
    injectTopBarLinks();
    injectAdminButtonBesideAuth();
    bindHearts();
    renderSavedBox();
    renderRegisteredUsersPanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAll);
  } else {
    runAll();
  }
  setTimeout(runAll, 600);
})

(function () {
  const ADMIN_USER = 'admin';
  const ADMIN_PASS = 'bilig2026';
  const ADMIN_SESSION_KEY = 'bilig_admin_auth_v1';
  const RECORDS_KEY = 'bilig_registered_users_v1';
  const PRODUCTS_KEY = 'bilig_admin_products_v1';

  function loadRecords() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECORDS_KEY) || 'null');
      if (Array.isArray(raw) && raw.length) return raw;
    } catch {}
    const seed = [
      {
        id: 1,
        name: 'Бат-Эрдэнэ',
        phone: '99112233',
        email: 'bat@example.mn',
        filter: 'RO 5-Үе шаттай Ус Шүүгч Картриж',
        purchasedDate: '2026-06-05',
        nextReplaceDate: '2026-12-05',
        status: 'replaced',
      },
      {
        id: 2,
        name: 'Сарантуяа',
        phone: '88004455',
        email: 'saraa@example.mn',
        filter: 'Идэвхжүүлсэн Нүүрсний Шүүлтүүр',
        purchasedDate: '2026-08-10',
        nextReplaceDate: '2026-12-10',
        status: 'pending',
      },
      {
        id: 3,
        name: 'Тэмүүлэн',
        phone: '99887766',
        email: 'temuulen@example.mn',
        filter: 'Эрдэсжүүлэгч Шүүлтүүр',
        purchasedDate: '2026-08-12',
        nextReplaceDate: '2026-12-12',
        status: 'pending',
      },
    ];
    localStorage.setItem(RECORDS_KEY, JSON.stringify(seed));
    return seed;
  }

  function saveRecords(list) {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(list));
  }

  function loadProducts() {
    try {
      const raw = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || 'null');
      if (Array.isArray(raw) && raw.length) return raw;
    } catch {}
    const seed = [
      { id: 1, title: 'RO 5-Үе шаттай Ус Шүүгч Картриж', price: 85000, discount: 15 },
      { id: 2, title: 'Идэвхжүүлсэн Нүүрсний Шүүлтүүр', price: 42000, discount: 20 },
    ];
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(seed));
    return seed;
  }

  function saveProducts(list) {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(list));
  }

  function buildAdminWorkspaceHtml() {
    const records = loadRecords();
    const products = loadProducts();
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();

    let calCells = '';
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const matched = records.filter((r) => r.nextReplaceDate === iso || r.purchasedDate === iso);
      const hasPending = matched.some((r) => r.status !== 'replaced');
      const hasReplaced = matched.some((r) => r.status === 'replaced');

      let bg = 'rgba(255,255,255,0.05)';
      let border = 'rgba(255,255,255,0.12)';
      if (hasPending) {
        bg = 'rgba(239,68,68,0.22)';
        border = 'rgba(248,113,113,0.75)';
      } else if (hasReplaced) {
        bg = 'rgba(34,197,94,0.22)';
        border = 'rgba(74,222,128,0.75)';
      }

      const labels = matched
        .map((r) => `<div style="font-size:10px;line-height:1.2;margin-top:2px;">${r.name}: ${r.status === 'replaced' ? 'Сольсон' : 'Солиогүй'}</div>`)
        .join('');

      calCells += `
        <div style="min-height:54px;padding:5px;border-radius:8px;background:${bg};border:1px solid ${border};color:#fff;">
          <div style="font-size:11px;font-weight:700;">${d}</div>
          ${labels}
        </div>
      `;
    }

    return `
      <div id="biligAdminInsideModal" style="margin-top:14px;padding:16px;border-radius:16px;background:rgba(17,13,38,0.94);border:1px solid rgba(236,72,153,0.45);color:#f8fafc;max-height:72vh;overflow-y:auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <div>
            <span style="display:inline-block;padding:2px 8px;border-radius:999px;background:linear-gradient(135deg,#ec4899,#8b5cf6);font-size:11px;font-weight:700;">АДМИН ХЯНАЛТ</span>
            <h3 style="margin:4px 0 0;font-size:17px;">Хэрэглэгчид & Шүүлтүүр солих мэдээлэл</h3>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="biligTryDueBtn" type="button" style="padding:6px 10px;border-radius:8px;border:none;background:#8b5cf6;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Хугацаа болсонд сануулга (Try)</button>
            <button id="biligAdminLogoutInsideBtn" type="button" style="padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.25);background:transparent;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Гарах</button>
          </div>
        </div>

        <div style="margin-bottom:14px;">
          <div style="font-size:13px;font-weight:700;margin-bottom:6px;">
            ${y} оны ${m + 1}-р сар — <span style="color:#4ade80;">■ Ногоон: Сольсон</span> · <span style="color:#f87171;">■ Улаан: Солиогүй</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;">${calCells}</div>
        </div>

        <form id="biligAddRecordInsideForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;margin-bottom:12px;">
          <input id="arName" type="text" placeholder="Нэр" required style="padding:7px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;" />
          <input id="arPhone" type="text" placeholder="Утас" required style="padding:7px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;" />
          <input id="arEmail" type="email" placeholder="Имэйл" required style="padding:7px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;" />
          <input id="arDate" type="date" value="${new Date().toISOString().slice(0, 10)}" style="padding:7px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;" />
          <button type="submit" style="padding:7px 10px;border-radius:8px;border:none;background:linear-gradient(135deg,#ec4899,#8b5cf6);color:#fff;font-weight:700;cursor:pointer;">+ Нэмэх</button>
        </form>

        <div style="display:grid;gap:6px;margin-bottom:14px;">
          ${records
            .map((r, idx) => {
              const ok = r.status === 'replaced';
              return `
                <div style="padding:8px 10px;border-radius:10px;background:${ok ? 'rgba(34,197,94,0.14)' : 'rgba(239,68,68,0.14)'};border:1px solid ${ok ? 'rgba(74,222,128,0.4)' : 'rgba(248,113,113,0.4)'};display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;font-size:12px;">
                  <div>
                    <strong>${r.name}</strong> (${r.phone} / ${r.email}) — <em>${r.filter}</em> · Огноо: <strong>${r.nextReplaceDate}</strong> ·
                    <strong style="color:${ok ? '#4ade80' : '#f87171'}">${ok ? 'Сольсон' : 'Солиогүй'}</strong>
                  </div>
                  <div style="display:flex;gap:4px;">
                    <button type="button" data-ar-toggle="${idx}" style="padding:4px 8px;border-radius:6px;border:none;background:#fff;color:#111;font-weight:700;cursor:pointer;">${ok ? 'Солиогүй болгох' : 'Сольсон болгох'}</button>
                    <button type="button" data-ar-remind="${idx}" style="padding:4px 8px;border-radius:6px;border:none;background:#8b5cf6;color:#fff;font-weight:700;cursor:pointer;">Сануулах</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div style="border-top:1px solid rgba(255,255,255,0.14);padding-top:10px;">
          <div style="font-size:13px;font-weight:700;margin-bottom:6px;">Бүтээгдэхүүн нэмэх / устгах (${products.length})</div>
          <form id="biligAddProdInsideForm" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
            <input id="apTitle" type="text" placeholder="Шинэ бүтээгдэхүүн" required style="flex:1;min-width:140px;padding:6px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;" />
            <input id="apPrice" type="number" placeholder="Үнэ ₮" value="55000" required style="width:95px;padding:6px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;" />
            <button type="submit" style="padding:6px 10px;border-radius:8px;border:none;background:#22c55e;color:#fff;font-weight:700;cursor:pointer;">+ Бараа</button>
          </form>
          ${products
            .map(
              (p, idx) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:12px;">
                <span>${p.title} — <strong>${Number(p.price).toLocaleString('mn-MN')} ₮</strong></span>
                <button type="button" data-ap-del="${idx}" style="padding:3px 8px;border-radius:6px;border:none;background:#ef4444;color:#fff;font-weight:700;cursor:pointer;">Устгах</button>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function enhanceLoginModal() {
    const allNodes = Array.from(document.querySelectorAll('div, section, dialog, form'));
    const modal = allNodes.find((el) => {
      const txt = (el.textContent || '');
      const hasEmail = !!el.querySelector('input[type="email"], input[placeholder*="example.com"], input[placeholder*="имэйл" i]');
      const hasPass = !!el.querySelector('input[type="password"]');
      return hasEmail && hasPass && txt.includes('Нэвтрэх') && el.offsetHeight > 180;
    });

    if (!modal) return;

    if (!document.getElementById('biligSwitchToAdminBtn')) {
      const passInput = modal.querySelector('input[type="password"]');
      const submitBtn = modal.querySelector('button[type="submit"]') || Array.from(modal.querySelectorAll('button')).find((b) => (b.textContent || '').includes('Нэвтрэх'));

      const bar = document.createElement('div');
      bar.id = 'biligAdminSwitchBar';
      bar.style.cssText = 'margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.16);display:flex;flex-direction:column;gap:8px;';

      const toggleBtn = document.createElement('button');
      toggleBtn.id = 'biligSwitchToAdminBtn';
      toggleBtn.type = 'button';
      toggleBtn.textContent = '🛡️ Админаар нэвтрэх (admin / bilig2026)';
      toggleBtn.style.cssText = 'width:100%;padding:10px 14px;border-radius:12px;border:1px solid rgba(236,72,153,0.5);background:linear-gradient(135deg,#ec4899,#8b5cf6);color:#fff;font-weight:700;font-size:13px;cursor:pointer;';

      const adminLoginBox = document.createElement('div');
      adminLoginBox.id = 'biligAdminCredBox';
      adminLoginBox.style.cssText = 'display:none;gap:6px;flex-direction:column;padding:10px;border-radius:12px;background:rgba(15,12,35,0.9);border:1px solid rgba(236,72,153,0.35);';
      adminLoginBox.innerHTML = `
        <input id="biligAdmUser" type="text" placeholder="Админ нэр (admin)" value="admin" style="padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;" />
        <input id="biligAdmPass" type="password" placeholder="Нууц үг (bilig2026)" value="bilig2026" style="padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;" />
        <button id="biligAdmSubmitBtn" type="button" style="padding:8px 12px;border-radius:8px;border:none;background:#22c55e;color:#fff;font-weight:700;cursor:pointer;">Админ цонх руу нэвтрэх →</button>
        <div id="biligAdmErr" style="font-size:12px;color:#f87171;"></div>
      `;

      toggleBtn.addEventListener('click', () => {
        adminLoginBox.style.display = adminLoginBox.style.display === 'none' ? 'flex' : 'none';
      });

      adminLoginBox.querySelector('#biligAdmSubmitBtn').addEventListener('click', () => {
        const u = document.getElementById('biligAdmUser').value.trim();
        const p = document.getElementById('biligAdmPass').value;
        if (u === ADMIN_USER && p === ADMIN_PASS) {
          sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
          renderInsideModal(modal);
        } else {
          document.getElementById('biligAdmErr').textContent = 'Нэр эсвэл нууц үг буруу байна (admin / bilig2026).';
        }
      });

      bar.appendChild(toggleBtn);
      bar.appendChild(adminLoginBox);

      if (submitBtn && submitBtn.parentElement) {
        submitBtn.insertAdjacentElement('afterend', bar);
      } else if (passInput && passInput.parentElement) {
        passInput.parentElement.appendChild(bar);
      } else {
        modal.appendChild(bar);
      }
    }

    if (sessionStorage.getItem(ADMIN_SESSION_KEY) === '1') {
      renderInsideModal(modal);
    }
  }

  function renderInsideModal(modal) {
    let existing = document.getElementById('biligAdminInsideModal');
    if (existing) existing.remove();

    const wrapper = document.createElement('div');
    wrapper.innerHTML = buildAdminWorkspaceHtml();
    modal.appendChild(wrapper.firstElementChild);

    document.getElementById('biligAdminLogoutInsideBtn')?.addEventListener('click', () => {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      document.getElementById('biligAdminInsideModal')?.remove();
    });

    document.getElementById('biligTryDueBtn')?.addEventListener('click', () => {
      const list = loadRecords();
      const due = list.filter((r) => r.status !== 'replaced');
      alert(`Туршилт амжилттай: ${due.length} хэрэглэгчийн имэйл/утас руу шүүлтүүр солих сануулга илгээгдлээ!`);
    });

    document.getElementById('biligAddRecordInsideForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const list = loadRecords();
      list.push({
        id: Date.now(),
        name: document.getElementById('arName').value.trim(),
        phone: document.getElementById('arPhone').value.trim(),
        email: document.getElementById('arEmail').value.trim(),
        filter: 'RO 5-Үе шаттай Ус Шүүгч Картриж',
        purchasedDate: new Date().toISOString().slice(0, 10),
        nextReplaceDate: document.getElementById('arDate').value || new Date().toISOString().slice(0, 10),
        status: 'pending',
      });
      saveRecords(list);
      renderInsideModal(modal);
    });

    document.querySelectorAll('[data-ar-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-ar-toggle'));
        const list = loadRecords();
        if (list[idx]) {
          list[idx].status = list[idx].status === 'replaced' ? 'pending' : 'replaced';
          saveRecords(list);
          renderInsideModal(modal);
        }
      });
    });

    document.querySelectorAll('[data-ar-remind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-ar-remind'));
        const u = loadRecords()[idx];
        if (u) alert(`${u.name} (${u.email} / ${u.phone}) хэрэглэгчид дараагийн шүүлтүүр солих огноо (${u.nextReplaceDate}) сануулагдлаа.`);
      });
    });

    document.getElementById('biligAddProdInsideForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const prods = loadProducts();
      prods.push({
        id: Date.now(),
        title: document.getElementById('apTitle').value.trim(),
        price: Number(document.getElementById('apPrice').value) || 45000,
        discount: 10,
      });
      saveProducts(prods);
      renderInsideModal(modal);
    });

    document.querySelectorAll('[data-ap-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-ap-del'));
        const prods = loadProducts().filter((_, i) => i !== idx);
        saveProducts(prods);
        renderInsideModal(modal);
      });
    });
  }

  const obs = new MutationObserver(() => {
    enhanceLoginModal();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', enhanceLoginModal);
})();