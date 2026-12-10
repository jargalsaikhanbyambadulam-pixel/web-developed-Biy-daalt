/* =====================================================================
   Билэг ус — common.js  (бүх хуудсанд)
   • Dark / Light горим (localStorage-д хадгална, бүх хуудсанд ижил)
   • Утасны цэс (☰), толгойн сүүдэр, ↑ товч, scroll reveal
   • Хуудас хооронд 0.35–0.45с зөөлөн шилжилт
   ===================================================================== */
(function () {
  'use strict';

  const THEME_KEY = 'bilig_theme';
  const root = document.documentElement;

  /* ---- 1. Theme: хуудас зурагдахаас өмнө хэрэглэнэ (анивчихгүй) ---- */
  const saved = (() => {
    try { return localStorage.getItem(THEME_KEY); } catch { return null; }
  })();
  root.dataset.theme = saved || 'light';

  function paintToggle() {
    const dark = root.dataset.theme === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(dark));
      const dot = btn.querySelector('.dot');
      const label = btn.querySelector('.label');
      if (dot) dot.textContent = dark ? '☀' : '☾';
      if (label) label.textContent = dark ? 'Light' : 'Dark';
    });
  }

  function setTheme(mode) {
    root.dataset.theme = mode;
    try { localStorage.setItem(THEME_KEY, mode); } catch {}
    paintToggle();
  }
  window.BiligTheme = { set: setTheme, get: () => root.dataset.theme };

  /* ---- Toast мэдэгдэл (бүх хуудсанд window.biligToast) ---- */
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

  function init() {
    paintToggle();
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-theme-toggle]')) setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    /* ---- 2. Утасны цэс ---- */
    const nav = document.querySelector('.main-nav');
    const navBtn = document.querySelector('.nav-toggle');
    navBtn?.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      navBtn.setAttribute('aria-expanded', String(open));
    });
    nav?.addEventListener('click', (e) => { if (e.target.closest('a')) nav.classList.remove('is-open'); });

    /* ---- 3. Идэвхтэй цэс ---- */
    const page = document.body.dataset.page;
    document.querySelectorAll('.main-nav [data-page], .header-actions [data-page]').forEach((a) => a.classList.toggle('is-active', a.dataset.page === page));

    /* ---- 4. Толгойн сүүдэр + ↑ товч ---- */
    const header = document.querySelector('.site-header');
    const fab = document.querySelector('.up-fab');
    const onScroll = () => {
      header?.classList.toggle('is-scrolled', scrollY > 10);
      fab?.classList.toggle('is-visible', scrollY > 600);
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---- 5. Scroll reveal ---- */
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
        });
      }, { threshold: 0.12 });
      document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
    } else {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
    }

    /* ---- 6. Хуудас хоорондын зөөлөн шилжилт ---- */
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/\.html$/i.test(url.pathname)) return;
      if (url.pathname === location.pathname) return; // нэг хуудас доторх #anchor
      e.preventDefault();
      document.body.classList.add('is-leaving');
      setTimeout(() => { location.href = url.href; }, 180);
    });
    addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
