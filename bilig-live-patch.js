(function () {
  const ADMIN_EMAIL = 'admin@bilig.mn';
  const ADMIN_PASS = 'Bileg2026';
  const ADMIN_FLAG_KEY = 'bilig_admin_session_v2';
  const HEART_KEY = 'bilig_heart_saved_v1';
  const RECORDS_KEY = 'bilig_admin_records_v5';
  const fmtMnt = (n) => Number(n || 0).toLocaleString('mn-MN') + ' ₮';

  function isAdminActive() {
    const q = (new URLSearchParams(window.location.search).get('user') || '').trim().toLowerCase();
    return q === ADMIN_EMAIL || sessionStorage.getItem(ADMIN_FLAG_KEY) === '1';
  }

  function getHearts() {
    try {
      const d = JSON.parse(localStorage.getItem(HEART_KEY) || '[]');
      return Array.isArray(d) ? d : [];
    } catch {
      return [];
    }
  }

  function setHearts(items) {
    localStorage.setItem(HEART_KEY, JSON.stringify(items));
  }

  function getRecords() {
    try {
      const d = JSON.parse(localStorage.getItem(RECORDS_KEY) || 'null');
      if (Array.isArray(d) && d.length > 0) return d;
    } catch {}

    const initial = [
      {
        id: 1,
        name: 'Бат-Эрдэнэ',
        phone: '99112233',
        email: 'bat@example.mn',
        filter: 'Тунадас шүүгч (Sediment)',
        replacedDate: '2026-12-05',
        nextReplaceDate: '2027-01-05',
        paidAmount: 45000,
        replaced: true,
        photo: '',
      },
      {
        id: 2,
        name: 'Сарантуяа',
        phone: '88004455',
        email: 'saraa@example.mn',
        filter: 'Идэвхжүүлсэн нүүрс (Pre-Carbon)',
        replacedDate: '2026-10-31',
        nextReplaceDate: '2026-12-10',
        paidAmount: 68000,
        replaced: false,
        photo: '',
      },
      {
        id: 3,
        name: 'Тэмүүлэн',
        phone: '99887766',
        email: 'temuulen@example.mn',
        filter: 'RO / Эрдэсжүүлэгч (Post-Carbon)',
        replacedDate: '2026-10-31',
        nextReplaceDate: '2026-12-12',
        paidAmount: 92000,
        replaced: false,
        photo: '',
      },
    ];
    localStorage.setItem(RECORDS_KEY, JSON.stringify(initial));
    return initial;
  }

  function setRecords(list) {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(list));
  }

  // 3. Шүүлтүүрээ солиогүй бол анхааруулга мэдэгдэл өгөх баннер
  function renderUnreplacedAlertBanner() {
    const records = getRecords();
    const unreplaced = records.filter((r) => !r.replaced);
    let banner = document.getElementById('biligUnreplacedAlertBanner');

    if (unreplaced.length === 0) {
      if (banner) banner.remove();
      return;
    }

    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'biligUnreplacedAlertBanner';
      document.body.prepend(banner);
    }

    const names = unreplaced.map((u) => `${u.name} (${u.filter})`).join(', ');
    banner.style.cssText = [
      'position:sticky',
      'top:0',
      'z-index:99999',
      'padding:11px 18px',
      'background:linear-gradient(90deg, rgba(220,38,38,0.95), rgba(219,39,119,0.95), rgba(124,58,237,0.95))',
      'color:#ffffff',
      'display:flex',
      'justify-content:space-between',
      'align-items:center',
      'flex-wrap:wrap',
      'gap:10px',
      'font-family:system-ui,-apple-system,sans-serif',
      'font-size:13px',
      'box-shadow:0 8px 24px rgba(190,24,93,0.32)',
    ].join(';');

    banner.innerHTML = `
      <div>
        <strong>⚠️ Шүүлтүүр солиогүй анхааруулга (${unreplaced.length}):</strong>
        <span>Шүүлтүүр солих хугацаа болсон / солиогүй байна — <strong>${names}</strong>.</span>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button id="biligAlertNotifyNowBtn" type="button" style="padding:5px 11px;border-radius:999px;border:none;background:#fff;color:#be185d;font-weight:800;font-size:12px;cursor:pointer;">Мэдэгдэл илгээх</button>
        <button id="biligAlertCloseBtn" type="button" style="padding:4px 9px;border-radius:999px;border:1px solid rgba(255,255,255,0.5);background:transparent;color:#fff;font-weight:700;font-size:12px;cursor:pointer;">✕</button>
      </div>
    `;

    document.getElementById('biligAlertNotifyNowBtn')?.addEventListener('click', () => {
      alert(`Шүүлтүүрээ солиогүй ${unreplaced.length} хэрэглэгчид сануулга мэдэгдэл илгээгдлээ:\n- ${names}`);
    });

    document.getElementById('biligAlertCloseBtn')?.addEventListener('click', () => {
      banner.remove();
    });
  }

  // 1. Зүрх (♡) дарж болдог болгох + хадгалсан барааны самбар
  function getCardInfo(el, idx) {
    const card =
      el.closest('article, .card, .product-card, .item, [class*="card"]') ||
      el.parentElement?.parentElement ||
      document.body;
    const heading = card.querySelector('h1, h2, h3, h4, .title, [class*="title"]');
    const title = (heading?.textContent || '').trim() || `Бүтээгдэхүүн #${idx + 1}`;
    const lines = (card.innerText || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const price = lines.find((l) => l.includes('₮')) || '';
    const imgSrc = card.querySelector('img')?.getAttribute('src') || '';
    return { key: `${title}__${price}__${idx}`, title, price, imgSrc };
  }

  function findHeartElements() {
    const list = [];
    document.querySelectorAll('button, [role="button"], span, i, svg, a').forEach((el) => {
      if (el.closest('#biligUnreplacedAlertBanner, #biligSavedHeartsSection, #biligAdminPanelSection')) return;
      const txt = (el.textContent || '').trim();
      const cls = ((el.getAttribute('aria-label') || '') + ' ' + (el.className || '')).toLowerCase();
      if (txt === '♡' || txt === '♥' || txt === '❤' || cls.includes('heart') || cls.includes('wish') || cls.includes('fav')) {
        const target =
          el.tagName.toLowerCase() === 'svg' || el.tagName.toLowerCase() === 'path'
            ? el.closest('button, [role="button"], a') || el.parentElement
            : el;
        if (target && !list.includes(target)) list.push(target);
      }
    });
    return list;
  }

  function renderSavedHeartsPanel() {
    const items = getHearts();
    let sec = document.getElementById('biligSavedHeartsSection');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'biligSavedHeartsSection';
      sec.style.cssText = [
        'max-width:1160px',
        'margin:18px auto',
        'padding:18px 20px',
        'border-radius:22px',
        'background:linear-gradient(135deg, rgba(224,236,255,0.92), rgba(238,229,255,0.92), rgba(255,228,244,0.92))',
        'backdrop-filter:blur(14px)',
        'color:#1e293b',
        'border:1px solid rgba(255,255,255,0.75)',
        'box-shadow:0 14px 36px rgba(99,102,241,0.16)',
        'font-family:system-ui,-apple-system,sans-serif',
      ].join(';');
      document.body.appendChild(sec);
    }

    sec.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong>♥ Хадгалсан бүтээгдэхүүн (${items.length})</strong>
        <button id="biligClearSavedHeartsBtn" type="button" style="padding:6px 12px;border-radius:10px;border:1px solid rgba(99,102,241,0.3);background:#fff;color:#1e293b;cursor:pointer;font-weight:700;font-size:12px;">Бүгдийг арилгах</button>
      </div>
      ${
        items.length === 0
          ? '<div style="font-size:13px;color:#475569;">Картын зүрх (♡) дээр дарж бүтээгдэхүүн хадгална уу.</div>'
          : `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
              ${items
                .map(
                  (it, idx) => `
                  <div style="padding:10px 12px;border-radius:14px;background:rgba(255,255,255,0.85);border:1px solid rgba(139,92,246,0.22);display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      ${it.imgSrc ? `<img src="${it.imgSrc}" alt="" style="width:38px;height:38px;object-fit:cover;border-radius:8px;" />` : ''}
                      <div>
                        <div style="font-weight:700;font-size:13px;">${it.title}</div>
                        <div style="font-size:12px;color:#db2777;font-weight:700;">${it.price || ''}</div>
                      </div>
                    </div>
                    <button type="button" data-rm-saved="${idx}" style="padding:4px 8px;border-radius:8px;border:none;background:#fee2e2;color:#dc2626;cursor:pointer;font-weight:700;">✕</button>
                  </div>
                `
                )
                .join('')}
            </div>`
      }
    `;

    document.getElementById('biligClearSavedHeartsBtn')?.addEventListener('click', () => {
      setHearts([]);
      bindAllHearts();
      renderSavedHeartsPanel();
    });

    sec.querySelectorAll('[data-rm-saved]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-rm-saved'));
        setHearts(getHearts().filter((_, idx) => idx !== i));
        bindAllHearts();
        renderSavedHeartsPanel();
      });
    });
  }

  function bindAllHearts() {
    const savedKeys = new Set(getHearts().map((x) => x.key));
    const hearts = findHeartElements();

    hearts.forEach((el, idx) => {
      const info = getCardInfo(el, idx);
      const active = savedKeys.has(info.key);
      el.style.cursor = 'pointer';
      el.style.color = active ? '#ec4899' : '';
      if (el.textContent && (el.textContent.trim() === '♡' || el.textContent.trim() === '♥')) {
        el.textContent = active ? '♥' : '♡';
      }

      if (!el.dataset.biligHeartReady) {
        el.dataset.biligHeartReady = '1';
        el.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const cur = getHearts();
          const found = cur.findIndex((x) => x.key === info.key);
          if (found >= 0) cur.splice(found, 1);
          else cur.push(info);
          setHearts(cur);
          bindAllHearts();
          renderSavedHeartsPanel();
        });
      }
    });
  }

  // 2 & 4. Админаар нэвтрэхэд хүмүүсийн сольсон/солиогүй мэдээлэл + зураг нэмэх хэсэг
  function readFileAsDataUrl(file) {
    return new Promise((resolve) => {
      if (!file) return resolve('');
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  }

  function renderAdminUsersSection() {
    if (!isAdminActive()) return;

    const list = getRecords();
    const replacedCnt = list.filter((r) => !!r.replaced).length;
    const unreplacedCnt = list.length - replacedCnt;
    const totalPaid = list.reduce((s, r) => s + Number(r.paidAmount || 0), 0);

    let panel = document.getElementById('biligAdminPanelSection');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'biligAdminPanelSection';
      panel.style.cssText = [
        'max-width:1160px',
        'margin:18px auto 36px',
        'padding:22px',
        'border-radius:24px',
        'background:linear-gradient(135deg, rgba(224,236,255,0.95) 0%, rgba(238,229,255,0.95) 52%, rgba(255,228,244,0.95) 100%)',
        'backdrop-filter:blur(16px)',
        'color:#1e293b',
        'border:1px solid rgba(255,255,255,0.8)',
        'box-shadow:0 18px 44px rgba(99,102,241,0.2)',
        'font-family:system-ui,-apple-system,sans-serif',
      ].join(';');
      document.body.appendChild(panel);
    }

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px;">
        <div>
          <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:linear-gradient(90deg,#3b82f6,#8b5cf6,#ec4899);color:#fff;font-size:11px;font-weight:800;">АДМИН · ХЭРЭГЛЭГЧДИЙН ШҮҮЛТҮҮР СОЛИЛТ</span>
          <h2 style="margin:6px 0 0;font-size:21px;background:linear-gradient(90deg,#2563eb,#7c3aed,#db2777);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">
            Хэрэглэгчдийн шүүлтүүр сольсон / солиогүй мэдээлэл
          </h2>
        </div>
        <button id="biligAdminLogoutBtn" type="button" style="padding:8px 14px;border-radius:12px;border:1px solid rgba(99,102,241,0.3);background:#fff;color:#1e293b;font-weight:700;font-size:12px;cursor:pointer;">Админаас гарах</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:16px;">
        <div style="padding:12px;border-radius:16px;background:rgba(255,255,255,0.85);">
          <div style="font-size:12px;color:#475569;">Нийт хэрэглэгч</div>
          <div style="font-size:20px;font-weight:800;color:#2563eb;">${list.length}</div>
        </div>
        <div style="padding:12px;border-radius:16px;background:rgba(220,252,231,0.9);border:1px solid rgba(34,197,94,0.35);">
          <div style="font-size:12px;color:#15803d;font-weight:700;">Шүүлтүүрээ сольсон</div>
          <div style="font-size:20px;font-weight:800;color:#16a34a;">${replacedCnt}</div>
        </div>
        <div style="padding:12px;border-radius:16px;background:rgba(254,226,226,0.9);border:1px solid rgba(239,68,68,0.35);">
          <div style="font-size:12px;color:#b91c1c;font-weight:700;">Шүүлтүүрээ солиогүй</div>
          <div style="font-size:20px;font-weight:800;color:#dc2626;">${unreplacedCnt}</div>
        </div>
        <div style="padding:12px;border-radius:16px;background:rgba(255,255,255,0.85);">
          <div style="font-size:12px;color:#475569;">Нийт төлбөр</div>
          <div style="font-size:20px;font-weight:800;color:#db2777;">${fmtMnt(totalPaid)}</div>
        </div>
      </div>

      <form id="biligAddRecordWithPhotoForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-bottom:16px;padding:14px;border-radius:16px;background:rgba(255,255,255,0.75);border:1px solid rgba(139,92,246,0.22);">
        <input id="recName" type="text" placeholder="Хэрэглэгчийн нэр" required style="padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;" />
        <input id="recPhone" type="text" placeholder="Утас" required style="padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;" />
        <input id="recEmail" type="email" placeholder="И-мэйл" required style="padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;" />
        <input id="recFilter" type="text" placeholder="Шүүлтүүрийн нэр" value="RO шүүлтүүр" style="padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;" />
        <input id="recPaid" type="number" placeholder="Үнэ (₮)" value="65000" style="padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;" />
        <label style="display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;background:#fff;border:1px dashed #8b5cf6;font-size:12px;font-weight:700;color:#6d28d9;cursor:pointer;">
          <span>📷 Зураг нэмэх</span>
          <input id="recPhotoFile" type="file" accept="image/*" style="display:none;" />
        </label>
        <button type="submit" style="padding:8px 12px;border-radius:10px;border:none;background:linear-gradient(135deg,#3b82f6,#8b5cf6,#ec4899);color:#fff;font-weight:700;cursor:pointer;">+ Бүртгэл нэмэх</button>
      </form>

      <div style="display:grid;gap:10px;">
        ${list
          .map((r, idx) => {
            const ok = !!r.replaced;
            return `
              <div style="padding:13px 15px;border-radius:16px;background:${
                ok
                  ? 'linear-gradient(90deg, rgba(220,252,231,0.88), rgba(240,253,250,0.88))'
                  : 'linear-gradient(90deg, rgba(254,226,226,0.88), rgba(255,241,242,0.88))'
              };border:1px solid ${ok ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)'};display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div style="display:flex;align-items:center;gap:12px;">
                  ${
                    r.photo
                      ? `<img src="${r.photo}" alt="${r.name}" style="width:52px;height:52px;object-fit:cover;border-radius:12px;border:1px solid rgba(139,92,246,0.3);" />`
                      : `<div style="width:52px;height:52px;border-radius:12px;background:linear-gradient(135deg,#dbeafe,#fae8ff);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:800;color:#6d28d9;">${(r.name || 'Х')[0]}</div>`
                  }
                  <div>
                    <div style="font-size:15px;font-weight:800;color:#0f172a;">
                      ${r.name}
                      <span style="margin-left:8px;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;color:#fff;background:${
                        ok ? 'linear-gradient(90deg,#16a34a,#22c55e)' : 'linear-gradient(90deg,#dc2626,#f43f5e)'
                      };">${ok ? 'СОЛЬСОН' : 'СОЛИОГҮЙ'}</span>
                    </div>
                    <div style="font-size:12px;color:#334155;margin-top:3px;">
                      Утас: <strong>${r.phone}</strong> · И-мэйл: <strong>${r.email}</strong> · Шүүлтүүр: <strong>${r.filter}</strong>
                    </div>
                    <div style="font-size:12px;color:#475569;margin-top:2px;">
                      Огноо: <strong>${r.replacedDate}</strong> · Төлбөр: <strong>${fmtMnt(r.paidAmount)}</strong>
                    </div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                  <label style="padding:6px 10px;border-radius:9px;background:#fff;border:1px solid #cbd5e1;font-size:12px;font-weight:700;cursor:pointer;">
                    📷 Зураг
                    <input type="file" accept="image/*" data-row-photo="${idx}" style="display:none;" />
                  </label>
                  <button type="button" data-row-toggle="${idx}" style="padding:7px 11px;border-radius:9px;border:1px solid rgba(99,102,241,0.3);background:#fff;color:#1e293b;font-weight:700;font-size:12px;cursor:pointer;">
                    ${ok ? 'Солиогүй болгох' : 'Сольсон болгох'}
                  </button>
                  <button type="button" data-row-remind="${idx}" style="padding:7px 11px;border-radius:9px;border:none;background:linear-gradient(135deg,#6366f1,#ec4899);color:#fff;font-weight:700;font-size:12px;cursor:pointer;">
                    Сануулах
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    document.getElementById('biligAdminLogoutBtn')?.addEventListener('click', () => {
      sessionStorage.removeItem(ADMIN_FLAG_KEY);
      document.getElementById('biligAdminPanelSection')?.remove();
    });

    const formEl = document.getElementById('biligAddRecordWithPhotoForm');
    const fileInput = document.getElementById('recPhotoFile');
    let pendingPhotoData = '';

    fileInput?.addEventListener('change', async () => {
      pendingPhotoData = await readFileAsDataUrl(fileInput.files?.[0]);
    });

    formEl?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!pendingPhotoData && fileInput?.files?.[0]) {
        pendingPhotoData = await readFileAsDataUrl(fileInput.files[0]);
      }
      const next = getRecords();
      next.push({
        id: Date.now(),
        name: document.getElementById('recName').value.trim(),
        phone: document.getElementById('recPhone').value.trim(),
        email: document.getElementById('recEmail').value.trim(),
        filter: document.getElementById('recFilter').value.trim() || 'Ус шүүгч',
        replacedDate: new Date().toISOString().slice(0, 10),
        nextReplaceDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        paidAmount: Number(document.getElementById('recPaid').value) || 0,
        replaced: false,
        photo: pendingPhotoData,
      });
      setRecords(next);
      pendingPhotoData = '';
      renderAdminUsersSection();
      renderUnreplacedAlertBanner();
    });

    panel.querySelectorAll('[data-row-photo]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const i = Number(inp.getAttribute('data-row-photo'));
        const dataUrl = await readFileAsDataUrl(inp.files?.[0]);
        const next = getRecords();
        if (next[i] && dataUrl) {
          next[i].photo = dataUrl;
          setRecords(next);
          renderAdminUsersSection();
        }
      });
    });

    panel.querySelectorAll('[data-row-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-row-toggle'));
        const next = getRecords();
        if (next[i]) {
          next[i].replaced = !next[i].replaced;
          next[i].replacedDate = new Date().toISOString().slice(0, 10);
          setRecords(next);
          renderAdminUsersSection();
          renderUnreplacedAlertBanner();
        }
      });
    });

    panel.querySelectorAll('[data-row-remind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-row-remind'));
        const u = getRecords()[i];
        if (u) {
          alert(`${u.name} (${u.email} / ${u.phone}) хэрэглэгчид "${u.filter}" солих сануулга илгээгдлээ!`);
        }
      });
    });
  }

  function hookAdminLoginForms() {
    document.querySelectorAll('form').forEach((form) => {
      if (form.dataset.biligPatchAdminHook === '1') return;
      const emailEl = form.querySelector('input[type="email"], input[name*="email" i], input[type="text"]');
      const passEl = form.querySelector('input[type="password"]');
      if (!emailEl || !passEl) return;

      form.dataset.biligPatchAdminHook = '1';
      form.addEventListener(
        'submit',
        (e) => {
          const em = (emailEl.value || '').trim().toLowerCase();
          const pw = passEl.value || '';
          if (em === ADMIN_EMAIL && pw === ADMIN_PASS) {
            e.preventDefault();
            e.stopPropagation();
            sessionStorage.setItem(ADMIN_FLAG_KEY, '1');
            renderAdminUsersSection();
            renderUnreplacedAlertBanner();
            document.getElementById('biligAdminPanelSection')?.scrollIntoView({ behavior: 'smooth' });
          }
        },
        true
      );
    });
  }

  function runAll() {
    renderUnreplacedAlertBanner();
    bindAllHearts();
    renderSavedHeartsPanel();
    hookAdminLoginForms();
    renderAdminUsersSection();
  }

  const mo = new MutationObserver(runAll);
  mo.observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAll);
  } else {
    runAll();
  }
})();