(function () {
  const ADMIN_EMAIL = 'admin@bilig.mn';
  const ADMIN_PASS = 'Bileg2026';
  const ADMIN_ACTIVE_KEY = 'bilig_admin_session_v2';
  const USERS_DB_KEY = 'bilig_admin_customers_v2';
  const fmtMnt = (n) => Number(n || 0).toLocaleString('mn-MN') + ' ₮';

  function isAdminLoggedIn() {
    const q = new URLSearchParams(window.location.search).get('user') || '';
    return (
      sessionStorage.getItem(ADMIN_ACTIVE_KEY) === '1' ||
      q.trim().toLowerCase() === ADMIN_EMAIL
    );
  }

  function getCustomers() {
    try {
      const raw = JSON.parse(localStorage.getItem(USERS_DB_KEY) || 'null');
      if (Array.isArray(raw) && raw.length > 0) return raw;
    } catch {}

    const initial = [
      {
        id: 1,
        name: 'Бат-Эрдэнэ',
        phone: '99112233',
        email: 'bat@example.mn',
        filterName: '1-р шүүлтүүр · Тунадас шүүгч (Sediment)',
        replacedDate: '2026-12-05',
        nextReplaceDate: '2027-01-05',
        paidAmount: 45000,
        paidStatus: 'Төлсөн',
        replacedStatus: 'replaced',
        reminded: 'Илгээсэн',
      },
      {
        id: 2,
        name: 'Сарантуяа',
        phone: '88004455',
        email: 'saraa@example.mn',
        filterName: '2-р шүүлтүүр · Идэвхжүүлсэн нүүрс',
        replacedDate: '2026-10-31',
        nextReplaceDate: '2026-12-10',
        paidAmount: 68000,
        paidStatus: 'Төлсөн',
        replacedStatus: 'pending',
        reminded: 'Сануулах шаардлагатай',
      },
      {
        id: 3,
        name: 'Тэмүүлэн',
        phone: '99887766',
        email: 'temuulen@example.mn',
        filterName: '3-р шүүлтүүр · RO / Эрдэсжүүлэгч',
        replacedDate: '2026-10-31',
        nextReplaceDate: '2026-12-12',
        paidAmount: 92000,
        paidStatus: 'Хүлээгдэж буй',
        replacedStatus: 'pending',
        reminded: 'Сануулах шаардлагатай',
      },
    ];
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(initial));
    return initial;
  }

  function saveCustomers(list) {
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(list));
  }

  function buildCalendarHtml(list) {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const totalDays = new Date(y, m + 1, 0).getDate();

    let cells = '';
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayItems = list.filter((u) => u.replacedDate === iso || u.nextReplaceDate === iso);
      const hasPending = dayItems.some((u) => u.replacedStatus !== 'replaced');
      const hasReplaced = dayItems.some((u) => u.replacedStatus === 'replaced');

      let bg = 'rgba(255,255,255,0.04)';
      let border = 'rgba(255,255,255,0.12)';
      if (hasPending) {
        bg = 'rgba(239,68,68,0.22)';
        border = 'rgba(248,113,113,0.8)';
      } else if (hasReplaced) {
        bg = 'rgba(34,197,94,0.22)';
        border = 'rgba(74,222,128,0.8)';
      }

      const tags = dayItems
        .map(
          (u) =>
            `<div style="font-size:10px;line-height:1.25;margin-top:2px;font-weight:700;">${u.name}: ${
              u.replacedStatus === 'replaced' ? 'Сольсон' : 'Солиогүй'
            }</div>`
        )
        .join('');

      cells += `
        <div style="min-height:56px;padding:6px;border-radius:10px;background:${bg};border:1px solid ${border};color:#fff;">
          <div style="font-size:12px;font-weight:800;">${d}</div>
          ${tags}
        </div>
      `;
    }

    return `
      <div style="margin-bottom:18px;padding:14px;border-radius:16px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <strong>${y} оны ${m + 1}-р сар — Шүүлтүүр солих календар</strong>
          <div style="font-size:12px;font-weight:700;">
            <span style="color:#4ade80;">■ Ногоон: Сольсон</span> ·
            <span style="color:#f87171;">■ Улаан: Солиогүй</span>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px;">${cells}</div>
      </div>
    `;
  }

  function renderAdminDashboard() {
    if (!isAdminLoggedIn()) return;

    const list = getCustomers();
    const totalPaid = list.reduce((sum, u) => sum + Number(u.paidAmount || 0), 0);
    const replacedCount = list.filter((u) => u.replacedStatus === 'replaced').length;
    const pendingCount = list.length - replacedCount;

    let panel = document.getElementById('biligFullAdminDashboard');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'biligFullAdminDashboard';
      panel.style.cssText = [
        'max-width:1180px',
        'margin:20px auto 40px',
        'padding:22px',
        'border-radius:22px',
        'background:linear-gradient(135deg, rgba(22,18,52,0.97), rgba(58,28,96,0.95), rgba(122,34,98,0.92))',
        'color:#ffffff',
        'border:1px solid rgba(244,114,182,0.45)',
        'box-shadow:0 20px 45px rgba(15,10,40,0.45)',
        'font-family:system-ui,-apple-system,sans-serif',
      ].join(';');
      document.body.prepend(panel);
    }

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
        <div>
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:linear-gradient(135deg,#ec4899,#8b5cf6);font-size:11px;font-weight:800;">АДМИН ХЯНАЛТЫН ТӨВ · ${ADMIN_EMAIL}</span>
          <h2 style="margin:6px 0 0;font-size:22px;">Хэрэглэгчид, Шүүлтүүр солилт & Төлбөрийн мэдээлэл</h2>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button id="biligAdminNotifyAllBtn" type="button" style="padding:9px 14px;border-radius:12px;border:none;background:linear-gradient(135deg,#3b82f6,#8b5cf6);color:#fff;font-weight:700;cursor:pointer;">Хугацаа болсонд сануулга илгээх</button>
          <button id="biligAdminExitBtn" type="button" style="padding:9px 14px;border-radius:12px;border:1px solid rgba(255,255,255,0.3);background:rgba(255,255,255,0.1);color:#fff;font-weight:700;cursor:pointer;">Админаас гарах</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:18px;">
        <div style="padding:12px 14px;border-radius:14px;background:rgba(255,255,255,0.08);">
          <div style="font-size:12px;opacity:0.8;">Нийт хэрэглэгч</div>
          <div style="font-size:20px;font-weight:800;">${list.length} хүн</div>
        </div>
        <div style="padding:12px 14px;border-radius:14px;background:rgba(34,197,94,0.16);border:1px solid rgba(74,222,128,0.35);">
          <div style="font-size:12px;color:#86efac;">Шүүлтүүр сольсон</div>
          <div style="font-size:20px;font-weight:800;color:#4ade80;">${replacedCount}</div>
        </div>
        <div style="padding:12px 14px;border-radius:14px;background:rgba(239,68,68,0.16);border:1px solid rgba(248,113,113,0.35);">
          <div style="font-size:12px;color:#fca5a5;">Шүүлтүүр солиогүй</div>
          <div style="font-size:20px;font-weight:800;color:#f87171;">${pendingCount}</div>
        </div>
        <div style="padding:12px 14px;border-radius:14px;background:rgba(255,255,255,0.08);">
          <div style="font-size:12px;opacity:0.8;">Нийт төлсөн дүн</div>
          <div style="font-size:20px;font-weight:800;color:#f9a8d4;">${fmtMnt(totalPaid)}</div>
        </div>
      </div>

      ${buildCalendarHtml(list)}

      <form id="biligAddCustomerForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:16px;padding:12px;border-radius:14px;background:rgba(255,255,255,0.06);">
        <input id="cName" type="text" placeholder="Хэрэглэгчийн нэр" required style="padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff;" />
        <input id="cPhone" type="text" placeholder="Утас" required style="padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff;" />
        <input id="cEmail" type="email" placeholder="И-мэйл" required style="padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff;" />
        <input id="cFilter" type="text" placeholder="Шүүлтүүрийн нэр" value="2-р шүүлтүүр · Идэвхжүүлсэн нүүрс" style="padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff;" />
        <input id="cPaid" type="number" placeholder="Төлсөн үнэ (₮)" value="68000" style="padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff;" />
        <button type="submit" style="padding:8px 12px;border-radius:10px;border:none;background:linear-gradient(135deg,#ec4899,#8b5cf6);color:#fff;font-weight:700;cursor:pointer;">+ Хэрэглэгч нэмэх</button>
      </form>

      <div style="display:grid;gap:10px;">
        ${list
          .map((u, idx) => {
            const isOk = u.replacedStatus === 'replaced';
            return `
              <div style="padding:12px 14px;border-radius:14px;background:${isOk ? 'rgba(34,197,94,0.14)' : 'rgba(239,68,68,0.14)'};border:1px solid ${isOk ? 'rgba(74,222,128,0.45)' : 'rgba(248,113,113,0.45)'};display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div style="font-size:13px;">
                  <div>
                    <strong style="font-size:15px;">${u.name}</strong> · Утас: <strong>${u.phone}</strong> · И-мэйл: <strong>${u.email}</strong>
                  </div>
                  <div style="margin-top:4px;opacity:0.92;">
                    Шүүлтүүр: <em>${u.filterName}</em> · Солих огноо: <strong>${u.nextReplaceDate}</strong> ·
                    Төлбөр: <strong>${fmtMnt(u.paidAmount)}</strong> (${u.paidStatus}) ·
                    Төлөв: <strong style="color:${isOk ? '#4ade80' : '#f87171'}">${isOk ? 'Сольсон (Ногоон)' : 'Солиогүй (Улаан)'}</strong>
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" data-toggle-cust="${idx}" style="padding:7px 11px;border-radius:9px;border:none;background:#ffffff;color:#111827;font-weight:700;font-size:12px;cursor:pointer;">
                    ${isOk ? 'Солиогүй болгох' : 'Сольсон болгох'}
                  </button>
                  <button type="button" data-pay-cust="${idx}" style="padding:7px 11px;border-radius:9px;border:none;background:#10b981;color:#fff;font-weight:700;font-size:12px;cursor:pointer;">
                    Төлсөн болгох
                  </button>
                  <button type="button" data-remind-cust="${idx}" style="padding:7px 11px;border-radius:9px;border:none;background:#8b5cf6;color:#fff;font-weight:700;font-size:12px;cursor:pointer;">
                    Сануулга илгээх
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    document.getElementById('biligAdminExitBtn')?.addEventListener('click', () => {
      sessionStorage.removeItem(ADMIN_ACTIVE_KEY);
      document.getElementById('biligFullAdminDashboard')?.remove();
    });

    document.getElementById('biligAdminNotifyAllBtn')?.addEventListener('click', () => {
      const due = getCustomers().filter((u) => u.replacedStatus !== 'replaced');
      alert(`${due.length} хэрэглэгчийн и-мэйл болон утас руу шүүлтүүр солих хугацааны сануулга илгээгдлээ!`);
    });

    document.getElementById('biligAddCustomerForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const next = getCustomers();
      next.push({
        id: Date.now(),
        name: document.getElementById('cName').value.trim(),
        phone: document.getElementById('cPhone').value.trim(),
        email: document.getElementById('cEmail').value.trim(),
        filterName: document.getElementById('cFilter').value.trim() || 'Ус шүүгч',
        replacedDate: new Date().toISOString().slice(0, 10),
        nextReplaceDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        paidAmount: Number(document.getElementById('cPaid').value) || 0,
        paidStatus: 'Төлсөн',
        replacedStatus: 'pending',
        reminded: 'Шинэ бүртгэл',
      });
      saveCustomers(next);
      renderAdminDashboard();
    });

    panel.querySelectorAll('[data-toggle-cust]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-toggle-cust'));
        const next = getCustomers();
        if (next[idx]) {
          next[idx].replacedStatus = next[idx].replacedStatus === 'replaced' ? 'pending' : 'replaced';
          next[idx].replacedDate = new Date().toISOString().slice(0, 10);
          saveCustomers(next);
          renderAdminDashboard();
        }
      });
    });

    panel.querySelectorAll('[data-pay-cust]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-pay-cust'));
        const next = getCustomers();
        if (next[idx]) {
          next[idx].paidStatus = 'Төлсөн';
          saveCustomers(next);
          renderAdminDashboard();
        }
      });
    });

    panel.querySelectorAll('[data-remind-cust]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-remind-cust'));
        const u = getCustomers()[idx];
        if (u) {
          alert(`${u.name} (${u.email} / ${u.phone}) хэрэглэгчид "${u.filterName}" шүүлтүүрийг ${u.nextReplaceDate} өдөр солих сануулга илгээгдлээ.`);
        }
      });
    });
  }

  function hookAdminCredentialsLogin() {
    document.querySelectorAll('form').forEach((form) => {
      if (form.dataset.biligCredHooked === '1') return;
      const emailInput = form.querySelector('input[type="email"], input[name*="email" i], input[type="text"]');
      const passInput = form.querySelector('input[type="password"]');
      if (!emailInput || !passInput) return;

      form.dataset.biligCredHooked = '1';
      form.addEventListener(
        'submit',
        (e) => {
          const em = (emailInput.value || '').trim().toLowerCase();
          const pw = passInput.value || '';
          if (em === ADMIN_EMAIL && pw === ADMIN_PASS) {
            e.preventDefault();
            e.stopPropagation();
            sessionStorage.setItem(ADMIN_ACTIVE_KEY, '1');
            renderAdminDashboard();
            document.getElementById('biligFullAdminDashboard')?.scrollIntoView({ behavior: 'smooth' });
          }
        },
        true
      );
    });
  }

  const observer = new MutationObserver(() => {
    hookAdminCredentialsLogin();
    renderAdminDashboard();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('DOMContentLoaded', () => {
    hookAdminCredentialsLogin();
    renderAdminDashboard();
  });
})();