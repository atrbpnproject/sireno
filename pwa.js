/* SI RENO — dukungan instal aplikasi (PWA) untuk Android dan desktop.
 * Menambah tombol "Instal Aplikasi" di header, mendaftarkan service worker,
 * dan menampilkan petunjuk manual bila browser tidak menyediakan dialog instal. */
(function () {
  'use strict';

  var deferredPrompt = null;
  var isStandalone = function () {
    return window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: window-controls-overlay)').matches ||
      window.navigator.standalone === true;
  };
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var isFile = location.protocol === 'file:';

  if ('serviceWorker' in navigator && !isFile) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) {
        console.warn('SI RENO: service worker gagal didaftarkan', err);
      });
    });
  }

  var style = document.createElement('style');
  style.textContent = [
    '.header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}',
    '.install-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.55);background:#fff;color:#0b2948;font:700 12px/1 Arial,Helvetica,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.15)}',
    '.install-btn:hover{background:#eaf3fc}',
    '.install-btn svg{width:15px;height:15px}',
    '.install-btn[hidden]{display:none}',
    '.pwa-modal{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(11,41,72,.55)}',
    '.pwa-modal[hidden]{display:none}',
    '.pwa-card{max-width:440px;width:100%;background:#fff;color:#1d2939;border-radius:16px;padding:22px 22px 18px;box-shadow:0 20px 50px rgba(0,0,0,.3);font-family:Arial,Helvetica,sans-serif}',
    '.pwa-card h3{margin:0 0 10px;font-size:18px;color:#12345a}',
    '.pwa-card ol{margin:0 0 14px;padding-left:20px;line-height:1.55;font-size:14px}',
    '.pwa-card p{margin:0 0 12px;font-size:14px;line-height:1.5}',
    '.pwa-card .pwa-close{display:block;margin-left:auto;padding:9px 16px;border:0;border-radius:10px;background:#1f67ad;color:#fff;font-weight:700;cursor:pointer}',
    '@media (max-width:560px){.install-btn{padding:6px 9px;font-size:11px}}',
    '@media print{.install-btn,.pwa-modal{display:none!important}}'
  ].join('\n');
  document.head.appendChild(style);

  function manualSteps() {
    if (isFile) {
      return '<p>Aplikasi ini sedang dibuka dari file di komputer. Agar bisa diinstal, buka SI RENO dari alamat web-nya (GitHub Pages) di Chrome atau Edge, lalu klik tombol <strong>Instal Aplikasi</strong> lagi.</p>';
    }
    if (isIOS) {
      return '<ol><li>Buka halaman ini di <strong>Safari</strong>.</li>' +
        '<li>Ketuk tombol <strong>Bagikan</strong> (kotak dengan panah ke atas).</li>' +
        '<li>Pilih <strong>Tambah ke Layar Utama</strong>, lalu ketuk <strong>Tambah</strong>.</li></ol>';
    }
    if (isAndroid) {
      return '<ol><li>Buka halaman ini di <strong>Chrome</strong>.</li>' +
        '<li>Ketuk menu <strong>⋮</strong> di kanan atas.</li>' +
        '<li>Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li></ol>';
    }
    return '<ol><li>Buka halaman ini di <strong>Chrome</strong> atau <strong>Edge</strong>.</li>' +
      '<li>Klik ikon <strong>Instal</strong> di ujung kanan kolom alamat, atau buka menu <strong>⋮ / …</strong>.</li>' +
      '<li>Pilih <strong>Instal SI RENO</strong> (Chrome: <em>Transmisikan, simpan, dan bagikan → Instal halaman sebagai aplikasi</em>; Edge: <em>Aplikasi → Instal situs ini sebagai aplikasi</em>).</li></ol>' +
      '<p>Setelah terpasang, SI RENO muncul di menu Start / Launchpad dan bisa dibuka seperti aplikasi biasa.</p>';
  }

  function showModal() {
    var modal = document.getElementById('pwaInstallModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'pwaInstallModal';
      modal.className = 'pwa-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.innerHTML = '<div class="pwa-card"><h3>Instal SI RENO</h3><div class="pwa-body"></div>' +
        '<button type="button" class="pwa-close">Tutup</button></div>';
      modal.addEventListener('click', function (e) {
        if (e.target === modal || e.target.classList.contains('pwa-close')) modal.hidden = true;
      });
      document.body.appendChild(modal);
    }
    modal.querySelector('.pwa-body').innerHTML = manualSteps();
    modal.hidden = false;
    modal.querySelector('.pwa-close').focus();
  }

  function setup() {
    var versionBtn = document.getElementById('appVersionBtn');
    if (!versionBtn) return;

    var wrap = document.createElement('div');
    wrap.className = 'header-actions';
    versionBtn.parentNode.insertBefore(wrap, versionBtn);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'installAppBtn';
    btn.className = 'install-btn';
    btn.title = 'Pasang SI RENO di HP atau komputer agar bisa dibuka seperti aplikasi';
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg><span>Instal Aplikasi</span>';
    btn.hidden = isStandalone();
    wrap.appendChild(btn);
    wrap.appendChild(versionBtn);

    btn.addEventListener('click', function () {
      if (deferredPrompt) {
        var p = deferredPrompt;
        deferredPrompt = null;
        p.prompt();
        p.userChoice.then(function (choice) {
          if (choice && choice.outcome === 'accepted') btn.hidden = true;
        }).catch(function () {});
      } else {
        showModal();
      }
    });

    window.addEventListener('appinstalled', function () {
      btn.hidden = true;
      deferredPrompt = null;
    });
    window.matchMedia('(display-mode: standalone)').addEventListener('change', function (e) {
      btn.hidden = e.matches;
    });
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var btn = document.getElementById('installAppBtn');
    if (btn) btn.hidden = false;
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
})();
