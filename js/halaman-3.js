/* halaman-3.js — Honor, Laporan (tabel, grafik, dokumen resmi), Pengguna & Log, verifikasi publik */
(function (w) {
  'use strict';
  var f = RK.f, esc = f.esc, rp = f.rp, pct = f.pct, UI = RK.UI, $ = RK.$, $$ = RK.$$;
  function pesanGalat(er, root) { if (er.fields && root) UI.galatForm(root, er.fields); UI.toast(er.message, 'error'); }
  var SD_HONOR = [['honor.list', {}], ['kepatuhan.cek', {}], ['auth.boot', {}]];

  /* ======================= HONOR ======================= */
  function honorHtml(d, izin) {
    var o = '';
    var persen = d.batasRp ? Math.min(100, d.totalValid / d.batasRp * 100) : 0, lebih = d.batasRp && d.totalValid > d.batasRp;
    o += '<div class="card card-p"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end"><div><div class="muted small">Total honor valid (penerima layak)</div><div class="num" style="font-size:26px;font-weight:700">' + rp(d.totalValid) + '</div></div><div style="text-align:right"><div class="muted small">Batas maksimal ' + (d.batasPct != null ? d.batasPct + '% pagu' : '') + '</div><div class="num bold">' + (d.batasRp ? rp(d.batasRp) : '-') + '</div></div></div>' +
      '<div class="bar tebal ' + (lebih ? 'melanggar' : persen >= 90 ? 'peringatan' : 'aman') + '" style="margin:14px 0 8px"><i style="width:' + persen + '%"></i></div><div class="small muted">Rencana K10 Honor di RKAS: <b class="num">' + rp(d.rencanaK10) + '</b>' + (d.totalSemua !== d.totalValid ? ' · Total semua penerima termasuk yang tidak layak: <span class="num">' + rp(d.totalSemua) + '</span>' : '') + '</div></div>';
    o += '<div class="card mt"><div class="card-h"><div><h2>Penerima Honor</h2><p>Syarat guru: bukan ASN, tercatat dengan NUPTK, belum menerima tunjangan profesi. Tendik: bukan ASN dan memiliki surat penugasan.</p></div>' + (izin.ubahHonor ? '<button class="btn p sm" data-aksi="tambah">' + ikon('plus', 'sm') + ' Tambah Penerima</button>' : '') + '</div>';
    if (!d.items.length) return o + UI.kosong('Belum ada penerima honor', 'Tambahkan guru atau tenaga kependidikan non-ASN yang akan dibayar dari Dana BOS.', izin.ubahHonor ? '<button class="btn p" data-aksi="tambah">' + ikon('plus') + ' Tambah Penerima</button>' : '') + '</div>';
    o += '<div class="tw only-d"><table class="t"><thead><tr><th>Nama</th><th>Status</th><th>NUPTK</th><th class="c">ASN</th><th class="c">Tunjangan</th><th class="r">Nominal/Bulan</th><th class="c">Bulan</th><th class="r">Total</th><th>Kelayakan</th><th class="r">Aksi</th></tr></thead><tbody>';
    d.items.forEach(function (h) {
      var kel = h.layak ? UI.lcn('Layak') : '<span title="' + esc(h.alasan.join('; ')) + '">' + UI.lcn('Tidak Layak') + '</span><div class="small neg" style="max-width:200px;white-space:normal">' + esc(h.alasan.join('; ')) + '</div>';
      o += '<tr class="' + (h.layak ? '' : 'tdk') + '"><td class="bold">' + esc(h.nama) + '</td><td>' + h.status + '</td><td class="num">' + esc(h.nuptk || '-') + '</td><td class="c">' + h.asn + '</td><td class="c">' + (h.status === 'Guru' ? h.tunjangan : '-') + '</td><td class="r num">' + rp(h.nominal) + '</td><td class="c">' + h.bulan + '</td><td class="r num bold ' + (h.layak ? '' : 'coret') + '">' + rp(h.total) + '</td><td>' + kel + '</td><td class="r" style="white-space:nowrap">' + (izin.ubahHonor ? '<button class="ib" data-aksi="ubah" data-id="' + h.id + '" title="Ubah">' + ikon('edit') + '</button><button class="ib merah" data-aksi="hapus" data-id="' + h.id + '" title="Hapus">' + ikon('trash') + '</button>' : '') + '</td></tr>';
    });
    o += '</tbody></table></div><div class="mlist">';
    d.items.forEach(function (h) {
      o += '<div class="mcard" style="' + (h.layak ? '' : 'background:#fef2f2') + '"><div class="a"><div class="nm"><b>' + esc(h.nama) + '</b><small>' + h.status + ' · ' + (h.nuptk || 'tanpa NUPTK') + '</small></div>' + UI.lcn(h.layak ? 'Layak' : 'Tidak Layak') + '</div>' + (h.layak ? '' : '<div class="small neg">' + esc(h.alasan.join('; ')) + '</div>') + '<div class="b"><div><span>Per bulan</span><b class="num">' + f.jt(h.nominal) + '</b></div><div><span>Bulan</span><b>' + h.bulan + '</b></div><div><span>Total</span><b class="num ' + (h.layak ? '' : 'coret') + '">' + f.jt(h.total) + '</b></div></div>' + (izin.ubahHonor ? '<div style="text-align:right;margin-top:6px"><button class="ib" data-aksi="ubah" data-id="' + h.id + '">' + ikon('edit') + '</button><button class="ib merah" data-aksi="hapus" data-id="' + h.id + '">' + ikon('trash') + '</button></div>' : '') + '</div>';
    });
    return o + '</div></div>';
  }
  function formHonor(ctx, d, h) {
    var edit = !!h, s = { status: h ? h.status : 'Guru', asn: h ? h.asn : 'Tidak', tunjangan: h ? h.tunjangan : 'Tidak', surat_tugas: h ? h.surat_tugas : 'Ya' };
    var tog = function (k, lbl) { return '<div class="fld"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><span class="lb">' + lbl + '</span><button type="button" class="tog ' + (s[k] === 'Ya' ? 'on' : '') + '" data-tog="' + k + '" role="switch" aria-checked="' + (s[k] === 'Ya') + '" aria-label="' + lbl + '"></button></div></div>'; };
    var isi = '<form id="fHon" autocomplete="off">' + UI.fld('Nama', 'nama', UI.inp('nama', h ? h.nama : '', { maks: 100 })) +
      '<div class="fld"><span class="lb">Status</span><div class="seg" id="segSt"><button type="button" data-v="Guru" class="' + (s.status === 'Guru' ? 'on' : '') + '">Guru</button><button type="button" data-v="Tendik" class="' + (s.status === 'Tendik' ? 'on' : '') + '">Tenaga Kependidikan</button></div></div>' +
      '<div id="blokGuru">' + UI.fld('NUPTK', 'nuptk', UI.inp('nuptk', h ? h.nuptk : '', { maks: 30 }), 'Nomor Unik Pendidik dan Tenaga Kependidikan.') + tog('tunjangan', 'Sudah menerima tunjangan profesi guru') + '</div>' +
      '<div id="blokTendik">' + tog('surat_tugas', 'Memiliki surat penugasan / SK') + '</div>' + tog('asn', 'Berstatus ASN') +
      '<div class="baris2">' + UI.fld('Nominal per Bulan (Rp)', 'nominal', UI.inp('nominal', h ? h.nominal : '', { rp: 1 })) + UI.fld('Jumlah Bulan', 'bulan', UI.inp('bulan', h ? h.bulan : 12, { num: 1 })) + '</div><div id="kelayakan"></div></form>';
    var hd = UI.modal({ judul: edit ? 'Ubah Penerima Honor' : 'Tambah Penerima Honor', isi: isi, tombol: [{ teks: 'Batal', kelas: 's', aksi: function (x) { x.tutup(); } }, { teks: 'Simpan', kelas: 'p', aksi: simpan }] });
    var fm = $('#fHon', hd.el); UI.bindRp(fm);
    function pratinjau() {
      $('#blokGuru', fm).style.display = s.status === 'Guru' ? '' : 'none'; $('#blokTendik', fm).style.display = s.status === 'Tendik' ? '' : 'none';
      var al = []; if (s.asn === 'Ya') al.push('Berstatus ASN');
      if (s.status === 'Guru') { if (!fm.elements.nuptk.value.trim()) al.push('Belum memiliki NUPTK'); if (s.tunjangan === 'Ya') al.push('Sudah menerima tunjangan profesi guru'); } else if (s.surat_tugas !== 'Ya') al.push('Belum ada surat penugasan/SK');
      $('#kelayakan', fm).innerHTML = al.length ? '<div class="banner bad" style="padding:8px 12px;font-size:13px">' + ikon('xc', 'sm') + '<span>Belum layak dibayar dari Dana BOS: ' + esc(al.join('; ')) + '.</span></div>' : '<div class="banner ok" style="padding:8px 12px;font-size:13px">' + ikon('checkc', 'sm') + '<span>Memenuhi syarat penerima honor.</span></div>';
    }
    fm.addEventListener('input', pratinjau);
    $('#segSt', fm).addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (!b) return; s.status = b.getAttribute('data-v'); $$('#segSt button', fm).forEach(function (x) { x.classList.toggle('on', x === b); }); pratinjau(); });
    fm.addEventListener('click', function (e) { var t = e.target.closest('[data-tog]'); if (!t) return; var k = t.getAttribute('data-tog'); s[k] = s[k] === 'Ya' ? 'Tidak' : 'Ya'; t.classList.toggle('on', s[k] === 'Ya'); t.setAttribute('aria-checked', s[k] === 'Ya'); pratinjau(); });
    pratinjau();
    function simpan(x, b) {
      UI.bersihForm(fm); UI.setBtn(b, true, 'Menyimpan…');
      var p = { nama: fm.elements.nama.value, status: s.status, nuptk: fm.elements.nuptk.value, asn: s.asn, tunjangan: s.tunjangan, surat_tugas: s.surat_tugas, nominal: f.angka(fm.elements.nominal.value), bulan: f.angka(fm.elements.bulan.value) };
      if (edit) p.id = h.id;
      T('honor.simpan', p, { sesudah: SD_HONOR }).then(function (r) { x.tutup(); UI.toast(r.layak ? 'Penerima honor disimpan.' : 'Disimpan, tetapi penerima ini belum layak dibayar dari Dana BOS.', r.layak ? 'ok' : 'warn'); ctx.muatUlang(); }).catch(function (er) { UI.setBtn(b, false); pesanGalat(er, fm); });
    }
  }
  RK.Router.daftar('honor', {
    judul: 'Honor', kerangka: 'tabel', muat: function () { return [['honor.list', {}]]; },
    render: function (ctx) {
      return Q('honor.list', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = honorHtml(d, RK.Sesi.izin);
        var cr = function (id) { return d.items.filter(function (x) { return x.id === id; })[0]; };
        ctx.aksi({
          tambah: function () { formHonor(ctx, d, null); }, ubah: function (el) { formHonor(ctx, d, cr(el.getAttribute('data-id'))); },
          hapus: function (el) { var h = cr(el.getAttribute('data-id')); UI.konfirmasi({ judul: 'Hapus penerima honor', pesan: 'Hapus <b>' + esc(h.nama) + '</b>?', ya: 'Hapus', bahaya: true }).then(function (ya) { if (!ya) return; T('honor.hapus', { id: h.id }, { sesudah: SD_HONOR }).then(function () { UI.toast('Penerima dihapus.'); ctx.muatUlang(); }).catch(function (er) { UI.toast(er.message, 'error'); }); }); }
        });
      });
    }
  });

  /* ======================= LAPORAN ======================= */
  var DATASET = {
    rkas: { nama: 'RKAS', aksi: 'rkas.list', semua: true, kolom: ['Kode', 'Kegiatan', 'Komponen', 'Volume', 'Harga Satuan', 'Jumlah', 'Tahap', 'Bulan', 'Status'],
      baris: function (d) { return d.items.map(function (r) { return [r.kode_keg, r.kegiatan, r.kode, r.volume + ' ' + r.satuan, r.harga, r.jumlah, r.tahap, f.BLN[r.bulan - 1], r.status]; }); } },
    rekap: { nama: 'Rekap per Komponen', aksi: 'dash.data', semua: true, kolom: ['Kode', 'Komponen', 'Batas Min (%)', 'Batas Maks (%)', 'Terencana', '% Pagu', 'Realisasi', '% Realisasi', 'Status'],
      baris: function (d) { return d.komponen.map(function (r) { return [r.kode, r.nama, r.minPct == null ? '-' : r.minPct, r.maksPct == null ? '-' : r.maksPct, r.terencana, Math.round(r.terencanaPct * 10) / 10, r.realisasi, Math.round(r.realisasiPct * 10) / 10, r.status]; }); } },
    realisasi: { nama: 'Realisasi', aksi: 'realisasi.list', kolom: ['Tanggal', 'Kegiatan', 'Uraian', 'No. Bukti', 'Penerima', 'Jumlah'],
      baris: function (d) { return d.items.map(function (z) { return [z.tanggal, z.kode_keg, z.uraian, z.no_bukti, z.penerima, z.jumlah]; }); } },
    honor: { nama: 'Honor', aksi: 'honor.list', kolom: ['Nama', 'Status', 'NUPTK', 'Nominal/Bulan', 'Bulan', 'Total', 'Kelayakan'],
      baris: function (d) { return d.items.map(function (h) { return [h.nama, h.status, h.nuptk, h.nominal, h.bulan, h.total, h.layak ? 'Layak' : 'Tidak layak']; }); } }
  };
  function tabelData(ctx, host, izinPenuh) {
    var h = ctx.hst; if (!h.ds || (!izinPenuh && !DATASET[h.ds].semua)) h.ds = 'rkas';
    var ds = DATASET[h.ds], opsi = Object.keys(DATASET).filter(function (k) { return izinPenuh || DATASET[k].semua; }).map(function (k) { return { v: k, t: DATASET[k].nama }; });
    return Q(ds.aksi, {}).then(function (d) {
      if (ctx.basi()) return;
      var kol = ds.kolom, rows = ds.baris(d), c = (h.cari || '').toLowerCase();
      var tampil = rows.filter(function (r) { return !c || r.join(' ').toLowerCase().indexOf(c) >= 0; });
      var o = '<div class="card"><div class="toolbar">' + UI.sel('ds', opsi, h.ds).replace('name="ds"', 'data-f="ds"') + '<div class="cari">' + ikon('search') + '<input class="inp" data-f="cari" placeholder="Cari pada tabel…" value="' + esc(h.cari || '') + '"></div><div class="kanan"><button class="btn s sm" data-aksi="excel">' + ikon('sheet', 'sm') + ' Unduh Excel</button><button class="btn s sm" data-aksi="pdf">' + ikon('pdf', 'sm') + ' Unduh PDF</button></div></div><div style="padding:0 16px 10px" class="small muted">' + tampil.length + ' baris' + (tampil.length !== rows.length ? ' (dari ' + rows.length + ')' : '') + ' · ekspor mengikuti pencarian yang aktif</div>';
      if (!tampil.length) o += UI.kosong('Tidak ada data', 'Belum ada data atau pencarian tidak cocok.');
      else {
        o += '<div class="tw"><table class="t"><thead><tr>' + kol.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>';
        tampil.slice(0, 300).forEach(function (r) { o += '<tr>' + r.map(function (v, i) { var num = typeof v === 'number' && /Jumlah|Harga|Nominal|Total|Terencana|Realisasi/.test(kol[i]) && !/%/.test(kol[i]); return '<td class="' + (typeof v === 'number' ? 'r num' : '') + '">' + (num ? rp(v) : esc(v)) + '</td>'; }).join('') + '</tr>'; });
        o += '</tbody></table></div>' + (tampil.length > 300 ? '<div class="pager small muted">Menampilkan 300 baris pertama. Unduh untuk data lengkap.</div>' : '');
      }
      host.innerHTML = o + '</div>';
      var cari = RK.debounce(function () { tabelData(ctx, host, izinPenuh).then(function () { var i = $('[data-f=cari]', host); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); }, 250);
      host.oninput = function (e) { if (e.target.matches('[data-f=cari]')) { h.cari = e.target.value; cari(); } };
      host.onchange = function (e) { if (e.target.matches('select[data-f=ds]')) { h.ds = e.target.value; h.cari = ''; tabelData(ctx, host, izinPenuh); } };
      host.onclick = function (e) { var b = e.target.closest('[data-aksi]'); if (!b) return; var jenis = b.getAttribute('data-aksi'); RK.ekspor(jenis, ds.nama + ' ' + (d.tahun || ''), kol, tampil, b); };
    });
  }
  function grafikHtml(d) {
    var skala = UI.skala(d.komponen), o = '<div class="grid g2"><div class="card card-p"><h2 style="font-size:17px;margin-bottom:14px">Persentase per Komponen vs Batas</h2>';
    d.komponen.forEach(function (r) { var lbl = r.minPct != null ? '(Min ' + r.minPct + '%)' : r.maksPct != null ? '(Maks ' + r.maksPct + '%)' : ''; o += '<div class="rowbar"><div class="h"><span>' + r.kode + ' ' + esc(r.nama.split(' ').slice(0, 3).join(' ')) + '</span><b class="num">' + pct(r.terencanaPct) + ' ' + lbl + '</b></div>' + UI.bar(r, skala, true) + '</div>'; });
    o += '</div><div class="card card-p"><h2 style="font-size:17px;margin-bottom:10px">Tren Realisasi Bulanan</h2>' + UI.garis(d.tren) + '</div></div>';
    var maks = 0; d.komponen.forEach(function (r) { maks = Math.max(maks, r.terencana, r.realisasi); });
    o += '<div class="card card-p mt"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:14px"><h2 style="font-size:17px">Rencana vs Realisasi per Komponen</h2><div class="legenda"><span><i style="background:#9ca3af"></i>Rencana</span><span><i style="background:var(--safe)"></i>Realisasi</span></div></div>';
    d.komponen.forEach(function (r) { o += '<div class="rowbar"><div class="h"><span>' + r.kode + ' ' + esc(r.nama.split(' ').slice(0, 3).join(' ')) + '</span><span class="small muted num">' + f.jt(r.terencana) + ' / ' + f.jt(r.realisasi) + '</span></div><div class="bar" style="margin-bottom:4px;background:#f1f3f1"><i style="width:' + (maks ? r.terencana / maks * 100 : 0) + '%;background:#9ca3af"></i></div><div class="bar" style="background:#f1f3f1"><i style="width:' + (maks ? r.realisasi / maks * 100 : 0) + '%"></i></div></div>'; });
    return o + '</div>';
  }
  function dokumenHtml(d) {
    var o = '<div class="grid g2">';
    d.jenis.forEach(function (j) {
      var t = d.templates.filter(function (x) { return x.id === j.id; })[0], terakhir = d.items.filter(function (x) { return x.jenis === j.id && x.status === 'TERBIT'; })[0];
      o += '<div class="card card-p"><div style="display:flex;gap:12px"><span class="chip" style="width:44px;height:44px;border-radius:10px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;flex:none">' + ikon('pdf') + '</span><div style="flex:1;min-width:0"><h3 style="font-size:16px">' + esc(j.nama) + '</h3><div class="small muted">' + (terakhir ? 'Terakhir terbit ' + f.tglJam(terakhir.dibuat) : 'Belum pernah diterbitkan') + '</div></div></div><div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn p sm" data-aksi="terbit" data-j="' + j.id + '">' + ikon('file', 'sm') + ' Terbitkan PDF</button>' + (d.izin.ubahPengaturan ? '<button class="btn s sm" data-aksi="templat" data-j="' + j.id + '">' + ikon('edit', 'sm') + ' Template</button>' : '') + (t && t.fileId ? '<a class="btn g sm" target="_blank" rel="noopener" href="https://docs.google.com/document/d/' + esc(t.fileId) + '/edit">' + ikon('external', 'sm') + ' Buka template</a>' : '') + '</div></div>';
    });
    o += '</div><div class="card mt"><div class="card-h"><div><h2>Riwayat Dokumen Terbit</h2><p>Nomor, kode verifikasi, dan hash dibuat oleh server. Dokumen berstatus TERBIT bersifat beku.</p></div></div>';
    if (!d.items.length) return o + UI.kosong('Belum ada dokumen', 'Terbitkan RKAS atau laporan realisasi dalam satu klik.') + '</div>';
    o += '<div class="tw"><table class="t"><thead><tr><th>Nomor</th><th>Jenis</th><th>Tanggal</th><th>Kode Verifikasi</th><th>Status</th><th class="r">Aksi</th></tr></thead><tbody>';
    d.items.forEach(function (x) { o += '<tr><td class="num bold">' + esc(x.nomor) + '</td><td>' + esc(x.jenisNama) + '</td><td>' + f.tglJam(x.dibuat) + '</td><td class="num small">' + esc(x.kodeVerifikasi) + '</td><td>' + UI.lcn(x.status === 'TERBIT' ? 'Disetujui' : 'Draft').replace('Disetujui', 'Terbit').replace('Draft', x.status) + '</td><td class="r" style="white-space:nowrap">' + (x.status === 'TERBIT' ? '<button class="btn g sm" data-aksi="unduh" data-id="' + x.id + '">' + ikon('download', 'sm') + ' Unduh</button><a class="ib" title="Verifikasi" target="_blank" rel="noopener" href="#/verifikasi/' + esc(x.kodeVerifikasi) + '">' + ikon('qr') + '</a>' : '') + '</td></tr>'; });
    return o + '</tbody></table></div></div>';
  }
  RK.Router.daftar('laporan', {
    judul: 'Laporan', kerangka: 'tabel', muat: function () { return [['dash.data', {}]]; },
    render: function (ctx) {
      var h = ctx.hst; if (!h.tab) h.tab = 'tabel';
      var penuh = RK.Sesi.izin.terbitDokumen, tabs = [['tabel', 'Tabel Data'], ['grafik', 'Grafik']].concat(penuh ? [['dok', 'Dokumen Resmi']] : []);
      if (!penuh && h.tab === 'dok') h.tab = 'tabel';
      ctx.el.innerHTML = '<div class="tabs">' + tabs.map(function (t) { return '<button data-aksi="tab" data-t="' + t[0] + '" class="' + (h.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="isiLap"></div>';
      var host = $('#isiLap', ctx.el);
      ctx.aksi({ tab: function (el) { h.tab = el.getAttribute('data-t'); ctx.muatUlang(); } });
      if (h.tab === 'tabel') return tabelData(ctx, host, RK.Sesi.izin.ubahRealisasi || RK.Sesi.izin.setujuiRkas);
      if (h.tab === 'grafik') return Q('dash.data', {}).then(function (d) { if (!ctx.basi()) host.innerHTML = grafikHtml(d); });
      return Q('dok.list', {}).then(function (d) {
        if (ctx.basi()) return; host.innerHTML = dokumenHtml(d);
        host.addEventListener('click', function (e) {
          var b = e.target.closest('[data-aksi]'); if (!b) return; var a = b.getAttribute('data-aksi');
          if (a === 'terbit') {
            UI.konfirmasi({ judul: 'Terbitkan dokumen', pesan: 'Dokumen akan dibuat dari data terbaru, diberi nomor dan kode verifikasi, lalu dibekukan. Proses dapat memakan beberapa detik.', ya: 'Terbitkan' }).then(function (ya) {
              if (!ya) return; UI.setBtn(b, true, 'Menerbitkan…');
              T('dok.terbit', { jenis: b.getAttribute('data-j') }, { batasMs: 120000 }).then(function (r) { UI.unduhBase64(r.nama, r.mime, r.base64); UI.toast('Dokumen terbit: ' + r.nomor); Data.hapusSemua(); ctx.muatUlang(); }).catch(function (er) { UI.setBtn(b, false); UI.toast(er.message, 'error', 9000); });
            });
          } else if (a === 'unduh') {
            UI.setBtn(b, true, 'Mengunduh…'); T('dok.unduh', { id: b.getAttribute('data-id') }, { batasMs: 90000 }).then(function (r) { UI.unduhBase64(r.nama, r.mime, r.base64); }).catch(function (er) { UI.toast(er.message, 'error'); }).then(function () { UI.setBtn(b, false); });
          } else if (a === 'templat') {
            var j = b.getAttribute('data-j');
            UI.modal({ judul: 'Template dokumen', isi: '<p class="muted small" style="margin-bottom:12px">Rancang template sendiri di Google Docs. Gunakan penanda seperti <code>{{SEKOLAH}}</code>, <code>{{NOMOR}}</code>, <code>{{PAGU|rupiah}}</code>, dan baris tabel berulang <code>{{r.kegiatan}}</code>. Master tidak pernah diubah (selalu disalin).</p><form id="fTpl">' + UI.fld('Tautan atau ID Google Docs', 'fileId', UI.inp('fileId', '', { ph: 'https://docs.google.com/document/d/…' })) + '</form>', tombol: [{ teks: 'Batal', kelas: 's', aksi: function (x) { x.tutup(); } }, { teks: 'Pasang template', kelas: 'p', aksi: function (x, bb) { var fm = $('#fTpl', x.el); UI.setBtn(bb, true, 'Memindai…'); T('dok.templateSimpan', { id: j, fileId: fm.elements.fileId.value }).then(function () { x.tutup(); Data.hapusSemua(); UI.toast('Template terpasang.'); ctx.muatUlang(); }).catch(function (er) { UI.setBtn(bb, false); pesanGalat(er, fm); }); } }] });
          }
        });
      });
    }
  });

  /* ======================= PENGGUNA & LOG ======================= */
  function formPengguna(ctx, d, u) {
    var edit = !!u, aktif = u ? u.aktif === 'Ya' : true;
    var isi = '<form id="fUsr" autocomplete="off">' + UI.fld('Email Google', 'email', UI.inp('email', u ? u.id : '', { tipe: 'email', ro: edit, ph: 'nama@gmail.com' }), 'Harus sama dengan akun Google yang dipakai untuk masuk.') + UI.fld('Nama', 'nama', UI.inp('nama', u ? u.nama : '', { maks: 100 })) +
      UI.fld('Peran', 'peran', UI.sel('peran', d.peranOpsi.map(function (p) { return { v: p.id, t: p.nama }; }), u ? u.peran : 'anggota')) +
      '<div class="fld"><div style="display:flex;justify-content:space-between;align-items:center"><span class="lb">Akun aktif</span><button type="button" class="tog ' + (aktif ? 'on' : '') + '" id="tgAktif" role="switch" aria-checked="' + aktif + '" aria-label="Akun aktif"></button></div></div></form>';
    var h = UI.modal({ judul: edit ? 'Ubah Pengguna' : 'Tambah Pengguna', isi: isi, tombol: [{ teks: 'Batal', kelas: 's', aksi: function (x) { x.tutup(); } }, { teks: 'Simpan', kelas: 'p', aksi: function (x, b) {
      var fm = $('#fUsr', x.el); UI.bersihForm(fm); UI.setBtn(b, true, 'Menyimpan…');
      T('pengguna.simpan', { id: fm.elements.email.value, email: fm.elements.email.value, nama: fm.elements.nama.value, peran: fm.elements.peran.value, aktif: aktif ? 'Ya' : 'Tidak' }, { sesudah: [['pengguna.list', {}], ['log.list', {}]] })
        .then(function () { x.tutup(); UI.toast('Pengguna disimpan.'); ctx.muatUlang(); }).catch(function (er) { UI.setBtn(b, false); pesanGalat(er, fm); });
    } }] });
    $('#tgAktif', h.el).onclick = function () { aktif = !aktif; this.classList.toggle('on', aktif); this.setAttribute('aria-checked', aktif); };
  }
  RK.Router.daftar('pengguna', {
    judul: 'Pengguna & Log', kerangka: 'tabel', muat: function () { return [['pengguna.list', {}]]; },
    render: function (ctx) {
      var h = ctx.hst; if (!h.tab) h.tab = 'usr';
      return Q('pengguna.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var adm = d.izin.kelolaPengguna, o = '<div class="tabs"><button data-aksi="tab" data-t="usr" class="' + (h.tab === 'usr' ? 'on' : '') + '">Pengguna</button><button data-aksi="tab" data-t="log" class="' + (h.tab === 'log' ? 'on' : '') + '">Log Aktivitas</button></div><div id="isiPL"></div>';
        ctx.el.innerHTML = o; var host = $('#isiPL', ctx.el);
        var cr = function (id) { return d.items.filter(function (x) { return x.id === id; })[0]; };
        ctx.aksi({
          tab: function (el) { h.tab = el.getAttribute('data-t'); ctx.muatUlang(); },
          tambah: function () { formPengguna(ctx, d, null); }, ubah: function (el) { formPengguna(ctx, d, cr(el.getAttribute('data-id'))); },
          hapus: function (el) { var u = cr(el.getAttribute('data-id')); UI.konfirmasi({ judul: 'Hapus pengguna', pesan: 'Hapus akses <b>' + esc(u.id) + '</b>?', ya: 'Hapus', bahaya: true }).then(function (ya) { if (!ya) return; T('pengguna.hapus', { id: u.id }, { sesudah: [['pengguna.list', {}]] }).then(function () { UI.toast('Pengguna dihapus.'); ctx.muatUlang(); }).catch(function (er) { UI.toast(er.message, 'error'); }); }); }
        });
        if (h.tab === 'usr') {
          var t = '<div class="card"><div class="card-h"><div><h2>Pengguna Aplikasi</h2><p>Hanya email terdaftar dan aktif yang dapat masuk dengan Google.</p></div>' + (adm ? '<button class="btn p sm" data-aksi="tambah">' + ikon('plus', 'sm') + ' Tambah Pengguna</button>' : '') + '</div>';
          if (!adm) t += '<div style="padding:0 20px 14px"><div class="banner info">' + ikon('lock', 'sm') + '<span>Hanya Admin yang dapat mengelola pengguna. Anda dapat melihat daftar dan log.</span></div></div>';
          t += '<div class="tw"><table class="t"><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th>' + (adm ? '<th class="r">Aksi</th>' : '') + '</tr></thead><tbody>';
          d.items.forEach(function (u) { t += '<tr><td class="bold">' + esc(u.nama) + '</td><td>' + esc(u.id) + '</td><td><span class="lcn ' + u.peran + '">' + esc(u.peranNama) + '</span></td><td>' + (u.aktif === 'Ya' ? UI.lcn('Aman').replace('Aman', 'Aktif') : '<span class="lcn draft">Nonaktif</span>') + '</td>' + (adm ? '<td class="r" style="white-space:nowrap"><button class="ib" data-aksi="ubah" data-id="' + esc(u.id) + '" title="Ubah">' + ikon('edit') + '</button><button class="ib merah" data-aksi="hapus" data-id="' + esc(u.id) + '" title="Hapus">' + ikon('trash') + '</button></td>' : '') + '</tr>'; });
          host.innerHTML = t + '</tbody></table></div></div>';
        } else {
          return Q('log.list', {}).then(function (lg) {
            if (ctx.basi()) return;
            var c = (h.cariLog || '').toLowerCase(), items = lg.items.filter(function (x) { return !c || (x.aksi + ' ' + x.email + ' ' + x.tabel + ' ' + x.ref).toLowerCase().indexOf(c) >= 0; });
            var t = '<div class="card"><div class="toolbar"><div class="cari">' + ikon('search') + '<input class="inp" data-f="cariLog" placeholder="Cari aksi, pengguna, atau tabel…" value="' + esc(h.cariLog || '') + '"></div><span class="small muted">' + items.length + ' dari ' + lg.total + ' catatan (300 terbaru)</span></div>';
            if (!items.length) t += UI.kosong('Belum ada aktivitas', 'Perubahan data akan tercatat di sini.');
            else {
              t += '<div class="tw"><table class="t"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Data</th><th>Perubahan</th></tr></thead><tbody>';
              items.forEach(function (x) { var resmi = /BATAS RESMI/.test(x.aksi); t += '<tr' + (resmi ? ' style="box-shadow:inset 3px 0 0 var(--gold-dark)"' : '') + '><td style="white-space:nowrap">' + f.tglJam(x.waktu) + '</td><td>' + esc(x.email) + '</td><td class="bold">' + esc(x.aksi) + '</td><td class="small muted">' + esc(x.tabel) + (x.ref ? ' · ' + esc(String(x.ref).slice(0, 30)) : '') + '</td><td class="small" style="max-width:320px;word-break:break-word">' + (x.lama ? '<span class="muted">' + esc(x.lama) + '</span> → ' : '') + esc(x.baru) + '</td></tr>'; });
              t += '</tbody></table></div>';
            }
            host.innerHTML = t + '</div>';
            var cari = RK.debounce(function () { ctx.muatUlang(); }, 300);
            host.oninput = function (e) { if (e.target.matches('[data-f=cariLog]')) { h.cariLog = e.target.value; cari(); } };
          });
        }
      });
    }
  });

  /* ======================= VERIFIKASI PUBLIK ======================= */
  RK.verifikasi = function (kode, el) {
    el.innerHTML = '<div class="card login-card"><div class="logo">' + ikon('shield') + '</div><h1>Verifikasi Dokumen</h1><p class="sub">Memeriksa kode…</p></div>';
    RK.API.panggil('dok.verifikasi', { kode: kode }).then(function (r) {
      el.innerHTML = '<div class="card login-card"><div class="logo" style="background:' + (r.valid ? 'var(--accent)' : 'var(--bad)') + '">' + ikon(r.valid ? 'checkc' : 'xc') + '</div><h1>' + (r.valid ? 'Dokumen Asli' : 'Tidak Ditemukan') + '</h1>' +
        (r.valid ? '<p class="sub">Dokumen ini diterbitkan oleh aplikasi RKAS BOS SMA.</p><div style="text-align:left;font-size:14px"><div class="muted small">Sekolah</div><b>' + esc(r.sekolah) + '</b><div class="muted small" style="margin-top:8px">Jenis</div><b>' + esc(r.jenis) + '</b><div class="muted small" style="margin-top:8px">Nomor</div><b>' + esc(r.nomor) + '</b><div class="muted small" style="margin-top:8px">Diterbitkan</div><b>' + f.tglJam(r.tanggal) + '</b><div class="muted small" style="margin-top:8px">Hash SHA-256 berkas</div><code style="word-break:break-all;font-size:11px">' + esc(r.hash) + '</code></div>' : '<p class="sub">Kode verifikasi tidak cocok dengan dokumen terbit mana pun. Periksa kembali kodenya.</p>') + '<a class="btn s blok mt2" href="#/">Ke aplikasi</a></div>';
    }).catch(function (er) { el.innerHTML = '<div class="card login-card"><div class="logo" style="background:var(--bad)">' + ikon('xc') + '</div><h1>Gagal memeriksa</h1><p class="sub">' + esc(er.message) + '</p></div>'; });
  };
})(window);
