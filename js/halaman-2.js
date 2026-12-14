/* halaman-2.js — Simulasi Alokasi, Realisasi, Cek Kepatuhan */
(function (w) {
  'use strict';
  var f = RK.f, esc = f.esc, rp = f.rp, pct = f.pct, UI = RK.UI, $ = RK.$, $$ = RK.$$;
  function pesanGalat(er, root) { if (er.fields && root) UI.galatForm(root, er.fields); UI.toast(er.message, 'error'); }

  /* ======================= SIMULASI ALOKASI ======================= */
  var CONTOH = { K01: 2, K02: 12, K03: 25, K04: 8, K05: 8, K06: 5, K07: 10, K08: 12, K09: 8, K10: 10 };
  var WARNA = ['#1b5e20', '#2e7d32', '#43a047', '#66bb6a', '#81c784', '#a5d6a7', '#4caf50', '#388e3c', '#7cb342', '#9ccc65'];
  RK.Router.daftar('simulasi', {
    judul: 'Simulasi Alokasi', kerangka: 'form', muat: function () { return [['rkas.list', {}]]; },
    render: function (ctx) {
      return Q('rkas.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var h = ctx.hst; if (!h.alok) h.alok = {};
        var kom = d.komponen, pagu = d.pagu, izin = d.izin, o = '';
        o += '<div class="grid g-side"><div class="card card-p"><div class="card-h" style="padding:0 0 12px;border-bottom:1px solid var(--border);margin-bottom:14px"><div><h2>Simulasi Persentase per Komponen</h2><p>Sesuaikan alokasi pagu dengan batas ketentuan Permendikdasmen No. 8 Tahun 2026.</p></div><span class="pil abu">Pagu: ' + rp(pagu) + '</span></div>';
        if (pagu <= 0) o += '<div class="banner warn" style="margin-bottom:14px">' + ikon('alert') + '<span>Pagu BOS belum diatur, sehingga nilai rupiah belum dapat dihitung.</span><a class="btn s sm aksi" href="#/pengaturan">Atur pagu</a></div>';
        kom.forEach(function (k) {
          var tag = k.minPct != null ? '<span class="tag">Min ' + k.minPct + '%</span>' : k.maksPct != null ? '<span class="tag">Maks ' + k.maksPct + '%</span>' : '';
          var mk = (k.minPct != null ? '<b style="left:' + k.minPct + '%"></b>' : '') + (k.maksPct != null ? '<b style="left:' + k.maksPct + '%"></b>' : '');
          o += '<div class="sim" data-k="' + k.kode + '"><div class="h"><div class="n"><span class="kode">' + k.kode + '</span> ' + esc(k.nama) + ' ' + tag + '</div><b class="num rpv">Rp 0</b></div><div class="ctl"><div class="rangewrap"><input type="range" min="0" max="100" step="0.5" value="0" aria-label="Persentase ' + esc(k.nama) + '">' + mk + '</div><div class="pc"><input class="inp num" inputmode="decimal" value="0" aria-label="Persen"><span>%</span></div></div></div>';
        });
        o += '</div><div><div class="card card-p" style="position:sticky;top:76px"><h2 style="font-size:18px">Ringkasan Alokasi</h2><p class="muted small">Proporsi anggaran dan status kepatuhan real-time</p><div class="donut-w"><div id="donat"></div><div class="t"><b id="tot">0%</b><span class="small muted">' + rp(pagu) + '</span></div></div><h3 style="font-size:14px;margin-bottom:8px">Status Kepatuhan Batas Belanja</h3><div id="pelanggaran"></div><hr style="border:0;border-top:1px solid var(--border);margin:14px 0">' +
          (izin.ubahRkas ? '<button class="btn p blok" data-aksi="draft" id="bDraft">' + ikon('checkc', 'sm') + ' Jadikan Draft RKAS</button>' : '<div class="banner info">' + ikon('info') + '<span>Hanya Admin yang dapat menjadikan simulasi sebagai draf RKAS.</span></div>') +
          '<div style="display:flex;gap:8px;margin-top:8px"><button class="btn s" style="flex:1" data-aksi="reset">' + ikon('refresh', 'sm') + ' Reset</button><button class="btn g" style="flex:1" data-aksi="contoh">' + ikon('wand', 'sm') + ' Muat Contoh</button></div></div></div></div>';
        ctx.el.innerHTML = o;
        var baris = {}; $$('.sim', ctx.el).forEach(function (el) { baris[el.getAttribute('data-k')] = el; });
        function perbarui() {
          var total = 0, masalah = [], seg = [], bad = false;
          kom.forEach(function (k, i) {
            var v = Number(h.alok[k.kode]) || 0; total += v;
            var el = baris[k.kode], r = $('.rpv', el); r.textContent = rp(Math.round(pagu * v / 100));
            var langgar = (k.maksPct != null && v > k.maksPct) || (k.minPct != null && v < k.minPct);
            r.style.color = langgar ? 'var(--bad)' : '';
            if (k.maksPct != null && v > k.maksPct) { masalah.push(['bad', k.nama + ' ' + pct(v, v % 1 ? 1 : 0) + ' melebihi maksimal ' + k.maksPct + '%']); bad = true; }
            else if (k.minPct != null && v < k.minPct) masalah.push(['warn', k.nama + ' ' + pct(v, v % 1 ? 1 : 0) + ' di bawah minimal ' + k.minPct + '%']);
            else if (k.maksIntPct != null && v > k.maksIntPct) masalah.push(['warn', k.nama + ' melewati target internal ' + k.maksIntPct + '%']);
            if (v > 0) seg.push({ v: v, w: langgar ? '#c62828' : WARNA[i % WARNA.length], n: k.kode + ' ' + v + '%' });
          });
          total = Math.round(total * 100) / 100;
          if (total > 100) { masalah.unshift(['bad', 'Total alokasi ' + pct(total) + ' melebihi 100%']); bad = true; }
          else if (total > 0 && total < 100) masalah.push(['warn', 'Sisa ' + pct(100 - total) + ' (' + rp(Math.round(pagu * (100 - total) / 100)) + ') belum dialokasikan']);
          if (total < 100 && total > 0) seg.push({ v: 100 - total, w: '#e5e7eb', n: 'Belum dialokasikan' });
          $('#donat', ctx.el).innerHTML = UI.donat(seg, 180, 26);
          $('#tot', ctx.el).textContent = 'Total ' + pct(total, total % 1 ? 1 : 0);
          $('#pelanggaran', ctx.el).innerHTML = masalah.length ? masalah.map(function (m) { return '<div class="banner ' + (m[0] === 'bad' ? 'bad' : 'warn') + '" style="margin-bottom:6px;padding:8px 12px;font-size:13px">' + ikon(m[0] === 'bad' ? 'xc' : 'alert', 'sm') + '<span>' + esc(m[1]) + '</span></div>'; }).join('') : (total > 0 ? '<div class="banner ok" style="padding:8px 12px;font-size:13px">' + ikon('checkc', 'sm') + '<span>Semua batas resmi terpenuhi.</span></div>' : '<p class="muted small">Isi persentase untuk melihat status.</p>');
          var b = $('#bDraft', ctx.el); if (b) b.disabled = bad || total <= 0;
        }
        function isi() { kom.forEach(function (k) { var v = Number(h.alok[k.kode]) || 0, el = baris[k.kode]; $('input[type=range]', el).value = v; $('.pc input', el).value = String(v).replace('.', ','); }); perbarui(); }
        ctx.on('input', '.sim input[type=range]', function (el) { var k = el.closest('.sim').getAttribute('data-k'); h.alok[k] = Number(el.value); $('.pc input', el.closest('.sim')).value = String(el.value).replace('.', ','); perbarui(); });
        ctx.on('input', '.sim .pc input', function (el) { var k = el.closest('.sim').getAttribute('data-k'), v = Math.max(0, Math.min(100, f.angka(el.value) || 0)); h.alok[k] = v; $('input[type=range]', el.closest('.sim')).value = v; perbarui(); });
        ctx.aksi({
          reset: function () { h.alok = {}; isi(); },
          contoh: function () { h.alok = Object.assign({}, CONTOH); isi(); },
          draft: function (el) {
            UI.konfirmasi({ judul: 'Jadikan draf RKAS', pesan: 'Simulasi akan menggantikan draf simulasi sebelumnya dan membuat satu kegiatan Draft per komponen. Lanjutkan?', ya: 'Buat draf' }).then(function (ya) {
              if (!ya) return; UI.setBtn(el, true, 'Membuat draf…');
              T('simulasi.jadikanDraft', { alokasi: h.alok }, { sesudah: RK.SD_ANGGARAN }).then(function (r) { UI.toast(r.dibuat + ' kegiatan draf dibuat.'); RK.Router.pergi('rkas'); })
                .catch(function (er) { UI.setBtn(el, false); UI.toast(er.message, 'error', 9000); });
            });
          }
        });
        isi();
      });
    }
  });

  /* ======================= REALISASI ======================= */
  var SD_REAL = [['realisasi.list', {}], ['dash.data', {}], ['kepatuhan.cek', {}], ['rkas.list', {}], ['auth.boot', {}]];
  function realBaris(z, izin) {
    var bukti = z.bukti_url ? '<a class="berkas-chip" href="' + esc(z.bukti_url) + '" target="_blank" rel="noopener">' + ikon('paperclip', 'sm') + ' Bukti</a>' : '<span class="muted small">—</span>';
    var a = izin.ubahRealisasi ? '<button class="ib" data-aksi="ubah" data-id="' + z.id + '" title="Ubah">' + ikon('edit') + '</button><button class="ib merah" data-aksi="hapus" data-id="' + z.id + '" title="Hapus">' + ikon('trash') + '</button>' : '';
    return { bukti: bukti, a: a };
  }
  RK.Router.daftar('realisasi', {
    judul: 'Realisasi', kerangka: 'tabel', muat: function () { return [['realisasi.list', {}]]; },
    render: function (ctx) {
      var h = ctx.hst; if (!h.tab) h.tab = 'trx';
      return Q('realisasi.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var izin = RK.Sesi.izin;
        var gambar = function () {
          var o = '<div class="tabs"><button data-aksi="tab" data-t="trx" class="' + (h.tab === 'trx' ? 'on' : '') + '">Transaksi</button><button data-aksi="tab" data-t="kas" class="' + (h.tab === 'kas' ? 'on' : '') + '">Buku Kas Umum</button></div>';
          if (h.tab === 'trx') {
            var c = (h.cari || '').toLowerCase(), items = d.items.filter(function (z) { return !c || (z.uraian + ' ' + z.penerima + ' ' + z.no_bukti + ' ' + z.kegiatan).toLowerCase().indexOf(c) >= 0; });
            o += '<div class="card"><div class="toolbar"><div class="cari">' + ikon('search') + '<input class="inp" data-f="cari" placeholder="Cari uraian, penerima, nomor bukti…" value="' + esc(h.cari || '') + '"></div><div class="kanan"><button class="btn s sm" data-aksi="excel">' + ikon('sheet', 'sm') + ' Unduh Excel</button><button class="btn s sm" data-aksi="pdf">' + ikon('pdf', 'sm') + ' Unduh PDF</button>' + (izin.ubahRealisasi ? '<button class="btn p sm" data-aksi="tambah">' + ikon('plus', 'sm') + ' Catat Transaksi</button>' : '') + '</div></div>';
            o += '<div style="padding:0 16px 12px"><span class="pil">Total realisasi ' + rp(d.totalRealisasi) + (d.pagu > 0 ? ' · ' + pct(d.totalRealisasi / d.pagu * 100) + ' dari pagu' : '') + '</span></div>';
            if (!d.items.length) o += UI.kosong('Belum ada transaksi', d.rkasOpsi.length ? 'Catat pengeluaran pertama berdasarkan kegiatan RKAS yang sudah disetujui.' : 'Realisasi hanya dapat dicatat untuk kegiatan RKAS yang sudah disetujui Kepala Sekolah.', izin.ubahRealisasi && d.rkasOpsi.length ? '<button class="btn p" data-aksi="tambah">' + ikon('plus') + ' Catat Transaksi Pertama</button>' : '');
            else if (!items.length) o += UI.kosong('Tidak ada transaksi yang cocok', 'Ubah kata kunci pencarian.');
            else {
              o += '<div class="tw only-d"><table class="t"><thead><tr><th>Tanggal</th><th>Kegiatan</th><th>Uraian</th><th class="r">Jumlah</th><th>No. Bukti</th><th>Penerima</th><th>Bukti</th><th class="r">Aksi</th></tr></thead><tbody>';
              items.forEach(function (z) { var x = realBaris(z, izin); o += '<tr><td style="white-space:nowrap">' + f.tgl(z.tanggal) + '</td><td class="num">' + esc(z.kode_keg) + '</td><td class="nm" style="min-width:200px">' + esc(z.uraian) + '<small>' + esc(z.kegiatan) + '</small></td><td class="r num bold">' + rp(z.jumlah) + '</td><td>' + esc(z.no_bukti || '-') + '</td><td>' + esc(z.penerima || '-') + '</td><td>' + x.bukti + '</td><td class="r" style="white-space:nowrap">' + x.a + '</td></tr>'; });
              o += '</tbody></table></div><div class="mlist">';
              items.forEach(function (z) { var x = realBaris(z, izin); o += '<div class="mcard"><div class="a"><div class="nm"><b>' + esc(z.uraian) + '</b><small>' + esc(z.kode_keg) + ' · ' + f.tgl(z.tanggal) + '</small></div><b class="num">' + f.jt(z.jumlah) + '</b></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span class="small muted">' + esc(z.penerima || '-') + ' · ' + esc(z.no_bukti || '-') + '</span><span>' + x.bukti + x.a + '</span></div></div>'; });
              o += '</div>';
            }
            o += '</div>';
          } else {
            o += '<div class="card"><div class="card-h"><div><h2>Buku Kas Umum</h2><p>Saldo berjalan dari pagu BOS dan sisa dana tahun lalu</p></div></div><div class="tw"><table class="t"><thead><tr><th>Tanggal</th><th>Uraian</th><th class="r">Masuk</th><th class="r">Keluar</th><th class="r">Saldo</th></tr></thead><tbody>';
            d.kas.forEach(function (k) { o += '<tr><td style="white-space:nowrap">' + f.tgl(k.tanggal) + '</td><td>' + esc(k.uraian) + '</td><td class="r num pos">' + (k.masuk ? rp(k.masuk) : '') + '</td><td class="r num">' + (k.keluar ? rp(k.keluar) : '') + '</td><td class="r num bold ' + (k.saldo < 0 ? 'neg' : '') + '">' + rp(k.saldo) + '</td></tr>'; });
            o += '</tbody></table></div></div>';
          }
          ctx.el.innerHTML = o;
        };
        gambar();
        var cari = RK.debounce(function () { gambar(); var i = $('[data-f=cari]', ctx.el); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 200);
        ctx.on('input', '[data-f=cari]', function (el) { h.cari = el.value; cari(); });
        var cr = function (id) { return d.items.filter(function (x) { return x.id === id; })[0]; };
        ctx.aksi({
          tab: function (el) { h.tab = el.getAttribute('data-t'); gambar(); },
          tambah: function () { formTransaksi(ctx, d, null); },
          ubah: function (el) { formTransaksi(ctx, d, cr(el.getAttribute('data-id'))); },
          hapus: function (el) { var z = cr(el.getAttribute('data-id')); UI.konfirmasi({ judul: 'Hapus transaksi', pesan: 'Hapus <b>' + esc(z.uraian) + '</b> (' + rp(z.jumlah) + ')?', ya: 'Hapus', bahaya: true }).then(function (ya) { if (!ya) return; T('realisasi.hapus', { id: z.id }, { sesudah: SD_REAL }).then(function () { UI.toast('Transaksi dihapus.'); ctx.muatUlang(); }).catch(function (er) { UI.toast(er.message, 'error'); }); }); },
          excel: function (el) { RK.ekspor('excel', 'Realisasi ' + d.tahun, kolomEks(), barisEks(d), el); },
          pdf: function (el) { RK.ekspor('pdf', 'Realisasi ' + d.tahun, kolomEks(), barisEks(d), el); }
        });
      });
    }
  });
  function kolomEks() { return ['Tanggal', 'Kode Kegiatan', 'Kegiatan', 'Uraian', 'No. Bukti', 'Penerima', 'Jumlah']; }
  function barisEks(d) { return d.items.map(function (z) { return [z.tanggal, z.kode_keg, z.kegiatan, z.uraian, z.no_bukti, z.penerima, z.jumlah]; }); }

  function bacaBase64(file) {
    return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = function () { gagal(new Error('Gagal membaca berkas.')); }; r.readAsDataURL(file); });
  }
  function formTransaksi(ctx, d, z) {
    var edit = !!z, hariIni = new Date().toISOString().slice(0, 10);
    var opsi = d.rkasOpsi.map(function (r) { return { v: r.id, t: r.kode_keg + ' — ' + r.kegiatan + ' (sisa ' + f.jt(r.sisa + (edit && z.rkas_id === r.id ? Number(z.jumlah) : 0)) + ')' }; });
    if (!opsi.length) { UI.toast('Belum ada kegiatan RKAS yang disetujui.', 'warn'); return; }
    var berkas = null;
    var isi = '<form id="fTrx" autocomplete="off">' + UI.fld('Tanggal', 'tanggal', '<input class="inp" type="date" id="f_tanggal" name="tanggal" value="' + esc(edit ? z.tanggal : hariIni) + '" min="' + d.tahun + '-01-01" max="' + d.tahun + '-12-31">') +
      UI.fld('Kegiatan RKAS', 'rkas_id', UI.sel('rkas_id', opsi, edit ? z.rkas_id : opsi[0].v), 'Hanya kegiatan yang sudah disetujui.') +
      UI.fld('Uraian', 'uraian', UI.inp('uraian', edit ? z.uraian : '', { maks: 250 })) + UI.fld('Jumlah (Rp)', 'jumlah', UI.inp('jumlah', edit ? z.jumlah : '', { rp: 1 })) + '<div id="infoSisa"></div>' +
      '<div class="baris2">' + UI.fld('Nomor Bukti', 'no_bukti', UI.inp('no_bukti', edit ? z.no_bukti : '', { maks: 60 })) + UI.fld('Penerima / Toko', 'penerima', UI.inp('penerima', edit ? z.penerima : '', { maks: 100 })) + '</div>' +
      '<div class="fld"><span class="lb">Bukti transaksi</span><div class="dz" id="dz" tabindex="0">' + ikon('upload') + '<div id="dzTeks">Seret berkas atau klik untuk unggah<br><span class="small">PDF, JPG, PNG — maks. 5 MB</span></div></div><input type="file" id="fBukti" accept=".pdf,.jpg,.jpeg,.png" class="hidden">' + (edit && z.bukti_url ? '<div class="bantu">Bukti saat ini: <a href="' + esc(z.bukti_url) + '" target="_blank" rel="noopener">buka</a>. Pilih berkas baru untuk menggantinya.</div>' : '') + '</div></form>';
    var h = UI.modal({ judul: edit ? 'Ubah Transaksi' : 'Catat Transaksi', isi: isi, tombol: [{ teks: 'Batal', kelas: 's', aksi: function (hh) { hh.tutup(); } }, { teks: 'Simpan', kelas: 'p', aksi: simpan }] });
    var fm = $('#fTrx', h.el); UI.bindRp(fm);
    function info() {
      var r = d.rkasOpsi.filter(function (x) { return x.id === fm.elements.rkas_id.value; })[0], j = f.angka(fm.elements.jumlah.value) || 0;
      var sisa = r ? r.sisa + (edit && z.rkas_id === r.id ? Number(z.jumlah) : 0) : 0, lebih = j > sisa;
      $('#infoSisa', fm).innerHTML = r ? '<div class="banner ' + (lebih ? 'warn' : 'info') + '" style="margin:-6px 0 14px;padding:8px 12px;font-size:13px">' + ikon(lebih ? 'alert' : 'info', 'sm') + '<span>' + (lebih ? 'Melebihi sisa rencana kegiatan sebesar ' + rp(j - sisa) + '. Tetap dapat disimpan sebagai peringatan.' : 'Sisa rencana kegiatan ' + rp(sisa) + ' dari ' + rp(r.jumlah)) + '</span></div>' : '';
    }
    fm.addEventListener('input', info); fm.addEventListener('change', info); info();
    var dz = $('#dz', h.el), inp = $('#fBukti', h.el);
    var pilih = function (file) {
      if (!file) return;
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      if (['pdf', 'jpg', 'jpeg', 'png'].indexOf(ext) < 0) { UI.toast('Berkas harus PDF, JPG, atau PNG.', 'error'); return; }
      if (file.size > 5 * 1024 * 1024) { UI.toast('Ukuran berkas maksimal 5 MB.', 'error'); return; }
      berkas = file; $('#dzTeks', h.el).innerHTML = '<span class="berkas-chip">' + ikon('paperclip', 'sm') + ' ' + esc(file.name) + '</span>';
    };
    dz.onclick = function () { inp.click(); }; dz.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } };
    inp.onchange = function () { pilih(inp.files[0]); };
    dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('drag'); }; dz.ondragleave = function () { dz.classList.remove('drag'); };
    dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('drag'); pilih(e.dataTransfer.files[0]); };
    function simpan(hh, b) {
      UI.bersihForm(fm); UI.setBtn(b, true, berkas ? 'Mengunggah bukti…' : 'Menyimpan…');
      var rk = d.rkasOpsi.filter(function (x) { return x.id === fm.elements.rkas_id.value; })[0];
      var p = { tanggal: fm.elements.tanggal.value, rkas_id: fm.elements.rkas_id.value, uraian: fm.elements.uraian.value, jumlah: f.angka(fm.elements.jumlah.value), no_bukti: fm.elements.no_bukti.value, penerima: fm.elements.penerima.value };
      if (edit) p.id = z.id;
      var langkah = berkas ? bacaBase64(berkas).then(function (b64) { return T('bukti.unggah', { nama: berkas.name, base64: b64, kode: rk ? rk.kode : '', tanggal: p.tanggal }); }).then(function (u) { p.bukti_id = u.id; p.bukti_url = u.url; }) : Promise.resolve();
      langkah.then(function () { UI.setBtn(b, true, 'Menyimpan…'); return T('realisasi.simpan', p, { sesudah: SD_REAL }); }).then(function (r) {
        hh.tutup(); UI.toast(edit ? 'Transaksi diperbarui.' : 'Transaksi dicatat.'); (r.peringatan || []).forEach(function (m) { UI.toast(m, 'warn', 9000); }); ctx.muatUlang();
      }).catch(function (er) { UI.setBtn(b, false); pesanGalat(er, fm); });
    }
  }

  /* ======================= CEK KEPATUHAN ======================= */
  function kepatuhanHtml(d) {
    var r = d.ringkas, n = d.rules.length, lolos = r.lolos, pelanggaran = r.melanggar;
    var chip = pelanggaran ? '<span class="lcn peringatan">' + ikon('alert') + 'Perlu Tindak Lanjut (' + pelanggaran + ' Pelanggaran)</span>' : r.peringatan ? '<span class="lcn peringatan">' + ikon('alert') + r.peringatan + ' Peringatan</span>' : '<span class="lcn lolos">' + ikon('checkc') + 'Semua Aturan Terpenuhi</span>';
    var o = '<div class="card hero"><div class="gauge">' + UI.donat([{ v: r.lolos, w: '#2e7d32', n: 'Lolos' }, { v: r.peringatan, w: '#f9a825', n: 'Peringatan' }, { v: r.melanggar, w: '#c62828', n: 'Melanggar' }], 150, 20) + '<div class="t"><b>' + lolos + ' dari ' + n + '</b><span class="small muted">Lolos</span></div></div>' +
      '<div class="tx">' + chip + '<h2 style="font-size:20px;margin:8px 0 4px">Status Kepatuhan Permendikdasmen No. 8 Tahun 2026</h2><p class="muted">Pemeriksaan otomatis terhadap pagu, batas alokasi komponen, kelayakan penerima honor, dan kegiatan terlarang Pasal 66. Terakhir diperiksa: ' + f.tglJam(d.diperiksa) + ' WIB.</p><div class="legenda mt"><span><i style="background:#2e7d32;border-radius:50%"></i>' + r.lolos + ' Lolos</span><span><i style="background:#f9a825;border-radius:50%"></i>' + r.peringatan + ' Peringatan</span><span><i style="background:#c62828;border-radius:50%"></i>' + r.melanggar + ' Melanggar</span></div></div><button class="btn s" data-aksi="ulang">' + ikon('refresh') + ' Jalankan Cek Ulang</button></div>';
    if (d.terlarang.length) {
      o += '<div class="banner bad mt" style="align-items:flex-start;flex-direction:column;gap:10px"><div style="display:flex;gap:12px"><span class="avatar" style="background:var(--bad);border-radius:8px">' + ikon('shield') + '</span><div><b style="font-size:16px">Peringatan Kegiatan Terlarang (Pasal 66)</b><div>Terdeteksi ' + d.terlarang.length + ' temuan pada rencana kegiatan.</div></div></div>';
      d.terlarang.forEach(function (t) { o += '<div style="background:#fff;border-radius:8px;padding:10px 12px;width:100%;color:var(--text)"><b>' + esc(t.kode_keg) + '</b> — ' + esc(t.kegiatan) + '<div class="small" style="color:var(--bad-tx)">Kata kunci “' + esc(t.kata) + '”: ' + esc(t.pesan) + ' (' + esc(t.rujukan) + ')</div></div>'; });
      o += '<div style="background:#fff;border-radius:8px;padding:10px 12px;width:100%;color:var(--text)" class="small">' + ikon('info', 'sm') + ' <b>Catatan:</b> Biaya layanan penerimaan murid daring boleh; menyewa aplikasi daring dilarang.</div></div>';
    }
    o += '<div style="display:flex;justify-content:space-between;align-items:baseline;margin:24px 0 12px"><h2 style="font-size:18px">Daftar Pemeriksaan Kepatuhan (' + n + ' Aturan)</h2><span class="small muted">Permendikdasmen No. 8 Tahun 2026</span></div><div class="grid g2">';
    var nama = { lolos: 'Lolos', peringatan: 'Peringatan', melanggar: 'Melanggar' }, ik = { lolos: 'checkc', peringatan: 'alert', melanggar: 'xc' };
    d.rules.forEach(function (x) {
      o += '<div class="card rule ' + x.status + '"><span class="ic ' + x.status + '">' + ikon(ik[x.status]) + '</span><div style="flex:1;min-width:0"><div class="top"><h3>' + esc(x.judul) + '</h3><span class="lcn ' + x.status + '">' + ikon(ik[x.status], 'sm') + nama[x.status] + '</span></div><p>' + esc(x.detail) + '</p>' + (x.status !== 'lolos' ? '<a class="fix" href="#/' + x.link + '" style="color:' + (x.status === 'melanggar' ? 'var(--bad)' : '#b45309') + '">Perbaiki ' + ikon('chevr', 'sm') + '</a>' : '') + '</div></div>';
    });
    return o + '</div>';
  }
  RK.Router.daftar('kepatuhan', {
    judul: 'Cek Kepatuhan', kerangka: 'dash', muat: function () { return [['kepatuhan.cek', {}]]; },
    render: function (ctx) {
      return Q('kepatuhan.cek', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = kepatuhanHtml(d);
        ctx.aksi({ ulang: function (el) { UI.setBtn(el, true, 'Memeriksa…'); API_segar(); function API_segar() { Q('kepatuhan.cek', { _fresh: true }, { paksa: true }).then(function (r) { Data_set(r); ctx.el.innerHTML = kepatuhanHtml(r); UI.toast('Pemeriksaan selesai.'); }).catch(function (er) { UI.setBtn(el, false); UI.toast(er.message, 'error'); }); } } });
        function Data_set(r) { RK.Data.c[RK.Data.kunci('kepatuhan.cek', {})] = { d: r, t: Date.now(), h: 0 }; }
      });
    }
  });
})(window);
