(function () {
  const THEME_KEY = 'bilig_user_portal_theme_v2';
  const SAVED_KEY = 'bilig_saved_products_v1';
  const HEART_KEY = 'bilig_heart_saved_v1';
  const RECORDS_KEY = 'bilig_portal_records_v2';
  const fmtMnt = (n) => Number(n || 0).toLocaleString('mn-MN') + ' ₮';

  function getMode() {
    return localStorage.getItem(THEME_KEY) || 'light';
  }

  function setMode(mode) {
    localStorage.setItem(THEME_KEY, mode);
    applyPortalVisuals();
  }

  function getRecords() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECORDS_KEY) || 'null');
      if (Array.isArray(raw) && raw.length > 0) return raw;
    } catch {}

    const seed = [
      {
        name: 'Бат-Эрдэнэ',
        phone: '99112233',
        email: 'bat@example.mn',
        filter: 'RO 5-Үе шаттай шүүлтүүр',
        nextDate: '2026-12-08',
        replaced: false,
      },
      {
        name: 'Сарантуяа',
        phone: '88004455',
        email: 'saraa@example.mn',
        filter: 'Идэвхжүүлсэн нүүрс',
        nextDate: '2027-01-18',
        replaced: true,
      },
      {
        name: 'Тэмүүлэн',
        phone: '99887766',
        email: 'temuulen@example.mn',
        filter: 'Эрдэсжүүлэгч шүүлтүүр',
        nextDate: '2026-12-10',
        replaced: false,
      },
    ];
    localStorage.setItem(RECORDS_KEY, JSON.stringify(seed));
    return seed;
  }

  function saveRecords(list) {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(list));
  }

  function getSavedIds() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
      return Array.isArray(d) ? d.map(Number) : [];
    } catch {
      return [];
    }
  }

  function toggleSavedId(id) {
    const n = Number(id);
    const list = getSavedIds();
    const pos = list.indexOf(n);
    if (pos >= 0) list.splice(pos, 1);
    else list.push(n);
    localStorage.setItem(SAVED_KEY, JSON.stringify(list));
  }

  function injectTopBar() {
    let bar = document.getElementById('biligPortalTopBar');
    if (!bar) {
      bar = document.createElement('header');
      bar.id = 'biligPortalTopBar';
      document.body.prepend(bar);
    }

    const dark = getMode() === 'dark';

    bar.style.cssText = [
      'position:sticky',
      'top:0',
      'z-index:99999',
      'width:100%',
      'box-sizing:border-box',
      'padding:11px 20px',
      'display:flex',
      'flex-wrap:wrap',
      'align-items:center',
      'justify-content:space-between',
      'gap:10px',
      'backdrop-filter:blur(16px)',
      'font-family:system-ui,-apple-system,sans-serif',
      dark
        ? 'background:linear-gradient(90deg, rgba(23,19,56,0.94), rgba(62,28,112,0.94), rgba(124,28,92,0.94));color:#f8fafc;border-bottom:1px solid rgba(255,255,255,0.16);box-shadow:0 8px 24px rgba(8,6,24,0.45);'
        : 'background:linear-gradient(90deg, rgba(224,236,255,0.92), rgba(238,229,255,0.92), rgba(255,228,244,0.92));color:#1e293b;border-bottom:1px solid rgba(139,92,246,0.22);box-shadow:0 8px 24px rgba(99,102,241,0.12);',
    ].join(';');

    const pill = dark
      ? 'padding:6px 13px;border-radius:999px;background:rgba(255,255,255,0.12);color:#f8fafc;text-decoration:none;font-size:12px;font-weight:700;white-space:nowrap;'
      : 'padding:6px 13px;border-radius:999px;background:rgba(255,255,255,0.82);color:#1e293b;border:1px solid rgba(99,102,241,0.2);text-decoration:none;font-size:12px;font-weight:700;white-space:nowrap;';

    bar.innerHTML = `
      <a href="./index.html" style="font-weight:800;font-size:14px;text-decoration:none;color:inherit;white-space:nowrap;">
        Билиг Ус — Хэрэглэгчийн хэсэг
      </a>
      <nav style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
        <a href="./index.html" style="${pill}">Нүүр</a>
        <a href="./filter.html" style="${pill}">Шүүлт</a>
        <a href="./lottery.html" style="${pill}">Сугалаа</a>
        <a href="./user-portal.html" style="padding:6px 13px;border-radius:999px;background:linear-gradient(135deg,#3b82f6,#8b5cf6,#ec4899);color:#fff;text-decoration:none;font-size:12px;font-weight:800;white-space:nowrap;">Хэрэглэгч</a>
        <a href="./admin-login.html" style="${pill}">Админ нэвтрэх</a>
        <button id="biligPortalThemeBtn" type="button" style="padding:6px 13px;border-radius:999px;border:1px solid ${
          dark ? 'rgba(255,255,255,0.28)' : 'rgba(99,102,241,0.35)'
        };background:${dark ? '#0f172a' : '#ffffff'};color:${
          dark ? '#fde68a' : '#312e81'
        };font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;">
          ${dark ? '☀️ Light mode' : '🌙 Dark mode'}
        </button>
      </nav>
    `;

    document.getElementById('biligPortalThemeBtn')?.addEventListener('click', () => {
      setMode(getMode() === 'dark' ? 'light' : 'dark');
    });
  }

  function enhancePortalSections() {
    // "Бүртгэл олдсонгүй." гарч буй хэсэгт бүртгэлүүдийг тодорхой харуулах
    const list = getRecords();
    document.querySelectorAll('div, p, section').forEach((el) => {
      const t = (el.textContent || '').trim();
      if (t === 'Бүртгэл олдсонгүй.' && !el.dataset.biligFilled) {
        el.dataset.biligFilled = '1';
        el.innerHTML = list
          .map(
            (r, idx) => `
            <div style="padding:10px 12px;margin-top:8px;border-radius:12px;background:${
              r.replaced ? 'rgba(34,197,94,0.14)' : 'rgba(239,68,68,0.14)'
            };border:1px solid ${
              r.replaced ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)'
            };display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:13px;">
              <div>
                <strong>${r.name}</strong> (${r.phone} · ${r.email}) — <em>${r.filter}</em> · Огноо: <strong>${r.nextDate}</strong> ·
                <strong style="color:${r.replaced ? '#16a34a' : '#dc2626'}">${
                  r.replaced ? 'Сольсон' : 'Солиогүй / Хугацаатай'
                }</strong>
              </div>
              <button type="button" data-portal-toggle="${idx}" style="padding:5px 10px;border-radius:8px;border:1px solid rgba(99,102,241,0.3);background:#fff;color:#1e293b;font-weight:700;font-size:12px;cursor:pointer;">
                ${r.replaced ? 'Солиогүй болгох' : 'Сольсон болгох'}
              </button>
            </div>
          `
          )
          .join('');

        el.querySelectorAll('[data-portal-toggle]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.getAttribute('data-portal-toggle'));
            const next = getRecords();
            if (next[i]) {
              next[i].replaced = !next[i].replaced;
              saveRecords(next);
              el.dataset.biligFilled = '';
              enhancePortalSections();
            }
          });
        });
      }
    });
  }

  function applyPortalVisuals() {
    injectTopBar();
    const dark = getMode() === 'dark';

    let style = document.getElementById('biligUserPortalStyledCss');
    if (!style) {
      style = document.createElement('style');
      style.id = 'biligUserPortalStyledCss';
      document.head.appendChild(style);
    }

    style.textContent = `
      html, body {
        margin: 0;
        padding: 0;
        overflow-x: hidden;
        min-height: 100vh;
        background: ${
          dark
            ? 'linear-gradient(135deg, #120f29 0%, #26164b 50%, #3b1444 100%) !important'
            : 'linear-gradient(135deg, #dbeafe 0%, #ede9fe 50%, #fce7f3 100%) !important'
        };
        color: ${dark ? '#f8fafc' : '#1e293b'};
        font-family: system-ui, -apple-system, sans-serif;
        transition: background 0.25s ease, color 0.25s ease;
      }

      /* Бүх том блокуудын байрлал болон өнгө үзэмжийг жигдлэх */
      main, .container, .wrapper, section, .card, .panel, #biligQuickWidget {
        max-width: 1120px;
        margin-left: auto;
        margin-right: auto;
        border-radius: 22px;
      }

      section, .card, .panel, #biligQuickWidget {
        padding: 20px 22px;
        margin-top: 16px;
        margin-bottom: 16px;
        backdrop-filter: blur(14px);
        background: ${
          dark
            ? 'linear-gradient(135deg, rgba(28,23,66,0.9), rgba(55,27,98,0.88), rgba(108,27,86,0.86)) !important'
            : 'linear-gradient(135deg, rgba(255,255,255,0.88), rgba(243,238,255,0.88), rgba(255,240,249,0.88)) !important'
        };
        color: ${dark ? '#f8fafc' : '#1e293b'} !important;
        border: 1px solid ${dark ? 'rgba(255,255,255,0.16)' : 'rgba(139,92,246,0.22)'} !important;
        box-shadow: ${
          dark
            ? '0 14px 34px rgba(7,5,22,0.45)'
            : '0 14px 34px rgba(99,102,241,0.14)'
        } !important;
      }

      h1, h2, h3, h4, strong, label, span, p, div {
        color: inherit;
      }

      input, select, textarea {
        border-radius: 10px !important;
        padding: 8px 11px !important;
        background: ${dark ? 'rgba(15,23,42,0.78)' : 'rgba(255,255,255,0.92)'} !important;
        color: ${dark ? '#f8fafc' : '#0f172a'} !important;
        border: 1px solid ${dark ? 'rgba(167,139,250,0.38)' : 'rgba(99,102,241,0.28)'} !important;
      }

      button {
        border-radius: 11px !important;
        font-weight: 700 !important;
        transition: transform 0.14s ease, opacity 0.2s ease;
      }

      button:hover {
        transform: translateY(-1px);
      }
    `;
  }

  function init() {
    applyPortalVisuals();
    enhancePortalSections();
  }

  const obs = new MutationObserver(init);
  obs.observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();