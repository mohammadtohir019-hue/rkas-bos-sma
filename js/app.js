/* app.js — shell, login (Google + akses darurat), boot instan (F5 tanpa menunggu), PWA, polling adaptif. */
(function (w) {
  'use strict';
  var f = RK.f, esc = f.esc, UI = RK.UI, $ = RK.$, $$ = RK.$$, Sesi = RK.Sesi, API = RK.API, Data = RK.Data, Router = RK.Router;
  var App = w.App = {}, Shell = RK.Shell = {}, mulai = false, installEvt = null;

  /* ---------- Shell ---------- */
  var URUT_MOBILE = ['dashboard', 'rkas', 'realisasi', 'kepatuhan', 'laporan'];
  Shell.gambarMenu = function () {
    var b = Sesi.boot; if (!b || !$('#sidebar')) return;
    var menu = b.menu, badge = b.badge || {}, cur = Router.id;
    var lencana = function (id) { var n = id === 'rkas' ? badge.rkas : id === 'kepatuhan' ? badge.kepatuhan : 0; return n ? '<span class="lencana">' + n + '</span>' : ''; };
    $('#sidebar .sb-nav').innerHTML = menu.map(function (m) { return '<a href="#/' + m.id + '" data-id="' + m.id + '" class="' + (m.id === cur ? 'aktif' : '') + '">' + ikon(m.ikon) + '<span>' + esc(m.judul) + '</span>' + lencana(m.id) + '</a>'; }).join('');
    $('#sidebar .sb-brand b').textContent = b.branding.nama_sekolah; $('#sidebar .sb-brand div span').textContent = 'RKAS BOS Reguler';
    var ids = menu.map(function (m) { return m.id; }), utama = URUT_MOBILE.filter(function (i) { return ids.indexOf(i) >= 0; }).slice(0, 4), sisa = menu.filter(function (m) { return utama.indexOf(m.id) < 0; });
    $('#bottomnav').innerHTML = utama.map(function (id) { var m = menu.filter(function (x) { return x.id === id; })[0]; return '<a href="#/' + id + '" data-id="' + id + '" class="' + (id === cur ? 'aktif' : '') + '">' + ikon(m.ikon) + '<span>' + esc(m.judul.replace('Penyusunan ', '').replace('Cek ', '')) + '</span>' + lencana(id) + '</a>'; }).join('') + '<button data-lainnya>' + ikon('menu') + '<span>Lainnya</span></button>';
    $('[data-lainnya]').onclick = function () { lainnya(sisa); };
    $('#topbar .tahun').textContent = 'Tahun Anggaran ' + b.branding.tahun;
    var pr = $('#topbar .peran'); pr.textContent = b.me.peranNama; pr.title = b.me.email;
    $('#topbar .avatar').textContent = (b.me.nama || '?').trim().charAt(0).toUpperCase();
    $('#topbar .bel .titik').style.display = (badge.kepatuhan || badge.rkas) ? '' : 'none';
    $('#topbar .bel').title = badge.rkas ? badge.rkas + ' kegiatan menunggu persetujuan' : badge.kepatuhan ? badge.kepatuhan + ' pelanggaran aturan' : 'Tidak ada pemberitahuan';
  };
  function lainnya(sisa) {
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone;
    var o = '<div style="display:flex;flex-direction:column;gap:2px">' + sisa.map(function (m) { return '<a href="#/' + m.id + '" data-tutup style="display:flex;gap:12px;align-items:center;padding:12px 8px;border-radius:8px;color:var(--text);font-weight:500">' + ikon(m.ikon) + esc(m.judul) + '</a>'; }).join('') + '</div>';
    if (installEvt) o += '<button class="btn s blok mt" data-aksi="pasang">' + ikon('download', 'sm') + ' Pasang aplikasi di perangkat ini</button>';
    else if (ios) o += '<div class="banner info mt">' + ikon('info') + '<span>Untuk memasang di iPhone/iPad: ketuk <b>Bagikan</b>, lalu <b>Tambah ke Layar Utama</b>.</span></div>';
    o += '<button class="btn do blok mt" data-aksi="keluar">' + ikon('logout', 'sm') + ' Keluar</button><div class="small muted" style="text-align:center;margin-top:10px">' + esc(Sesi.boot.me.nama) + ' · v' + (API.versiServer || '') + '</div>';
    var h = UI.modal({ judul: 'Menu lainnya', isi: o });
    h.el.addEventListener('click', function (e) { var b = e.target.closest('[data-aksi]'); if (!b) return; var a = b.getAttribute('data-aksi'); h.tutup(); if (a === 'keluar') keluar(); if (a === 'pasang') pasang(); });
  }
  function pasang() { if (!installEvt) return; installEvt.prompt(); installEvt.userChoice.then(function () { installEvt = null; $('#btnPasang').classList.add('hidden'); }); }
  function keluar() {
    UI.konfirmasi({ judul: 'Keluar', pesan: 'Keluar dari aplikasi di perangkat ini?', ya: 'Keluar' }).then(function (ya) {
      if (!ya) return; API.panggil('auth.keluar', {}, { diam: true }).catch(function () { }).then(function () { Sesi.hapus(); App.tampilLogin('Anda telah keluar.', 'info'); });
    });
  }
  Shell.mulai = function () {
    $('#login').classList.add('hidden'); $('#shell').classList.remove('hidden'); document.body.style.background = '';
    Shell.gambarMenu();
    if (!mulai) { mulai = true; Router.mulai(); } else Router.tampilkan();
    /* ambil lebih dulu: data halaman teratas milik peran, saat idle */
    var ids = Sesi.menuIds.slice(), daftar = [];
    ids.forEach(function (id) { var d = RK.Halaman[id]; if (d && d.muat) daftar = daftar.concat(d.muat({})); });
    Data.prefetch(daftar); Polling.mulai();
  };

  /* ---------- Polling adaptif (badge/menu): hanya saat tab terlihat ---------- */
  var Polling = { t: null, aktifTerakhir: Date.now(), mulai: function () {
    if (this.t) return; var s = this;
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { s.aktifTerakhir = Date.now(); }, { passive: true }); });
    var tik = function () {
      var diam = Date.now() - s.aktifTerakhir > 120000;
      if (document.visibilityState === 'visible' && Sesi.token) {
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (RK.Sesi.boot && JSON.stringify(b) !== JSON.stringify(Sesi.boot)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); } }).catch(function () { });
      }
      s.t = setTimeout(tik, diam ? 180000 : 90000);
    };
    this.t = setTimeout(tik, 90000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Sesi.token && Date.now() - s.aktifTerakhir < 600000) { API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (JSON.stringify(b) !== JSON.stringify(Sesi.boot)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); } Router.segarkanDiam(); }).catch(function () { }); } });
  } };

  /* ---------- Login ---------- */
  var gsiMuat = null;
  function muatGsi() {
    if (gsiMuat) return gsiMuat;
    gsiMuat = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true; s.onload = ok; s.onerror = function () { gsiMuat = null; gagal(new Error('Gagal memuat Google Sign-In.')); }; document.head.appendChild(s); });
    return gsiMuat;
  }
  App.tampilLogin = function (pesan, jenis) {
    mulai = false; if (Polling.t) { clearTimeout(Polling.t); Polling.t = null; }
    $('#shell').classList.add('hidden'); var el = $('#login'); el.classList.remove('hidden');
    el.innerHTML = '<div class="card login-card"><div class="logo">' + ikon('grad') + '</div><h1>RKAS BOS SMA</h1><p class="sub" id="lgSub">Memeriksa server…</p><div id="lgPesan"></div><div id="lgGoogle" class="gbtn"><div class="sk" style="height:44px;width:300px"></div></div><div class="pemisah">atau</div><button class="btn g blok" id="lgTog">' + ikon('lock', 'sm') + ' Masuk dengan akses darurat</button><form id="lgDar" class="hidden" style="margin-top:12px" autocomplete="off"><div class="fld"><label for="lgU">Nama pengguna</label><input class="inp" id="lgU" name="username" value="darurat" autocomplete="username"><div class="err"></div></div><div class="fld"><label for="lgP">Kata sandi</label><input class="inp" id="lgP" name="password" type="password" autocomplete="current-password"><div class="err"></div></div><button class="btn p blok" type="submit" id="lgBtn">Masuk</button></form></div>';
    if (pesan) $('#lgPesan').innerHTML = '<div class="banner ' + (jenis === 'info' ? 'info' : 'warn') + '" style="margin-bottom:14px;text-align:left">' + ikon(jenis === 'info' ? 'info' : 'alert') + '<span>' + esc(pesan) + '</span></div>';
    $('#lgTog').onclick = function () { var fm = $('#lgDar'); fm.classList.toggle('hidden'); if (!fm.classList.contains('hidden')) $('#lgP').focus(); };
    $('#lgDar').onsubmit = function (e) {
      e.preventDefault(); var b = $('#lgBtn'); UI.bersihForm($('#lgDar')); UI.setBtn(b, true, 'Memeriksa…');
      masuk('auth.darurat', { username: $('#lgU').value, password: $('#lgP').value }).catch(function (er) { UI.setBtn(b, false); UI.galatForm($('#lgDar'), { password: er.message }); });
    };
    API.hangatkan('app');
    Q('auth.config', {}, { ttl: 600000 }).then(function (c) {
      $('#lgSub').textContent = c.nama_sekolah || 'Aplikasi Penyusunan RKAS';
      if (!c.clientId) { $('#lgGoogle').innerHTML = '<div class="banner warn" style="text-align:left;font-size:13px">' + ikon('alert') + '<span>Login Google belum diaktifkan. Masuk dengan akses darurat lalu isi Client ID di Pengaturan &gt; Keamanan.</span></div>'; return; }
      muatGsi().then(function () {
        google.accounts.id.initialize({ client_id: c.clientId, auto_select: false, callback: function (r) { $('#lgGoogle').style.opacity = .5; masuk('auth.google', { credential: r.credential }).catch(function (er) { $('#lgGoogle').style.opacity = 1; $('#lgPesan').innerHTML = '<div class="banner bad" style="margin-bottom:14px;text-align:left">' + ikon('xc') + '<span>' + esc(er.message) + '</span></div>'; }); } });
        $('#lgGoogle').innerHTML = ''; google.accounts.id.renderButton($('#lgGoogle'), { theme: 'outline', size: 'large', width: 300, text: 'signin_with', locale: 'id', shape: 'rectangular' });
      }).catch(function (er) { $('#lgGoogle').innerHTML = '<div class="banner bad" style="text-align:left;font-size:13px">' + ikon('xc') + '<span>' + esc(er.message) + ' Periksa koneksi internet.</span></div>'; });
    }).catch(function (er) { $('#lgSub').textContent = 'Aplikasi Penyusunan RKAS'; $('#lgGoogle').innerHTML = '<div class="banner bad" style="text-align:left;font-size:13px">' + ikon('xc') + '<span>' + esc(er.message) + '</span></div>'; });
  };
  /* Login → dashboard dalam SATU panggilan (login + boot + data dashboard). */
  function masuk(aksi, payload) {
    Data.hapusSemua();
    return T(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}]] }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me);
      var boot = res.sesudah && res.sesudah[0];
      if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); history.replaceState(null, '', '#/dashboard'); Shell.mulai(); return; }
      return API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); history.replaceState(null, '', '#/dashboard'); Shell.mulai(); });
    });
  }

  /* ---------- Boot ---------- */
  App.init = function () {
    $$('[data-ik]').forEach(function (el) { el.outerHTML = ikon(el.getAttribute('data-ik')); });
    /* verifikasi dokumen publik (tanpa login) */
    var m = (location.hash || '').match(/^#\/verifikasi\/([A-Za-z0-9]+)/);
    if (m) { $('#login').classList.remove('hidden'); RK.verifikasi(m[1], $('#login')); return; }
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) { w.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); }); }
    w.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; var b = $('#btnPasang'); if (b) b.classList.remove('hidden'); });
    $('#btnPasang').onclick = pasang;
    $('#btnKeluar').onclick = keluar;
    $('#topbar .bel').onclick = function () { var b = Sesi.boot; Router.pergi(b && b.badge && b.badge.rkas ? 'rkas' : 'kepatuhan'); };
    $('#btnSegar').onclick = function () { Data.hapusSemua(); Router.muatUlang(); UI.toast('Data disegarkan.', 'info', 1800); };
    if (Sesi.muat()) {
      var lama = Sesi.bootTersimpan();
      var tangani = function (er) { if (er.code === 'AUTH_REQUIRED') return; if (!lama) App.tampilLogin(er.message); else UI.toast(er.message, 'warn'); };
      if (lama) {
        Sesi.terapkanBoot(lama); Data.pulihkanSesi(); Shell.mulai();             /* 0 menunggu server */
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (JSON.stringify(b) !== JSON.stringify(lama)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); } }).catch(tangani);
      } else {
        $('#login').classList.remove('hidden'); $('#login').innerHTML = '<div class="card login-card"><div class="logo">' + ikon('grad') + '</div><h1>RKAS BOS SMA</h1><p class="sub">Memuat…</p><div class="sk" style="height:12px"></div></div>';
        API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); Shell.mulai(); }).catch(tangani);
      }
    } else App.tampilLogin();
  };
  w.addEventListener('hashchange', function () { if (/^#\/verifikasi\//.test(location.hash) && !Sesi.token) App.init(); });
  document.addEventListener('DOMContentLoaded', App.init);
})(window);
