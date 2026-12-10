(function () {
  const API = './php-lab14/api/store_extended.php';
  const SAVED_KEY = 'bilig_saved_products_v1';
  const fmtMnt = (n) => Number(n || 0).toLocaleString('mn-MN') + ' ₮';

  function injectTopNav() {
    const existingLinks = Array.from(document.querySelectorAll('a'));
    const hasUserLink = existingLinks.some((a) => (a.getAttribute('href') || '').includes('user-portal.html'));
    const hasLoginLink = existingLinks.some((a) => (a.getAttribute('href') || '').includes('admin-login.html'));

    if (hasUserLink && hasLoginLink) return;

    const nav =
      document.querySelector('header nav') ||
      document.querySelector('nav') ||
      document.querySelector('header');

    const extraItems = [
      { href: './user-portal.html', label: 'Хэрэглэгчийн хэсэг' },
      { href: './admin-login.html', label: 'Админ нэвтрэх' },
      { href: './admin-portal.html', label: 'Админ самбар' },
    ];

    if (nav) {
      extraItems.forEach((item) => {
        const exists = Array.from(nav.querySelectorAll('a')).some((a) =>
          (a.getAttribute('href') || '').includes(item.href.replace('./', ''))
        );
        if (!exists) {
          const a = document.createElement('a');
          a.href = item.href;
          a.textContent = item.label;
          a.style.cssText =
            'display:inline-block;margin-left:8px;padding:6px 12px;border-radius:999px;background:#5568e8;color:#fff;text-decoration:none;font-weight:600;font-size:13px;';
          nav.appendChild(a);
        }
      });
    } else {
      const bar = document.createElement('div');
      bar.style.cssText =
        'position:sticky;top:0;z-index:9999;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end;padding:10px 16px;background:rgba(255,255,255,0.88);backdrop-filter:blur(10px);border-bottom:1px solid rgba(85,104,232,0.2);';
      extraItems.forEach((item) => {
        const a = document.createElement('a');
        a.href = item.href;
        a.textContent = item.label;
        a.style.cssText =
          'padding:6px 12px;border-radius:999px;background:linear-gradient(135deg,#5568e8,#8c6ff0);color:#fff;text-decoration:none;font-weight:600;font-size:13px;';
        bar.appendChild(a);
      });
      document.body.prepend(bar);
    }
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
    const idx = list.indexOf(n);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(n);
    localStorage.setItem(SAVED_KEY, JSON.stringify(list));
  }

  async function injectQuickWidget() {
    const page = window.location.pathname.toLowerCase();
    if (page.endsWith('/user-portal.html') || page.endsWith('/admin-portal.html')) return;
    if (document.getElementById('biligQuickWidget')) return;

    const wrap = document.createElement('section');
    wrap.id = 'biligQuickWidget';
    wrap.style.cssText =
      'max-width:1120px;margin:28px auto 40px;padding:20px;border-radius:20px;background:rgba(255,255,255,0.86);backdrop-filter:blur(12px);border:1px solid rgba(85,104,232,0.22);box-shadow:0 14px 34px rgba(49,64,126,0.12);font-family:system-ui,-apple-system,sans-serif;color:#1e2442;';

    wrap.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
        <div>
          <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:linear-gradient(135deg,#ff6b6b,#845ef7);color:#fff;font-size:12px;font-weight:700;">ХЯМДРАЛ & ХЭМНЭЛТ</span>
          <h3 style="margin:6px 0 0;">Шүүлтүүр солих хугацаа, хадгалсан бараа & сануулга</h3>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="./user-portal.html" style="padding:8px 14px;border-radius:10px;background:#5568e8;color:#fff;text-decoration:none;font-weight:600;">Хэрэглэгч рүү очих</a>
          <a href="./admin-login.html" style="padding:8px 14px;border-radius:10px;background:#eef2ff;color:#1e2442;text-decoration:none;font-weight:600;">Админ нэвтрэх</a>
          <button id="bwBackBtn" type="button" style="padding:8px 14px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:600;">← Буцах</button>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px;border-radius:14px;background:rgba(236,233,248,0.65);margin-bottom:16px;">
        <label>Тоо: <input id="bwQty" type="number" min="1" max="20" value="2" style="width:68px;padding:6px;border-radius:8px;border:1px solid #cbd5e1;" /></label>
        <label>Хямдрал (%): <input id="bwDisc" type="number" min="0" max="70" value="15" style="width:68px;padding:6px;border-radius:8px;border:1px solid #cbd5e1;" /></label>
        <strong id="bwSavingsText" style="color:#1b8a5a;"></strong>
      </div>

      <div id="bwProducts" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-bottom:16px;"></div>

      <div style="padding:12px;border-radius:14px;background:rgba(255,255,255,0.75);border:1px solid rgba(85,104,232,0.15);margin-bottom:14px;">
        <strong>Хадгалсан бүтээгдэхүүн (<span id="bwSavedCount">0</span>):</strong>
        <div id="bwSavedList" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;"></div>
      </div>

      <div style="padding:12px;border-radius:14px;background:rgba(255,255,255,0.75);border:1px solid rgba(85,104,232,0.15);">
        <strong>Шүүлтүүр солих хугацаа шалгах (Нэвтрэхгүйгээр) & Try сануулга:</strong>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
          <input id="bwLookup" type="text" placeholder="Утас эсвэл имэйл..." style="padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;min-width:200px;" />
          <button id="bwLookupBtn" type="button" style="padding:8px 12px;border-radius:10px;border:none;background:#5568e8;color:#fff;cursor:pointer;font-weight:600;">Хугацаа харах</button>
          <button id="bwTryBtn" type="button" style="padding:8px 12px;border-radius:10px;border:none;background:#8c6ff0;color:#fff;cursor:pointer;font-weight:600;">Хугацаа болсон хүмүүст мэдэгдэл илгээх (Try)</button>
        </div>
        <div id="bwRecords" style="margin-top:10px;font-size:14px;"></div>
      </div>
    `;

    document.body.appendChild(wrap);

    let state = null;
    try {
      const res = await fetch(API);
      const data = await res.json();
      if (data.ok) state = data.state;
    } catch {}

    const products = state?.products || [
      { id: 1, title: 'RO 5-Үе шаттай Ус Шүүгч Картриж', price_mnt: 85000, discount_percent: 15 },
      { id: 2, title: 'Идэвхжүүлсэн Нүүрсний Шүүлтүүр', price_mnt: 42000, discount_percent: 20 },
    ];

    function calcSavings() {
      const qty = Math.max(1, Number(document.getElementById('bwQty').value || 1));
      const disc = Math.min(80, Math.max(0, Number(document.getElementById('bwDisc').value || 0)));
      const unit = Number(products[0]?.price_mnt || 85000);
      const total = unit * qty;
      const saved = Math.round((total * disc) / 100);
      document.getElementById('bwSavingsText').textContent =
        `Үндсэн: ${fmtMnt(total)} → Хямдарсан: ${fmtMnt(total - saved)} (${fmtMnt(saved)} хэмнэлт)`;
    }

    function renderSaved() {
      const ids = getSavedIds();
      const matched = products.filter((p) => ids.includes(Number(p.id)));
      document.getElementById('bwSavedCount').textContent = String(matched.length);
      document.getElementById('bwSavedList').innerHTML = matched.length
        ? matched
            .map(
              (p) =>
                `<span style="padding:6px 10px;border-radius:10px;background:#eef2ff;font-size:13px;">${p.title} (${fmtMnt(p.price_mnt)})</span>`
            )
            .join('')
        : '<span style="color:#64748b;font-size:13px;">Хадгалсан бүтээгдэхүүн алга.</span>';
    }

    function renderProducts() {
      const ids = getSavedIds();
      document.getElementById('bwProducts').innerHTML = products
        .map((p) => {
          const finalP = Math.round(Number(p.price_mnt) * (100 - Number(p.discount_percent || 0)) / 100);
          const savedP = Number(p.price_mnt) - finalP;
          const isSaved = ids.includes(Number(p.id));
          return `
            <div style="padding:12px;border-radius:14px;background:#fff;border:1px solid rgba(85,104,232,0.16);">
              <div style="font-size:12px;font-weight:700;color:#8c6ff0;">-${p.discount_percent}% · ${fmtMnt(savedP)} хэмнэнэ</div>
              <div style="font-weight:700;margin:4px 0;">${p.title}</div>
              <div style="font-weight:700;margin-bottom:8px;">${fmtMnt(finalP)}</div>
              <button type="button" data-save-id="${p.id}" style="padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:${isSaved ? '#e3f6ed' : '#f8fafc'};cursor:pointer;font-weight:600;">
                ${isSaved ? '✓ Хадгалсан' : 'Хадгалах'}
              </button>
            </div>
          `;
        })
        .join('');

      document.querySelectorAll('[data-save-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          toggleSavedId(btn.getAttribute('data-save-id'));
          renderProducts();
          renderSaved();
        });
      });
    }

    function renderRecs(recs) {
      const box = document.getElementById('bwRecords');
      if (!recs || !recs.length) {
        box.innerHTML = '<div style="color:#64748b;">Бүртгэл олдсонгүй.</div>';
        return;
      }
      box.innerHTML = recs
        .map(
          (r) => `
          <div style="padding:8px 0;border-bottom:1px solid #e2e8f0;">
            <strong>${r.user_name}</strong> — ${r.filter_title} | Солих огноо: <strong>${r.next_replace_date}</strong> |
            <span style="font-weight:700;color:${r.status === 'replaced' ? '#1b8a5a' : '#c92a2a'}">
              ${r.status === 'replaced' ? 'Сольсон' : 'Солиогүй / Хугацаатай'}
            </span>
          </div>
        `
        )
        .join('');
    }

    document.getElementById('bwQty').addEventListener('input', calcSavings);
    document.getElementById('bwDisc').addEventListener('input', calcSavings);
    document.getElementById('bwBackBtn').addEventListener('click', () => {
      if (window.history.length > 1) window.history.back();
      else window.location.href = './index.html';
    });

    document.getElementById('bwLookupBtn').addEventListener('click', async () => {
      const q = document.getElementById('bwLookup').value.trim();
      const res = await fetch(`${API}?lookup=${encodeURIComponent(q)}`);
      const d = await res.json();
      if (d.ok) renderRecs(d.records);
    });

    document.getElementById('bwTryBtn').addEventListener('click', async () => {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'try_due_notifications' }),
      });
      const d = await res.json();
      if (d.ok) {
        renderRecs(d.state?.filter_records || []);
        alert(`Туршилт амжилттай: ${d.dispatched_count} мэдэгдэл (имэйл/утас) илгээгдлээ!`);
      }
    });

    calcSavings();
    renderProducts();
    renderSaved();
    renderRecs(state?.filter_records || []);
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectTopNav();
    injectQuickWidget();
  });
  function injectAdminLoginButtonBesideAuthTabs() {
  if (document.getElementById('biligAdminTabBtn')) return;

  const allButtons = Array.from(document.querySelectorAll('button, a'));
  const loginTab = allButtons.find((el) =>
    (el.textContent || '').replace(/\s+/g, ' ').trim().includes('Нэвтрэх')
  );
  const registerTab = allButtons.find((el) =>
    (el.textContent || '').replace(/\s+/g, ' ').trim().includes('Бүртгүүлэх')
  );

  const adminBtn = document.createElement('button');
  adminBtn.id = 'biligAdminTabBtn';
  adminBtn.type = 'button';
  adminBtn.textContent = '🛡️ Админаар нэвтрэх';
  adminBtn.style.cssText = [
    'padding:12px 18px',
    'border-radius:14px',
    'border:1px solid rgba(236,72,153,0.45)',
    'background:linear-gradient(135deg,#ec4899,#8b5cf6)',
    'color:#ffffff',
    'font-weight:700',
    'font-size:14px',
    'cursor:pointer',
    'white-space:nowrap',
    'box-shadow:0 6px 20px rgba(236,72,153,0.28)',
    'transition:transform 0.15s ease,opacity 0.2s ease'
  ].join(';');

  adminBtn.addEventListener('click', () => {
    window.location.href = './admin-login.html';
  });

  if (registerTab && registerTab.parentElement) {
    const parent = registerTab.parentElement;
    parent.style.display = 'flex';
    parent.style.flexWrap = 'wrap';
    parent.style.gap = '10px';
    parent.style.alignItems = 'center';
    registerTab.insertAdjacentElement('afterend', adminBtn);
  } else if (loginTab && loginTab.parentElement) {
    loginTab.insertAdjacentElement('afterend', adminBtn);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  injectAdminLoginButtonBesideAuthTabs();
});
})();