/* =====================================================================
   Билэг ус — pages/admin-portal.js  (admin-portal.html)
   Админ: шүүлтүүр солилтын календарь (🟢 сольсон / 🔴 солиогүй),
   хэрэглэгчид, бараа нэмэх/устгах, хүргэлт, хүсэлт ба мэдэгдлийн лог.
   Нэвтрэлт: php-lab14/api/auth.php (session), өгөгдөл: store_extended.php
   ===================================================================== */
const API = './php-lab14/api/store_extended.php';
const AUTH = './php-lab14/api/auth.php';
let state = null;
let calMonth = new Date();

const $ = (id) => document.getElementById(id);
const fmtMnt = (n) => Number(n || 0).toLocaleString('mn-MN') + ' ₮';
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const notice = (text, isError = false) => window.biligToast?.(text, isError ? 'error' : 'ok');

async function postStore(payload) {
  let res, d;
  try {
    res = await fetch(API, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    d = JSON.parse(await res.text());
  } catch {
    notice('Серверээс буруу хариу ирлээ (PHP сервер ажиллаж байгаа эсэхийг шалгана уу).', true);
    return { ok: false };
  }
  if (!res.ok || !d.ok) {
    notice(d.error || `Үйлдэл амжилтгүй (HTTP ${res.status})`, true);
    if (res.status === 403) location.href = './admin-login.html';
    return d;
  }
  state = d.state;
  renderAll();
  return d;
}

/* ---- Календарь ---- */
function renderCalendar() {
  const y = calMonth.getFullYear();
  const m = calMonth.getMonth();
  $('calMonthLabel').textContent = `${y} оны ${m + 1}-р сар`;
  const first = new Date(y, m, 1).getDay();
  const offset = first === 0 ? 6 : first - 1;
  const days = new Date(y, m + 1, 0).getDate();
  const recs = state?.filter_records || [];
  const todayIso = new Date().toISOString().slice(0, 10);

  let html = ['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня'].map((d) => `<div class="cal-dow">${d}</div>`).join('');
  for (let i = 0; i < offset; i++) html += '<div class="cal-day is-blank"></div>';
  for (let d = 1; d <= days; d++) {
    const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayRecs = recs.filter((r) => r.next_replace_date === iso || r.purchased_at === iso);
    let cls = 'cal-day';
    if (dayRecs.some((r) => r.status !== 'replaced')) cls += ' overdue';
    else if (dayRecs.some((r) => r.status === 'replaced')) cls += ' replaced';
    if (iso === todayIso) cls += ' is-today';
    const chips = dayRecs
      .map((r) => `<span class="cal-chip ${r.status === 'replaced' ? 'ok' : 'due'}">${esc(r.user_name)}</span>`)
      .join('');
    html += `<div class="${cls}"><b>${d}</b>${chips}</div>`;
  }
  $('adminCalendar').innerHTML = html;
}

function renderAll() {
  if (!state) return;
  renderCalendar();

  const recs = state.filter_records || [];
  $('kpiUsers').textContent = String(new Set(recs.map((r) => r.phone)).size);
  $('kpiDue').textContent = String(recs.filter((r) => r.status !== 'replaced').length);
  $('kpiOrders').textContent = String((state.orders || []).length);
  $('kpiProducts').textContent = String((state.products || []).length);

  $('adminProductsList').innerHTML = (state.products || [])
    .map(
      (p) => `
      <div class="list-row">
        <div><strong>${esc(p.title)}</strong><small>${fmtMnt(p.price_mnt)} · -${esc(p.discount_percent)}% · ${esc(p.interval_days || '—')} хоног тутам</small></div>
        <button type="button" class="btn-secondary btn-sm danger" data-del="${p.id}">Устгах</button>
      </div>`
    )
    .join('') || '<p class="muted">Бараа алга.</p>';

  $('adminUsersList').innerHTML = recs
    .map((r) => {
      const ok = r.status === 'replaced';
      const via = Array.isArray(r.reminded_via) && r.reminded_via.length ? r.reminded_via.join(', ') : 'Илгээгээгүй';
      return `
      <div class="list-row ${ok ? 'is-ok' : 'is-due'}">
        <div>
          <strong>${esc(r.user_name)}</strong> <span class="status ${ok ? 'ok' : 'due'}">${ok ? '🟢 Сольсон' : '🔴 Солиогүй'}</span>
          <small>${esc(r.phone)} · ${esc(r.email)} — <em>${esc(r.filter_title)}</em></small>
          <small>Авсан: <b>${esc(r.purchased_at)}</b> · Дараагийн солих: <b>${esc(r.next_replace_date)}</b> · Сануулга: <b>${esc(via)}</b></small>
        </div>
        <button type="button" class="btn btn-sm" data-toggle="${r.id}">${ok ? 'Солиогүй болгох' : 'Сольсон болгох'}</button>
      </div>`;
    })
    .join('') || '<p class="muted">Бүртгэл алга.</p>';

  $('adminOrdersList').innerHTML = (state.orders || [])
    .map(
      (o) => `
      <div class="list-row">
        <div><strong>#${esc(o.id)} ${esc(o.customer)}</strong> (${esc(o.phone)}) <span class="status ${o.delivery_status === 'Хүргэгдсэн' ? 'ok' : 'wait'}">${esc(o.delivery_status)}</span>
          <small>📍 ${esc(o.address)} · ${fmtMnt(o.total_mnt)}</small></div>
        <button type="button" class="btn-secondary btn-sm" data-deliver="${o.id}">Хүргэгдсэн болгох</button>
      </div>`
    )
    .join('') || '<p class="muted">Захиалга алга.</p>';

  $('adminRequestsList').innerHTML = (state.requests || [])
    .map((q) => `<div class="outbox-item"><b>${esc(q.contact)}</b> <small>(${esc(q.created_at)})</small><br />${esc(q.message)}</div>`)
    .join('') || '<p class="muted">Хүсэлт ирээгүй.</p>';

  $('adminOutboxList').innerHTML = (state.notifications_outbox || [])
    .slice(-8)
    .reverse()
    .map((m) => `<div class="outbox-item"><b>[${esc(m.channel)} → ${esc(m.target)}]</b> ${esc(m.message)} <small>(${esc(m.sent_at)})</small></div>`)
    .join('') || '<p class="muted">Мэдэгдэл илгээгдээгүй.</p>';
}

/* ---- Үйлдлүүд ---- */
document.addEventListener('click', (e) => {
  const del = e.target.closest('[data-del]');
  const tog = e.target.closest('[data-toggle]');
  const dlv = e.target.closest('[data-deliver]');
  if (del) postStore({ action: 'delete_product', id: Number(del.dataset.del) }).then((d) => d.ok && notice('Бараа устгагдлаа.'));
  if (tog) postStore({ action: 'toggle_replace_status', record_id: Number(tog.dataset.toggle) }).then((d) => d.ok && notice('Солих төлөв шинэчлэгдлээ.'));
  if (dlv) postStore({ action: 'update_delivery', order_id: Number(dlv.dataset.deliver), delivery_status: 'Хүргэгдсэн' }).then((d) => d.ok && notice('Хүргэлтийн төлөв шинэчлэгдлээ.'));
});

$('calPrev').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCalendar(); });
$('calNext').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCalendar(); });

