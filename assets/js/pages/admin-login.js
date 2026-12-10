/* =====================================================================
   Билэг ус — pages/admin-login.js  (admin-login.html)
   php-lab14/api/auth.php руу нэвтрэх хүсэлт илгээнэ (session).
   Demo: admin / bilig2026
   ===================================================================== */
const msgEl = document.getElementById('loginMsg');

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  msgEl.textContent = '';
  msgEl.className = 'form-note';
  try {
    const res = await fetch('./php-lab14/api/auth.php', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'login',
        username: document.getElementById('username').value.trim(),
        password: document.getElementById('password').value,
      }),
    });
    const data = JSON.parse(await res.text());
    if (res.ok && data.ok && data.authenticated) {
      localStorage.setItem('bilig_admin_logged_in', '1'); // сугалааны админ горимд ашиглана
      msgEl.className = 'form-note ok';
      msgEl.textContent = 'Амжилттай! Самбар руу орж байна...';
      setTimeout(() => (location.href = './admin-portal.html'), 250);
    } else {
      msgEl.className = 'form-note err';
      msgEl.textContent = data.error || `Нэвтэрч чадсангүй (HTTP ${res.status}).`;
    }
  } catch (err) {
    msgEl.className = 'form-note err';
    msgEl.textContent = 'PHP сервертэй холбогдсонгүй. Терминалд «php -S localhost:8000» ажиллуулаад http://localhost:8000/admin-login.html хаягаар нээнэ үү.';
  }
});
