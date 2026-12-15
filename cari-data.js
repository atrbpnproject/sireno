/* SI RENO — menu "Cari Kualitas Data".
 * Mencari dan memfilter data di banyak file Excel sekaligus (semua sheet) untuk
 * memeriksa kualitas data: data kosong, duplikat, NIK/nomor berkas tertentu, dll.
 * Semua file diproses di browser; tidak ada data yang diunggah ke server.
 *
 * File ini menambah bar menu di bawah header, lalu membangun tampilannya sendiri,
 * sehingga index.html cukup memuat <script src="cari-data.js" defer>.
 * Memakai pustaka XLSX (xlsx-js-style) yang sudah dimuat SI RENO dan ikut di-cache
 * service worker, jadi menu ini tetap bisa dipakai saat offline. */
(function () {
  'use strict';

  var VIEW_HASH = '#cari-data';

  /* ---------- gaya (semua dibatasi ke #cariDataView / .app-nav) ---------- */
  var css = [
    '.app-nav{max-width:1180px;margin:18px auto 0;padding:0 18px}',
    '.app-nav-inner{display:flex;gap:8px;padding:5px;background:#fff;border:1px solid #dbe6f1;border-radius:12px;box-shadow:0 6px 18px rgba(15,35,58,.06);overflow-x:auto}',
    '.app-nav-btn{flex:0 0 auto;display:inline-flex;align-items:center;gap:8px;border:0;background:transparent;color:#315b82;font-weight:700;font-size:14px;padding:11px 20px;border-radius:9px;cursor:pointer;transition:.18s ease;box-shadow:none;white-space:nowrap}',
    '.app-nav-btn:hover{background:#e7f0f8}',
    '.app-nav-btn.active{background:#1f67ad;color:#fff;box-shadow:0 2px 7px rgba(31,103,173,.18)}',
    '.app-nav-btn svg{width:17px;height:17px;flex:0 0 17px}',
    '@media(max-width:600px){.app-nav-btn{flex:1 1 0;justify-content:center;padding:10px 8px;font-size:13px;white-space:normal;text-align:left;line-height:1.25}}',
    'body.cd-on > main:not(#cariDataView){display:none}',
    'body:not(.cd-on) #cariDataView{display:none}',
    '#cariDataView{margin-top:18px}',
    '#cariDataView .panel-heading p{margin:6px 0 0;color:var(--muted);font-size:13px;line-height:1.5}',
    '#cariDataView .cd-num{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--blue);color:#fff;font-size:12px;font-weight:800;margin-right:8px;vertical-align:2px}',
    '#cariDataView .cd-drop{border:2px dashed #b9c6d6;border-radius:12px;padding:22px;text-align:center;color:var(--muted);cursor:pointer;transition:.15s;background:#f8fbfe}',
    '#cariDataView .cd-drop.over{background:#edf5fc;border-color:var(--blue);color:var(--blue)}',
    '#cariDataView .cd-drop strong{color:var(--navy)}',
    '#cariDataView .cd-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
    '#cariDataView label{display:inline;margin:0;font-weight:400}',
    '#cariDataView .cd-muted{color:var(--muted);font-size:12px}',
    '#cariDataView select,#cariDataView input[type=text],#cariDataView textarea{width:auto;font:inherit;font-size:14px;border:1px solid #b9c6d6;border-radius:6px;padding:8px 10px;background:#fff;color:var(--text)}',
    '#cariDataView textarea{width:100%;min-height:70px;resize:vertical}',
    '#cariDataView input[type=text]:disabled{background:#f2f5f9}',
    '#cariDataView button{padding:9px 14px;font-size:13px}',
    '#cariDataView button.cd-outline{background:#fff;color:#183a5b;border:1px solid #b9c6d6}',
    '#cariDataView button.cd-outline:hover:not(:disabled){background:#edf5fc}',
    '#cariDataView button.cd-outline:disabled{background:#f2f5f9;color:#9aa8b8}',
    '#cariDataView button.cd-x{border:0;background:none;color:var(--danger);font-size:16px;padding:2px 8px;box-shadow:none}',
    '#cariDataView .cd-files{margin-top:12px;display:grid;gap:6px}',
    '#cariDataView .cd-file{display:flex;gap:8px;align-items:center;border:1px solid var(--line);border-radius:8px;padding:7px 10px;flex-wrap:wrap;background:#fff}',
    '#cariDataView .cd-file .nm{font-weight:700;color:var(--navy);word-break:break-all}',
    '#cariDataView .cd-file details{width:100%;font-size:12px;color:var(--muted)}',
    '#cariDataView .cd-file summary{cursor:pointer}',
    '#cariDataView .cd-chk{display:inline-flex;gap:5px;margin:3px 10px 3px 0;align-items:center}',
    '#cariDataView .cd-cond{display:grid;grid-template-columns:1.3fr 1fr 2fr auto;gap:8px;align-items:start;margin-bottom:8px}',
    '#cariDataView .cd-cond select,#cariDataView .cd-cond input,#cariDataView .cd-cond textarea{width:100%}',
    '#cariDataView .cd-quick{flex:1;min-width:220px}',
    '@media(max-width:720px){#cariDataView .cd-cond{grid-template-columns:1fr 1fr}#cariDataView .cd-cond .cd-val{grid-column:1/-1}#cariDataView .cd-cond .cd-x{grid-column:2;justify-self:end}}',
    '#cariDataView .cd-count{color:var(--blue)}',
    '#cariDataView .cd-tblwrap{overflow:auto;max-height:65vh;border:1px solid var(--line);border-radius:8px}',
    '#cariDataView .cd-tblwrap table{width:max-content;min-width:100%}',
    '#cariDataView .cd-tblwrap th,#cariDataView .cd-tblwrap td{max-width:320px;white-space:pre-wrap;word-break:break-word;padding:6px 9px;border-width:0 0 1px 0}',
    '#cariDataView .cd-tblwrap th{position:sticky;top:0;z-index:1;font-size:12px;white-space:nowrap}',
    '#cariDataView .cd-tblwrap tbody tr{cursor:pointer}',
    '#cariDataView .cd-tblwrap tbody tr:hover{background:#f4f8fc}',
    '#cariDataView td.cd-src{color:var(--muted);font-size:12px;white-space:nowrap}',
    '#cariDataView mark{background:#ffe58a;padding:0 1px;border-radius:2px}',
    '#cariDataView .cd-pager{display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:8px}',
    '#cariDataView .cd-empty{padding:30px;text-align:center;color:var(--muted)}',
    '#cariDataView .cd-chips{display:flex;gap:6px;flex-wrap:wrap}',
    '#cariDataView .cd-chip{background:#e8f1fa;color:var(--blue);border-radius:999px;padding:2px 9px;font-size:12px}',
    '#cdModal{position:fixed;inset:0;background:rgba(10,20,40,.45);display:none;align-items:center;justify-content:center;padding:16px;z-index:90}',
    '#cdModal.on{display:flex}',
    '#cdModal .cd-box{background:#fff;border-radius:14px;max-width:640px;width:100%;max-height:85vh;overflow:auto;padding:18px;box-shadow:0 20px 50px rgba(11,49,88,.25)}',
    '#cdModal .cd-head{display:flex;justify-content:space-between;align-items:center;gap:10px}',
    '#cdModal .cd-head b{color:var(--navy);font-size:16px}',
    '#cdModal .cd-x{border:0;background:none;color:var(--danger);font-size:18px;padding:2px 8px;box-shadow:none}',
    '#cdModal dl{display:grid;grid-template-columns:minmax(110px,35%) 1fr;gap:6px 12px;margin:12px 0 0}',
    '#cdModal dt{color:var(--muted);font-size:12px}',
    '#cdModal dd{margin:0;word-break:break-word;font-size:13px}',
    '#cdModal mark{background:#ffe58a;padding:0 1px;border-radius:2px}',
    '#cdModal .cd-muted{color:var(--muted);font-size:12px}'
  ].join('\n');

  var ICON_REKAP = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var ICON_CARI = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" stroke-width="2"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  var VIEW_HTML = [
    '<section class="panel">',
    '  <div class="panel-heading"><div>',
    '    <h2>Cari Kualitas Data</h2>',
    '    <p>Cari dan saring data di banyak file Excel sekaligus untuk memeriksa kualitas data, misalnya kolom yang kosong, NIK atau nomor berkas tertentu, atau daftar nilai yang perlu dicek. Semua file diproses di browser ini saja; tidak ada data yang diunggah ke server.</p>',
    '  </div></div>',
    '  <h3 style="margin:0 0 10px;font-size:15px;color:var(--navy)"><span class="cd-num">1</span>Masukkan file Excel</h3>',
    '  <div class="cd-drop" id="cdDrop" role="button" tabindex="0"><strong>Klik di sini</strong> atau seret file ke sini<br><span class="cd-muted">.xlsx, .xls, .xlsm, .ods, .csv · boleh banyak file sekaligus, semua sheet dibaca</span></div>',
    '  <input type="file" id="cdFileIn" multiple accept=".xlsx,.xls,.xlsm,.xlsb,.ods,.csv" hidden>',
    '  <div class="cd-row" style="margin-top:10px">',
    '    <label class="cd-muted" for="cdHdrMode">Baris judul kolom (header):</label>',
    '    <select id="cdHdrMode"><option value="auto">Deteksi otomatis</option>' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<option value="' + n + '">Baris ' + n + '</option>'; }).join('') + '</select>',
    '    <button type="button" class="cd-outline" id="cdClearAll">Hapus semua file</button>',
    '  </div>',
    '  <div class="cd-files" id="cdFileList"></div>',
    '</section>',
    '<section class="panel">',
    '  <h3 style="margin:0 0 12px;font-size:15px;color:var(--navy)"><span class="cd-num">2</span>Atur pencarian</h3>',
    '  <div class="cd-row" style="margin-bottom:10px">',
    '    <input type="text" id="cdQuick" class="cd-quick" placeholder="Cari cepat di semua kolom… (mis. nama, NIK, alamat)">',
    '  </div>',
    '  <div id="cdConds"></div>',
    '  <div class="cd-row">',
    '    <button type="button" class="cd-outline" id="cdAddCond">+ Tambah filter</button>',
    '    <label class="cd-muted" for="cdLogic">Gabungkan filter:</label>',
    '    <select id="cdLogic"><option value="and">Semua filter harus cocok (DAN)</option><option value="or">Cukup salah satu cocok (ATAU)</option></select>',
    '    <label class="cd-chk cd-muted"><input type="checkbox" id="cdExactNum"> Abaikan spasi/titik/strip saat membandingkan</label>',
    '  </div>',
    '  <div class="cd-row" style="margin-top:14px">',
    '    <button type="button" class="primary" id="cdGo">Cari</button>',
    '    <button type="button" class="cd-outline" id="cdReset">Reset filter</button>',
    '    <span class="cd-muted" id="cdInfo"></span>',
    '  </div>',
    '</section>',
    '<section class="panel">',
    '  <h3 style="margin:0 0 12px;font-size:15px;color:var(--navy)"><span class="cd-num">3</span>Hasil <span class="cd-count" id="cdCount"></span></h3>',
    '  <div class="cd-row" style="margin-bottom:10px">',
    '    <button type="button" class="secondary" id="cdExportX" disabled>Unduh hasil (.xlsx)</button>',
    '    <button type="button" class="cd-outline" id="cdCopyT" disabled>Salin hasil (tempel ke Excel)</button>',
    '    <label class="cd-muted" for="cdPer">Per halaman:</label>',
    '    <select id="cdPer"><option>50</option><option selected>100</option><option>250</option><option>1000</option></select>',
    '  </div>',
    '  <div class="cd-tblwrap" id="cdTblwrap"><div class="cd-empty">Belum ada pencarian. Masukkan file lalu tekan <b>Cari</b>.</div></div>',
    '  <div class="cd-pager" id="cdPager"></div>',
    '</section>'
  ].join('\n');

  function init() {
    var header = document.querySelector('body > header');
    var mainView = document.querySelector('body > main');
    if (!header || !mainView || document.getElementById('cariDataView')) return;

    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    /* ---------- bar menu ---------- */
    var nav = document.createElement('nav');
    nav.className = 'app-nav';
    nav.setAttribute('aria-label', 'Menu SI RENO');
    nav.innerHTML = '<div class="app-nav-inner">' +
      '<button type="button" class="app-nav-btn" data-app-view="rekap">' + ICON_REKAP + 'Rekapitulasi &amp; Nominatif</button>' +
      '<button type="button" class="app-nav-btn" data-app-view="cari">' + ICON_CARI + 'Cari Kualitas Data</button>' +
      '</div>';
    header.insertAdjacentElement('afterend', nav);

    var view = document.createElement('main');
    view.id = 'cariDataView';
    view.innerHTML = VIEW_HTML;
    mainView.insertAdjacentElement('afterend', view);

    var modal = document.createElement('div');
    modal.id = 'cdModal';
    modal.innerHTML = '<div class="cd-box" role="dialog" aria-modal="true" aria-labelledby="cdMTitle"><div class="cd-head"><b id="cdMTitle"></b><button type="button" class="cd-x" id="cdMClose" aria-label="Tutup">✕</button></div><div class="cd-muted" id="cdMSrc"></div><dl id="cdMBody"></dl></div>';
    document.body.appendChild(modal);

    function showView(name) {
      var cari = name === 'cari';
      document.body.classList.toggle('cd-on', cari);
      nav.querySelectorAll('[data-app-view]').forEach(function (b) {
        var on = b.getAttribute('data-app-view') === name;
        b.classList.toggle('active', on);
        b.setAttribute('aria-current', on ? 'page' : 'false');
      });
    }
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-app-view]');
      if (!b) return;
      var name = b.getAttribute('data-app-view');
      var url = location.pathname + location.search + (name === 'cari' ? VIEW_HASH : '');
      history.replaceState(null, '', url);
      showView(name);
      window.scrollTo({ top: 0 });
    });
    window.addEventListener('hashchange', function () { showView(location.hash === VIEW_HASH ? 'cari' : 'rekap'); });
    showView(location.hash === VIEW_HASH ? 'cari' : 'rekap');

    initSearch(view, modal);
  }

  /* ======================================================================
   * Logika pencarian (dari alat "Pencarian Data Multi-Excel"), id diberi
   * awalan "cd" agar tidak bentrok dengan elemen SI RENO.
   * ==================================================================== */
  function initSearch(root, modal) {
    var $ = function (s) { return root.querySelector(s) || modal.querySelector(s); };
    var state = { files: [], cols: new Map(), results: [], resCols: [], page: 0, terms: [] };
    var fid = 0;

    var norm = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim(); };
    var squash = function (s) { return norm(s).replace(/[\s.\-\/_,]/g, ''); };
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var pad = function (n) { return String(n).padStart(2, '0'); };

    function toast(t, type) {
      if (typeof window.showToast === 'function') { window.showToast('Cari Kualitas Data', t, type || ''); return; }
      var stack = document.getElementById('toastStack');
      if (!stack) { console.log(t); return; }
      var el = document.createElement('div');
      el.className = 'toast ' + (type || '');
      el.innerHTML = '<span>' + esc(t) + '</span>';
      stack.appendChild(el);
      setTimeout(function () { el.remove(); }, 5000);
    }

    function cellText(c) {
      if (!c || c.v === undefined || c.v === null) return '';
      if (c.t === 'd' || c.v instanceof Date) { var d = c.v; return pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear(); }
      if (c.t === 'n') {
        if (Number.isInteger(c.v) && Math.abs(c.v) >= 1e9) return String(c.v); // NIK / No.KK jangan jadi 5.2E+15
        if (c.w && !/E\+/i.test(c.w)) return c.w;
        return String(c.v);
      }
      if (c.t === 'b') return c.v ? 'TRUE' : 'FALSE';
      return String(c.w != null ? c.w : c.v).trim();
    }

    function readSheet(ws) {
      if (!ws || !ws['!ref']) return [];
      var r = XLSX.utils.decode_range(ws['!ref']);
      var merges = ws['!merges'] || [];
      var grid = [];
      for (var R = r.s.r; R <= r.e.r; R++) {
        var row = [];
        for (var C = r.s.c; C <= r.e.c; C++) row.push(cellText(ws[XLSX.utils.encode_cell({ r: R, c: C })]));
        grid.push(row);
      }
      // isi sel gabungan (merge) agar header & data tidak kosong
      merges.forEach(function (m) {
        var v = grid[m.s.r - r.s.r] && grid[m.s.r - r.s.r][m.s.c - r.s.c];
        if (!v) return;
        for (var R2 = m.s.r; R2 <= m.e.r; R2++) for (var C2 = m.s.c; C2 <= m.e.c; C2++) {
          var rw = grid[R2 - r.s.r];
          if (rw && !rw[C2 - r.s.c]) rw[C2 - r.s.c] = v;
        }
      });
      return grid.map(function (cells, i) { return { n: r.s.r + i + 1, cells: cells }; });
    }

    function detectHeader(rows) {
      var best = 0, score = -1;
      for (var i = 0; i < Math.min(rows.length, 15); i++) {
        var cells = rows[i].cells.filter(function (v) { return v !== ''; });
        var txt = cells.filter(function (v) { return isNaN(Number(v.replace(/[.,]/g, ''))); });
        var s = cells.length + txt.length * 0.5;
        if (s > score + 0.01) { score = s; best = i; }
      }
      return best;
    }

    function buildRecords(f) {
      var mode = $('#cdHdrMode').value;
      f.sheets.forEach(function (sh) {
        var rows = sh.grid;
        if (!rows.length) { sh.records = []; sh.headers = []; return; }
        var hi = mode === 'auto' ? detectHeader(rows) : Math.min(+mode - 1, rows.length - 1);
        var used = {};
        var headers = rows[hi].cells.map(function (h, i) {
          var name = h || ('Kolom ' + XLSX.utils.encode_col(i));
          if (used[norm(name)]) { used[norm(name)]++; name += ' (' + used[norm(name)] + ')'; } else used[norm(name)] = 1;
          return name;
        });
        sh.headers = headers; sh.hdrRow = rows[hi].n;
        sh.records = rows.slice(hi + 1).filter(function (r) { return r.cells.some(function (v) { return v !== ''; }); }).map(function (r) {
          var o = {};
          headers.forEach(function (h, i) { o[norm(h)] = r.cells[i] != null ? r.cells[i] : ''; });
          return { file: f.name, sheet: sh.name, row: r.n, data: o, fid: f.id };
        });
      });
    }

    function rebuildCols() {
      state.cols = new Map();
      state.files.forEach(function (f) {
        f.sheets.forEach(function (sh) {
          if (!sh.on) return;
          sh.headers.forEach(function (h) { var k = norm(h); if (!state.cols.has(k)) state.cols.set(k, h); });
        });
      });
      root.querySelectorAll('.cd-cond .cd-colSel').forEach(function (sel) { fillColSel(sel, sel.value); });
    }

    /* ---------- membaca file ---------- */
    async function addFiles(list) {
      if (typeof XLSX === 'undefined') { toast('Pustaka Excel belum termuat. Buka SI RENO sekali saat online agar tersimpan untuk offline.', 'error'); return; }
      var arr = Array.from(list);
      for (var i = 0; i < arr.length; i++) {
        var file = arr[i];
        $('#cdInfo').textContent = 'Membaca ' + file.name + '…';
        try {
          var buf = await file.arrayBuffer();
          var wb = XLSX.read(buf, { type: 'array', cellDates: true, cellText: true, raw: false });
          var f = { id: ++fid, name: file.name, sheets: wb.SheetNames.map(function (n) { return { name: n, grid: readSheet(wb.Sheets[n]), on: true }; }) };
          buildRecords(f); state.files.push(f);
        } catch (e) { toast('Gagal membaca ' + file.name, 'error'); console.error(e); }
      }
      $('#cdInfo').textContent = '';
      renderFiles(); rebuildCols();
      if (state.results.length || hasCriteria()) runSearch();
    }

    function renderFiles() {
      var el = $('#cdFileList');
      if (!state.files.length) { el.innerHTML = ''; return; }
      var total = 0;
      el.innerHTML = state.files.map(function (f) {
        var rc = f.sheets.reduce(function (a, s) { return a + (s.on ? s.records.length : 0); }, 0); total += rc;
        return '<div class="cd-file"><span class="nm">📄 ' + esc(f.name) + '</span><span class="cd-muted">' + f.sheets.length + ' sheet · ' + rc.toLocaleString('id') + ' baris data</span>' +
          '<button type="button" class="cd-x" data-rm="' + f.id + '" title="Hapus file">✕</button>' +
          '<details><summary>Pilih sheet &amp; lihat kolom</summary>' + f.sheets.map(function (s, i) {
            return '<div><label class="cd-chk"><input type="checkbox" data-f="' + f.id + '" data-s="' + i + '" ' + (s.on ? 'checked' : '') + '> <b>' + esc(s.name) + '</b></label> — ' + s.records.length + ' baris, header di baris ' + (s.hdrRow != null ? s.hdrRow : '-') +
              '<div class="cd-chips" style="margin:3px 0 6px">' + s.headers.map(function (h) { return '<span class="cd-chip">' + esc(h) + '</span>'; }).join('') + '</div></div>';
          }).join('') + '</details></div>';
      }).join('') + '<div class="cd-muted">Total: ' + state.files.length + ' file · ' + total.toLocaleString('id') + ' baris data siap dicari</div>';
    }

    $('#cdFileList').addEventListener('click', function (e) {
      var id = e.target.dataset.rm; if (!id) return;
      state.files = state.files.filter(function (f) { return f.id != id; });
      renderFiles(); rebuildCols(); runSearch();
    });
    $('#cdFileList').addEventListener('change', function (e) {
      var t = e.target; if (t.dataset.f === undefined) return;
      var f = state.files.find(function (x) { return x.id == t.dataset.f; });
      f.sheets[+t.dataset.s].on = t.checked;
      renderFiles(); rebuildCols(); runSearch();
    });
    $('#cdClearAll').onclick = function () { state.files = []; renderFiles(); rebuildCols(); runSearch(); };
    $('#cdHdrMode').onchange = function () { state.files.forEach(buildRecords); renderFiles(); rebuildCols(); runSearch(); };

    var drop = $('#cdDrop'), fin = $('#cdFileIn');
    drop.onclick = function () { fin.click(); };
    drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fin.click(); } });
    fin.onchange = function () { addFiles(fin.files); fin.value = ''; };
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { addFiles(e.dataTransfer.files); });

    /* ---------- filter ---------- */
    var OPS = [['contains', 'mengandung'], ['eq', 'sama persis'], ['starts', 'diawali'], ['ends', 'diakhiri'], ['not', 'tidak mengandung'], ['list', 'ada di daftar (banyak nilai)'], ['empty', 'kosong'], ['notempty', 'tidak kosong']];
    function fillColSel(sel, keep) {
      sel.innerHTML = '<option value="*">— Semua kolom —</option>' + Array.from(state.cols).map(function (kv) { return '<option value="' + esc(kv[0]) + '">' + esc(kv[1]) + '</option>'; }).join('');
      if (keep && Array.from(sel.options).some(function (o) { return o.value === keep; })) sel.value = keep;
    }
    function bindEnter(el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && el.tagName === 'INPUT') runSearch(); }); }
    function addCond() {
      var d = document.createElement('div'); d.className = 'cd-cond';
      d.innerHTML = '<select class="cd-colSel" aria-label="Kolom"></select><select class="cd-opSel" aria-label="Cara mencocokkan">' + OPS.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>' +
        '<div class="cd-val"><input type="text" class="cd-valIn" placeholder="Nilai yang dicari"></div><button type="button" class="cd-x" title="Hapus filter">✕</button>';
      fillColSel(d.querySelector('.cd-colSel'));
      d.querySelector('.cd-x').onclick = function () { d.remove(); };
      var op = d.querySelector('.cd-opSel'), val = d.querySelector('.cd-val');
      op.onchange = function () {
        var curEl = val.querySelector('.cd-valIn'); var cur = (curEl && curEl.value) || '';
        if (op.value === 'list') val.innerHTML = '<textarea class="cd-valIn" placeholder="Tempel banyak nilai, satu per baris (atau pisahkan dengan koma / titik koma)"></textarea>';
        else if (op.value === 'empty' || op.value === 'notempty') val.innerHTML = '<input type="text" class="cd-valIn" disabled placeholder="(tidak perlu nilai)">';
        else val.innerHTML = '<input type="text" class="cd-valIn" placeholder="Nilai yang dicari">';
        var n = val.querySelector('.cd-valIn'); if (!n.disabled) n.value = cur; bindEnter(n);
      };
      bindEnter(d.querySelector('.cd-valIn'));
      $('#cdConds').appendChild(d);
    }
    $('#cdAddCond').onclick = addCond;
    addCond();
    $('#cdGo').onclick = runSearch;
    $('#cdReset').onclick = function () { $('#cdConds').innerHTML = ''; addCond(); $('#cdQuick').value = ''; runSearch(); };
    var qt; $('#cdQuick').addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(runSearch, 300); });
    $('#cdLogic').onchange = runSearch; $('#cdExactNum').onchange = runSearch;

    /* ---------- pencarian ---------- */
    function getConds() {
      return Array.from(root.querySelectorAll('.cd-cond')).map(function (d) {
        var op = d.querySelector('.cd-opSel').value, raw = d.querySelector('.cd-valIn').value || '';
        return {
          col: d.querySelector('.cd-colSel').value, op: op, raw: raw,
          list: op === 'list' ? raw.split(/[\n,;\t]+/).map(function (s) { return s.trim(); }).filter(Boolean) : null
        };
      }).filter(function (c) { return c.op === 'empty' || c.op === 'notempty' || (c.op === 'list' ? c.list.length : c.raw.trim() !== ''); });
    }
    function hasCriteria() { return $('#cdQuick').value.trim() !== '' || getConds().length > 0; }

    function test(v, c, sq) {
      var f = sq ? squash : norm; var a = f(v);
      switch (c.op) {
        case 'contains': return a.includes(f(c.raw));
        case 'eq': return a === f(c.raw);
        case 'starts': return a.startsWith(f(c.raw));
        case 'ends': return a.endsWith(f(c.raw));
        case 'not': return !a.includes(f(c.raw));
        case 'list': return c._set.has(a) || c._arr.some(function (x) { return x.length >= 3 && a.includes(x); });
        case 'empty': return a === '';
        case 'notempty': return a !== '';
      }
    }
    function matchCond(rec, c, sq) {
      var vals = c.col === '*' ? Object.values(rec.data) : [rec.data[c.col]];
      if (c.col !== '*' && !(c.col in rec.data)) return c.op === 'empty' || c.op === 'not';
      if (c.op === 'not' || c.op === 'empty') return vals.every(function (v) { return test(v, c, sq); });
      return vals.some(function (v) { return test(v, c, sq); });
    }

    function runSearch() {
      var conds = getConds(), sq = $('#cdExactNum').checked, logic = $('#cdLogic').value;
      var q = $('#cdQuick').value.trim();
      conds.forEach(function (c) { if (c.list) { var f = sq ? squash : norm; c._arr = c.list.map(f); c._set = new Set(c._arr); } });
      var all = [];
      state.files.forEach(function (f) { f.sheets.forEach(function (s) { if (s.on) Array.prototype.push.apply(all, s.records); }); });
      if (!state.files.length) { state.results = []; render(); $('#cdInfo').textContent = ''; return; }
      if (!conds.length && !q) { state.results = []; render(true); $('#cdInfo').textContent = 'Isi kata kunci atau filter dulu.'; return; }
      var qWords = q ? norm(q).split(' ') : [];
      state.results = all.filter(function (rec) {
        if (qWords.length) {
          var blob = norm(Object.values(rec.data).join(' | ')); var blobS = sq ? squash(blob) : '';
          if (!qWords.every(function (w) { return blob.includes(w) || (sq && blobS.includes(squash(w))); })) return false;
        }
        if (!conds.length) return true;
        return logic === 'and' ? conds.every(function (c) { return matchCond(rec, c, sq); }) : conds.some(function (c) { return matchCond(rec, c, sq); });
      });
      state.terms = qWords.concat.apply(qWords, conds.map(function (c) {
        return c.list ? c.list : (['contains', 'eq', 'starts', 'ends'].includes(c.op) ? [c.raw.trim()] : []);
      })).filter(function (t) { return t.length > 0; });
      var ks = new Set();
      state.results.forEach(function (r) { Object.keys(r.data).forEach(function (k) { ks.add(k); }); });
      state.resCols = Array.from(state.cols.keys()).filter(function (k) { return ks.has(k); });
      state.page = 0; $('#cdInfo').textContent = 'Dicari di ' + all.length.toLocaleString('id') + ' baris.';
      render();
    }

    function hl(text) {
      var s = esc(text); if (!state.terms.length || !text) return s;
      var parts = Array.from(new Set(state.terms.map(function (t) { return t.toLowerCase(); })))
        .sort(function (a, b) { return b.length - a.length; })
        .map(function (t) { return esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
      try { return s.replace(new RegExp('(' + parts.join('|') + ')', 'gi'), '<mark>$1</mark>'); } catch (e) { return s; }
    }

    function render(prompt) {
      var n = state.results.length, wrap = $('#cdTblwrap');
      $('#cdCount').textContent = n ? '— ' + n.toLocaleString('id') + ' baris ditemukan' : '';
      $('#cdExportX').disabled = $('#cdCopyT').disabled = !n;
      if (!n) {
        wrap.innerHTML = '<div class="cd-empty">' + (!state.files.length ? 'Belum ada file. Masukkan file Excel di langkah 1.' : prompt ? 'Isi kata kunci atau filter, lalu tekan <b>Cari</b>.' : 'Tidak ada data yang cocok.') + '</div>';
        $('#cdPager').innerHTML = ''; return;
      }
      var per = +$('#cdPer').value, pages = Math.ceil(n / per); state.page = Math.min(state.page, pages - 1);
      var start = state.page * per;
      var slice = state.results.slice(start, start + per);
      wrap.innerHTML = '<table><thead><tr><th>#</th><th>File / Sheet / Baris</th>' + state.resCols.map(function (k) { return '<th>' + esc(state.cols.get(k)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        slice.map(function (r, i) {
          return '<tr data-i="' + (start + i) + '"><td class="cd-src">' + (start + i + 1) + '</td><td class="cd-src">' + esc(r.file) + '<br>' + esc(r.sheet) + ' · baris ' + r.row + '</td>' +
            state.resCols.map(function (k) { return '<td>' + hl(r.data[k] != null ? r.data[k] : '') + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
      $('#cdPager').innerHTML = pages > 1 ? '<button type="button" class="cd-outline" ' + (state.page ? '' : 'disabled') + ' id="cdPv">‹ Sebelumnya</button><span class="cd-muted">Halaman ' + (state.page + 1) + ' / ' + pages + '</span><button type="button" class="cd-outline" ' + (state.page < pages - 1 ? '' : 'disabled') + ' id="cdNx">Berikutnya ›</button>' : '';
      if (pages > 1) {
        $('#cdPv').onclick = function () { state.page--; render(); };
        $('#cdNx').onclick = function () { state.page++; render(); };
      }
    }
    $('#cdPer').onchange = function () { state.page = 0; render(); };

    function closeModal() { modal.classList.remove('on'); }
    $('#cdTblwrap').addEventListener('click', function (e) {
      var tr = e.target.closest('tr[data-i]'); if (!tr) return;
      var r = state.results[+tr.dataset.i];
      $('#cdMTitle').textContent = 'Detail data';
      $('#cdMSrc').textContent = r.file + ' · sheet ' + r.sheet + ' · baris ' + r.row;
      $('#cdMBody').innerHTML = Object.entries(r.data).map(function (kv) {
        return '<dt>' + esc(state.cols.get(kv[0]) || kv[0]) + '</dt><dd>' + (hl(kv[1]) || "<span class='cd-muted'>—</span>") + '</dd>';
      }).join('');
      modal.classList.add('on');
    });
    $('#cdMClose').onclick = closeModal;
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('on')) closeModal(); });

    /* ---------- ekspor ---------- */
    function resultAoA() {
      var head = ['File', 'Sheet', 'Baris'].concat(state.resCols.map(function (k) { return state.cols.get(k); }));
      return [head].concat(state.results.map(function (r) {
        return [r.file, r.sheet, r.row].concat(state.resCols.map(function (k) { return r.data[k] != null ? r.data[k] : ''; }));
      }));
    }
    $('#cdExportX').onclick = function () {
      try {
        var aoa = resultAoA();
        var ws = XLSX.utils.aoa_to_sheet(aoa);
        // simpan semua sebagai teks agar NIK/No.KK tidak berubah
        Object.keys(ws).forEach(function (a) { if (a[0] !== '!' && ws[a].t === 'n') { ws[a].t = 's'; ws[a].v = String(ws[a].v); } });
        ws['!cols'] = aoa[0].map(function () { return { wch: 22 }; });
        var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Hasil');
        var d = new Date();
        XLSX.writeFile(wb, 'hasil-pencarian-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.xlsx', { compression: true });
        toast('File hasil diunduh. Jika tidak muncul, pakai tombol Salin hasil.', 'success');
      } catch (e) { console.error(e); toast('Unduhan diblokir di sini. Pakai tombol Salin hasil.', 'error'); }
    };
    $('#cdCopyT').onclick = async function () {
      var tsv = resultAoA().map(function (r) { return r.map(function (v) { return String(v).replace(/[\t\n\r]+/g, ' '); }).join('\t'); }).join('\n');
      try { await navigator.clipboard.writeText(tsv); toast(state.results.length + ' baris disalin. Tempel (Ctrl+V) di Excel.', 'success'); }
      catch (e) {
        var t = document.createElement('textarea'); t.value = tsv; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); toast('Hasil disalin.', 'success'); } catch (e2) { toast('Gagal menyalin.', 'error'); }
        t.remove();
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
