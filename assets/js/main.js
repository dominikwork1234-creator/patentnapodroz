// Patent na Podróż v3
const burger = document.getElementById('burger');
const nav = document.getElementById('mainNav');
if (burger && nav) {
  burger.addEventListener('click', () => {
    nav.classList.toggle('open');
    burger.classList.toggle('open');
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    burger.classList.remove('open');
  }));
}

// GA4 lead events. gtag istnieje dopiero po zgodzie cookies, wiec bez zgody nic nie jest wysylane.
function track(name, params) {
  try { if (typeof window.gtag === 'function') window.gtag('event', name, Object.assign({ page_path: location.pathname }, params || {})); } catch (e) {}
}
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href^="tel:"], a[href^="mailto:"]');
  if (!a) return;
  var isTel = a.getAttribute('href').indexOf('tel:') === 0;
  track(isTel ? 'click_phone' : 'click_email', { link_url: a.getAttribute('href') });
});

const form = document.getElementById('contact-form');
const msg = document.getElementById('form-message');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.access_key || data.access_key === 'YOUR_WEB3FORMS_KEY_HERE') {
      msg.textContent = form.dataset.errorMessage;
      msg.className = 'form-message error';
      return;
    }
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      });
      const j = await r.json();
      msg.textContent = j.success ? form.dataset.successMessage : form.dataset.errorMessage;
      msg.className = 'form-message ' + (j.success ? 'success' : 'error');
      if (j.success) { track('generate_lead', { form_name: 'contact', audience: data.target || '' }); form.reset(); }
    } catch {
      msg.textContent = form.dataset.errorMessage;
      msg.className = 'form-message error';
    }
    btn.disabled = false;
  });
}

// ---- Cookie consent + GA4 (only loads analytics after explicit consent) ----
(function () {
  var CONSENT_KEY = 'cookie_consent';
  var cfg = window.__SITE_CONFIG__ || {};
  var gaId = cfg.gaId || '';
  var hasRealGaId = gaId && gaId.indexOf('_HERE') === -1;

  function loadGA() {
    if (!hasRealGaId || window.__gaLoaded) return;
    window.__gaLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + gaId;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });
  }

  var banner = document.getElementById('cookieBanner');
  var consent = null;
  try { consent = localStorage.getItem(CONSENT_KEY); } catch (e) {}

  if (consent === 'granted') {
    loadGA();
  } else if (consent !== 'denied' && banner && hasRealGaId) {
    // Only bother showing the banner once there's actually something to consent to.
    banner.hidden = false;
  }

  var acceptBtn = document.getElementById('cookieAccept');
  var rejectBtn = document.getElementById('cookieReject');
  if (acceptBtn) {
    acceptBtn.addEventListener('click', function () {
      try { localStorage.setItem(CONSENT_KEY, 'granted'); } catch (e) {}
      if (banner) banner.hidden = true;
      loadGA();
    });
  }
  if (rejectBtn) {
    rejectBtn.addEventListener('click', function () {
      try { localStorage.setItem(CONSENT_KEY, 'denied'); } catch (e) {}
      if (banner) banner.hidden = true;
    });
  }
})();

// Newsletter capture (multiple forms per page)
document.querySelectorAll('.newsletter-form').forEach(function (nf) {
  nf.addEventListener('submit', async function (e) {
    e.preventDefault();
    var m = nf.querySelector('.form-message');
    var btn = nf.querySelector('button[type=submit]');
    var data = Object.fromEntries(new FormData(nf));
    btn.disabled = true;
    try {
      var r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      });
      var j = await r.json();
      m.textContent = j.success ? nf.dataset.successMessage : nf.dataset.errorMessage;
      m.className = 'form-message ' + (j.success ? 'success' : 'error');
      if (j.success) { track('sign_up', { method: 'newsletter' }); nf.reset(); }
    } catch (err) {
      m.textContent = nf.dataset.errorMessage;
      m.className = 'form-message error';
    }
    btn.disabled = false;
  });
});

// Relacje z wyjazdów: film z YouTube wczytuje się dopiero po kliknięciu (bez cookies przed kliknięciem).
document.querySelectorAll('.report-player[data-yt]').forEach(function (box) {
  var btn = box.querySelector('.report-play');
  if (!btn) return;
  btn.addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(box.dataset.yt) + '?autoplay=1&rel=0';
    f.title = btn.getAttribute('aria-label') || 'YouTube';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allowFullscreen = true;
    box.innerHTML = '';
    box.appendChild(f);
    track('video_play', { video_id: box.dataset.yt });
  });
});
