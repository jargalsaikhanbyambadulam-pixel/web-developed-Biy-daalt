/* =====================================================================
   Билэг ус — pages/user-portal.js  (user-portal.html)
   Хэрэглэгчийн хэсэг: хэмнэлт тооцоолуур, шүүлтүүр/бараа, хадгалсан бараа,
   солих хугацаа шалгах, сануулга илгээх (загварчлал), захиалга.
   Өгөгдөл: php-lab14/api/store_extended.php  (php -S localhost:8000)
   ===================================================================== */
const API = './php-lab14/api/store_extended.php';
const SAVED_KEY = 'bilig_saved_products_v1';
let state = null;

const $ = (id) => document.getElementById(id);
const fmtMnt = (n) => Number(n || 0).toLocaleString('mn-MN') + ' ₮';
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const finalPrice = (p) => Math.round((Number(p.price_mnt) * (100 - Number(p.discount_percent || 0))) / 100);

function getSavedIds() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    return Array.isArray(d) ? d.map(Number) : [];
  } catch {
    return [];
  }
}

function toggleSave(id) {
  const n = Number(id);
  const arr = getSavedIds();
  const idx = arr.indexOf(n);
  if (idx >= 0) arr.splice(idx, 1);
  else arr.push(n);
  localStorage.setItem(SAVED_KEY, JSON.stringify(arr));
  renderProducts();
  renderSaved();
}

function updateSavings() {
  const qty = Math.max(1, Number($('promoQty').value || 1));
  const disc = Math.min(80, Math.max(0, Number($('promoDisc').value || 0)));
  const unit = state?.products?.[0]?.price_mnt || 85000;
  const total = unit * qty;
  const saved = Math.round((total * disc) / 100);
  $('savingsBanner').innerHTML =
    `Үндсэн: <b>${fmtMnt(total)}</b> → Хямдарсан: <b>${fmtMnt(total - saved)}</b> <span class="status ok">${fmtMnt(saved)} хэмнэлт</span>`;
}

function renderProducts() {
  const saved = getSavedIds();
  const prods = state?.products || [];
  $('custProductSelect').innerHTML = prods
    .map((p) => `<option value="${p.id}">${esc(p.title)} (${fmtMnt(p.price_mnt)})</option>`)
    .join('');

  $('productsGrid').innerHTML = prods
    .map((p) => {
      const fp = finalPrice(p);
      const isSaved = saved.includes(Number(p.id));
      return `
        <article class="tile">
          <span class="badge-save">-${esc(p.discount_percent)}% · ${fmtMnt(Number(p.price_mnt) - fp)} хэмнэнэ</span>
          <h3>${esc(p.title)}</h3>
          <p class="muted">${esc(p.description)}</p>
          <p class="tile-price">${fmtMnt(fp)} <s>${fmtMnt(p.price_mnt)}</s></p>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-order="${p.id}">Захиалах</button>
            <button type="button" class="btn-secondary btn-sm" data-save="${p.id}">${isSaved ? '✓ Хадгалсан' : '☆ Хадгалах'}</button>
          </div>
        </article>`;
    })
    .join('');
}

function renderSaved() {
  const saved = getSavedIds();
  const items = (state?.products || []).filter((p) => saved.includes(Number(p.id)));
  $('savedCount').textContent = String(items.length);
  $('savedProductsList').innerHTML = items.length
    ? items
        .map(
          (p) => `
        <article class="tile tile-sm">
          <strong>${esc(p.title)}</strong>
          <p class="tile-price">${fmtMnt(p.price_mnt)}</p>
          <button type="button" class="btn-secondary btn-sm" data-save="${p.id}">Хасах</button>
        </article>`
        )
        .join('')
    : '<p class="muted">Хадгалсан бүтээгдэхүүн алга. Дээрх «☆ Хадгалах» товчийг дарна уу.</p>';
}

