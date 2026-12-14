/* halaman-1.js — Dashboard, Pengaturan Sekolah, Penyusunan RKAS */
(function (w) {
  'use strict';
  var f = RK.f, esc = f.esc, rp = f.rp, pct = f.pct, UI = RK.UI, $ = RK.$, $$ = RK.$$;
  var SD_ANGGARAN = [['rkas.list', {}], ['dash.data', {}], ['kepatuhan.cek', {}], ['auth.boot', {}]];
  RK.SD_ANGGARAN = SD_ANGGARAN;

  /* Ekspor tabel yang sedang tampil ke Excel/PDF (dibuat server, diunduh peramban). */
  RK.ekspor = function (jenis, judul, kolom, baris, btn) {
    if (!baris.length) { UI.toast('Tidak ada data untuk diekspor.', 'warn'); return; }
    UI.setBtn(btn, true, jenis === 'excel' ? 'Menyusun Excel…' : 'Menyusun PDF…');
    T(jenis === 'excel' ? 'laporan.excel' : 'laporan.pdf', { judul: judul, kolom: kolom, baris: baris }).then(function (r) {
      UI.unduhBase64(r.nama, r.mime, r.base64); UI.toast('Berkas ' + r.nama + ' siap diunduh.');
    }).catch(function (er) { UI.toast(er.message, 'error'); }).then(function () { UI.setBtn(btn, false); });
  };
  function pesanGalat(er, root) { if (er.fields && root) UI.galatForm(root, er.fields); UI.toast(er.message, 'error'); }

  /* ======================= DASHBOARD ======================= */
  function batasTeks(r, jenis) { var v = jenis === 'min' ? r.minPct : r.maksPct; return v == null ? '<span class="muted">-</span>' : '<span class="num">' + v + '%</span><span class="kunci" title="Batas resmi ' + esc(r.dasar) + '">' + ikon('lock', 'sm') + '</span>'; }
  function sisaTeks(r) {
    if (r.sisa != null) return '<span class="num ' + (r.sisa < 0 ? 'neg' : '') + '">' + rp(r.sisa) + '</span>';
    if (r.kurang > 0) return '<span class="neg num" title="Kekurangan terhadap batas minimal">Kurang ' + rp(r.kurang) + '</span>';
    return '<span class="muted">Fleksibel</span>';
  }
  function dashHtml(d) {
    var skala = UI.skala(d.komponen), o = '';
    if (d.belumAtur) o += '<div class="banner warn mt0" style="margin-bottom:16px">' + ikon('alert') + '<span>Pagu BOS belum diatur. Isi jumlah murid dan satuan biaya agar batas minimal/maksimal dapat dihitung.</span>' + (RK.Sesi.izin.ubahPengaturan ? '<a class="btn s sm aksi" href="#/pengaturan">Atur sekarang</a>' : '') + '</div>';
    if (d.tenggat) { var dk = d.tenggat.hariLagi <= 30; o += '<div class="banner ' + (dk ? 'warn' : 'info') + '" style="margin-bottom:16px">' + ikon('clock') + '<span>' + esc(d.tenggat.nama) + ' jatuh tempo <b>' + f.tgl(d.tenggat.tanggal) + '</b> — ' + d.tenggat.hariLagi + ' hari lagi</span><a class="btn g sm aksi" href="#/laporan">Lihat laporan</a></div>'; }
    var st = function (lbl, ik, val, cap) { return '<div class="card stat"><div class="lbl"><span>' + lbl + '</span><span class="chip">' + ikon(ik) + '</span></div><div class="val num">' + val + '</div><div class="cap">' + cap + '</div></div>'; };
    o += '<div class="grid g4">' +
      st('Pagu BOS', 'wallet', rp(d.pagu), f.ribu(d.murid) + ' murid × ' + rp(d.satuanBiaya)) +
      st('Terencana', 'filepen', rp(d.terencana), '<b>' + pct(d.terencanaPct) + '</b> dari pagu') +
      st('Terealisasi', 'receipt', rp(d.terealisasi), '<b>' + pct(d.terealisasiPct) + '</b> terserap') +
      st('Sisa Dana', 'banknote', rp(d.sisa), '<b>' + pct(d.sisaPct) + '</b> tersedia') + '</div>';
    /* Tabel batas penggunaan dana */
    o += '<div class="card mt"><div class="card-h"><div><h2>Batas Penggunaan Dana per Komponen</h2><p>Pemantauan kepatuhan alokasi terhadap batas minimal dan maksimal BOS Reguler</p></div><span class="pil" style="background:#fff3cd;color:#7a5b00">' + ikon('lock', 'sm') + ' Batas Regulasi</span></div>';
    o += '<div class="tw only-d"><table class="t"><thead><tr><th>Komponen</th><th class="c">Batas Min</th><th class="c">Batas Maks</th><th class="r">Terencana</th><th class="r">Realisasi</th><th class="r">Sisa Ruang</th><th class="c">Status</th></tr></thead><tbody>';
    d.komponen.forEach(function (r) {
      o += '<tr><td style="min-width:260px"><div class="kom-n"><span class="kode">' + r.kode + '</span> ' + esc(r.nama) + '</div>' + UI.bar(r, skala) + '</td><td class="c">' + batasTeks(r, 'min') + '</td><td class="c">' + batasTeks(r, 'maks') + '</td>' +
        '<td class="r num">' + rp(r.terencana) + '<div class="small ' + (r.status === 'Melanggar' ? 'neg' : 'pos') + '">' + pct(r.terencanaPct) + '</div></td><td class="r num">' + rp(r.realisasi) + '<div class="small muted">' + pct(r.realisasiPct) + '</div></td><td class="r">' + sisaTeks(r) + '</td><td class="c">' + UI.lcn(r.status) + '</td></tr>';
    });
    o += '</tbody></table></div><div class="mlist">';
    d.komponen.forEach(function (r) {
      o += '<div class="mcard"><div class="a"><div class="kom-n"><span class="kode">' + r.kode + '</span> ' + esc(r.nama) + '</div>' + UI.lcn(r.status) + '</div><div style="margin:8px 0">' + UI.bar(r, skala) + '</div><div class="small muted">Terencana ' + pct(r.terencanaPct) + (r.minPct != null ? ' · Min ' + r.minPct + '%' : '') + (r.maksPct != null ? ' · Maks ' + r.maksPct + '%' : (r.minPct == null ? ' · Tanpa batas khusus' : '')) + '</div><div class="b"><div><span>Terencana</span><b class="num">' + f.jt(r.terencana) + '</b></div><div><span>Realisasi</span><b class="num">' + f.jt(r.realisasi) + '</b></div><div><span>Sisa ruang</span><b>' + sisaTeks(r) + '</b></div></div></div>';
    });
    o += '</div></div>';
    /* Grafik */
    o += '<div class="grid g2 mt"><div class="card card-p"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:14px"><h2 style="font-size:17px">Persentase per Komponen vs Batas</h2><div class="legenda"><span><i style="background:var(--safe)"></i>Terencana</span><span><i style="background:var(--gold-dark);width:3px;height:12px"></i>Batas</span></div></div>';
    d.komponen.forEach(function (r) {
      var lbl = r.minPct != null ? '(Min ' + r.minPct + '%)' : r.maksPct != null ? '(Maks ' + r.maksPct + '%)' : '';
      o += '<div class="rowbar"><div class="h"><span>' + r.kode + ' ' + esc(r.nama.split(' ').slice(0, 3).join(' ')) + '</span><b class="num" style="color:' + (r.status === 'Melanggar' ? 'var(--bad)' : r.status === 'Peringatan' ? '#b45309' : 'var(--accent)') + '">' + pct(r.terencanaPct) + ' ' + lbl + '</b></div>' + UI.bar(r, skala, true) + '</div>';
    });
    o += '<div class="small muted">Skala 0–' + skala + '% dari pagu</div></div>';
    o += '<div class="card card-p"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px"><h2 style="font-size:17px">Tren Realisasi Bulanan</h2><div class="legenda"><span><i style="background:#6b7280"></i>Terencana</span><span><i style="background:var(--safe)"></i>Terealisasi</span></div></div>' + UI.garis(d.tren) + '<div class="small muted">Nilai kumulatif dalam persen terhadap pagu.</div></div></div>';
    return o;
  }
  RK.Router.daftar('dashboard', {
    judul: 'Dashboard', kerangka: 'dash', muat: function () { return [['dash.data', {}]]; },
    render: function (ctx) { return Q('dash.data', {}).then(function (d) { if (ctx.basi()) return; ctx.el.innerHTML = dashHtml(d); }); }
  });

  /* ======================= PENGATURAN ======================= */
  function ringkasPagu(n) {
    var pagu = (f.angka(n.satuan_biaya) || 0) * (f.angka(n.jumlah_murid) || 0);
    return pagu;
  }
  function batasResmiRingkas(komp, pagu) {
    var o = '';
    komp.forEach(function (k) {
      if (k.min_resmi !== '' && k.min_resmi != null) o += '<div class="small" style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid rgba(0,0,0,.06)"><span>' + esc(k.nama.split(' ').slice(0, 2).join(' ')) + ' (min ' + k.min_resmi + '%)</span><b class="num">' + rp(pagu * k.min_resmi / 100) + '</b></div>';
      if (k.maks_resmi !== '' && k.maks_resmi != null) o += '<div class="small" style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid rgba(0,0,0,.06)"><span>' + esc(k.nama.split(' ').slice(0, 2).join(' ')) + ' (maks ' + k.maks_resmi + '%)</span><b class="num">' + rp(pagu * k.maks_resmi / 100) + '</b></div>';
    });
    return o;
  }
  function pengaturanHtml(d) {
    var n = d.nilai, ro = !d.izin.ubahPengaturan, o = '';
    var inp = function (k, lbl, op, bantu) { op = op || {}; op.ro = ro; return UI.fld(lbl, k, UI.inp(k, op.rp ? f.ribu(n[k] || 0) : n[k], op), bantu); };
    o += '<div class="grid g-side"><div class="card card-p"><div class="card-h" style="padding:0 0 12px"><div><h2>Data Sekolah dan Anggaran</h2><p>Dasar perhitungan pagu dan batas penggunaan dana</p></div></div><form id="fPeng" autocomplete="off">';
    o += '<div class="baris2">' + inp('nama_sekolah', 'Nama Sekolah', { maks: 100 }) + inp('npsn', 'NPSN', { maks: 12 }) + '</div>';
    o += '<div class="baris2">' + inp('alamat', 'Alamat', { maks: 150 }) + inp('kota', 'Kota/Kabupaten', { maks: 60 }, 'Dipakai pada tanda tangan dokumen.') + '</div>';
    o += '<div class="baris2">' + inp('tahun_anggaran', 'Tahun Anggaran', { maks: 4, num: 1 }) + UI.fld('Status Sekolah', 'status_sekolah', UI.sel('status_sekolah', ['Negeri', 'Swasta'], n.status_sekolah, { ro: ro }), 'Negeri: honor maks. 20%. Swasta: 40%.') + '</div>';
    o += '<div class="baris2">' + inp('satuan_biaya', 'Satuan Biaya per Murid (Rp)', { rp: 1 }) + inp('jumlah_murid', 'Jumlah Murid ber-NISN', { rp: 1 }, 'Data Dapodik per 31 Agustus tahun sebelumnya.') + '</div>';
    o += '<div class="baris2">' + inp('sisa_dana_lalu', 'Sisa Dana Tahun Lalu (Rp)', { rp: 1 }) + inp('porsi_tahap1', 'Porsi Dana Tahap I (%)', { num: 1 }, 'Dipakai untuk syarat realisasi tahap I ≥ 50%.') + '</div>';
    o += '<div class="baris2">' + inp('kepala_sekolah', 'Nama Kepala Sekolah') + inp('nip_kepala_sekolah', 'NIP Kepala Sekolah') + '</div>';
    o += '<div class="baris2">' + inp('bendahara', 'Nama Bendahara') + inp('nip_bendahara', 'NIP Bendahara') + '</div>';
    if (!ro) o += '<div style="display:flex;gap:10px;justify-content:flex-end"><button type="submit" class="btn p" id="bSimpanPeng">Simpan Pengaturan</button></div>';
    else o += '<div class="banner info">' + ikon('info') + '<span>Anda hanya dapat melihat pengaturan. Perubahan dilakukan oleh Admin.</span></div>';
    o += '</form></div>';
    o += '<div><div class="card card-p" style="background:var(--accent-soft);border-color:#c8e6c9;position:sticky;top:76px"><div class="muted small">Pagu BOS (otomatis)</div><div class="num" id="paguLive" style="font-size:28px;font-weight:700;color:var(--primary);margin:4px 0">' + rp(d.pagu) + '</div><div class="small muted" id="rumusLive">' + f.ribu(f.angka(n.jumlah_murid) || 0) + ' murid × ' + rp(f.angka(n.satuan_biaya) || 0) + '</div><h3 style="font-size:14px;margin:16px 0 4px">Batas Resmi Aktif</h3><div id="batasLive">' + batasResmiRingkas(d.komponen, d.pagu) + '</div></div></div></div>';
    /* Batas per komponen */
    o += '<div class="card mt2"><div class="card-h"><div><h2>Batas Penggunaan Dana per Komponen</h2><p>Batas resmi bersumber dari Permendikdasmen No. 8 Tahun 2026. Target internal adalah kebijakan sekolah (hanya peringatan).</p></div></div><div class="tw"><table class="t"><thead><tr><th>Komponen</th><th class="c">Resmi Min</th><th class="c">Resmi Maks</th><th class="c">Target Min</th><th class="c">Target Maks</th><th>Dasar</th><th></th></tr></thead><tbody>';
    d.komponen.forEach(function (k) {
      var v = function (x) { return x === '' || x == null ? '<span class="muted">-</span>' : x + '%'; };
      o += '<tr><td><span class="kode">' + k.id + '</span> ' + esc(k.nama) + '</td><td class="c">' + v(k.min_resmi) + '</td><td class="c">' + v(k.maks_resmi) + '</td><td class="c">' + v(k.min_internal) + '</td><td class="c">' + v(k.maks_internal) + '</td><td class="small muted">' + esc(k.dasar || '') + '</td><td class="r">' + (d.izin.ubahTargetInternal ? '<button class="ib" data-aksi="ubahBatas" data-id="' + k.id + '" title="Ubah batas">' + ikon('edit') + '</button>' : '') + '</td></tr>';
    });
    o += '</tbody></table></div></div>';
    if (d.rahasia) {
      var r = d.rahasia;
      o += '<div class="grid g2 mt2"><div class="card card-p"><h2 style="font-size:18px;margin-bottom:4px">Keamanan dan Integrasi</h2><p class="muted small" style="margin-bottom:14px">Rahasia disimpan di server (Script Properties) dan hanya tampil tersamar. Kosongkan kolom bila tidak ingin mengubah.</p><form id="fKeam" autocomplete="off">' +
        UI.fld('Google Client ID', 'GOOGLE_CLIENT_ID', UI.inp('GOOGLE_CLIENT_ID', '', { ph: r.GOOGLE_CLIENT_ID.ada ? 'Tersimpan: ' + r.GOOGLE_CLIENT_ID.tersamar : 'xxxx.apps.googleusercontent.com' }), 'Untuk tombol "Masuk dengan Google".') +
        UI.fld('Alamat Frontend (GitHub Pages)', 'FRONTEND_URL', UI.inp('FRONTEND_URL', r.FRONTEND_URL.tersamar || '', { ph: 'https://nama.github.io/rkas-bos-sma' }), 'Dipakai untuk tautan verifikasi dokumen.') +
        UI.fld('Email pengingat otomatis', 'EMAIL_PENGINGAT', UI.sel('EMAIL_PENGINGAT', ['on', 'off'], r.EMAIL_PENGINGAT.tersamar || 'on')) +
        '<button class="btn p" type="submit" id="bKeam">Simpan Keamanan</button></form></div>' +
        '<div class="card card-p"><h2 style="font-size:18px;margin-bottom:4px">Akses Darurat dan Pemeliharaan</h2><p class="muted small" style="margin-bottom:14px">Akun darurat dipakai bila login Google bermasalah.</p><form id="fDar" autocomplete="off">' +
        UI.fld('Sandi darurat baru', 'sandi', UI.inp('sandi', '', { tipe: 'password', ph: 'Min. 10 karakter, huruf dan angka' })) +
        '<button class="btn s" type="submit" id="bDar">Ganti Sandi Darurat</button></form>' +
        '<hr style="border:0;border-top:1px solid var(--border);margin:18px 0"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn s sm" data-aksi="segarkan">' + ikon('refresh', 'sm') + ' Segarkan cache server</button><button class="btn s sm" data-aksi="cadangan">' + ikon('download', 'sm') + ' Cadangkan sekarang</button></div>' +
        '<h3 style="font-size:15px;margin:18px 0 6px">Impor dari spreadsheet lama</h3><p class="muted small" style="margin-bottom:8px">Aman diulang (tanpa duplikat). Sumber hanya dibaca. Gunakan Pindai dulu untuk melihat ringkasan.</p><input class="inp" id="mSumber" placeholder="ID atau tautan spreadsheet lama"><div style="display:flex;gap:8px;margin-top:8px"><button class="btn s sm" data-aksi="pindai">Pindai</button><button class="btn p sm" data-aksi="impor">Impor</button></div><div id="mHasil" class="small" style="margin-top:8px"></div></div></div>';
    }
    return o;
  }
  RK.Router.daftar('pengaturan', {
    judul: 'Pengaturan Sekolah', kerangka: 'form', muat: function () { return [['pengaturan.get', {}]]; },
    render: function (ctx) {
      return Q('pengaturan.get', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = pengaturanHtml(d); UI.bindRp(ctx.el);
        var form = $('#fPeng', ctx.el);
        var live = function () {
          var n = {}; $$('input,select', form).forEach(function (i) { n[i.name] = i.value; });
          var pg = ringkasPagu(n); $('#paguLive', ctx.el).textContent = rp(pg);
          $('#rumusLive', ctx.el).textContent = f.ribu(f.angka(n.jumlah_murid) || 0) + ' murid × ' + rp(f.angka(n.satuan_biaya) || 0);
          $('#batasLive', ctx.el).innerHTML = batasResmiRingkas(d.komponen, pg);
        };
        form.addEventListener('input', live);
        form.addEventListener('submit', function (e) {
          e.preventDefault(); var n = {}, b = $('#bSimpanPeng', ctx.el);
          $$('input,select', form).forEach(function (i) { n[i.name] = i.hasAttribute('data-rp') ? String(f.angka(i.value) || 0) : i.value; });
          UI.bersihForm(form); UI.setBtn(b, true, 'Menyimpan…');
          T('pengaturan.simpan', { nilai: n }, { sesudah: [['pengaturan.get', {}], ['dash.data', {}], ['rkas.list', {}], ['auth.boot', {}]] }).then(function () { UI.toast('Pengaturan tersimpan.'); ctx.muatUlang(); })
            .catch(function (er) { pesanGalat(er, form); }).then(function () { UI.setBtn(b, false); });
        });
        ctx.aksi({
          ubahBatas: function (el) {
            var k = d.komponen.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0], adm = d.izin.ubahBatasResmi;
            var v = function (x) { return x == null ? '' : x; };
            var h = UI.modal({ judul: 'Batas ' + k.id + ' — ' + k.nama, isi: '<form id="fBatas" autocomplete="off"><div class="banner info" style="margin-bottom:14px">' + ikon('info') + '<span>Target internal hanya memunculkan peringatan. Kosongkan bila tidak dipakai.</span></div><div class="baris2">' + UI.fld('Target minimal (%)', 'min_internal', UI.inp('min_internal', v(k.min_internal), { num: 1 })) + UI.fld('Target maksimal (%)', 'maks_internal', UI.inp('maks_internal', v(k.maks_internal), { num: 1 })) + '</div>' +
              (adm ? '<div class="banner warn" style="margin:6px 0 14px">' + ikon('alert') + '<span><b>Batas resmi</b> bersumber dari Permendikdasmen 8/2026. Ubah hanya bila peraturan berubah. Perubahan tercatat di log aktivitas.</span></div><div class="baris2">' + UI.fld('Batas resmi minimal (%)', 'min_resmi', UI.inp('min_resmi', v(k.min_resmi), { num: 1 })) + UI.fld('Batas resmi maksimal (%)', 'maks_resmi', UI.inp('maks_resmi', v(k.maks_resmi), { num: 1 })) + '</div>' : '') + '</form>',
              tombol: [{ teks: 'Batal', kelas: 's', aksi: function (hh) { hh.tutup(); } }, { teks: 'Simpan', kelas: 'p', aksi: function (hh, b) {
                var fm = $('#fBatas', hh.el), p = { id: k.id }; $$('input', fm).forEach(function (i) { p[i.name] = i.value.replace(',', '.'); });
                UI.setBtn(b, true, 'Menyimpan…');
                T('komponen.simpan', p, { sesudah: [['pengaturan.get', {}], ['dash.data', {}], ['rkas.list', {}], ['kepatuhan.cek', {}]] }).then(function () { hh.tutup(); UI.toast('Batas komponen diperbarui.'); ctx.muatUlang(); })
                  .catch(function (er) { UI.setBtn(b, false); pesanGalat(er, fm); });
              } }] });
          },
          segarkan: function (el) { UI.setBtn(el, true); T('sistem.segarkan', {}).then(function () { Data.hapusSemua(); UI.toast('Cache server disegarkan.'); }).catch(function (er) { UI.toast(er.message, 'error'); }).then(function () { UI.setBtn(el, false); }); },
          cadangan: function (el) { UI.setBtn(el, true, 'Mencadangkan…'); T('sistem.cadangan', {}).then(function (r) { UI.toast('Cadangan dibuat: ' + r.nama); }).catch(function (er) { UI.toast(er.message, 'error'); }).then(function () { UI.setBtn(el, false); }); },
          pindai: function (el) { migrasi(el, 'migrasi.pindai'); },
          impor: function (el) { UI.konfirmasi({ judul: 'Impor data', pesan: 'Data dari spreadsheet lama akan digabungkan (upsert). Lanjutkan?', ya: 'Impor' }).then(function (ya) { if (ya) migrasi(el, 'migrasi.jalankan'); }); }
        });
        function migrasi(el, aksi) {
          var s = $('#mSumber', ctx.el).value.trim(); if (!s) { UI.toast('Isi ID spreadsheet lama.', 'warn'); return; }
          UI.setBtn(el, true, 'Memproses…');
          T(aksi, { sumber: s }, aksi === 'migrasi.jalankan' ? { sesudah: SD_ANGGARAN } : {}).then(function (r) {
            $('#mHasil', ctx.el).innerHTML = (r.dryRun ? '<b>Hasil pindai (belum ditulis):</b>' : '<b>Impor selesai:</b>') + Object.keys(r.hasil).map(function (t) { var x = r.hasil[t]; return '<div>' + t + ': ' + (x.ditemukan ? 'tambah ' + x.tambah + ', ubah ' + x.ubah + ', lewati ' + x.lewati : 'tab tidak ditemukan') + '</div>'; }).join('');
          }).catch(function (er) { UI.toast(er.message, 'error'); }).then(function () { UI.setBtn(el, false); });
        }
        var fk = $('#fKeam', ctx.el);
        if (fk) fk.addEventListener('submit', function (e) {
          e.preventDefault(); var n = {}, b = $('#bKeam', ctx.el); $$('input,select', fk).forEach(function (i) { if (i.value) n[i.name] = i.value; });
          UI.bersihForm(fk); UI.setBtn(b, true, 'Menyimpan…');
          T('rahasia.simpan', { nilai: n }).then(function () { Data.hapusSemua(); UI.toast('Pengaturan keamanan tersimpan.'); ctx.muatUlang(); }).catch(function (er) { pesanGalat(er, fk); }).then(function () { UI.setBtn(b, false); });
        });
        var fd = $('#fDar', ctx.el);
        if (fd) fd.addEventListener('submit', function (e) {
          e.preventDefault(); var b = $('#bDar', ctx.el); UI.bersihForm(fd); UI.setBtn(b, true, 'Menyimpan…');
          T('darurat.ganti', { sandi: $('[name=sandi]', fd).value }).then(function () { $('[name=sandi]', fd).value = ''; UI.toast('Sandi akses darurat diganti. Simpan di tempat aman.'); }).catch(function (er) { pesanGalat(er, fd); }).then(function () { UI.setBtn(b, false); });
        });
      });
    }
  });

  /* ======================= RKAS ======================= */
  var BULAN_OPSI = f.BLN.map(function (b, i) { return { v: i + 1, t: b }; });
  function filterRkas(d, h) {
    var c = (h.cari || '').toLowerCase();
    return d.items.filter(function (r) {
      return (!h.kom || r.kode === h.kom) && (!h.tahap || r.tahap === h.tahap) && (!h.bulan || String(r.bulan) === h.bulan) && (!h.status || r.status === h.status) &&
        (!c || (r.kegiatan + ' ' + r.rincian + ' ' + r.kode_keg).toLowerCase().indexOf(c) >= 0);
    });
  }
  var PER = 10;
  function rkasBaris(r, izin, kom) {
    var edit = izin.ubahRkas && (r.status === 'Draft' || r.status === 'Ditolak'), putus = izin.setujuiRkas && r.status === 'Diajukan', a = '';
    if (edit) a += '<button class="ib" data-aksi="ubah" data-id="' + r.id + '" title="Ubah">' + ikon('edit') + '</button><button class="ib merah" data-aksi="hapus" data-id="' + r.id + '" title="Hapus">' + ikon('trash') + '</button>';
    if (putus) a += '<button class="ib" data-aksi="setuju" data-id="' + r.id + '" title="Setujui" style="color:var(--safe)">' + ikon('checkc') + '</button><button class="ib merah" data-aksi="tolak" data-id="' + r.id + '" title="Tolak">' + ikon('xc') + '</button>';
    var tl = r.terlarang && r.terlarang.length ? ' <span title="' + esc(r.terlarang.join('; ')) + '" style="color:var(--bad)">' + ikon('alert', 'sm') + '</span>' : '';
    var cat = r.status === 'Ditolak' && r.catatan ? '<div class="small neg" style="max-width:200px;white-space:normal">' + esc(r.catatan) + '</div>' : '';
    return { a: a, tl: tl, cat: cat };
  }
  function rkasHtml(d, h) {
    var izin = d.izin, daftar = filterRkas(d, h), tot = daftar.length, hal = Math.min(h.hal || 1, Math.max(1, Math.ceil(tot / PER))); h.hal = hal;
    var tampil = daftar.slice((hal - 1) * PER, hal * PER);
    var nDraft = d.items.filter(function (r) { return r.status === 'Draft' || r.status === 'Ditolak'; }).length, nAju = d.items.filter(function (r) { return r.status === 'Diajukan'; }).length;
    var o = '';
    var ringkas = d.pagu > 0 ? '<span class="pil">Total rencana ' + rp(d.total) + ' · ' + pct(d.total / d.pagu * 100) + ' dari pagu</span>' : '<a class="pil" href="#/pengaturan" style="background:#fff3cd;color:#7a5b00">' + ikon('alert', 'sm') + ' Pagu belum diatur</a>';
    o += '<div class="card"><div class="toolbar"><div class="cari">' + ikon('search') + '<input class="inp" data-f="cari" placeholder="Cari kegiatan atau rincian…" value="' + esc(h.cari || '') + '"></div>' +
      UI.sel('f_kom', [{ v: '', t: 'Semua komponen' }].concat(d.komponen.map(function (k) { return { v: k.kode, t: k.kode + ' ' + k.nama.split(' ').slice(0, 2).join(' ') }; })), h.kom || '').replace('name="f_kom"', 'data-f="kom"') +
      UI.sel('f_tahap', [{ v: '', t: 'Tahap' }, 'I', 'II'], h.tahap || '').replace('name="f_tahap"', 'data-f="tahap"') +
      UI.sel('f_bulan', [{ v: '', t: 'Bulan' }].concat(BULAN_OPSI), h.bulan || '').replace('name="f_bulan"', 'data-f="bulan"') +
      UI.sel('f_status', [{ v: '', t: 'Status' }, 'Draft', 'Diajukan', 'Disetujui', 'Ditolak'], h.status || '').replace('name="f_status"', 'data-f="status"') +
      '<div class="kanan"><button class="btn s sm" data-aksi="excel">' + ikon('sheet', 'sm') + ' Unduh Excel</button><button class="btn s sm" data-aksi="pdf">' + ikon('pdf', 'sm') + ' Unduh PDF</button>' +
      (izin.ubahRkas ? '<button class="btn p sm" data-aksi="tambah">' + ikon('plus', 'sm') + ' Tambah Kegiatan</button>' : '') + '</div></div>' +
      '<div style="padding:0 16px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' + ringkas +
      (izin.ubahRkas && nDraft ? '<button class="btn s sm" data-aksi="ajukan">' + ikon('chevr', 'sm') + ' Ajukan ' + nDraft + ' kegiatan ke Kepala Sekolah</button>' : '') +
      (izin.setujuiRkas && nAju ? '<button class="btn p sm" data-aksi="setujuSemua">' + ikon('check', 'sm') + ' Setujui ' + nAju + ' yang diajukan</button>' : '') + '</div>';
    if (!d.items.length) o += UI.kosong('Belum ada kegiatan RKAS', izin.ubahRkas ? 'Mulai dengan menambah kegiatan, atau gunakan menu Simulasi Alokasi.' : 'RKAS yang sudah disetujui akan tampil di sini.', izin.ubahRkas ? '<button class="btn p" data-aksi="tambah">' + ikon('plus') + ' Tambah Kegiatan</button>' : '');
    else if (!tot) o += UI.kosong('Tidak ada kegiatan yang cocok', 'Ubah kata kunci atau filter.');
    else {
      o += '<div class="tw only-d"><table class="t"><thead><tr><th>Kode</th><th>Kegiatan</th><th>Komponen</th><th class="r">Volume</th><th class="r">Harga Satuan</th><th class="r">Jumlah</th><th class="c">Tahap</th><th>Bulan</th><th>Status</th><th class="r">Aksi</th></tr></thead><tbody>';
      tampil.forEach(function (r) {
        var x = rkasBaris(r, izin);
        o += '<tr><td class="num bold" style="white-space:nowrap">' + esc(r.kode_keg) + '</td><td class="nm" style="min-width:220px">' + esc(r.kegiatan) + x.tl + '<small>' + esc(r.rincian) + '</small></td><td class="muted">' + r.kode + '</td><td class="r num">' + f.ribu(r.volume) + ' ' + esc(r.satuan) + '</td><td class="r num">' + rp(r.harga) + '</td><td class="r num bold">' + rp(r.jumlah) + '</td><td class="c">' + r.tahap + '</td><td>' + f.BLN[r.bulan - 1] + '</td><td>' + UI.lcn(r.status) + x.cat + '</td><td class="r" style="white-space:nowrap">' + x.a + '</td></tr>';
      });
      o += '</tbody></table></div><div class="mlist">';
      tampil.forEach(function (r) {
        var x = rkasBaris(r, izin);
        o += '<div class="mcard"><div class="a"><div class="nm"><b>' + esc(r.kegiatan) + '</b>' + x.tl + '<small>' + esc(r.kode_keg) + ' · ' + esc(r.rincian) + '</small></div>' + UI.lcn(r.status) + '</div><div class="b"><div><span>Jumlah</span><b class="num">' + f.jt(r.jumlah) + '</b></div><div><span>Tahap/Bulan</span><b>' + r.tahap + ' · ' + f.BLN[r.bulan - 1].slice(0, 3) + '</b></div><div><span>Volume</span><b>' + f.ribu(r.volume) + ' ' + esc(r.satuan) + '</b></div></div>' + x.cat + (x.a ? '<div style="margin-top:8px;text-align:right">' + x.a + '</div>' : '') + '</div>';
      });
      o += '</div>';
      var hp = Math.ceil(tot / PER), btn = '<button data-aksi="hal" data-h="' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + '>Sebelumnya</button>';
      for (var i = 1; i <= hp; i++) if (hp <= 7 || Math.abs(i - hal) <= 1 || i === 1 || i === hp) btn += '<button data-aksi="hal" data-h="' + i + '" class="' + (i === hal ? 'on' : '') + '">' + i + '</button>'; else if (Math.abs(i - hal) === 2) btn += '<span class="muted">…</span>';
      btn += '<button data-aksi="hal" data-h="' + (hal + 1) + '"' + (hal >= hp ? ' disabled' : '') + '>Berikutnya</button>';
      o += '<div class="pager"><span class="small muted">Menampilkan ' + ((hal - 1) * PER + 1) + '–' + Math.min(hal * PER, tot) + ' dari ' + tot + ' kegiatan</span><div class="hal">' + btn + '</div></div>';
    }
    return o + '</div>';
  }

  /* Panel Tambah/Ubah Kegiatan dengan pengecekan batas langsung saat mengetik. */
  function panelRkas(ctx, d, item) {
    var edit = !!item, it = item || { kode: 'K03', tahap: 'I', bulan: new Date().getMonth() + 1, kerusakan: 'Ringan', volume: '', harga: '', satuan: '' };
    var opsiKom = d.komponen.map(function (k) { return { v: k.kode, t: k.kode + ' - ' + k.nama }; });
    var isi = '<form id="fRkas" autocomplete="off">' +
      UI.fld('Komponen', 'kode', UI.sel('kode', opsiKom, it.kode)) + UI.fld('Kegiatan', 'kegiatan', UI.inp('kegiatan', it.kegiatan, { maks: 200, ph: 'Contoh: Pengadaan buku teks pelajaran' })) +
      UI.fld('Rincian Barang/Jasa', 'rincian', UI.inp('rincian', it.rincian, { maks: 300 })) +
      '<div class="baris2">' + UI.fld('Volume', 'volume', UI.inp('volume', it.volume, { rp: 1 })) + UI.fld('Satuan', 'satuan', UI.inp('satuan', it.satuan, { maks: 30, ph: 'Eks, Orang, Paket…' })) + '</div>' +
      '<div class="baris2">' + UI.fld('Harga Satuan (Rp)', 'harga', UI.inp('harga', it.harga, { rp: 1 })) + UI.fld('Jumlah', 'jumlah', UI.inp('jumlah', '', { ro: 1 })) + '</div>' +
      '<div class="baris2"><div class="fld"><span class="lb">Tahap</span><div class="seg" data-seg="tahap"><button type="button" data-v="I" class="' + (it.tahap === 'I' ? 'on' : '') + '">I</button><button type="button" data-v="II" class="' + (it.tahap === 'II' ? 'on' : '') + '">II</button></div></div>' + UI.fld('Bulan Rencana', 'bulan', UI.sel('bulan', BULAN_OPSI, it.bulan)) + '</div>' +
      '<div class="fld" id="blokRusak" style="display:none"><span class="lb">Kategori Kerusakan</span><div class="seg" data-seg="kerusakan"><button type="button" data-v="Ringan" class="' + (it.kerusakan === 'Ringan' ? 'on' : '') + '">Ringan</button><button type="button" data-v="Sedang" class="' + (it.kerusakan === 'Sedang' ? 'on' : '') + '">Sedang</button><button type="button" data-v="Berat" class="' + (it.kerusakan === 'Berat' ? 'on' : '') + '">Berat</button></div></div>' +
      '<div id="liveBox"></div></form>';
    var state = { tahap: it.tahap, kerusakan: it.kerusakan || 'Ringan' };
    var h = UI.panel({ judul: edit ? 'Ubah Kegiatan RKAS' : 'Tambah Kegiatan RKAS', isi: isi, tombol: [{ teks: 'Batal', kelas: 's', aksi: function (hh) { hh.tutup(); } }, { teks: 'Simpan', kelas: 'p', aksi: simpan }] });
    var fm = $('#fRkas', h.el), btnSimpan = $('[data-btn="1"]', h.el);
    UI.bindRp(fm);
    var val = function (n) { return fm.elements[n].value; };
    function hitung() {
      var kode = val('kode'), vol = f.angka(val('volume')) || 0, hrg = f.angka(val('harga')) || 0, jum = Math.round(vol * hrg);
      fm.elements.jumlah.value = jum ? rp(jum) : '';
      $('#blokRusak', fm).style.display = kode === 'K08' ? '' : 'none';
      var k = d.komponen.filter(function (x) { return x.kode === kode; })[0] || {};
      var lama = edit && item.status !== 'Ditolak' ? item.jumlah : 0, lamaKom = edit && item.kode === kode ? lama : 0;
      var baruKom = k.terencana - lamaKom + jum, baruTot = d.total - lama + jum, pagu = d.pagu, blok = false, pesan = '', jenis = 'ok', ik = 'checkc', persen = 0, judul = 'Batas Komponen: ' + kode + ' ' + (k.nama || '').split(' ').slice(0, 2).join(' ');
      var lbBatas = k.maksPct != null ? ' (Maks ' + k.maksPct + '%)' : k.minPct != null ? ' (Min ' + k.minPct + '%)' : ' (tanpa batas khusus)';
      var kiri = 'Rencana: ' + rp(baruKom), kanan = k.maksRp != null ? 'Batas Maks: ' + rp(k.maksRp) : (k.minRp != null ? 'Batas Min: ' + rp(k.minRp) : 'Pagu: ' + rp(pagu));
      if (pagu <= 0) { blok = true; jenis = 'bad'; ik = 'xc'; pesan = 'Pagu BOS belum diatur. Isi di menu Pengaturan Sekolah.'; }
      else if (k.maksRp != null) {
        persen = baruKom / k.maksRp * 100;
        if (baruKom > k.maksRp + .5) { blok = true; jenis = 'bad'; ik = 'xc'; pesan = 'Melebihi batas maksimal ' + k.maksPct + '% sebesar ' + rp(baruKom - k.maksRp); }
        else if (persen >= 90) { jenis = 'warn'; ik = 'alert'; pesan = 'Mendekati batas (' + pct(persen) + '). Sisa ruang ' + rp(k.maksRp - baruKom); }
        else pesan = 'Sisa ruang ' + rp(k.maksRp - baruKom);
      } else if (k.minRp != null) {
        persen = baruKom / k.minRp * 100;
        pesan = baruKom >= k.minRp ? 'Batas minimal ' + k.minPct + '% terpenuhi (' + pct(baruKom / pagu * 100) + ')' : 'Perlu tambahan ' + rp(k.minRp - baruKom) + ' agar memenuhi minimal ' + k.minPct + '%';
        if (baruKom < k.minRp) { jenis = 'warn'; ik = 'info'; }
      } else { persen = pagu > 0 ? baruKom / pagu * 100 : 0; pesan = 'Komponen ini fleksibel (' + pct(pagu > 0 ? baruKom / pagu * 100 : 0) + ' dari pagu)'; }
      if (!blok && baruTot > pagu + .5) { blok = true; jenis = 'bad'; ik = 'xc'; pesan = 'Total RKAS melebihi pagu sebesar ' + rp(baruTot - pagu); persen = Math.max(persen, 101); }
      if (kode === 'K08' && state.kerusakan !== 'Ringan') { blok = true; jenis = 'bad'; ik = 'xc'; pesan = 'Pemeliharaan dengan kerusakan sedang/berat tidak dapat dibiayai Dana BOS.'; }
      var fill = Math.min(100, persen), warna = jenis === 'bad' ? 'var(--bad)' : jenis === 'warn' ? 'var(--warn)' : 'var(--safe)';
      $('#liveBox', fm).innerHTML = '<div class="live ' + jenis + '" style="margin-top:6px"><div class="h"><span>' + esc(judul + lbBatas) + '</span><span class="num" style="color:' + warna + '">' + (k.maksRp != null || k.minRp != null ? pct(persen) : '') + '</span></div><div class="m"><span>' + kiri + '</span><span>' + kanan + '</span></div><div class="bar tebal"><i style="width:' + fill + '%;background:' + warna + '"></i></div><div class="msg ' + jenis + '">' + ikon(ik, 'sm') + '<span>' + esc(pesan) + '</span></div></div>';
      btnSimpan.disabled = blok; state.blok = blok;
    }
    fm.addEventListener('input', hitung); fm.addEventListener('change', hitung);
    $$('.seg', fm).forEach(function (sg) { sg.addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (!b) return; $$('button', sg).forEach(function (x) { x.classList.toggle('on', x === b); }); state[sg.getAttribute('data-seg')] = b.getAttribute('data-v'); hitung(); }); });
    hitung();
    function simpan(hh, b) {
      UI.bersihForm(fm); UI.setBtn(b, true, 'Menyimpan…');
      var p = { kode: val('kode'), kegiatan: val('kegiatan'), rincian: val('rincian'), volume: f.angka(val('volume')), satuan: val('satuan'), harga: f.angka(val('harga')), tahap: state.tahap, bulan: Number(val('bulan')), kerusakan: state.kerusakan };
      if (edit) p.id = item.id;
      T('rkas.simpan', p, { sesudah: SD_ANGGARAN }).then(function (r) {
        hh.tutup(); UI.toast(edit ? 'Kegiatan diperbarui.' : 'Kegiatan ditambahkan sebagai Draft.');
        (r.peringatan || []).forEach(function (m) { UI.toast(m, 'warn', 9000); });
        ctx.muatUlang();
      }).catch(function (er) { UI.setBtn(b, false); btnSimpan.disabled = state.blok; pesanGalat(er, fm); });
    }
  }

  RK.Router.daftar('rkas', {
    judul: 'Penyusunan RKAS', kerangka: 'tabel', muat: function () { return [['rkas.list', {}]]; },
    render: function (ctx) {
      var h = ctx.hst;
      return Q('rkas.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var gambar = function () { ctx.el.innerHTML = rkasHtml(d, h); };
        gambar();
        var cari = RK.debounce(function () { h.hal = 1; gambar(); var i = $('[data-f=cari]', ctx.el); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200);
        ctx.on('input', '[data-f=cari]', function (el) { h.cari = el.value; cari(); });
        ctx.on('change', 'select[data-f]', function (el) { h[el.getAttribute('data-f')] = el.value; h.hal = 1; gambar(); });
        var cari2 = function (id) { return d.items.filter(function (x) { return x.id === id; })[0]; };
        var putuskan = function (ids, kep, catatan, b, hh) {
          UI.setBtn(b, true, 'Memproses…');
          T('rkas.putuskan', { ids: ids, keputusan: kep, catatan: catatan }, { sesudah: SD_ANGGARAN }).then(function (r) { if (hh) hh.tutup(); UI.toast(r.diputuskan + ' kegiatan ' + (kep === 'Disetujui' ? 'disetujui.' : 'ditolak.')); ctx.muatUlang(); })
            .catch(function (er) { UI.setBtn(b, false); if (hh) hh.tutup(); UI.konfirmasi({ judul: er.code === 'BATAS_PERSETUJUAN' ? 'Persetujuan ditahan' : 'Tidak dapat memproses', pesan: esc(er.message), ya: 'Mengerti', batal: 'Tutup' }); });
        };
        ctx.aksi({
          tambah: function () { panelRkas(ctx, d, null); },
          ubah: function (el) { panelRkas(ctx, d, cari2(el.getAttribute('data-id'))); },
          hapus: function (el) { var r = cari2(el.getAttribute('data-id')); UI.konfirmasi({ judul: 'Hapus kegiatan', pesan: 'Hapus <b>' + esc(r.kegiatan) + '</b> (' + rp(r.jumlah) + ')?', ya: 'Hapus', bahaya: true }).then(function (ya) { if (!ya) return; T('rkas.hapus', { id: r.id }, { sesudah: SD_ANGGARAN }).then(function () { UI.toast('Kegiatan dihapus.'); ctx.muatUlang(); }).catch(function (er) { UI.toast(er.message, 'error'); }); }); },
          ajukan: function (el) { var ids = d.items.filter(function (r) { return r.status === 'Draft' || r.status === 'Ditolak'; }).map(function (r) { return r.id; }); UI.konfirmasi({ judul: 'Ajukan RKAS', pesan: ids.length + ' kegiatan akan diajukan ke Kepala Sekolah dan tidak dapat diubah sampai diputuskan.', ya: 'Ajukan' }).then(function (ya) { if (!ya) return; UI.setBtn(el, true, 'Mengajukan…'); T('rkas.ajukan', { ids: ids }, { sesudah: SD_ANGGARAN }).then(function (r) { UI.toast(r.diajukan + ' kegiatan diajukan.'); ctx.muatUlang(); }).catch(function (er) { UI.setBtn(el, false); UI.toast(er.message, 'error'); }); }); },
          setuju: function (el) { putuskan([el.getAttribute('data-id')], 'Disetujui', '', el); },
          setujuSemua: function (el) { putuskan(d.items.filter(function (r) { return r.status === 'Diajukan'; }).map(function (r) { return r.id; }), 'Disetujui', '', el); },
          tolak: function (el) {
            var id = el.getAttribute('data-id'), r = cari2(id);
            UI.modal({ judul: 'Tolak kegiatan', isi: '<p style="margin-bottom:12px"><b>' + esc(r.kegiatan) + '</b> — ' + rp(r.jumlah) + '</p><form id="fTolak">' + UI.fld('Alasan penolakan', 'catatan', '<textarea class="inp" id="f_catatan" name="catatan" maxlength="300" placeholder="Jelaskan agar Admin dapat memperbaiki"></textarea>') + '</form>',
              tombol: [{ teks: 'Batal', kelas: 's', aksi: function (hh) { hh.tutup(); } }, { teks: 'Tolak', kelas: 'd', aksi: function (hh, b) { var c = $('#f_catatan', hh.el).value.trim(); if (!c) { UI.galatForm($('#fTolak', hh.el), { catatan: 'Wajib diisi.' }); return; } putuskan([id], 'Ditolak', c, b, hh); } }] });
          },
          hal: function (el) { h.hal = Number(el.getAttribute('data-h')); gambar(); w.scrollTo(0, 0); },
          excel: function (el) { eksporRkas('excel', d, h, el); },
          pdf: function (el) { eksporRkas('pdf', d, h, el); }
        });
      });
    }
  });
  function eksporRkas(jenis, d, h, el) {
    var rows = filterRkas(d, h);
    RK.ekspor(jenis, 'RKAS ' + d.tahun, ['Kode', 'Kegiatan', 'Rincian', 'Komponen', 'Volume', 'Satuan', 'Harga Satuan', 'Jumlah', 'Tahap', 'Bulan', 'Status'],
      rows.map(function (r) { return [r.kode_keg, r.kegiatan, r.rincian, r.kode, r.volume, r.satuan, r.harga, r.jumlah, r.tahap, f.BLN[r.bulan - 1], r.status]; }), el);
  }
})(window);
