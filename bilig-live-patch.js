(function () {
  const ADMIN_EMAIL = 'admin@bilig.mn';
  const USERS_KEY = 'bilig_admin_customers_v4';
  const fmtMnt = (n) => Number(n || 0).toLocaleString('mn-MN') + ' ₮';

  function isAdminView() {
    const q = (new URLSearchParams(window.location.search).get('user') || '').trim().toLowerCase();
    return q === ADMIN_EMAIL || sessionStorage.getItem('bilig_admin_session_v2') === '1';
  }

  function loadUsers() {
    try {
      const raw = JSON.parse(localStorage.getItem(USERS_KEY) || 'null');
      if (Array.isArray(raw) && raw.length > 0) return raw;
    } catch {}

    const seed = [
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
      },
    ];
    localStorage.setItem(USERS_KEY, JSON.stringify(seed));
    return seed;
  }

  function saveUsers(list) {
    localStorage.setItem(USERS_KEY, JSON.stringify(list));
  }

  function hideOldCards() {
    document.querySelectorAll('main, section, .container, .grid, .cards').forEach((el) => {
      if (el.id === 'biligReplacedUsersSection' || el.closest('#biligReplacedUsersSection')) return;
      const t = el.textContent || '';
      if (t.includes('Тунадас шүүгч (Sediment)') && t.includes('Идэвхжүүлсэн нүүрс') && t.includes('RO / Эрдэсжүүлэгч')) {
        Array.from(el.children).forEach((child) => {
          const ct = child.textContent || '';
          if (ct.includes('Шүүлтүүр сольсон гэж тэмдэглэх') || ct.includes('Шүүлтүүр солих захиалга өгөх')) {
            child.style.display = 'none';
          }
        });
      }
    });
  }

  function renderAdminUsersPanel() {
    if (!isAdminView()) return;
    hideOldCards();

    const users = loadUsers();
    const replacedUsers = users.filter((u) => !!u.replaced);
    const unreplacedUsers = users.filter((u) => !u.replaced);
    const totalPaid = users.reduce((s, u) => s + Number(u.paidAmount || 0), 0);

    let sec = document.getElementById('biligReplacedUsersSection');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'biligReplacedUsersSection';
      const anchor = Array.from(document.querySelectorAll('div, section')).find(
        (el) => (el.textContent || '').includes('Шүүлтүүр сольсон гэж тэмдэглэх') && el.offsetHeight > 120
      );
      if (anchor && anchor.parentElement) {
        anchor.parentElement.insertBefore(sec, anchor);
      } else {
        document.body.appendChild(sec);
      }
    }

    // Шинэ ууссан цэнхэр-нишин-ягаан градиент стиль
    sec.style.cssText = [
      'max-width:1160px',
      'margin:20px auto 38px',
      'padding:24px',
      'border-radius:26px',
      'background:linear-gradient(135deg, rgba(224,236,255,0.94) 0%, rgba(238,229,255,0.94) 52%, rgba(255,228,244,0.94) 100%)',
      'backdrop-filter:blur(18px)',
      'color:#1e293b',
      'border:1px solid rgba(255,255,255,0.75)',
      'box-shadow:0 20px 48px rgba(99,102,241,0.18), 0 8px 24px rgba(236,72,153,0.12)',
      'font-family:system-ui,-apple-system,sans-serif',
    ].join(';');

    sec.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px;">
        <div>
          <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:linear-gradient(90deg,#3b82f6,#8b5cf6,#ec4899);color:#fff;font-size:11px;font-weight:700;letter-spacing:0.4px;">АДМИН · ХЭРЭГЛЭГЧДИЙН ШҮҮЛТҮҮР СОЛИЛТ</span>
          <h2 style="margin:8px 0 0;font-size:22px;background:linear-gradient(90deg,#2563eb,#7c3aed,#db2777);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">
            Хэрэглэгчдийн шүүлтүүр сольсон / солиогүй мэдээлэл
          </h2>
        </div>
        <button id="biligRemindUnreplacedBtn" type="button" style="padding:10px 16px;border-radius:14px;border:none;background:linear-gradient(135deg,#3b82f6,#8b5cf6,#ec4899);color:#fff;font-weight:700;font-size:13px;cursor:pointer;box-shadow:0 8px 20px rgba(124,58,237,0.28);">
          Солиогүй (${unreplacedUsers.length}) хүмүүст сануулга илгээх
        </button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:18px;">
        <div style="padding:14px;border-radius:18px;background:linear-gradient(135deg,rgba(255,255,255,0.85),rgba(239,246,255,0.85));border:1px solid rgba(59,130,246,0.22);">
          <div style="font-size:12px;color:#475569;font-weight:600;">Нийт бүртгэлтэй хэрэглэгч</div>
          <div style="font-size:22px;font-weight:800;color:#1d4ed8;margin-top:4px;">${users.length}</div>
        </div>
        <div style="padding:14px;border-radius:18px;background:linear-gradient(135deg,rgba(220,252,231,0.9),rgba(240,253,244,0.9));border:1px solid rgba(34,197,94,0.35);">
          <div style="font-size:12px;color:#15803d;font-weight:700;">Шүүлтүүрээ сольсон</div>
          <div style="font-size:22px;font-weight:800;color:#16a34a;margin-top:4px;">${replacedUsers.length} хүн</div>
        </div>
        <div style="padding:14px;border-radius:18px;background:linear-gradient(135deg,rgba(254,226,226,0.9),rgba(255,241,242,0.9));border:1px solid rgba(239,68,68,0.35);">
          <div style="font-size:12px;color:#b91c1c;font-weight:700;">Шүүлтүүрээ солиогүй</div>
          <div style="font-size:22px;font-weight:800;color:#dc2626;margin-top:4px;">${unreplacedUsers.length} хүн</div>
        </div>
        <div style="padding:14px;border-radius:18px;background:linear-gradient(135deg,rgba(255,255,255,0.85),rgba(252,231,243,0.85));border:1px solid rgba(236,72,153,0.25);">
          <div style="font-size:12px;color:#475569;font-weight:600;">Нийт төлбөр</div>
          <div style="font-size:22px;font-weight:800;color:#db2777;margin-top:4px;">${fmtMnt(totalPaid)}</div>
        </div>
      </div>

      <form id="biligAddUserRowForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-bottom:18px;padding:14px;border-radius:18px;background:rgba(255,255,255,0.68);border:1px solid rgba(139,92,246,0.2);">
        <input id="uName" type="text" placeholder="Хэрэглэгчийн нэр" required style="padding:9px 12px;border-radius:12px;border:1px solid rgba(124,58,237,0.25);background:#fff;color:#1e293b;" />
        <input id="uPhone" type="text" placeholder="Утас" required style="padding:9px 12px;border-radius:12px;border:1px solid rgba(124,58,237,0.25);background:#fff;color:#1e293b;" />
        <input id="uEmail" type="email" placeholder="И-мэйл" required style="padding:9px 12px;border-radius:12px;border:1px solid rgba(124,58,237,0.25);background:#fff;color:#1e293b;" />
        <input id="uFilter" type="text" placeholder="Шүүлтүүрийн нэр" value="RO / Эрдэсжүүлэгч шүүлтүүр" style="padding:9px 12px;border-radius:12px;border:1px solid rgba(124,58,237,0.25);background:#fff;color:#1e293b;" />
        <button type="submit" style="padding:9px 14px;border-radius:12px;border:none;background:linear-gradient(135deg,#6366f1,#ec4899);color:#fff;font-weight:700;cursor:pointer;">+ Хэрэглэгч нэмэх</button>
      </form>

      <div style="display:grid;gap:10px;">
        ${users
          .map((u, idx) => {
            const done = !!u.replaced;
            return `
              <div style="padding:14px 16px;border-radius:18px;background:${
                done
                  ? 'linear-gradient(90deg, rgba(220,252,231,0.85), rgba(240,253,250,0.85))'
                  : 'linear-gradient(90deg, rgba(254,226,226,0.85), rgba(255,241,242,0.85))'
              };border:1px solid ${done ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)'};display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div>
                  <div style="font-size:15px;font-weight:800;color:#0f172a;">
                    ${u.name}
                    <span style="margin-left:8px;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;color:#fff;background:${
                      done ? 'linear-gradient(90deg,#16a34a,#22c55e)' : 'linear-gradient(90deg,#dc2626,#f43f5e)'
                    };">${done ? 'СОЛЬСОН' : 'СОЛИОГҮЙ'}</span>
                  </div>
                  <div style="font-size:13px;color:#334155;margin-top:4px;">
                    Утас: <strong>${u.phone}</strong> · И-мэйл: <strong>${u.email}</strong> · Шүүлтүүр: <strong>${u.filter}</strong>
                  </div>
                  <div style="font-size:12px;color:#475569;margin-top:2px;">
                    Сүүлд сольсон: <strong>${u.replacedDate}</strong> · Дараагийн солих: <strong>${u.nextReplaceDate}</strong> · Төлбөр: <strong>${fmtMnt(u.paidAmount)}</strong>
                  </div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" data-toggle-rep="${idx}" style="padding:8px 12px;border-radius:11px;border:1px solid rgba(99,102,241,0.3);background:#fff;color:#1e293b;font-weight:700;font-size:12px;cursor:pointer;">
                    ${done ? 'Солиогүй болгох' : 'Сольсон болгох'}
                  </button>
                  <button type="button" data-send-rem="${idx}" style="padding:8px 12px;border-radius:11px;border:none;background:linear-gradient(135deg,#6366f1,#ec4899);color:#fff;font-weight:700;font-size:12px;cursor:pointer;">
                    Сануулах
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    document.getElementById('biligRemindUnreplacedBtn')?.addEventListener('click', () => {
      const target = loadUsers().filter((u) => !u.replaced);
      alert(`${target.length} шүүлтүүрээ солиогүй хэрэглэгчийн и-мэйл болон утас руу сануулга илгээгдлээ!`);
    });

    document.getElementById('biligAddUserRowForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const next = loadUsers();
      next.push({
        id: Date.now(),
        name: document.getElementById('uName').value.trim(),
        phone: document.getElementById('uPhone').value.trim(),
        email: document.getElementById('uEmail').value.trim(),
        filter: document.getElementById('uFilter').value.trim() || 'Ус шүүгч',
        replacedDate: new Date().toISOString().slice(0, 10),
        nextReplaceDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        paidAmount: 45000,
        replaced: false,
      });
      saveUsers(next);
      renderAdminUsersPanel();
    });

    sec.querySelectorAll('[data-toggle-rep]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-toggle-rep'));
        const next = loadUsers();
        if (next[i]) {
          next[i].replaced = !next[i].replaced;
          next[i].replacedDate = new Date().toISOString().slice(0, 10);
          saveUsers(next);
          renderAdminUsersPanel();
        }
      });
    });

    sec.querySelectorAll('[data-send-rem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-send-rem'));
        const u = loadUsers()[i];
        if (u) {
          alert(`${u.name} (${u.email} / ${u.phone}) хэрэглэгчид "${u.filter}" шүүлтүүр солих огноо (${u.nextReplaceDate}) сануулагдлаа.`);
        }
      });
    });
  }

  const mo = new MutationObserver(renderAdminUsersPanel);
  mo.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', renderAdminUsersPanel);
})();