$('addProdForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = await postStore({
    action: 'add_product',
    title: $('pTitle').value.trim(),
    price_mnt: Number($('pPrice').value),
    discount_percent: Number($('pDisc').value),
    interval_days: Number($('pDays').value),
  });
  if (d && d.ok) {
    e.target.reset();
    notice('Шинэ бараа амжилттай нэмэгдлээ!');
  }
});

$('adminTryBtn').addEventListener('click', async () => {
  const d = await postStore({ action: 'try_due_notifications' });
  if (d && d.ok) notice(`Туршилт амжилттай: ${d.dispatched_count} мэдэгдэл илгээгдлээ!`);
});

$('logoutBtn').addEventListener('click', async () => {
  try {
    await fetch(AUTH, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
  } catch {}
  location.href = './admin-login.html';
});

/* ---- Эхлүүлэх: нэвтрээгүй бол login руу ---- */
(async function init() {
  try {
    const authData = await (await fetch(AUTH, { credentials: 'same-origin' })).json();
    if (!authData.authenticated) {
      location.href = './admin-login.html';
      return;
    }
    $('adminMain').hidden = false;
    const d = await (await fetch(API, { credentials: 'same-origin' })).json();
    state = d.state;
    renderAll();
  } catch {
    $('serverNotice').hidden = false;
  }
})();
