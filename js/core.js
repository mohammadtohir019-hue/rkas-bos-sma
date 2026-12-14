/* core.js — format & UI dasar, klien API (text/plain, tanpa preflight), lapisan data (SWR, dedupe, batch, prefetch),
   sesi, dan router instan. Halaman TIDAK memanggil fetch langsung: hanya Q() (baca) dan T() (tulis). */
(function (w) {
  'use strict';
  var CFG = w.APP_CONFIG || {};
  var RK = w.RK = { Halaman: {}, HST: {} };

  /* ================= Format ================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ribu(n) { return String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function rp(n) { n = Number(n) || 0; return (n < 0 ? '-' : '') + 'Rp ' + ribu(n); }
  function jt(n) { n = Number(n) || 0; var a = Math.abs(n); if (a >= 1e9) return (n < 0 ? '-' : '') + 'Rp ' + (a / 1e9).toFixed(2).replace('.', ',').replace(/,?0+$/, '') + ' M'; if (a >= 1e6) return (n < 0 ? '-' : '') + 'Rp ' + (a / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '') + ' jt'; return rp(n); }
  function pct(n, d) { n = Number(n) || 0; return n.toFixed(d == null ? 1 : d).replace('.', ',') + '%'; }
  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function tgl(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Number(m[3]) + ' ' + BLN[Number(m[2]) - 1].slice(0, 3) + ' ' + m[1] : (s || '-'); }
  function tglJam(s) { var m = String(s || '').match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/); return m ? tgl(m[1]) + ', ' + m[2] : tgl(s); }
  function angka(v) { var s = String(v == null ? '' : v).replace(/[^\d,-]/g, '').replace(',', '.'); var n = parseFloat(s); return isNaN(n) ? null : n; }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  RK.f = { esc: esc, rp: rp, jt: jt, pct: pct, tgl: tgl, tglJam: tglJam, angka: angka, ribu: ribu, BLN: BLN };
  RK.$ = $; RK.$$ = $$; RK.debounce = debounce; w.esc = esc;

  /* ================= Bilah progres ================= */
  var Muat = { n: 0, t: null, mulai: function () { var el = $('#progres'); if (!el) return; this.n++; clearTimeout(this.t); el.classList.add('on'); el.style.width = '35%'; var s = this; setTimeout(function () { if (s.n > 0) el.style.width = '70%'; }, 400); }, selesai: function () { var el = $('#progres'); if (!el) return; this.n = Math.max(0, this.n - 1); if (this.n === 0) { el.style.width = '100%'; this.t = setTimeout(function () { el.classList.remove('on'); el.style.width = '0'; }, 250); } } };

  /* ================= UI: toast, modal, panel, konfirmasi ================= */
  var UI = RK.UI = {};
  UI.toast = function (pesan, jenis, ms) {
    jenis = jenis || 'ok';
    var box = $('#toasts'), el = document.createElement('div');
    el.className = 'toast ' + jenis; el.setAttribute('role', jenis === 'error' ? 'alert' : 'status');
    el.innerHTML = ikon(jenis === 'error' ? 'xc' : jenis === 'warn' ? 'alert' : jenis === 'info' ? 'info' : 'checkc') + '<div>' + esc(pesan) + '</div>';
    box.appendChild(el);
    var t = setTimeout(function () { el.remove(); }, ms || (jenis === 'error' ? 7000 : 4200));
    el.onclick = function () { clearTimeout(t); el.remove(); };
  };
  var lapis = [];
  function pasangLapis(html, kelas, opsi) {
    var root = $('#lapis'), item = document.createElement('div');
    item.className = 'lapis-item'; item.style.cssText = 'position:absolute;inset:0';
    item.innerHTML = '<div class="tirai"></div><div class="' + kelas + '" role="dialog" aria-modal="true">' + html + '</div>';
    root.appendChild(item); root.classList.add('on'); document.body.style.overflow = 'hidden';
    var h = { el: item.lastChild, root: item, tutup: function (hasil) { var i = lapis.indexOf(h); if (i < 0) return; lapis.splice(i, 1); item.remove(); if (!lapis.length) { root.classList.remove('on'); document.body.style.overflow = ''; } if (opsi && opsi.tutup) opsi.tutup(hasil); } };
    $('.tirai', item).onclick = function () { if (!(opsi && opsi.kunci)) h.tutup(); };
    item.addEventListener('click', function (e) { if (e.target.closest('[data-tutup]')) h.tutup(); });
    lapis.push(h);
    var fokus = $('input:not([readonly]):not([type=hidden]),select,textarea', h.el); if (fokus && !('ontouchstart' in w)) setTimeout(function () { fokus.focus(); }, 60);
    return h;
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lapis.length) lapis[lapis.length - 1].tutup(); });
  UI.modal = function (o) {
    var f = (o.tombol || []).map(function (t, i) { return '<button class="btn ' + (t.kelas || 's') + '" data-btn="' + i + '">' + esc(t.teks) + '</button>'; }).join('');
    var h = pasangLapis('<div class="md-h"><h3>' + esc(o.judul) + '</h3><button class="ib" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><div class="md-b">' + (o.isi || '') + '</div>' + (f ? '<div class="md-f">' + f + '</div>' : ''), o.panel ? 'panel' : 'modal', o);
    (o.tombol || []).forEach(function (t, i) { var b = $('[data-btn="' + i + '"]', h.el); if (b && t.aksi) b.onclick = function () { t.aksi(h, b); }; });
    return h;
  };
  UI.panel = function (o) { o.panel = true; return UI.modal(o); };
  UI.konfirmasi = function (o) {
    return new Promise(function (ok) {
      var selesai = false;
      var h = UI.modal({ judul: o.judul || 'Konfirmasi', isi: '<p>' + (o.pesan || '') + '</p>', tutup: function () { if (!selesai) ok(false); },
        tombol: [{ teks: o.batal || 'Batal', kelas: 's', aksi: function (hh) { hh.tutup(); } }, { teks: o.ya || 'Ya, lanjutkan', kelas: o.bahaya ? 'd' : 'p', aksi: function (hh) { selesai = true; hh.tutup(); ok(true); } }] });
      return h;
    });
  };
  UI.setBtn = function (b, sibuk, teks) { if (!b) return; if (sibuk) { b._t = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="spin"></span> ' + esc(teks || 'Memproses…'); } else { b.disabled = false; if (b._t) b.innerHTML = b._t; } };
  UI.galatForm = function (root, fields) {
    $$('.fld.salah', root).forEach(function (f) { f.classList.remove('salah'); });
    var pertama = null;
    Object.keys(fields || {}).forEach(function (k) {
      var inp = root.querySelector('[name="' + k + '"]'); if (!inp) return;
      var f = inp.closest('.fld'); if (!f) return; f.classList.add('salah');
      var e = $('.err', f); if (e) e.textContent = fields[k]; if (!pertama) pertama = inp;
    });
    if (pertama && pertama.focus) pertama.focus();
  };
  UI.bersihForm = function (root) { $$('.fld.salah', root).forEach(function (f) { f.classList.remove('salah'); }); };
  UI.fld = function (label, name, inner, bantu) { return '<div class="fld"><label for="f_' + name + '">' + esc(label) + '</label>' + inner + (bantu ? '<div class="bantu">' + bantu + '</div>' : '') + '<div class="err"></div></div>'; };
  UI.inp = function (name, nilai, o) { o = o || {}; return '<input class="inp" id="f_' + name + '" name="' + name + '" value="' + esc(nilai == null ? '' : nilai) + '" ' + (o.tipe ? 'type="' + o.tipe + '" ' : '') + (o.rp ? 'inputmode="numeric" data-rp ' : '') + (o.num ? 'inputmode="decimal" ' : '') + (o.ro ? 'readonly ' : '') + (o.ph ? 'placeholder="' + esc(o.ph) + '" ' : '') + (o.maks ? 'maxlength="' + o.maks + '" ' : '') + 'autocomplete="off">'; };
  UI.sel = function (name, opsi, nilai, o) { return '<select class="inp" id="f_' + name + '" name="' + name + '"' + (o && o.ro ? ' disabled' : '') + '>' + opsi.map(function (x) { var v = x.v != null ? x.v : x, t = x.t != null ? x.t : x; return '<option value="' + esc(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>'; };
  UI.bindRp = function (root) {
    $$('[data-rp]', root).forEach(function (el) {
      var fmt = function () { var d = el.value.replace(/\D/g, ''); el.value = d ? ribu(Number(d)) : ''; };
      el.addEventListener('input', fmt); fmt();
    });
  };
  UI.unduhBase64 = function (nama, mime, b64) {
    var bin = atob(b64), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([arr], { type: mime })), a = document.createElement('a');
    a.href = url; a.download = nama; document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1500);
  };
  UI.lcn = function (status) {
    var s = String(status || ''), k = s.toLowerCase().replace(/\s/g, '');
    var ic = { aman: 'checkc', lolos: 'checkc', disetujui: 'checkc', layak: 'checkc', peringatan: 'alert', melanggar: 'xc', ditolak: 'xc', tidaklayak: 'xc', diajukan: 'clock' }[k];
    var teks = { kosong: 'Belum Diisi', tidaklayak: 'Tidak Layak', lolos: 'Lolos' }[k] || s;
    return '<span class="lcn ' + k + '">' + (ic ? ikon(ic) : '') + esc(teks) + '</span>';
  };
  UI.kosong = function (judul, pesan, aksi) {
    return '<div class="kosong-s"><svg class="ilu" viewBox="0 0 96 96" fill="none"><rect x="20" y="14" width="48" height="64" rx="6" fill="#e8f5e9" stroke="#2e7d32" stroke-width="2"/><path d="M30 30h28M30 40h28M30 50h18" stroke="#2e7d32" stroke-width="2" stroke-linecap="round"/><path d="M66 80c8-2 14-9 14-20-9 0-17 6-19 14z" fill="#a0f399" stroke="#1b5e20" stroke-width="2" stroke-linejoin="round"/></svg><h3>' + esc(judul) + '</h3><p>' + esc(pesan || '') + '</p>' + (aksi || '') + '</div>';
  };
  /* Bar batas min/maks. skala = persen maksimum sumbu. */
  UI.bar = function (r, skala, tebal) {
    var k = String(r.status || '').toLowerCase(), s = skala || 30;
    var w = Math.min(100, (r.terencanaPct || 0) / s * 100), mk = '';
    if (r.minPct != null) mk += '<b style="left:' + Math.min(100, r.minPct / s * 100) + '%" title="Min ' + r.minPct + '%"></b>';
    if (r.maksPct != null) mk += '<b style="left:' + Math.min(100, r.maksPct / s * 100) + '%" title="Maks ' + r.maksPct + '%"></b>';
    return '<div class="bar ' + k + (tebal ? ' tebal' : '') + '" role="img" aria-label="' + esc(r.nama) + ' ' + pct(r.terencanaPct) + '"><i style="width:' + w + '%"></i>' + mk + '</div>';
  };
  UI.skala = function (rows) { var m = 0; rows.forEach(function (r) { m = Math.max(m, r.terencanaPct || 0, r.maksPct || 0, r.minPct || 0); }); return Math.max(20, Math.ceil(m * 1.15 / 5) * 5); };
  UI.donat = function (segmen, ukuran, tebal) {
    var R = ukuran / 2 - tebal / 2, C = 2 * Math.PI * R, tot = segmen.reduce(function (s, x) { return s + x.v; }, 0) || 1, off = 0, o = '';
    segmen.forEach(function (x) { if (x.v <= 0) return; var len = x.v / tot * C; o += '<circle r="' + R + '" cx="' + ukuran / 2 + '" cy="' + ukuran / 2 + '" fill="none" stroke="' + x.w + '" stroke-width="' + tebal + '" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 ' + ukuran / 2 + ' ' + ukuran / 2 + ')"><title>' + esc(x.n || '') + '</title></circle>'; off += len; });
    if (!o) o = '<circle r="' + R + '" cx="' + ukuran / 2 + '" cy="' + ukuran / 2 + '" fill="none" stroke="#e5e7eb" stroke-width="' + tebal + '"/>';
    return '<svg width="' + ukuran + '" height="' + ukuran + '" viewBox="0 0 ' + ukuran + ' ' + ukuran + '" role="img">' + o + '</svg>';
  };
  UI.garis = function (tren) {
    var W = 560, H = 240, L = 40, Bt = 28, T0 = 12, Rr = 12, pw = W - L - Rr, ph = H - Bt - T0, mx = 100;
    var X = function (i) { return L + pw * i / 11; }, Y = function (v) { return T0 + ph * (1 - v / mx); };
    var g = '';
    [0, 25, 50, 75, 100].forEach(function (v) { g += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e5e7eb"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="10" fill="#6b7280">' + v + '%</text>'; });
    ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'].forEach(function (b, i) { g += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10" fill="#6b7280">' + b + '</text>'; });
    var path = function (arr) { var d = '', mulai = true; arr.forEach(function (v, i) { if (v == null) return; d += (mulai ? 'M' : 'L') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1) + ' '; mulai = false; }); return d; };
    g += '<path d="' + path(tren.rencana) + '" fill="none" stroke="#6b7280" stroke-width="2" stroke-dasharray="5 4"/>';
    g += '<path d="' + path(tren.realisasi) + '" fill="none" stroke="#2e7d32" stroke-width="2.5"/>';
    tren.realisasi.forEach(function (v, i) { if (v != null) g += '<circle cx="' + X(i) + '" cy="' + Y(v) + '" r="3.5" fill="#2e7d32"><title>' + v + '%</title></circle>'; });
    return '<svg class="chart-line" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Tren realisasi bulanan">' + g + '</svg>';
  };

  /* ================= Sesi ================= */
  var LS = { get: function (k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { w.localStorage.setItem(k, v); } catch (e) { } }, del: function (k) { try { w.localStorage.removeItem(k); } catch (e) { } } };
  var SS = { get: function (k) { try { return w.sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { w.sessionStorage.setItem(k, v); } catch (e) { } }, del: function (k) { try { w.sessionStorage.removeItem(k); } catch (e) { } } };
  var Sesi = RK.Sesi = {
    token: '', me: null, boot: null, uid: '', menuIds: [], izin: {},
    muat: function () { this.token = LS.get('rkas_tok') || ''; try { this.me = JSON.parse(LS.get('rkas_me') || 'null'); } catch (e) { this.me = null; } this.uid = this.me ? this.me.email : ''; API.token = this.token; return !!this.token; },
    simpan: function (token, me) { this.token = token; this.me = me; this.uid = me.email; API.token = token; LS.set('rkas_tok', token); LS.set('rkas_me', JSON.stringify(me)); },
    simpanToken: function (t) { this.token = t; LS.set('rkas_tok', t); },
    terapkanBoot: function (b) {
      this.boot = b; this.me = b.me; this.menuIds = b.menu.map(function (m) { return m.id; }); this.izin = b.izin || {};
      LS.set('rkas_me', JSON.stringify(b.me)); this.uid = b.me.email; SS.set('boot_' + this.uid, JSON.stringify(b));
    },
    bootTersimpan: function () { try { return JSON.parse(SS.get('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
    hapus: function () { Data.hapusSemua(); SS.del('boot_' + this.uid); LS.del('rkas_tok'); LS.del('rkas_me'); this.token = ''; this.me = null; this.boot = null; this.uid = ''; API.token = ''; },
    berakhir: function (pesan) { if (!this.token) return; this.hapus(); if (w.App && w.App.tampilLogin) w.App.tampilLogin(pesan || 'Sesi berakhir. Silakan masuk kembali.'); }
  };

  /* ================= Klien API ================= */
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype); RK.ApiError = ApiError;
  var BACA = {}; ('auth.boot auth.config dash.data kepatuhan.cek pengaturan.get rkas.list honor.list realisasi.list pengguna.list log.list dok.list dok.verifikasi').split(' ').forEach(function (a) { BACA[a] = 1; });
  var NETRAL = {}; ('laporan.excel laporan.pdf dok.unduh dok.pindai bukti.unggah migrasi.pindai auth.keluar').split(' ').forEach(function (a) { NETRAL[a] = 1; });
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  var API = RK.API = {
    token: '', putus: false, lastMs: 0, versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.google' && action !== 'auth.darurat') Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && !NETRAL[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = w.AbortController ? new AbortController() : null;
      if (!CFG.GAS_API_URL || /GANTI/.test(CFG.GAS_API_URL)) return Promise.reject(new ApiError('CONFIG', 'Alamat server belum diisi. Edit js/config.js lalu isi GAS_API_URL.'));
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); } })
        .then(function (res) {
          self.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true;
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
        });
    },
    hangatkan: function (lingkup) {
      try { if (!CFG.GAS_API_URL || /GANTI/.test(CFG.GAS_API_URL)) return; var k = 'warm_' + lingkup, t = +SS.get(k) || 0; if (Date.now() - t < 240000) return; SS.set(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    }
  };

  /* ================= Lapisan data ================= */
  var Data = RK.Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
      return this._jaringan(a, p, k, false);
    },
    _jaringan: function (a, p, k, latar) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.ok) j.ok(r.data); else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i]; if (!(r && r.ok && q)) return;
        self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
        if (q[0] === 'auth.boot') { Sesi.terapkanBoot(r.data); if (RK.Shell) RK.Shell.gambarMenu(); }
      });
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { SS.del('swr_' + Sesi.uid); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () {
      try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); SS.set('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { }
    }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(SS.get('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  w.Q = function (a, p, o) { return Data.ambil(a, p, o); };
  w.T = function (a, p, o) { return API.panggil(a, p, o); };

  /* ================= Router instan ================= */
  var Router = RK.Router = {
    seq: 0, id: '', q: {}, tunda: null, ctx: null,
    daftar: function (id, def) { RK.Halaman[id] = def; },
    parse: function () {
      var h = (location.hash || '').replace(/^#\/?/, ''), bag = h.split('?'), q = {};
      (bag[1] || '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
      var seg = bag[0].split('/'); return { id: seg[0] || 'dashboard', sub: seg.slice(1), q: q };
    },
    mulai: function () { var s = this; w.addEventListener('hashchange', function () { s.tampilkan(); }); this.tampilkan(); },
    pergi: function (id, q) { var h = '#/' + id + (q ? '?' + Object.keys(q).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&') : ''); if (location.hash === h) this.tampilkan(); else location.hash = h; },
    tampilkan: function (opsi) {
      opsi = opsi || {};
      var p = this.parse(), id = p.id;
      if (Sesi.menuIds.length && Sesi.menuIds.indexOf(id) < 0) { id = Sesi.menuIds[0] || 'dashboard'; if (location.hash !== '#/' + id) { history.replaceState(null, '', '#/' + id); } p = { id: id, sub: [], q: {} }; }
      var def = RK.Halaman[id]; if (!def) return;
      var seq = ++this.seq, s = this, host = $('#isi'), el = document.createElement('div');
      el.className = 'isi-hal'; this.id = id; this.q = p.q;
      if (!RK.HST[id]) RK.HST[id] = {};
      var jalan = [], ctx = this.ctx = {
        id: id, q: p.q, sub: p.sub, el: el, hst: RK.HST[id], basi: function () { return seq !== s.seq; },
        nanti: function (fn) { jalan.push(fn); },
        on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); }); },
        aksi: function (peta) { el.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi]'); if (!t || !el.contains(t)) return; var f = peta[t.getAttribute('data-aksi')]; if (f) { e.preventDefault(); f(t, e); } }); },
        muatUlang: function () { return s.muatUlang(); }
      };
      if (!opsi.diam) { this.setJudul(def, id); clearTimeout(this.tunda); var kerangka = def.kerangka; this.tunda = setTimeout(function () { if (seq === s.seq) { host.innerHTML = '<div class="isi-hal">' + s.skeleton(kerangka) + '</div>'; } }, 90); }
      var scrollY = w.scrollY;
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        if (seq !== s.seq) return;
        clearTimeout(s.tunda);
        if (opsi.diam) el.style.animation = 'none';
        host.innerHTML = ''; host.appendChild(el); host.classList.remove('meredup');
        if (opsi.diam) w.scrollTo(0, scrollY); else w.scrollTo(0, 0);
        jalan.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
        if (!opsi.diam) s.tandaiNav(id);
      }).catch(function (er) {
        if (seq !== s.seq) return; clearTimeout(s.tunda); host.classList.remove('meredup');
        if (er && er.code === 'AUTH_REQUIRED') return;
        host.innerHTML = '<div class="isi-hal card card-p">' + UI.kosong('Gagal memuat halaman', (er && er.message) || 'Terjadi kesalahan.', '<button class="btn p" data-ulang>' + ikon('refresh') + ' Coba lagi</button>') + '</div>';
        var b = $('[data-ulang]', host); if (b) b.onclick = function () { s.tampilkan(); };
      });
    },
    segarkanDiam: debounce(function () { if (Router.ctx && !lapis.length) Router.tampilkan({ diam: true }); }, 120),
    muatUlang: function () { $('#isi').classList.add('meredup'); this.tampilkan({ diam: true }); },
    setJudul: function (def, id) {
      var t = typeof def.judul === 'function' ? def.judul() : def.judul;
      $('#topbar h1').textContent = t; $('#topbar .krum').textContent = 'Beranda / ' + t; document.title = t + ' — RKAS BOS SMA';
    },
    tandaiNav: function (id) { $$('#sidebar a, #bottomnav a').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-id') === id); }); },
    skeleton: function (jenis) {
      var b = function (h, w2) { return '<div class="sk" style="height:' + h + 'px;' + (w2 ? 'width:' + w2 + ';' : '') + '"></div>'; };
      if (jenis === 'tabel') return '<div class="card card-p">' + b(40, '40%') + '<div style="height:12px"></div>' + [1, 2, 3, 4, 5, 6].map(function () { return b(44) + '<div style="height:8px"></div>'; }).join('') + '</div>';
      if (jenis === 'form') return '<div class="grid g-side"><div class="card card-p">' + [1, 2, 3, 4, 5].map(function () { return b(40) + '<div style="height:12px"></div>'; }).join('') + '</div><div class="card card-p">' + b(120) + '</div></div>';
      return '<div class="grid g4">' + [1, 2, 3, 4].map(function () { return '<div class="card card-p">' + b(16, '50%') + '<div style="height:10px"></div>' + b(30, '80%') + '</div>'; }).join('') + '</div><div class="card card-p mt">' + b(24, '40%') + '<div style="height:12px"></div>' + [1, 2, 3, 4].map(function () { return b(40) + '<div style="height:8px"></div>'; }).join('') + '</div>';
    }
  };
  /* Prefetch niat: kursor/jari mendekati tautan menu → ambil data halaman itu segera. */
  var niatTerakhir = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = RK.Halaman[id];
      if (!d || !d.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
      niatTerakhir[id] = Date.now(); Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });
})(window);