function renderRecords(recs) {
  $('reminderRecords').innerHTML =
    !recs || recs.length === 0
      ? '<p class="muted">Бүртгэл олдсонгүй.</p>'
      : recs
          .map((r) => {
            const ok = r.status === 'replaced';
            return `
          <div class="list-row ${ok ? 'is-ok' : 'is-due'}">
            <div>
              <strong>${esc(r.user_name)} — ${esc(r.filter_title)}</strong>
              <span class="status ${ok ? 'ok' : 'due'}">${ok ? 'Сольсон' : 'Солиогүй / Хугацаатай'}</span>
              <small>Авсан: ${esc(r.purchased_at)} · Солих өдөр: <b>${esc(r.next_replace_date)}</b> · ${esc(r.phone)} · ${esc(r.email)}</small>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-send="${r.id}" data-channel="email">📧 Имэйл</button>
              <button type="button" class="btn-secondary btn-sm" data-send="${r.id}" data-channel="phone">📱 Утас</button>
            </div>
          </div>`;
          })
          .join('');
}

function renderOutbox() {
  const box = state?.notifications_outbox || [];
  $('outboxList').innerHTML = box.length
    ? [...box]
        .reverse()
        .map(
          (m) => `<div class="outbox-item"><b>[${esc(String(m.channel).toUpperCase())} → ${esc(m.target)}]</b> ${esc(m.message)} <small>(${esc(m.sent_at)})</small></div>`
        )
        .join('')
    : '<p class="muted">Мэдэгдэл илгээгдээгүй байна.</p>';
}

function serverDown() {
  $('serverNotice').hidden = false;
}

async function postJson(payload) {
  try {
    const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    return await res.json();
  } catch {
    serverDown();
    return { ok: false };
  }
}

async function sendOne(recordId, channel) {
  const d = await postJson({ action: 'send_reminder', record_id: recordId, channel });
  if (d.ok) {
    state = d.state;
    renderRecords(state.filter_records);
    renderOutbox();
    window.biligToast?.(`Сануулга илгээгдлээ (${channel === 'email' ? 'имэйл' : 'утас'})`);
  }
}

async function orderProduct(pid) {
  const p = (state?.products || []).find((x) => Number(x.id) === Number(pid));
  if (!p) return;
  const d = await postJson({
    action: 'purchase_filter',
    user_name: $('custName').value || 'Зочин хэрэглэгч',
    phone: $('custPhone').value || '99112233',
    email: $('custEmail').value || 'guest@example.mn',
    address: $('custAddr').value || 'Улаанбаатар хот',
    filter_title: p.title,
    interval_days: p.interval_days || 120,
    total_mnt: finalPrice(p),
  });
  if (d.ok) {
    state = d.state;
    renderRecords(state.filter_records);
    renderOutbox();
    $('orderStatusMsg').textContent = `"${p.title}" захиалга амжилттай бүртгэгдлээ.`;
  }
}

/* ---- Үйлдлүүд ---- */
document.addEventListener('click', (e) => {
  const save = e.target.closest('[data-save]');
  const order = e.target.closest('[data-order]');
  const send = e.target.closest('[data-send]');
  if (save) toggleSave(save.dataset.save);
  if (order) orderProduct(order.dataset.order);
  if (send) sendOne(Number(send.dataset.send), send.dataset.channel);
});

$('tryDueBtn').addEventListener('click', async () => {
  const d = await postJson({ action: 'try_due_notifications' });
  if (d.ok) {
    state = d.state;
    renderRecords(state.filter_records);
    renderOutbox();
    window.biligToast?.(`Туршилт амжилттай: ${d.dispatched_count} мэдэгдэл илгээгдлээ!`);
  }
});

$('lookupBtn').addEventListener('click', async () => {
  const q = $('lookupInput').value.trim();
  try {
    const res = await fetch(`${API}?lookup=${encodeURIComponent(q)}`);
    const d = await res.json();
    if (d.ok) renderRecords(d.records);
  } catch {
    serverDown();
  }
});

$('showAllBtn').addEventListener('click', () => renderRecords(state?.filter_records || []));
$('backBtn').addEventListener('click', () => (history.length > 1 ? history.back() : (location.href = './index.html')));
$('promoQty').addEventListener('input', updateSavings);
$('promoDisc').addEventListener('input', updateSavings);
$('orderForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  await orderProduct(Number($('custProductSelect').value));
});

/* ---- Эхлүүлэх ---- */
(async function init() {
  try {
    const res = await fetch(API);
    const d = await res.json();
    state = d.state;
  } catch {
    serverDown();
  }
  renderProducts();
  renderSaved();
  renderRecords(state?.filter_records || []);
  renderOutbox();
  updateSavings();
})();
