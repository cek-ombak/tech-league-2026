/**
 * app.js: tampilan Cek Ombak. JavaScript biasa, tanpa framework dan tanpa proses build.
 *
 * Aturan main:
 * - Layar tidak menghitung uang atau stok. Semua angka datang dari server (math_engine.py).
 * - Teks pengguna selalu dipasang sebagai teks biasa lewat h(), tidak pernah lewat innerHTML. Jadi tulisan seperti
 *   <script> cuma tampil sebagai tulisan dan tidak pernah dijalankan (aman dari XSS).
 * - Alurnya satu arah: aksi mengubah S (keadaan layar), lalu gambar() menyesuaikan halaman dengan isi S.
 */
'use strict';

/* ================================================================== */
/* 1. Alat kecil                                                       */
/* ================================================================== */

const $ = (id) => document.getElementById(id);
const cx = (...kelas) => kelas.filter(Boolean).join(' ');
const ACARA = ['onclick', 'oninput', 'onchange', 'onsubmit', 'onkeydown', 'onblur'];

/** Buat elemen. Contoh: h('p', { class: 'merah' }, 'Halo'). Anak berupa teks selalu menjadi teks biasa. */
function h(tag, sifat, ...anak) {
  const svg = tag === 'svg' || tag === 'use' || tag === 'path' || tag === 'rect' || tag === 'g';
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [nama, isi] of Object.entries(sifat ?? {})) {
    if (isi === null || isi === undefined || isi === false || nama === 'value') continue;
    if (nama.startsWith('on')) el[nama] = isi;
    else el.setAttribute(nama, isi === true ? '' : isi);
  }
  for (const a of anak.flat(Infinity)) if (a !== null && a !== undefined && a !== false && a !== '') el.append(a);
  if (sifat && 'value' in sifat) el.value = sifat.value;
  return el;
}

/** Samakan elemen lama dengan yang baru tanpa membuangnya, supaya kursor dan posisi gulir tidak hilang saat mengetik. */
function tempel(lama, baru) {
  if (lama.nodeType === Node.TEXT_NODE) { if (lama.data !== baru.data) lama.data = baru.data; return; }
  for (const { name, value } of baru.attributes) if (lama.getAttribute(name) !== value) lama.setAttribute(name, value);
  for (const { name } of [...lama.attributes]) if (!baru.hasAttribute(name)) lama.removeAttribute(name);
  for (const nama of ACARA) if (lama[nama] !== baru[nama]) lama[nama] = baru[nama];
  tempelAnak(lama, [...baru.childNodes]);
  if ('value' in baru && baru.tagName !== 'BUTTON' && baru.tagName !== 'LI' && lama !== document.activeElement && lama.value !== baru.value) lama.value = baru.value;
}

const kunci = (el) => el.dataset?.kunci;
const sejenis = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && kunci(a) === kunci(b);

function tempelAnak(induk, daftar) {
  let kini = induk.firstChild;
  for (const baru of daftar) {
    let lama = kini;
    if (kunci(baru)) while (lama && !sejenis(lama, baru)) lama = lama.nextSibling;
    if (lama && sejenis(lama, baru)) {
      // Elemen di depannya yang digeser, bukan elemen ini, supaya kolom yang sedang diketik tidak kehilangan kursor
      const sesudah = lama.nextSibling;
      while (kini !== lama) { const berikut = kini.nextSibling; induk.insertBefore(kini, sesudah); kini = berikut; }
      kini = lama.nextSibling;
      tempel(lama, baru);
    } else induk.insertBefore(baru, kini);
  }
  while (kini) { const berikut = kini.nextSibling; kini.remove(); kini = berikut; }
}

/* --- Menulis dan membaca angka --- */

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** 1234567 menjadi "1.234.567", 2.5 menjadi "2,5". */
function angka(n, desimal = 2) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '-';
  const [utuh, pecahan] = String(Math.round(Math.abs(n) * 10 ** desimal) / 10 ** desimal).split('.');
  return (n < 0 ? '−' : '') + utuh.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (pecahan ? `,${pecahan}` : '');
}
const uangTeks = (n) => angka(n, 0);
const rupiah = (n) => `Rp${uangTeks(n)}`;

/** Isian jumlah: "2,5" menjadi 2.5, "1.500" menjadi 1500, kosong menjadi null. */
function bacaAngka(teks) {
  let t = String(teks).replace(/\s/g, '');
  t = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Math.min(Number(t), 1e12) : null;
}

/** Isian uang: "50.000", "50rb", atau "Rp 50.000" menjadi 50000. */
function bacaUang(teks) {
  const m = /^\s*(?:rp\.?\s*)?([\d.,]+)\s*(rb|ribu|k|jt|juta)?/i.exec(teks);
  if (!m) return null;
  if (m[2]) return Math.min(Math.round((bacaAngka(m[1]) ?? 0) * (/^j/i.test(m[2]) ? 1e6 : 1e3)), 1e12) || null;
  const digit = m[1].replace(/\D/g, '');
  return digit ? Math.min(Number(digit), 1e12) : null;
}

const kapital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const gabung = (d) => (d.length < 3 ? d.join(' dan ') : `${d.slice(0, -1).join(', ')}, dan ${d.at(-1)}`);
const nomorHari = (iso) => Number(iso.slice(8));
const isoDari = (hari) => `${document.body.dataset.bulan}-${String(hari).padStart(2, '0')}`;
const tanggalPendek = (iso) => `${nomorHari(iso)} ${BULAN[Number(iso.slice(5, 7)) - 1].slice(0, 3)}`;
function tanggalLengkap(iso) {
  const [t, b, d] = iso.split('-').map(Number);
  return `${HARI[new Date(t, b - 1, d).getDay()]}, ${d} ${BULAN[b - 1]} ${t}`;
}
function jam(waktu) {
  const d = new Date(waktu);
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
}

/* ================================================================== */
/* 2. Bicara dengan server                                             */
/* ================================================================== */

async function api(jalur, isi, metode = isi === undefined ? 'GET' : 'POST') {
  const opsi = { method: metode };
  if (isi instanceof FormData) opsi.body = isi;
  else if (isi !== undefined) Object.assign(opsi, { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
  let jawaban;
  try { jawaban = await fetch(jalur, opsi); } catch { throw new Error('Server tidak bisa dihubungi. Pastikan aplikasinya masih jalan.'); }
  const data = await jawaban.json().catch(() => ({}));
  if (!jawaban.ok) throw new Error(data.detail ?? 'Ada yang salah. Coba lagi sebentar.');
  return data;
}

/* ================================================================== */
/* 3. Keadaan layar                                                    */
/* ================================================================== */

const S = {
  tab: 'catat', draf: null, lembar: null, kabar: null, sibuk: false,
  status: null, stok: null, laporan: null, riwayat: [], menunggu: [], // dari server
  teks: '', tanggal: '', uang: '', pesan: {}, tanyaUang: null,        // isian yang belum dikirim
  buka: {},                                                           // bagian yang sedang dibentangkan
  ubah: false, yakin: false, lengket: {}, ditahan: [], tukar: null,   // khusus layar draf
};

const hariIni = () => S.status.period.today;

async function muatData() {
  const [status, stok, laporan, riwayat, menunggu] = await Promise.all(
    ['/api/status', '/api/products', `/api/reports/${document.body.dataset.bulan}`, '/api/audit-logs', '/api/drafts'].map((u) => api(u)));
  Object.assign(S, { status, stok, laporan, riwayat, menunggu });
  S.tanggal ||= hariIni();
}

/** Jalankan satu tugas dalam satu waktu. Kalau lama, muncul tanda proses. Kalau gagal, alasannya tampil sebagai pemberitahuan. */
async function kerjakan(tugas, proses = 'Sebentar, ya') {
  if (S.sibuk) return;
  S.sibuk = true;
  S.kabar = null;
  const tandaProses = setTimeout(() => { S.kabar = { teks: proses, proses: true }; gambar(); }, 350);
  gambar();
  try { await tugas(); } catch (galat) { beriKabar(galat.message, { awas: true }); }
  clearTimeout(tandaProses);
  if (S.kabar?.proses) S.kabar = null;
  S.sibuk = false;
  gambar();
}

let waktuKabar = null;
function beriKabar(teks, lain = {}) {
  S.kabar = { teks, ...lain };
  clearTimeout(waktuKabar);
  waktuKabar = setTimeout(() => { S.kabar = null; gambar(); }, 7000);
}

/* ================================================================== */
/* 4. Aksi pemilik                                                     */
/* ================================================================== */

function bukaTab(tab) {
  Object.assign(S, { tab, draf: null, lembar: null, pesan: {}, kabar: null });
  gambar();
}

function bukaDraf(draf) {
  Object.assign(S, { draf, tab: draf.plan ? 'stok' : 'catat', lembar: null, pesan: {}, tanyaUang: null, ubah: false, yakin: false, lengket: {}, ditahan: [], tukar: null });
  catatLengket();
}

/** Jawaban server setelah AI membaca: draf untuk diperiksa, pertanyaan soal uang, atau pesan balik. */
async function terima(hasil, teks, asal) {
  if (hasil.draft) {
    Object.assign(S, { teks: '', uang: '', tanggal: hariIni() });
    bukaDraf(hasil.draft);
  } else if (hasil.ask_budget) Object.assign(S, { tab: 'stok', draf: null, lembar: null, teks: '', uang: teks, tanyaUang: hasil.ask_budget, pesan: {} });
  else Object.assign(S, { tab: asal, draf: null, lembar: null, [asal === 'stok' ? 'uang' : 'teks']: teks, tanyaUang: null, pesan: { [asal]: hasil.message } });
  await muatData();
}

const baca = (kalimat, tanggal = S.tanggal) => kerjakan(async () => {
  const teks = kalimat.trim();
  if (!teks) { S.pesan = { catat: 'Tulis dulu catatannya, misalnya "kopi laku 5".' }; return; }
  await terima(await api('/api/notes/parse', { text: teks, date: tanggal }), teks, 'catat');
}, 'AI sedang membaca catatanmu');

const bacaPreset = (id) => kerjakan(async () => terima(await api(`/api/receipt/preset/${id}`, { date: S.tanggal }), '', 'catat'));

const mintaSaran = (kalimat, amount = null) => kerjakan(async () => {
  await terima(await api('/api/shopping/suggest', { text: kalimat.trim(), amount }), kalimat, 'stok');
}, 'AI sedang menyusun saran belanja');

/** Foto dari HP biasanya besar, jadi diperkecil dulu di browser. Server tetap memeriksa jenis dan ukurannya. */
async function kecilkanFoto(berkas) {
  const alamat = URL.createObjectURL(berkas);
  try {
    const gambarAsli = new Image();
    gambarAsli.src = alamat;
    await gambarAsli.decode();
    const skala = Math.min(1, 1800 / Math.max(gambarAsli.naturalWidth, gambarAsli.naturalHeight));
    const kanvas = document.createElement('canvas');
    kanvas.width = Math.max(1, Math.round(gambarAsli.naturalWidth * skala));
    kanvas.height = Math.max(1, Math.round(gambarAsli.naturalHeight * skala));
    kanvas.getContext('2d').drawImage(gambarAsli, 0, 0, kanvas.width, kanvas.height);
    return await new Promise((ok) => { kanvas.toBlob(ok, 'image/jpeg', 0.85); });
  } catch { return null; } finally { URL.revokeObjectURL(alamat); }
}

const bacaFoto = (berkas) => kerjakan(async () => {
  const foto = await kecilkanFoto(berkas);
  if (!foto) { S.pesan = { catat: 'Foto itu belum bisa dibuka. Coba pakai foto JPG, PNG, atau WEBP.' }; return; }
  const isi = new FormData();
  isi.append('file', foto, 'nota.jpg');
  isi.append('date', S.tanggal);
  await terima(await api('/api/receipt/parse', isi), '', 'catat');
}, 'Foto sedang dikirim dan dibaca');

/* --- Mengubah draf: layar mengirim isian, server menghitung ulang --- */

const KOLOM_BARIS = ['id', 'type', 'product_id', 'name', 'is_new', 'new_base_unit', 'qty', 'unit', 'unit_size', 'basis', 'left', 'price_mode', 'price', 'price_ok', 'unreadable', 'general'];

function isianDraf() {
  const d = S.draf;
  if (d.plan) return { date: d.date, quantities: Object.fromEntries(d.plan.items.map((i) => [i.product_id, i.qty])) };
  return {
    date: d.date, receipt_total: d.receipt_total,
    lines: d.rows.map(({ line }) => ({ ...Object.fromEntries(KOLOM_BARIS.map((k) => [k, line[k]])), ...(line.unsure_product ? {} : { unsure_product: null }) })),
  };
}

let jeda = null;
let adaUbahan = false;
let menghitung = null;

/** Panggil setelah S.draf diubah. Server menghitung ulang begitu pemilik berhenti mengetik sebentar. */
function drafBerubah() {
  adaUbahan = true;
  S.yakin = false;
  if (S.kabar?.awas) S.kabar = null; // peringatan lama tidak berlaku lagi
  clearTimeout(jeda);
  jeda = setTimeout(hitungUlang, 160);
  gambar();
}

async function kirimUbahan() {
  try {
    while (adaUbahan && S.draf) { // kalau ada ketikan baru selama menunggu, hitungannya diulang
      adaUbahan = false;
      const { id } = S.draf;
      const hasil = await api(`/api/drafts/${id}/validate`, isianDraf());
      if (!adaUbahan && S.draf?.id === id) { S.draf = hasil; catatLengket(); gambar(); }
    }
  } catch (galat) { adaUbahan = false; beriKabar(galat.message, { awas: true }); gambar(); }
}

/** Kirim ubahan yang belum terkirim. Hanya satu permintaan yang berjalan dalam satu waktu. */
function hitungUlang() {
  clearTimeout(jeda);
  menghitung ??= kirimUbahan().finally(() => { menghitung = null; });
  return menghitung;
}

/** Ubah isian di luar baris: tanggal atau total nota. */
function ubahDraf(isi) {
  if (!S.draf) return; // drafnya baru saja ditutup
  Object.assign(S.draf, isi);
  drafBerubah();
}

function ubahBaris(id, isi) {
  const baris = S.draf?.rows?.find((r) => r.id === id);
  if (!baris) return;
  Object.assign(baris.line, isi);
  drafBerubah();
}

function hapusBaris(id) {
  S.draf.rows = S.draf.rows.filter((r) => r.id !== id);
  drafBerubah();
}

function tambahBaris(isi) {
  const nomor = Math.max(0, ...S.draf.rows.map((r) => Number(r.id.slice(1)))) + 1;
  const line = { id: `T${nomor}`, product_id: null, name: '', is_new: false, new_base_unit: null, qty: null, unit: 'pcs', unit_size: null, basis: 'qty', left: null, price: null, price_ok: false, unreadable: false, general: false, unsure_product: null, note: '', ...isi };
  S.draf.rows.push({ id: line.id, line, product: null, spoken_unit: 'pcs', base_qty: null, factor: 1, unit_price: null, total: null, missing: [], questions: {}, warnings: [], noop: false, left_calc: null, last_price: null, fill_gap: null });
  drafBerubah();
}
const tambahBarisKosong = () => tambahBaris(S.draf.source_type === 'receipt' ? { type: 'purchase', price_mode: 'total' } : { type: 'sale', price_mode: 'catalog' });

/** Kolom yang tadinya kosong tetap tampil selama pemilik mengetik jawabannya. */
function catatLengket() {
  for (const r of S.draf.rows ?? []) {
    const ada = (S.lengket[r.id] ??= []);
    const tambah = r.missing.filter((k) => ['qty', 'left', 'unit_size', 'price', 'name'].includes(k));
    if (r.missing.includes('stock')) tambah.push('qty');
    if (r.missing.includes('left_gt_stock')) tambah.push('left');
    if (r.line.is_new && !r.line.name) tambah.push('nama_baru');
    for (const k of tambah) if (!ada.includes(k)) ada.push(k);
  }
}

/** Setuju atau Tolak. Yang dikirim adalah isian yang sedang tampil, lalu server memeriksanya sekali lagi. */
const putuskan = (keputusan) => kerjakan(async () => {
  if (keputusan !== 'rejected') await hitungUlang();
  const { id, edited } = S.draf;
  const kirim = { decision: keputusan === 'approved' && edited ? 'edited_approved' : keputusan };
  if (keputusan !== 'rejected') kirim.edits = isianDraf();
  const hasil = await api(`/api/drafts/${id}/decide`, kirim);
  S.draf = null;
  await muatData();
  beriKabar(hasil.message, { laporan: keputusan !== 'rejected' });
});

const simpanCatatan = () => kerjakan(async () => {
  await hitungUlang();
  const d = S.draf;
  const belum = d.rows.find((r) => r.missing.length);
  if (belum) { keBaris(belum.id); return; }
  if (d.receipt && d.receipt.diff !== 0 && !S.yakin) { S.yakin = true; return; }
  setTimeout(() => putuskan('approved'));
});

function keBaris(id) {
  const baris = $(`baris-${id}`);
  baris?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  baris?.querySelector('input, select, button')?.focus({ preventScroll: true });
}

const tukarBarang = (masuk, keluar) => kerjakan(async () => {
  await hitungUlang();
  try {
    S.draf = await api(`/api/drafts/${S.draf.id}/validate`, { swap: { in_id: masuk, out_id: keluar } });
    S.tukar = null;
  } catch (galat) { S.tukar = { id: masuk, pesan: galat.message }; }
});

/* --- Hari kosong, reset, skenario --- */

const tandaiHari = (tanggal, status) => kerjakan(async () => {
  const [awal, ...lain] = tanggal;
  const hasil = status ? await api(`/api/missing-days/${awal}`, { status, also: lain }) : await api(`/api/missing-days/${awal}`, undefined, 'DELETE');
  S.lembar = null;
  await muatData();
  beriKabar(hasil.message);
});

/** "Lupa mencatat": tandai dulu harinya, lalu buka isian untuk tanggal itu. */
const catatUntuk = (iso) => kerjakan(async () => {
  if (S.laporan.status[nomorHari(iso)] === 'empty') { await api(`/api/missing-days/${iso}`, { status: 'forgot_logged' }); await muatData(); }
  Object.assign(S, { tab: 'catat', draf: null, lembar: null, tanggal: iso, pesan: { catat: `Tulis yang kamu ingat untuk ${tanggalPendek(iso)}. Yang tidak ingat jangan ditebak, ya.` } });
  setTimeout(() => $('teks-catatan')?.focus(), 80);
});

const resetData = () => kerjakan(async () => {
  const hasil = await api('/api/reset', {});
  Object.assign(S, { tab: 'catat', draf: null, lembar: null, teks: '', uang: '', tanggal: '', pesan: {}, tanyaUang: null, buka: {} });
  await muatData();
  beriKabar(hasil.message);
});

const SKENARIO = [
  { judul: 'Kalimat yang belum jelas', isi: '"Kopi laku 5, mi tinggal dikit." AI bertanya balik, tidak menebak.', jalan: () => baca('Kopi laku 5, mi tinggal dikit.', hariIni()) },
  { judul: 'Rekap akhir hari', isi: 'Satu kalimat dipecah jadi 4 baris: laku, laku, rusak, biaya.', jalan: () => baca('Hari ini kopi laku 15, mi 12, telur pecah 2, tadi bayar listrik 50rb.', hariIni()) },
  { judul: 'Nota buram', isi: 'Kode menemukan selisih 40.000. Isi telurnya sampai cocok.', jalan: () => bacaPreset('buram') },
  { judul: 'Uang cuma 100 ribu', isi: 'Yang paling cepat habis didahulukan, sisanya ditunda.', jalan: () => mintaSaran('Modal hari ini cuma 100 ribu') },
  { judul: 'Laporan dan hari kosong', isi: 'Tandai tanggal 12–14, buka bukti, lalu cetak ringkasan.', jalan: () => bukaTab('laporan') },
];

const bukaLembar = (lembar) => { S.lembar = lembar; gambar(); };
const tutupLembar = () => { S.lembar = null; gambar(); };

const bukaBukti = (jenis, saring = 'semua') => kerjakan(async () => {
  const isi = await api(`/api/reports/${document.body.dataset.bulan}/evidence?kind=${jenis}`);
  S.lembar = { jenis: 'bukti', kind: jenis, isi, saring };
});
const bukaHari = (iso) => kerjakan(async () => {
  const isi = await api(`/api/reports/${document.body.dataset.bulan}/evidence?kind=day&date=${iso}`);
  if (isi.transactions.length === 1) S.buka[`tx-${isi.transactions[0].id}`] = true;
  S.lembar = { jenis: 'hari', iso, isi };
});

function bentangkan(kode) { S.buka[kode] = !S.buka[kode]; gambar(); }

/** Nama judul halaman menjadi nama file saat ringkasan disimpan sebagai PDF. */
function cetak() {
  const { label, year } = S.status.period;
  document.title = `Ringkasan-Usaha-${label}-${year}`;
  window.addEventListener('afterprint', () => { document.title = 'Cek Ombak'; }, { once: true });
  window.print();
}

/* ================================================================== */
/* 5. Komponen kecil                                                   */
/* ================================================================== */

const ikon = (nama, kelas = 'size-5') => h('svg', { class: cx('shrink-0', kelas), 'aria-hidden': 'true' }, h('use', { href: `#ikon-${nama}` }));

function kepala(judul, sub, kembali) {
  return h('header', { class: 'kepala relative shrink-0 bg-linear-to-br from-laut-900 via-laut-800 to-laut-700 px-5 pt-5 pb-11 text-white' },
    h('div', { class: 'flex items-start gap-1' },
      kembali && h('button', { type: 'button', onclick: kembali, 'aria-label': 'Kembali', class: '-mt-1 -ml-3 grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10' }, ikon('kiri', 'size-7')),
      h('div', null,
        h('h1', { tabindex: '-1', class: 'text-[27px] leading-tight font-semibold outline-none' }, judul),
        h('p', { class: 'mt-0.5 text-[15px] text-white/85' }, sub))),
    h('svg', { class: 'absolute inset-x-0 -bottom-px h-7 w-full text-latar', viewBox: '0 0 430 28', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
      h('path', { fill: '#fff', opacity: '.16', d: 'M0 28V11c48-9 92-9 146 2s100 10 152-1 88-9 132 1v15z' }),
      h('path', { fill: 'currentColor', d: 'M0 28V19c52 8 104 8 160-1S274 6 330 11s72 9 100 6v11z' })));
}

const GAYA_TOMBOL = {
  utama: 'bg-koral text-white text-[19px] font-bold hover:bg-koral-gelap active:bg-koral-gelap',
  kedua: 'border border-garis bg-white text-tinta text-[17px] font-semibold hover:bg-latar active:bg-es',
  lembut: 'bg-es text-laut-800 text-[16px] font-semibold hover:bg-[#d3e6f3]',
};
function tombol(isi, onclick, { gaya = 'kedua', gambarIkon, kelas, ...sisa } = {}) {
  return h('button', { type: 'button', onclick, 'aria-disabled': S.sibuk ? 'true' : null, class: cx('inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl px-4 py-2 leading-tight transition-colors max-[359px]:px-2', GAYA_TOMBOL[gaya], kelas), ...sisa },
    gambarIkon && ikon(gambarIkon), isi);
}

/** Tombol pilihan kecil, dipakai untuk contoh kalimat dan jawaban cepat. */
function pilihan(isi, onclick, { aktif, tengah, kelas } = {}) {
  const pilih = () => { document.activeElement?.blur?.(); onclick(); }; // di iPhone, kolom isian tetap aktif saat tombol disentuh
  return h('button', { type: 'button', onclick: pilih, 'aria-pressed': aktif === undefined ? null : String(aktif), class: cx('min-h-11 rounded-xl border py-2 text-[15px] leading-snug font-medium transition-colors', tengah ? 'px-0.5 text-center max-[359px]:text-[13px]' : 'px-3.5 text-left', aktif ? 'border-laut-700 bg-laut-700 text-white' : 'border-[#BFD6E5] bg-white text-laut-800 hover:bg-es', kelas) }, isi);
}

const kartu = (kelas, ...anak) => h('section', { class: cx('rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(10,61,98,0.07)]', kelas) }, ...anak);

const GAYA_KOTAK = { info: 'bg-es text-tinta', awas: 'bg-peach text-bata', baik: 'bg-hijau-muda text-[#14613A]' };
function kotak(isi, { gaya = 'info', gambarIkon, kelas, role } = {}) {
  return h('div', { role, class: cx('flex gap-2.5 rounded-2xl px-4 py-3.5 text-[15px] leading-snug', GAYA_KOTAK[gaya], kelas) }, gambarIkon && ikon(gambarIkon, 'mt-0.5 size-5'), h('div', { class: 'min-w-0 flex-1 break-words' }, isi));
}

const GAYA_LENCANA = { hijau: 'bg-hijau-muda text-hijau', peach: 'bg-peach text-koral-tua', biru: 'bg-es text-laut-800', abu: 'bg-[#E9EEF2] text-[#43596A]' };
const lencana = (isi, warna = 'biru', kelas) => h('span', { class: cx('inline-block shrink-0 rounded-lg px-2.5 py-1 text-[13px] leading-tight font-semibold', GAYA_LENCANA[warna], kelas) }, isi);

const JENIS = { sale: ['Laku', 'hijau'], purchase: ['Belanja', 'biru'], damaged: ['Rusak', 'peach'], expense: ['Biaya', 'abu'] };

/** Suara AI selalu ditandai, supaya beda dengan kata-kata pemilik. */
const kataAI = (isi) => h('div', { class: 'flex items-start gap-3' },
  h('span', { class: 'mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-laut-800 text-[14px] font-bold text-white' }, 'AI'),
  h('p', { class: 'min-w-0 flex-1 rounded-2xl rounded-tl-md bg-white px-4 py-3 text-[16px] leading-snug break-words shadow-[0_2px_10px_rgba(10,61,98,0.07)]' }, isi));

const GAYA_ISIAN = 'min-h-12 w-full rounded-xl border-[1.5px] border-[#A9C6D8] bg-white px-3 text-[17px] font-medium text-tinta placeholder:font-normal placeholder:text-[#6B8596] focus:border-laut-700';
const labelIsian = (teks, sembunyi) => h('span', { class: sembunyi ? 'sr-only' : 'mb-1 block text-[14px] font-medium text-redup' }, teks);

/** Kolom angka. `uang` memakai titik ribuan, selain itu boleh koma (2,5). */
function isianAngka(id, label, nilai, ubah, { uang, akhiran, awalan, petunjuk, kelas, kelasIsian, sembunyi } = {}) {
  return h('label', { for: id, 'data-kunci': id, class: cx('block min-w-0', kelas) }, labelIsian(label, sembunyi),
    h('span', { class: 'flex items-center gap-2' },
      awalan && h('span', { class: 'shrink-0 text-[15px] text-redup' }, awalan),
      h('input', { id, type: 'text', inputmode: uang ? 'numeric' : 'decimal', autocomplete: 'off', placeholder: petunjuk, class: cx(GAYA_ISIAN, 'min-w-0 flex-1', kelasIsian),
        value: nilai === null || nilai === undefined ? '' : uang ? uangTeks(nilai) : angka(nilai, 3),
        oninput: (e) => ubah((uang ? bacaUang : bacaAngka)(e.target.value)), onblur: () => setTimeout(gambar) }),
      akhiran && h('span', { class: 'shrink-0 text-[15px] text-redup' }, akhiran)));
}

function isianTeks(id, label, nilai, ubah, petunjuk) {
  return h('label', { for: id, 'data-kunci': id, class: 'block min-w-0' }, labelIsian(label),
    h('input', { id, type: 'text', autocomplete: 'off', maxlength: '60', placeholder: petunjuk, value: nilai, class: GAYA_ISIAN, oninput: (e) => ubah(e.target.value) }));
}

function isianPilih(id, label, nilai, ubah, daftar, { kelas, sembunyi } = {}) {
  return h('label', { for: id, 'data-kunci': id, class: cx('block min-w-0', kelas) }, labelIsian(label, sembunyi),
    h('span', { class: 'relative block' },
      h('select', { id, value: nilai, onchange: (e) => ubah(e.target.value), class: cx(GAYA_ISIAN, 'appearance-none truncate pr-10') }, daftar.map(([v, teks]) => h('option', { value: v }, teks))),
      ikon('bawah', 'pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-redup')));
}

/** Pilihan tanggal 1 sampai 30, dengan keterangan hari yang kosong atau tutup. */
function pilihanTanggal(id, label, nilai, ubah, { kelas, pendek } = {}) {
  const { period } = S.status;
  const ket = { empty: ' (kosong)', forgot_logged: ' (kosong)', unresolved: ' (kosong)', closed: ' (tutup)' };
  const daftar = Array.from({ length: period.days }, (_, i) => period.days - i).map((d) => {
    const iso = isoDari(d);
    return [iso, `${pendek ? tanggalPendek(iso) : `${d} ${period.label}`}${iso === period.today ? (pendek ? '' : ' (hari ini)') : ket[S.laporan.status[d]] ?? ''}`];
  });
  return isianPilih(id, label, nilai, ubah, daftar, { kelas });
}

/** Nota contoh digambar seperti kertas. Foto unggahan ditampilkan apa adanya. */
function nota(n) {
  if (n.file) {
    return h('a', { href: `/uploads/${n.file}`, target: '_blank', rel: 'noreferrer', class: 'block overflow-hidden rounded-2xl bg-[#DCE7EE]' },
      h('img', { src: `/uploads/${n.file}`, alt: 'Foto nota yang kamu unggah. Ketuk untuk memperbesar.', class: 'mx-auto max-h-80 w-auto object-contain' }));
  }
  return h('div', { class: 'drop-shadow-[0_3px_8px_rgba(10,61,98,0.13)]' },
    h('div', { class: 'kertas bg-[#FFFCF1] px-5 pt-4 pb-7 text-[16px]' },
      h('p', { class: 'mb-2 text-center text-[15px] font-bold' }, 'Nota belanja'),
      n.rows.map((r) => h('div', { class: 'flex justify-between gap-4 py-1' }, h('span', null, r.name),
        r.blur ? h('span', null, h('span', { class: 'sr-only' }, 'tidak terbaca'), h('span', { 'aria-hidden': 'true', class: 'inline-block opacity-70 blur-[4px] select-none' }, r.detail))
          : h('span', { class: 'text-right' }, r.detail))),
      h('div', { class: 'mt-2 flex justify-between gap-4 border-t border-dashed border-[#C9BF9C] pt-2 font-bold' }, h('span', null, 'Total'), h('span', null, n.total))));
}

const area = (kode, ...anak) => h('div', { 'data-kunci': kode, class: 'gulir relative min-h-0 flex-1 overflow-y-auto overscroll-contain' }, ...anak);
const badan = (...anak) => h('div', { class: 'space-y-4 px-4 pt-1 pb-6' }, ...anak);

/* ================================================================== */
/* 6. Tab Catat (F1 bahasa biasa, F2 nota)                             */
/* ================================================================== */

const CONTOH = ['Kopi laku 5, mi tinggal dikit.', 'Hari ini kopi laku 15, mi 12, telur pecah 2, tadi bayar listrik 50rb.', 'Beli 1 dus mi instan 115 ribu', 'Beli 1 bal kerupuk'];

/** Gambar kecil nota: baris buram digambar samar, nota grosir digambar dengan kotak dus. */
function gambarNota(jenis) {
  const bergerigi = 'M14 6h68v76l-5.7-5-5.7 5-5.6-5-5.7 5-5.7-5-5.6 5-5.7-5-5.7 5-5.6-5-5.7 5-5.7-5-5.7 5z';
  const kotakan = (x, y, w, tinggi, warna) => h('rect', { x, y, width: w, height: tinggi, rx: tinggi / 2, fill: warna });
  return h('svg', { viewBox: '0 0 96 92', class: 'mx-auto h-[84px] w-auto max-w-full', 'aria-hidden': 'true' },
    h('path', { d: bergerigi, fill: '#0A3D62', opacity: '.12', transform: 'translate(2 3)' }),
    h('path', { d: bergerigi, fill: '#FFFCF1', stroke: '#D9CFAF' }),
    kotakan(33, 13, 30, 4.5, '#0A3D62'),
    (jenis === 'grosir' ? [20, 30, 16] : [34, 28, 22]).map((lebar, i) => {
      const y = 26 + i * 11;
      const buram = jenis === 'buram' && i === 2;
      const warna = buram ? '#C84321' : '#7E98A8';
      return h('g', { style: buram ? 'filter:blur(1.7px)' : null },
        jenis === 'grosir' && h('path', { d: `M21 ${y - 1.5}h8v7h-8z M21 ${y + 1}h8`, fill: '#E8B27F', stroke: '#A8692F', 'stroke-width': '.9' }),
        kotakan(jenis === 'grosir' ? 32 : 21, y, lebar, 4, warna), kotakan(61, y, 14, 4, warna));
    }),
    h('path', { d: 'M21 60.5h54', stroke: '#C9BF9C', 'stroke-dasharray': '2.5 2' }),
    kotakan(21, 65, 18, 5, '#0A3D62'), kotakan(56, 65, 19, 5, '#0A3D62'));
}

function tabCatat() {
  const kirim = (e) => { e?.preventDefault(); baca(S.teks); };
  const live = S.status.ai.mode === 'live';
  return area('catat', kepala('Catat', 'Ketik biasa aja, nanti kamu periksa'), badan(
    S.menunggu.length > 0 && h('section', { class: 'rounded-2xl bg-peach p-4' },
      h('h2', { class: 'text-[16px] font-semibold text-koral-tua' }, `${S.menunggu.length} draf menunggu keputusanmu`),
      h('ul', { class: 'mt-1' }, S.menunggu.slice(0, 3).map((d) => h('li', { class: 'border-t border-[#F3CFC2] first:border-t-0' },
        h('button', { type: 'button', onclick: () => kerjakan(async () => bukaDraf(await api(`/api/drafts/${d.id}`))), class: 'flex min-h-12 w-full items-center justify-between gap-3 text-left text-[16px] font-medium' },
          h('span', { class: 'truncate' }, d.raw_input), h('span', { class: 'inline-flex shrink-0 items-center font-semibold text-laut-800' }, 'Periksa', ikon('kanan'))))))),

    kartu(null,
      h('form', { onsubmit: kirim },
        h('label', { for: 'teks-catatan', class: 'block text-[17px] font-semibold' }, 'Apa yang terjadi di warung?'),
        h('textarea', { id: 'teks-catatan', rows: '2', maxlength: '1000', value: S.teks, placeholder: 'Contoh: kopi laku 5, mi 12, telur pecah 2',
          oninput: (e) => { S.teks = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) kirim(e); },
          class: 'mt-2 block w-full resize-none rounded-xl border-[1.5px] border-[#A9C6D8] bg-white px-3.5 py-3 text-[17px] leading-snug placeholder:text-[#6B8596] focus:border-laut-700' }),
        S.pesan.catat && kotak(S.pesan.catat, { gambarIkon: 'info', kelas: 'mt-3', role: 'status' }),
        h('div', { class: 'mt-3 grid grid-cols-[1.45fr_1fr] items-end gap-2.5' },
          pilihanTanggal('tanggal-baru', S.tanggal === hariIni() ? 'Untuk hari ini' : 'Untuk tanggal', S.tanggal, (v) => { S.tanggal = v; gambar(); }, { pendek: true }),
          tombol(S.sibuk ? 'Membaca' : 'Baca', null, { gaya: 'utama', type: 'submit' }))),
      h('p', { class: 'mt-4 mb-2 text-[14px] text-redup' }, 'Atau coba kalimat ini:'),
      h('div', { class: 'flex flex-wrap gap-2' }, CONTOH.map((c) => pilihan(c, () => baca(c))))),

    kartu(null,
      h('h2', { class: 'text-[17px] font-semibold' }, 'Punya nota belanja?'),
      h('div', { class: 'mt-3 grid grid-cols-3 gap-2.5' }, S.status.receipt_presets.map((p) =>
        h('button', { type: 'button', onclick: () => bacaPreset(p.id), class: 'flex flex-col items-center rounded-xl bg-latar px-1 pt-3 pb-3 text-center transition-colors hover:bg-es' },
          gambarNota(p.id), h('span', { class: 'mt-1.5 text-[14px] font-semibold' }, p.label), h('span', { class: 'px-1 text-[13px] leading-tight text-redup' }, p.hint)))),
      h('input', { id: 'foto-nota', type: 'file', accept: 'image/png,image/jpeg,image/webp', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true',
        onchange: (e) => { const [berkas] = e.target.files; e.target.value = ''; if (berkas) bacaFoto(berkas); } }),
      tombol(S.sibuk ? 'Sebentar' : 'Unggah foto nota', () => $('foto-nota').click(), { gambarIkon: 'kamera', kelas: 'mt-3 w-full' }),
      h('p', { class: 'mt-2.5 text-[14px] leading-snug text-redup' }, live ? 'Tiga nota di atas contoh simulasi. Foto aslimu dibaca AI, lalu kamu periksa.'
        : 'Tiga nota di atas contoh simulasi. Foto aslimu belum bisa dibaca otomatis tanpa API key, jadi isinya kamu ketik sendiri.')),
  ));
}

/* ================================================================== */
/* 7. Layar "Cek hasil bacaan" (F3)                                    */
/* ================================================================== */

function gantiJenis(l, type) {
  if (type === 'expense') return { type, product_id: null, is_new: false, general: false, basis: 'qty', qty: null, left: null, unit: null, unit_size: null, unsure_product: null, price_mode: 'total' };
  const isi = { type, general: false };
  if (l.type === 'expense') Object.assign(isi, { is_new: !!l.name, new_base_unit: 'pcs', unit: 'pcs' });
  if (type === 'purchase' && l.basis === 'left') Object.assign(isi, { basis: 'qty', left: null, qty: null });
  if (type === 'sale') isi.price_mode = l.price > 0 ? (l.price_mode === 'catalog' ? 'total' : l.price_mode) : 'catalog';
  else if (type === 'damaged') Object.assign(isi, { price_mode: 'total', price: null });
  else if (l.price_mode === 'catalog') Object.assign(isi, { price_mode: 'total', price: null });
  return isi;
}

function gantiBarang(l, nilai) {
  if (nilai === '__umum') return { general: true, product_id: null, is_new: false, name: 'Penjualan tanpa rincian barang', price_mode: 'total', unsure_product: null };
  if (nilai === '__baru') return { product_id: null, is_new: true, general: false, name: l.unsure_product?.typed ?? (l.is_new ? l.name : ''), new_base_unit: 'pcs', unit: l.unit ?? 'pcs', unsure_product: null };
  const p = S.stok.products.find((x) => x.id === nilai);
  if (!p) return {};
  const kenal = l.unit === p.base_unit || p.unit_conversions[l.unit] > 0;
  return { product_id: p.id, is_new: false, general: false, name: p.name, unsure_product: null, unit: kenal ? l.unit : p.base_unit, unit_size: null };
}

const daftarBarang = (type) => [...S.stok.products].sort((a, b) => a.name.localeCompare(b.name)).map((p) => [p.id, p.name])
  .concat([['__baru', 'Barang baru']], type === 'sale' ? [['__umum', 'Tanpa rincian barang']] : []);

/** Hitungan satu baris dalam kalimat pendek, misalnya "1 dus x 40 = 40 pcs, 2.875 per pcs". */
function rincian({ line, product, base_qty, factor, unit_price, left_calc }) {
  if (line.general) return '';
  if (line.type === 'expense') return 'Stok tidak berubah';
  if (line.basis === 'left') {
    if (!left_calc || left_calc.gone < 0) return '';
    const awal = `Stok ${angka(left_calc.expected)}, sisa ${angka(left_calc.left)}`;
    return left_calc.gone === 0 ? `${awal}. Tidak ada perubahan.` : `${awal}, berarti ${line.type === 'damaged' ? 'rusak' : 'laku'} ${angka(left_calc.gone)}`;
  }
  if (base_qty === null || !product) return line.qty > 0 && line.unit ? `${angka(line.qty)} ${line.unit}` : '';
  const dasar = product.base_unit;
  if (line.type === 'damaged') return `${angka(base_qty)} ${dasar}, stok berkurang`;
  const eceran = unit_price > 0 ? `${angka(unit_price)} per ${dasar}` : '';
  if (factor !== 1) return `${angka(line.qty)} ${line.unit} x ${angka(factor)} = ${angka(base_qty)} ${dasar}${eceran && `, ${eceran}`}`;
  return `${angka(base_qty)} ${dasar}${unit_price > 0 ? ` x ${angka(unit_price)}` : ''}`;
}

const tanya = (teks) => teks && h('p', { class: 'mb-2 text-[15px] font-semibold text-koral-tua' }, teks);
const catatanKecil = (teks) => h('p', { class: 'mt-1.5 text-[14px] text-redup' }, teks);
const deretPilihan = (...isi) => h('div', { class: 'flex flex-wrap gap-2' }, ...isi);

/** Isian atau tombol jawaban untuk satu hal yang belum jelas. Pertanyaannya disusun ai_parser.py. */
function jawaban(row, kode, bisaIsiSelisih) {
  const { line, product, spoken_unit: satuan } = row;
  const id = `${line.id}-${kode}`;
  const ubah = (isi) => ubahBaris(line.id, isi);
  const soal = row.questions[kode];
  switch (kode) {
    case 'product':
      return h('div', null, tanya(line.is_new ? 'Nama barang barunya apa?' : soal),
        isianPilih(id, 'Pilih barang', line.is_new ? '__baru' : '', (v) => ubah(gantiBarang(line, v)), [['', 'Pilih barang'], ...daftarBarang(line.type)], { sembunyi: true }));
    case 'nama_baru':
      return isianTeks(id, 'Nama barang baru', line.name, (v) => ubah({ name: kapital(v) }), 'Contoh: Sabun cuci');
    case 'type':
      return h('div', null, tanya(soal), h('div', { class: 'grid grid-cols-2 gap-2' }, Object.entries(JENIS).map(([k, [label]]) => pilihan(label, () => ubah(gantiJenis(line, k)), { tengah: true, aktif: line.type === k }))));
    case 'product_unsure':
      return h('div', null, tanya(soal), deretPilihan(pilihan(product.name, () => ubah({ unsure_product: null })), line.unsure_product && pilihan(`Barang baru: ${line.unsure_product.typed}`, () => ubah(gantiBarang(line, '__baru')))));
    case 'left':
      return h('div', null, tanya(soal), isianAngka(id, 'Sisa sekarang', line.left, (v) => ubah({ left: v }), { sembunyi: !!soal, akhiran: satuan, petunjuk: 'Contoh: 10' }),
        catatanKecil(product?.current_stock === null ? 'Stok barang ini belum pernah dihitung.' : `Di catatan masih ${angka(product?.current_stock)}. Selisihnya dihitung sebagai ${line.type === 'damaged' ? 'rusak' : 'laku'}.`));
    case 'left_gt_stock': {
      const lebih = -row.left_calc.gone;
      return h('div', null, tanya(soal), pilihan(`Ya, catat ${angka(lebih)} ${product.base_unit} sebagai belanja`, () => ubah({ type: 'purchase', basis: 'qty', left: null, qty: lebih, unit: product.base_unit, price: null, price_mode: 'total' })));
    }
    case 'qty':
      return h('div', null, tanya(soal), isianAngka(id, 'Jumlah', line.qty, (v) => ubah({ qty: v }), { sembunyi: !!soal, akhiran: !product || line.unit === product.base_unit ? satuan : line.unit, petunjuk: 'Contoh: 20' }));
    case 'unit_size':
      return h('div', null, tanya(soal), isianAngka(id, `Isi 1 ${line.unit}`, line.unit_size, (v) => ubah({ unit_size: v }), { sembunyi: true, awalan: `1 ${line.unit} =`, akhiran: satuan, petunjuk: 'Contoh: 50' }),
        catatanKecil('Disimpan ke kamus satuan setelah kamu setujui.'));
    case 'price': {
      const jual = line.type === 'sale' && !line.general;
      const biaya = line.type === 'expense' || line.general;
      const nilai = line.price_mode === 'unit' && !jual ? row.total : line.price;
      return h('div', null, !(line.unreadable && row.missing.includes('qty')) && tanya(soal),
        isianAngka(id, jual ? `Harga jual per ${line.unit}` : biaya ? 'Uangnya' : 'Harga total', nilai, (v) => ubah({ price: v, price_mode: jual ? 'unit' : 'total' }), { uang: true, sembunyi: biaya, awalan: 'Rp', petunjuk: jual ? 'Contoh: 3.000' : 'Contoh: 40.000' }),
        h('div', { class: 'mt-2 flex flex-wrap gap-2 empty:hidden' },
          soal && line.amount_hint > 0 && line.amount_hint < 1000 && pilihan(rupiah(line.amount_hint * 1000), () => ubah({ price: line.amount_hint * 1000 })),
          bisaIsiSelisih && row.fill_gap > 0 && pilihan(`Pakai selisih nota: ${uangTeks(row.fill_gap)}`, () => ubah({ price: row.fill_gap, price_mode: 'total' })),
          row.last_price && pilihan(`Harga terakhir: ${angka(product.last_buy_price)} per ${product.base_unit}`, () => ubah({ price: row.last_price, price_mode: 'unit' }), { aktif: line.price_mode === 'unit' && line.price === row.last_price })));
    }
    case 'name':
      return isianTeks(id, soal ?? 'Biaya apa?', line.name, (v) => ubah({ name: kapital(v) }), 'Contoh: listrik');
    case 'qty_whole':
      return h('div', null, tanya(soal), deretPilihan([Math.floor(row.base_qty), Math.ceil(row.base_qty)].filter((n) => n > 0).map((n) => pilihan(`${angka(n)} ${satuan}`, () => ubah({ qty: n, unit: product.base_unit, unit_size: null })))));
    case 'stock':
      return h('div', null, tanya(soal), deretPilihan(
        row.available > 0 && pilihan(`Jadikan ${angka(row.available)}`, () => ubah({ basis: 'qty', qty: row.available, unit: product.base_unit, unit_size: null })),
        pilihan('Ada belanja yang belum dicatat', () => tambahBaris({ type: 'purchase', product_id: product.id, name: product.name, qty: row.shortage, unit: product.base_unit, price_mode: 'total' })),
        pilihan('Hapus baris ini', () => hapusBaris(line.id))));
    default: return null;
  }
}

const URUTAN_JAWABAN = ['product', 'nama_baru', 'type', 'product_unsure', 'left_gt_stock', 'left', 'unit_size', 'stock', 'qty', 'qty_whole', 'name', 'price'];

/** Satu baris untuk dibaca. Bagian yang kurang langsung bisa diisi di tempat. */
function barisBaca(row, bisaIsiSelisih) {
  const { line, missing } = row;
  const belum = missing.length > 0;
  const kode = URUTAN_JAWABAN.filter((k) => missing.includes(k) || (S.lengket[row.id] ?? []).includes(k));
  const janggal = row.warnings.find((w) => w.code === 'price_odd');
  return h('li', { id: `baris-${line.id}`, 'data-kunci': `baca-${line.id}`, class: 'border-t border-garis py-3.5 first:border-t-0 first:pt-0 last:pb-0' },
    h('div', { class: 'flex items-start justify-between gap-3' },
      h('div', { class: 'min-w-0' },
        h('p', { class: 'flex flex-wrap items-center gap-x-2 gap-y-1 text-[17px] leading-snug font-semibold' },
          h('span', { class: 'min-w-0 break-words' }, line.name || 'Belum disebut'),
          line.type && lencana(...JENIS[line.type]), row.product?.is_new && lencana('Barang baru', 'abu')),
        h('p', { class: 'mt-0.5 text-[15px] leading-snug text-redup empty:hidden' }, rincian(row))),
      belum ? lencana(line.unreadable ? 'Tidak terbaca' : 'Belum jelas', 'peach')
        : h('p', { class: 'shrink-0 text-[18px] font-semibold' }, line.type === 'damaged' || row.noop ? '-' : uangTeks(row.total))),
    kode.length > 0 && h('div', { class: cx('mt-3 space-y-3 rounded-xl p-3', belum ? 'bg-[#FFF4EF]' : 'bg-latar') },
      kode.map((k) => { const isi = jawaban(row, k, bisaIsiSelisih); isi?.setAttribute('data-kunci', k); return isi; }),
      belum && !missing.includes('stock') && h('button', { type: 'button', 'data-kunci': 'lewati', onclick: () => hapusBaris(line.id), class: 'min-h-11 text-[15px] font-medium text-redup underline underline-offset-4' }, 'Lewati baris ini')),
    janggal && h('div', { class: 'mt-3 rounded-xl bg-peach p-3 text-[15px] leading-snug text-bata' },
      h('p', null, `Harganya jadi ${angka(janggal.unit_price)} per ${row.product.base_unit}, biasanya ${angka(janggal.usual)}. ${janggal.maybe_per_unit ? `${rupiah(line.price)} itu harga per ${line.unit} atau total ${angka(line.qty)} ${line.unit}?` : 'Sudah benar?'}`),
      h('div', { class: 'mt-2 flex flex-wrap gap-2' },
        janggal.maybe_per_unit && pilihan(`Per ${line.unit}, jadi ${uangTeks(janggal.maybe_per_unit)}`, () => ubahBaris(line.id, { price_mode: 'unit' })),
        pilihan(janggal.maybe_per_unit ? `Total ${angka(line.qty)} ${line.unit}` : 'Ya, sudah benar', () => ubahBaris(line.id, { price_ok: true })))),
    line.note && h('p', { class: 'mt-2 text-[14px] leading-snug text-redup' }, line.note));
}

/** Satu baris dalam mode Ubah: semua kolomnya bisa diganti. */
function barisUbah(row) {
  const { line, product } = row;
  const id = `ubah-${line.id}`;
  const ubah = (isi) => ubahBaris(line.id, isi);
  const dasar = product?.base_unit ?? 'pcs';
  const satuan = [...new Set([dasar, ...Object.keys(product?.unit_conversions ?? {}), line.unit, ...S.status.units].filter(Boolean))];
  const nama = (label) => isianTeks(`${id}-nama`, label, line.name, (v) => ubah({ name: kapital(v) }));
  const pilihBarang = line.general ? '__umum' : line.product_id ?? (line.is_new ? '__baru' : '');
  return h('li', { id: `baris-${line.id}`, 'data-kunci': `ubah-${line.id}`, class: 'space-y-3 border-t border-garis py-4 first:border-t-0 first:pt-0 last:pb-0' },
    h('fieldset', { class: 'grid grid-cols-4 gap-1.5' }, h('legend', { class: 'sr-only' }, 'Jenis catatan'),
      Object.entries(JENIS).map(([k, [label]]) => pilihan(label, () => ubah(gantiJenis(line, k)), { tengah: true, aktif: line.type === k }))),
    line.type === 'expense'
      ? h('div', { 'data-kunci': 'biaya', class: 'grid grid-cols-2 gap-3' }, nama('Biaya apa'), isianAngka(`${id}-uang`, 'Rupiah', line.price, (v) => ubah({ price: v }), { uang: true }))
      : [
        isianPilih(`${id}-barang`, 'Barang', pilihBarang, (v) => ubah(gantiBarang(line, v)), [...(pilihBarang ? [] : [['', 'Pilih barang']]), ...daftarBarang(line.type)]),
        line.is_new && nama('Nama barang baru'),
        line.basis === 'left' && isianAngka(`${id}-sisa`, 'Sisa sekarang', line.left, (v) => ubah({ left: v }), { akhiran: dasar }),
        line.basis !== 'left' && !line.general && h('div', { 'data-kunci': 'jumlah', class: 'grid grid-cols-2 gap-3' },
          isianAngka(`${id}-jumlah`, 'Jumlah', line.qty, (v) => ubah({ qty: v, unreadable: false })),
          isianPilih(`${id}-satuan`, 'Satuan', line.unit ?? dasar, (v) => ubah({ unit: v, unit_size: null }), satuan.map((s) => [s, s]))),
        line.basis !== 'left' && product && line.unit !== dasar && (row.missing.includes('unit_size') || line.unit_size > 0)
          && isianAngka(`${id}-isi`, `Isi 1 ${line.unit}`, line.unit_size, (v) => ubah({ unit_size: v }), { akhiran: dasar }),
        line.type && line.type !== 'damaged' && h('div', { 'data-kunci': 'harga', class: 'grid grid-cols-2 gap-3' },
          !line.general && line.basis !== 'left' && isianAngka(`${id}-harga`, `Harga per ${line.unit ?? dasar}`, row.price_each, (v) => ubah({ price: v, price_mode: v === null && line.type === 'sale' ? 'catalog' : 'unit' }), { uang: true }),
          isianAngka(`${id}-total`, 'Total', row.total ?? (line.price_mode === 'total' ? line.price : null), (v) => ubah({ price: v, price_mode: v === null && line.type === 'sale' && !line.general ? 'catalog' : 'total' }), { uang: true })),
      ],
    h('button', { type: 'button', onclick: () => hapusBaris(line.id), class: 'inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-koral-tua' }, ikon('hapus', 'size-4.5'), 'Hapus baris'));
}

const tutupDraf = () => { Object.assign(S, { draf: null, kabar: null }); kerjakan(muatData); };

function layarCek(d) {
  const dariNota = d.source_type === 'receipt';
  const unggahan = d.receipt_preview?.kind === 'upload';
  const ketikSendiri = unggahan && !d.receipt_preview.read;
  const belum = d.rows.filter((r) => r.missing.length);
  const adaIsi = d.rows.length > 0;
  const selisih = d.receipt?.diff ?? 0;
  const tanpaHarga = d.rows.filter((r) => ['purchase', 'expense', null].includes(r.line.type) && (r.total === null || (S.lengket[r.id] ?? []).includes('price')));
  const baris = (kiri, kanan, kelas) => h('div', { class: 'flex justify-between gap-3' }, h('dt', null, kiri), h('dd', { class: cx('text-right font-semibold', kelas) }, kanan));
  const curiga = gabung(belum.map((r) => (r.line.name || 'yang kosong').toLowerCase()));

  return [
    area(`draf-${d.id}`,
      kepala('Cek hasil bacaan', ketikSendiri ? 'Ketik isi notanya, kode yang menghitung' : 'AI membaca, kamu periksa', tutupDraf),
      badan(
        dariNota ? nota(d.receipt_preview) : h('div', { class: 'rounded-2xl bg-es px-4 py-3.5' }, h('p', { class: 'text-[14px] text-laut-800' }, 'Kamu tulis'), h('p', { class: 'mt-0.5 text-[17px] leading-snug font-semibold break-words' }, `"${d.raw_input}"`)),
        d.notices.map((n) => kotak(n, { gambarIkon: 'info' })),
        adaIsi && kataAI(d.message),
        unggahan && kartu(null, isianAngka('total-nota', 'Total di nota', d.receipt_total, (v) => ubahDraf({ receipt_total: v }), { uang: true, awalan: 'Rp', petunjuk: 'Contoh: 160.000' })),
        adaIsi && kartu(null, h('ul', null, d.rows.map((r) => (S.ubah ? barisUbah(r) : barisBaca(r, tanpaHarga.length === 1 && tanpaHarga[0] === r))))),
        (S.ubah || unggahan || !adaIsi) && tombol('Tambah baris', tambahBarisKosong, { gambarIkon: 'tambah', kelas: 'w-full' }),
        adaIsi && kartu(null,
          h('h2', { class: 'text-[16px] font-semibold' }, 'Kalau disimpan'),
          h('dl', { class: 'mt-2 space-y-1.5 text-[16px]' },
            d.money_in > 0 && baris('Uang masuk', uangTeks(d.money_in), 'text-hijau'),
            d.money_out > 0 && baris('Uang keluar', uangTeks(d.money_out), 'text-keluar'),
            d.effects.map((e) => baris(`Stok ${e.name.toLowerCase()}`, e.after === null ? 'belum dihitung' : `${angka(e.before)} jadi ${angka(e.after)} ${e.unit}`, e.after < 0 ? 'text-koral-tua' : 'font-medium')),
            !d.money_in && !d.money_out && !d.effects.length && h('p', { class: 'text-[15px] text-redup' }, 'Belum ada yang berubah. Lengkapi dulu baris di atas.')),
          pilihanTanggal('tanggal-catatan', 'Dicatat untuk tanggal', d.date, (v) => ubahDraf({ date: v }), { kelas: 'mt-4' }),
          S.laporan.status[nomorHari(d.date)] === 'closed' && h('p', { class: 'mt-2 text-[14px] text-koral-tua' }, 'Tanggal ini ditandai tutup. Kalau disimpan, jadi hari tercatat.')))),

    h('div', { 'data-kunci': 'aksi', class: 'shrink-0 space-y-2.5 border-t border-garis bg-white px-4 py-3' },
      h('div', { 'aria-live': 'polite', class: 'empty:hidden' },
        d.receipt && selisih !== 0 && kotak([h('b', { class: 'font-semibold text-koral-tua' }, selisih > 0 ? `Selisih ${uangTeks(selisih)} dari total nota.` : `Jumlah barisnya lebih ${uangTeks(-selisih)} dari total nota.`), belum.length ? ` Coba cek bagian ${curiga}.` : ' Coba cek lagi jumlah dan harganya.'], { gaya: 'awas' }),
        d.receipt && selisih === 0 && kotak(`Cocok dengan total nota, ${uangTeks(d.receipt.total)}.`, { gaya: 'baik', gambarIkon: 'centang' }),
        d.stated && d.stated.diff !== 0 && !belum.length && kotak([h('b', { class: 'font-semibold text-koral-tua' }, `Kamu tulis total ${uangTeks(d.stated.total)}, hitungan kode ${uangTeks(d.stated.counted)}.`), ' Coba cek jumlah atau harganya.'], { gaya: 'awas' })),
      S.yakin ? h('div', { 'data-kunci': 'yakin', role: 'alert' }, h('p', { class: 'mb-2.5 text-[16px] leading-snug font-medium' }, 'Totalnya belum cocok. Tetap simpan?'),
        h('div', { class: 'grid grid-cols-2 gap-2.5' }, tombol('Cek lagi', () => { S.yakin = false; gambar(); }), tombol('Tetap simpan', () => putuskan('approved'), { gaya: 'utama' })))
        : h('div', { 'data-kunci': 'putusan', class: 'grid grid-cols-[auto_1fr_1.35fr] gap-2.5' },
          tombol('Tolak', () => putuskan('rejected')),
          tombol(S.ubah ? 'Selesai' : 'Ubah', () => { S.ubah = !S.ubah; gambar(); }, { 'aria-pressed': String(S.ubah) }),
          tombol(!adaIsi ? 'Isi dulu' : belum.length ? 'Lengkapi' : 'Simpan', adaIsi ? simpanCatatan : tambahBarisKosong, { gaya: 'utama' }))),
  ];
}

/* ================================================================== */
/* 8. Tab Stok & Belanja (F4) dan layar "Saran belanja" (F5, F6)       */
/* ================================================================== */

const WARNA_STATUS = { Aman: 'hijau', Menipis: 'peach', Habis: 'peach', 'Belum dihitung': 'abu' };
const kapanHabis = (d) => (d === null ? 'Belum ada catatan laku' : d < 1 ? 'Habis hari ini' : `Habis dalam ${Math.floor(d)} hari`);

function barisStok(p) {
  const kode = `stok-${p.id}`;
  const buka = !!S.buka[kode];
  const aman = p.status === 'Aman' || p.status === 'Belum dihitung';
  const satuan = Object.entries(p.unit_conversions).map(([u, n]) => `1 ${u} = ${angka(n)} ${p.base_unit}`).join(', ');
  const info = (label, isi) => h('div', null, h('dt', { class: 'inline text-redup' }, `${label}: `), h('dd', { class: 'inline' }, isi));
  return h('li', { 'data-kunci': kode, class: 'border-t border-garis first:border-t-0' },
    h('button', { type: 'button', 'aria-expanded': String(buka), onclick: () => bentangkan(kode), class: 'w-full py-3.5 text-left' },
      h('span', { class: 'flex items-start justify-between gap-3' },
        h('span', { class: 'min-w-0' },
          h('span', { class: 'block text-[17px] leading-snug font-semibold break-words' }, p.name),
          h('span', { class: 'mt-0.5 block text-[15px] text-redup' }, p.current_stock === null ? 'Stok belum pernah dihitung' : `Sisa ${angka(p.current_stock)} ${p.base_unit}`)),
        h('span', { class: 'flex shrink-0 items-center gap-1.5' }, lencana(p.status, WARNA_STATUS[p.status]), ikon('bawah', cx('size-5 text-redup transition-transform', buka && 'rotate-180')))),
      h('span', { class: 'mt-2 block h-1.5 overflow-hidden rounded-full bg-[#E3EBF0]', 'aria-hidden': 'true' },
        h('span', { class: cx('block h-full rounded-full', aman ? 'bg-hijau' : 'bg-koral'), style: `width:${Math.min(100, (p.days_left ?? 0) * 10)}%` })),
      h('span', { class: 'mt-1.5 flex justify-between gap-3 text-[14px] text-redup' }, h('span', null, `Laku ${angka(p.avg_daily_sales, 1)} per hari`),
        h('span', { class: aman ? null : 'font-semibold text-koral-tua' }, p.status === 'Habis' ? 'Sudah habis' : kapanHabis(p.days_left)))),
    buka && h('dl', { class: 'mb-4 space-y-1.5 rounded-xl bg-latar p-3.5 text-[15px]' },
      info('Kecepatan laku', `${angka(p.sold)} ${p.base_unit} dalam ${p.sold_days} hari tercatat`),
      info('Kamus satuan', satuan || `belum ada, baru dijual per ${p.base_unit}`),
      info('Harga beli terakhir', p.last_buy_price ? angka(p.last_buy_price) : 'belum ada'),
      info('Harga jual', p.sell_price ? angka(p.sell_price) : 'belum ada')));
}

function tabStok() {
  return area('stok', kepala('Stok & belanja', 'Sisa barang dan saran belanja'), badan(
    kartu(null,
      h('form', { onsubmit: (e) => { e.preventDefault(); mintaSaran(S.uang); } },
        h('label', { for: 'uang-belanja', class: 'block text-[17px] font-semibold' }, 'Mau belanja? Uangmu berapa?'),
        h('input', { id: 'uang-belanja', type: 'text', autocomplete: 'off', enterkeyhint: 'go', maxlength: '300', value: S.uang, placeholder: 'Contoh: uangku 200 ribu', oninput: (e) => { S.uang = e.target.value; },
          class: 'mt-2 min-h-13 w-full rounded-xl border-[1.5px] border-[#A9C6D8] bg-white px-3.5 text-[17px] placeholder:text-[#6B8596] focus:border-laut-700' }),
        tombol(S.sibuk ? 'Menghitung' : 'Minta saran', null, { gaya: 'utama', type: 'submit', kelas: 'mt-3 w-full' })),
      S.tanyaUang && h('div', { class: 'mt-3 rounded-xl bg-[#FFF4EF] p-3', role: 'alert' }, tanya(`${angka(S.tanyaUang.typed)} itu berapa rupiah?`),
        deretPilihan(S.tanyaUang.options.map((n) => pilihan(rupiah(n), () => mintaSaran(S.tanyaUang.text, n))))),
      S.pesan.stok && kotak(S.pesan.stok, { gambarIkon: 'info', kelas: 'mt-3', role: 'status' }),
      h('p', { class: 'mt-4 mb-2 text-[14px] text-redup' }, 'Atau coba langsung:'),
      deretPilihan(['Uangku 200 ribu', 'Modal hari ini cuma 100 ribu'].map((t) => pilihan(t, () => mintaSaran(t))))),
    kartu(null,
      h('div', { class: 'mb-1 flex items-baseline justify-between gap-3' }, h('h2', { class: 'text-[18px] font-semibold' }, 'Stok barang'), h('p', { class: 'text-[14px] text-redup' }, `${S.stok.products.length} barang, ${S.stok.low} menipis`)),
      h('ul', null, S.stok.products.map(barisStok)),
      h('p', { class: 'mt-2 text-[14px] leading-snug text-redup' }, `Menipis artinya stok kurang dari ${S.stok.cover_days} hari. Ketuk barang untuk lihat hitungannya.`))));
}

function ubahJumlah(item, qty) {
  const barang = S.draf?.plan?.items.find((i) => i.product_id === item.product_id);
  if (!barang) return;
  barang.qty = Math.max(0, qty ?? 0);
  drafBerubah();
}

function barisSaran(i) {
  const bulat = 'grid size-11 place-items-center rounded-xl bg-es text-laut-800';
  return h('li', { 'data-kunci': `beli-${i.product_id}`, class: 'rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(10,61,98,0.07)]' },
    h('div', { class: 'flex items-center justify-between gap-3' },
      h('p', { class: 'min-w-0 text-[18px] leading-snug font-semibold' }, i.name),
      S.ubah ? h('div', { 'data-kunci': 'atur', class: 'flex shrink-0 items-center gap-1.5' },
        h('button', { type: 'button', 'aria-label': `Kurangi ${i.name}`, onclick: () => ubahJumlah(i, i.qty - i.step), class: bulat }, ikon('kurang')),
        isianAngka(`belanja-${i.product_id}`, `Jumlah ${i.name}`, i.qty, (v) => ubahJumlah(i, v), { sembunyi: true, kelas: 'w-18', kelasIsian: 'px-1 text-center font-bold' }),
        h('button', { type: 'button', 'aria-label': `Tambah ${i.name}`, onclick: () => ubahJumlah(i, i.qty + i.step), class: bulat }, ikon('tambah')))
        : h('p', { class: 'grid h-10 min-w-14 shrink-0 place-items-center rounded-xl border-2 border-laut-700 px-2 text-[18px] font-bold text-laut-800' }, angka(i.qty))),
    h('div', { class: 'mt-2 flex items-baseline justify-between gap-3' },
      h('p', { class: 'text-[15px] leading-snug text-redup' }, `${kapanHabis(i.days_left)}${i.qty < i.want ? `. Butuh ${angka(i.want)}, dibeli ${angka(i.qty)} dulu` : ''}`),
      h('p', { class: 'shrink-0 text-[18px] font-semibold' }, uangTeks(i.cost))),
    h('p', { class: 'text-[14px] text-redup' }, `${angka(i.qty)} ${i.unit} x ${angka(i.price)}, harga beli terakhir`));
}

function barisTunda(i, plan) {
  const dipilih = plan.items.filter((x) => x.qty > 0);
  const muat = plan.left >= i.min_cost || !dipilih.length;
  const pilih = S.tukar?.id === i.product_id;
  return h('li', { 'data-kunci': `tunda-${i.product_id}`, class: 'border-t border-[#F3CFC2] py-3 first:border-t-0 first:pt-0 last:pb-0' },
    h('div', { class: 'flex items-start justify-between gap-3' },
      h('div', { class: 'min-w-0' }, h('p', { class: 'text-[16px] font-semibold text-tinta' }, i.name), h('p', { class: 'text-[14px] leading-snug' }, i.postpone_reason)),
      h('button', { type: 'button', 'aria-expanded': muat ? null : String(pilih), onclick: () => { if (muat) tukarBarang(i.product_id, null); else { S.tukar = pilih ? null : { id: i.product_id }; gambar(); } }, class: 'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 text-[15px] font-semibold text-laut-800' },
        ikon(muat ? 'tambah' : 'tukar', 'size-4.5'), muat ? 'Masukkan' : 'Tukar')),
    pilih && !muat && h('div', { class: 'mt-2.5' }, h('p', { class: 'mb-2 text-[15px] font-medium text-tinta' }, 'Tukar dengan barang mana?'),
      deretPilihan(dipilih.map((x) => pilihan(`${x.name}, ${uangTeks(x.cost)}`, () => tukarBarang(i.product_id, x.product_id))))),
    pilih && S.tukar.pesan && h('p', { class: 'mt-2 text-[14px] font-semibold text-koral-tua', role: 'alert' }, S.tukar.pesan));
}

function layarSaran(d) {
  const { plan } = d;
  const tampil = (i) => i.qty > 0 || S.ditahan.includes(i.product_id); // barang yang jumlahnya sedang diubah tidak meloncat ke "Ditunda"
  const ditunda = plan.items.filter((i) => !tampil(i));
  const lewat = plan.over > 0;
  const terbatas = plan.mode !== 'cukup';
  const gantiMode = () => {
    S.ditahan = S.ubah ? [] : plan.items.filter((i) => i.qty > 0).map((i) => i.product_id);
    S.ubah = !S.ubah;
    gambar();
  };
  return [
    area(`draf-${d.id}`, kepala('Saran belanja', 'Belum disimpan, cek dulu ya', tutupDraf), badan(
      h('div', { class: 'rounded-2xl bg-es px-4 py-3.5' }, h('p', { class: 'text-[14px] text-laut-800' }, 'Kamu bilang'), h('p', { class: 'mt-0.5 text-[18px] leading-snug font-semibold break-words' }, `"${d.raw_input}"`)),
      kataAI(d.message),
      h('ul', { class: 'space-y-3 empty:hidden' }, plan.items.filter(tampil).map(barisSaran)),
      ditunda.length > 0 && h('section', { class: 'rounded-2xl bg-peach p-4 text-bata' }, h('h2', { class: 'mb-2 text-[17px] font-semibold text-koral-tua' }, 'Ditunda dulu'), h('ul', null, ditunda.map((i) => barisTunda(i, plan)))),
      kartu(null,
        h('p', { class: 'text-[15px] leading-snug' }, `Kalau setuju, belanja ini dicatat: stok bertambah dan uang keluar bertambah ${uangTeks(plan.total)}.`),
        pilihanTanggal('tanggal-belanja', 'Dicatat untuk tanggal', d.date, (v) => ubahDraf({ date: v }), { kelas: 'mt-3' })))),
    h('div', { 'data-kunci': 'aksi', class: 'shrink-0 space-y-2.5 border-t border-garis bg-white px-4 py-3' },
      h('div', { 'aria-live': 'polite', class: 'flex items-center justify-between gap-3' },
        h('div', { class: 'min-w-0' }, h('p', { class: 'text-[19px] leading-tight font-bold' }, `Total ${uangTeks(plan.total)}`),
          h('p', { class: cx('text-[15px] leading-snug', lewat ? 'font-semibold text-koral-tua' : 'text-redup') }, lewat ? `Lewat ${uangTeks(plan.over)} dari uangmu. Kurangi dulu, ya.` : `Sisa uang ${uangTeks(plan.left)}`)),
        lencana(lewat ? 'Lewat batas' : terbatas ? 'Diprioritaskan (Modal Terbatas)' : 'Cukup', lewat || terbatas ? 'peach' : 'hijau', 'max-w-36 text-center')),
      h('div', { class: 'grid grid-cols-[auto_1fr_1.35fr] gap-2.5' },
        tombol('Tolak', () => putuskan('rejected')), tombol(S.ubah ? 'Selesai' : 'Ubah', gantiMode, { 'aria-pressed': String(S.ubah) }), tombol('Setuju', () => putuskan('approved'), { gaya: 'utama' }))),
  ];
}

/* ================================================================== */
/* 9. Tab Laporan (F7, F8)                                             */
/* ================================================================== */

const GAYA_HARI = {
  recorded: ['bg-hijau-muda text-hijau', 'tercatat'],
  empty: ['bg-peach text-koral-tua', 'kosong'],
  forgot_logged: ['bg-peach text-koral-tua outline-2 -outline-offset-2 outline-dashed outline-[#E08A6D]', 'lupa dicatat'],
  unresolved: ['bg-peach text-koral-tua outline-2 -outline-offset-2 outline-dashed outline-[#E08A6D]', 'belum jelas'],
  closed: ['bg-es text-laut-800', 'tutup'],
};
const PENAFIAN = 'Laporan ini membantu merapikan rekam jejak usaha. Pinjaman tidak dijanjikan pasti cair, karena itu tetap keputusan bank atau lembaga keuangan.';

function kartuUang(label, nilai, warna, jenis) {
  return kartu('flex flex-wrap items-center justify-between gap-x-3',
    h('h2', { class: 'w-full text-[15px] font-medium text-redup' }, label),
    h('p', { class: cx('text-[28px] leading-tight font-bold', warna) }, uangTeks(nilai)),
    h('button', { type: 'button', 'aria-label': `Lihat bukti ${label.toLowerCase()}`, onclick: () => bukaBukti(jenis), class: '-mr-2 -my-1.5 min-h-11 shrink-0 rounded-xl px-2 text-[15px] font-semibold text-laut-700 hover:bg-es' }, 'Lihat bukti'));
}

function tabLaporan() {
  const r = S.laporan;
  const { label } = r.period;
  const kosong = r.empty.length + r.forgot.length + r.unresolved.length;
  const warna = (kelas, teks) => h('span', { class: 'inline-flex items-center gap-1.5' }, h('i', { class: cx('size-3 rounded', kelas) }), teks);
  const ditandai = [r.forgot.length > 0 && `Tanggal ${r.ranges.forgot} ditandai lupa dicatat.`, r.unresolved.length > 0 && `Tanggal ${r.ranges.unresolved} ditandai belum jelas.`].filter(Boolean);
  return area('laporan', kepala(`Laporan ${label}`, r.changed ? 'Data diperbarui' : 'Data contoh'), badan(
    kartuUang('Uang masuk', r.cash_in, 'text-hijau', 'cash_in'),
    kartuUang('Uang keluar', r.cash_out, 'text-keluar', 'cash_out'),
    kartuUang('Selisih uang, bukan laba bersih', r.diff, 'text-tinta', 'difference'),
    kartu(null,
      h('div', { class: 'flex items-baseline justify-between gap-3' }, h('h2', { class: 'text-[20px] font-bold' }, `${r.percent}% tercatat`), h('p', { class: 'text-right text-[15px] text-redup' }, `${r.recorded} dari ${r.open_days} hari${r.closed.length ? ' buka' : ''}`)),
      h('ol', { class: 'mt-3 grid grid-cols-10 gap-1', 'aria-label': `Kalender ${label}` }, Object.entries(r.status).map(([d, s]) => h('li', null,
        h('button', { type: 'button', 'aria-label': `${d} ${label}, ${GAYA_HARI[s][1]}`, onclick: () => bukaHari(isoDari(d)), class: cx('grid h-10 w-full place-items-center rounded-lg text-[14px] font-semibold', GAYA_HARI[s][0]) }, d)))),
      h('p', { class: 'mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-redup' }, warna('bg-[#BFE3CD]', `Tercatat ${r.recorded}`), kosong > 0 && warna('bg-[#F6BFAB]', `Kosong ${kosong}`), r.closed.length > 0 && warna('bg-[#B5D5E9]', `Tutup ${r.closed.length}`)),
      ditandai.length > 0 && h('p', { class: 'mt-2 text-[14px] leading-snug text-redup' }, `${ditandai.join(' ')} Tetap dihitung kosong.`)),
    r.empty.length > 0 && h('section', { class: 'rounded-2xl bg-peach p-4' },
      h('p', { class: 'text-[17px] leading-snug font-semibold text-koral-tua' }, `Tanggal ${r.ranges.empty} kosong. Tutup atau lupa mencatat?`),
      h('div', { class: 'mt-3 grid grid-cols-2 gap-2.5' }, tombol('Warung tutup', () => tandaiHari(r.empty.map(isoDari), 'closed')), tombol('Lupa mencatat', () => bukaLembar({ jenis: 'lupa', daftar: r.empty.map(isoDari) }))),
      h('p', { class: 'mt-3 text-[14px] leading-snug text-bata' }, 'AI tidak mengisi atau memperkirakan sendiri tanggal yang kosong.')),
    h('div', null,
      tombol('Cetak / unduh ringkasan (PDF)', cetak, { gambarIkon: 'cetak', kelas: 'w-full' }),
      h('button', { type: 'button', onclick: () => bukaLembar({ jenis: 'ringkasan' }), class: 'min-h-12 w-full text-[15px] font-semibold text-laut-700 underline underline-offset-4' }, 'Lihat isi ringkasannya')),
    h('p', { class: 'px-1 text-[14px] leading-snug text-redup' }, PENAFIAN)));
}

/** Isi ringkasan 1 halaman. Dipakai di lembar pratinjau dan saat dicetak. */
function halamanRingkasan() {
  const r = S.laporan;
  const tanggal = (teks) => (teks ? `tanggal ${teks}` : 'tidak ada');
  const daftar = (judul, isi) => h('section', null, h('h4', null, judul), h('dl', null, isi.map(([kiri, kanan, kelas]) => h('div', { class: kelas }, h('dt', null, kiri), h('dd', null, kanan)))));
  return h('article', { class: 'ringkasan' },
    h('header', null, h('h3', null, `Ringkasan usaha ${r.period.label} ${r.period.year}`), h('p', { class: 'halus' }, `${S.status.business.name}, ${r.changed ? 'data contoh yang sudah diperbarui' : 'data contoh'}. Dibuat dengan Cek Ombak.`)),
    h('div', { class: 'bagian' },
      daftar('Arus uang', [['Uang masuk', uangTeks(r.cash_in), 'masuk'], ['Belanja stok', uangTeks(r.purchases), 'keluar'], ['Biaya harian', uangTeks(r.expenses), 'keluar'], ['Uang keluar', uangTeks(r.cash_out), 'keluar'], ['Selisih uang', uangTeks(r.diff), 'tebal']]),
      daftar('Kelengkapan catatan', [['Hari tercatat', `${r.recorded} dari ${r.open_days} hari${r.closed.length ? ' buka' : ''}`], ['Kelengkapan', `${r.percent}%`, 'tebal'], ['Hari tutup', tanggal(r.ranges.closed)], ['Lupa dicatat', tanggal(r.ranges.forgot)], ['Belum jelas', tanggal([r.ranges.unresolved, r.ranges.empty].filter(Boolean).join(', '))]]),
      daftar('Barang yang laku', r.top.map((b) => [b.qty ? `${b.name}, ${angka(b.qty)} ${b.unit}` : b.name, uangTeks(b.total)])),
      daftar('Biaya harian', r.expense_list.length ? r.expense_list.map((b) => [b.count > 1 ? `${b.name}, ${b.count} kali` : b.name, uangTeks(b.total)]) : [['Belum ada biaya', '-']])),
    h('footer', { class: 'halus' },
      h('p', null, 'Selisih uang bukan laba bersih, karena stok yang belum laku dan tenaga pemilik belum dihitung.'),
      h('p', null, 'Setiap angka berasal dari catatan harian dan nota yang sudah diperiksa pemilik.'),
      h('p', null, PENAFIAN)));
}

/* ================================================================== */
/* 10. Tab Riwayat AI (F9)                                             */
/* ================================================================== */

const SUMBER = { text: 'Catatan ketikan', receipt: 'Nota belanja', budget_query: 'Uang belanja', missing_day: 'Hari kosong' };
const LANGKAH = { 'ai_parser.py': ['membaca', 'bg-laut-700'], 'math_engine.py': ['menghitung', 'bg-laut-900'], 'approval_gate.py': ['keputusan pemilik', 'bg-koral-tua'] };

function kartuRiwayat(l) {
  const kode = `log-${l.id}`;
  const buka = !!S.buka[kode];
  const menunggu = l.user_decision === null;
  const langkah = (nomor, gaya, judul, ket, isi) => h('li', { class: 'flex gap-3' }, h('span', { class: cx('grid size-7 shrink-0 place-items-center rounded-full text-[14px] font-bold', gaya) }, nomor),
    h('div', { class: 'min-w-0' }, h('p', { class: 'text-[15px] font-semibold' }, judul, h('span', { class: 'font-normal text-redup' }, `, ${ket}`)), h('p', { class: 'text-[15px] leading-snug break-words' }, isi)));
  const kutip = l.source_type === 'text' || l.source_type === 'budget_query';
  const kartuIni = kartu('space-y-3',
    h('div', null,
      h('div', { class: 'flex items-start justify-between gap-3' }, h('p', { class: 'pt-0.5 text-[14px] text-redup' }, `${SUMBER[l.source_type]}, ${jam(l.timestamp)}`),
        lencana(l.user_decision ?? 'Menunggu keputusan', menunggu ? 'peach' : /setujui/i.test(l.user_decision) ? 'hijau' : 'abu')),
      h('p', { class: 'mt-1 text-[17px] leading-snug font-semibold break-words' }, kutip ? `"${l.user_input}"` : l.user_input)),
    h('ol', { class: 'space-y-3' },
      l.steps.map((s, i) => langkah(i + 1, cx('text-white', LANGKAH[s.module][1]), s.module, `${LANGKAH[s.module][0]}${s.module === 'approval_gate.py' && l.decided_at ? ` pukul ${jam(l.decided_at)}` : ''}`, s.text)),
      menunggu && langkah(l.steps.length + 1, 'border-2 border-dashed border-koral-tua text-koral-tua', 'approval_gate.py', 'menunggu pemilik', 'Pilih Setuju, Ubah, atau Tolak. Stok dan laporan belum berubah.')),
    menunggu && tombol('Buka drafnya', () => kerjakan(async () => bukaDraf(await api(`/api/drafts/${l.related_draft_id}`))), { gaya: 'lembut', kelas: 'w-full' }),
    l.backend_calc_trace_json.length > 0 && h('div', null,
      h('button', { type: 'button', 'aria-expanded': String(buka), onclick: () => bentangkan(kode), class: 'flex min-h-11 w-full items-center justify-between gap-2 text-left text-[15px] font-semibold text-laut-700' }, `${buka ? 'Tutup' : 'Lihat'} hitungan kode (${l.backend_calc_trace_json.length} baris)`, ikon('bawah', cx('size-5 transition-transform', buka && 'rotate-180'))),
      buka && h('ol', { class: 'space-y-1 rounded-xl bg-laut-950 px-3.5 py-3 font-mono text-[13px] leading-snug text-[#D6EAF6]' }, l.backend_calc_trace_json.map((t) => h('li', { class: 'pl-3 -indent-3 break-words' }, t)))));
  kartuIni.dataset.kunci = kode;
  return kartuIni;
}

function tabRiwayat() {
  const { ai } = S.status;
  return area('riwayat', kepala('Riwayat AI', 'Siapa membaca, menghitung, memutuskan'), badan(
    S.riwayat.length ? S.riwayat.map(kartuRiwayat) : kartu('space-y-3',
      h('p', { class: 'text-[18px] font-semibold' }, 'Belum ada riwayat'),
      h('p', { class: 'text-[16px] leading-snug' }, 'Setiap kali kamu mencatat atau minta saran, langkahnya muncul di sini: apa yang dibaca AI, apa yang dihitung kode, dan apa yang kamu putuskan.'),
      tombol('Coba satu catatan', SKENARIO[0].jalan, { gaya: 'utama', kelas: 'w-full' })),
    h('p', { class: 'px-1 text-[14px] leading-snug text-redup' }, `${ai.mode === 'live' ? `Kalimat dan foto dibaca ${ai.detail} lewat API.` : `Kalimat dibaca Parser Cadangan Lokal (${ai.detail}).`} Hitungannya selalu dikerjakan kode Python, jadi hasilnya sama untuk angka yang sama.`)));
}

/* ================================================================== */
/* 11. Lembar yang naik dari bawah                                     */
/* ================================================================== */

function lembarDasar(judul, sub, isi, aksi) {
  return h('div', { 'data-kunci': `lembar-${S.lembar.jenis}`, class: 'absolute inset-0 z-40 flex flex-col justify-end' },
    h('button', { type: 'button', tabindex: '-1', 'aria-label': 'Tutup', onclick: tutupLembar, class: 'tirai absolute inset-0 cursor-default bg-laut-950/60' }),
    h('section', { id: 'lembar-isi', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': judul, class: 'lembar relative flex max-h-[90%] flex-col rounded-t-3xl bg-white outline-none' },
      h('div', { class: 'flex shrink-0 items-start justify-between gap-3 px-5 pt-5 pb-3' },
        h('div', { class: 'min-w-0' }, h('h2', { class: 'text-[21px] leading-tight font-semibold' }, judul), sub && h('p', { class: 'mt-1 text-[15px] text-redup' }, sub)),
        h('button', { type: 'button', 'aria-label': 'Tutup', onclick: tutupLembar, class: '-mt-1.5 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-redup hover:bg-latar' }, ikon('tutup', 'size-6'))),
      h('div', { class: 'gulir relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6' }, ...isi),
      aksi && h('div', { class: 'shrink-0 border-t border-garis px-5 py-3' }, aksi)));
}

/** Satu transaksi, bisa dibuka sampai ke kalimat asli atau notanya. */
function buktiTransaksi(t, tanpaTanggal) {
  const kode = `tx-${t.id}`;
  const buka = !!S.buka[kode];
  const [label, warna] = JENIS[t.type];
  const rusak = t.type === 'damaged';
  const isiBarang = (i) => (i.qty === null ? '' : `${i.factor !== 1 && i.typed_qty ? `${angka(i.typed_qty)} ${i.typed_unit} = ` : ''}${angka(i.qty)} ${i.unit}${i.unit_price ? ` x ${angka(i.unit_price)}` : ''}${i.from_left ? ` (stok ${angka(i.from_left.expected)}, sisa ${angka(i.from_left.left)})` : ''}`);
  return h('li', { 'data-kunci': kode, class: 'border-t border-garis first:border-t-0' },
    h('button', { type: 'button', 'aria-expanded': String(buka), onclick: () => bentangkan(kode), class: 'flex min-h-14 w-full items-center justify-between gap-3 py-2.5 text-left' },
      h('span', { class: 'min-w-0' }, h('span', { class: 'flex items-center gap-2 text-[16px] font-semibold' }, !tanpaTanggal && tanggalPendek(t.date), lencana(label, warna)), h('span', { class: 'mt-0.5 block truncate text-[14px] text-redup' }, t.items.map((i) => i.name.toLowerCase()).join(', '))),
      h('span', { class: 'flex shrink-0 items-center gap-1 text-[16px] font-semibold' }, rusak ? '-' : uangTeks(t.total_amount), ikon('bawah', cx('size-5 text-redup transition-transform', buka && 'rotate-180')))),
    buka && h('div', { class: 'mb-4 space-y-3 rounded-xl bg-latar p-3.5' },
      t.receipt_preview ? nota(t.receipt_preview) : h('div', null, h('p', { class: 'text-[14px] text-redup' }, t.draft_type === 'shopping_plan' ? 'Saran belanja yang disetujui' : 'Catatan asli'), h('p', { class: 'text-[16px] leading-snug font-medium break-words' }, `"${t.raw_evidence_text}"`)),
      h('ul', { class: 'space-y-1.5 text-[15px]' }, t.items.map((i) => h('li', { class: 'flex justify-between gap-3' },
        h('span', { class: 'min-w-0' }, i.name, h('span', { class: 'block text-[14px] text-redup empty:hidden' }, isiBarang(i))), h('span', { class: 'shrink-0 font-medium' }, rusak ? 'tanpa uang' : uangTeks(i.total)))))));
}

function lembarBukti({ kind, isi, saring }) {
  const { label, year } = S.status.period;
  if (kind === 'difference') {
    const baris = (kiri, kanan, warna) => h('div', { class: 'flex items-center justify-between gap-3' }, h('dt', null, kiri), h('dd', { class: cx('font-semibold', warna) }, kanan));
    return lembarDasar('Bukti selisih uang', `${label} ${year}`, [
      h('dl', { class: 'space-y-3 text-[17px]' }, baris('Uang masuk', uangTeks(isi.cash_in), 'text-hijau'), baris('Dikurangi uang keluar', uangTeks(isi.cash_out), 'text-keluar'),
        h('div', { class: 'flex items-center justify-between gap-3 border-t border-garis pt-3' }, h('dt', { class: 'font-semibold' }, 'Selisih uang'), h('dd', { class: 'text-[20px] font-bold' }, uangTeks(isi.diff)))),
      kotak('Ini bukan laba bersih. Barang yang belum laku masih ada di stok, dan tenaga pemilik belum dihitung.', { gambarIkon: 'info', kelas: 'mt-4' }),
      h('div', { class: 'mt-4 grid grid-cols-2 gap-2.5' }, tombol('Bukti masuk', () => bukaBukti('cash_in')), tombol('Bukti keluar', () => bukaBukti('cash_out')))]);
  }
  const masuk = kind === 'cash_in';
  const daftar = isi.transactions.filter((t) => saring === 'semua' || t.type === saring);
  const jumlah = { semua: isi.total, purchase: isi.purchases, expense: isi.expenses }[saring];
  const tab = (k, teks) => pilihan(teks, () => { S.lembar.saring = k; gambar(); }, { aktif: saring === k });
  return lembarDasar(masuk ? 'Bukti uang masuk' : 'Bukti uang keluar', `${daftar.length} catatan, jumlahnya ${uangTeks(jumlah)}`, [
    !masuk && h('div', { class: 'mb-2 flex flex-wrap gap-2' }, tab('semua', 'Semua'), tab('purchase', `Belanja ${uangTeks(isi.purchases)}`), tab('expense', `Biaya ${uangTeks(isi.expenses)}`)),
    h('ul', null, daftar.map((t) => buktiTransaksi(t)))]);
}

function lembarHari({ iso, isi }) {
  const status = S.laporan.status[nomorHari(iso)];
  const daftar = isi.transactions;
  const ket = { recorded: `${daftar.length} catatan`, empty: 'Belum ada catatan', forgot_logged: 'Ditandai lupa dicatat', unresolved: 'Ditandai belum jelas', closed: 'Ditandai tutup' }[status];
  const lebar = { kelas: 'w-full' };
  return lembarDasar(tanggalLengkap(iso), ket, [
    daftar.length > 0 ? h('ul', null, daftar.map((t) => buktiTransaksi(t, true))) : h('div', { class: 'space-y-2.5' },
      h('p', { class: 'text-[16px] leading-snug' }, status === 'closed' ? 'Hari tutup tidak dihitung sebagai hari kosong.' : 'Warungnya tutup, atau ada catatan yang terlewat?'),
      status !== 'closed' && tombol('Warung tutup', () => tandaiHari([iso], 'closed'), lebar),
      status !== 'empty' && tombol('Batalkan tanda', () => tandaiHari([iso], null), lebar)),
    tombol(daftar.length ? 'Tambah catatan' : 'Catat sekarang', () => catatUntuk(iso), { gaya: daftar.length ? 'kedua' : 'utama', gambarIkon: 'catat', kelas: 'mt-3 w-full' })]);
}

const lembarLupa = ({ daftar }) => lembarDasar('Mau catat yang mana?', 'Pilih tanggalnya, lalu tulis seingatmu. Yang tidak ingat jangan ditebak.', [
  h('div', { class: 'space-y-2.5' },
    daftar.map((iso) => tombol(`Catat ${nomorHari(iso)} ${S.status.period.label}`, () => catatUntuk(iso), { gambarIkon: 'catat', kelas: 'w-full justify-start' })),
    h('button', { type: 'button', onclick: () => tandaiHari(daftar, 'unresolved'), class: 'min-h-12 w-full text-[16px] font-semibold text-laut-700 underline underline-offset-4' }, 'Sudah tidak ingat, tandai belum jelas'))]);

const lembarRingkasan = () => lembarDasar('Ringkasan 1 halaman', 'Isi yang sama dengan yang dicetak',
  [h('div', { class: 'rounded-xl border border-garis p-4' }, halamanRingkasan())], tombol('Cetak / simpan PDF', cetak, { gaya: 'utama', gambarIkon: 'cetak', kelas: 'w-full' }));

function fakta() {
  return h('div', { class: 'rounded-2xl bg-koral-tua p-4 text-white' },
    h('p', { class: 'text-[40px] leading-none font-bold' }, '3,51%'),
    h('p', { class: 'mt-2 text-[16px] leading-snug' }, 'UMKM di Indonesia yang punya laporan keuangan, menurut OJK.'),
    h('a', { href: 'https://finance.detik.com/berita-ekonomi-bisnis/d-8613498/ojk-ungkap-cuma-3-51-umkm-punya-laporan-keuangan-bikin-susah-dapat-kredit/amp', target: '_blank', rel: 'noreferrer', class: 'mt-1.5 inline-block text-[14px] underline underline-offset-4' }, 'detikFinance, 11 Agustus 2026'));
}

const daftarSkenario = (gelap) => h('ul', { class: 'space-y-2.5' }, SKENARIO.map((s) => h('li', null,
  h('button', { type: 'button', onclick: s.jalan, class: cx('w-full rounded-2xl px-4 py-3 text-left transition-colors', gelap ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-latar hover:bg-es') },
    h('span', { class: 'block text-[16px] font-semibold' }, s.judul), h('span', { class: cx('mt-0.5 block text-[14px] leading-snug', gelap ? 'text-white/80' : 'text-redup') }, s.isi)))));

function lembarTentang() {
  const { ai, period } = S.status;
  return lembarDasar('Cek Ombak', 'Satu catatan kecil, manfaat besar', [
    h('p', { class: 'text-[16px] leading-snug' }, 'Asisten AI yang mengubah nota dan catatan usaha menjadi keputusan hari ini dan laporan untuk nanti. AI memahami omongan, kode menghitung, pemilik memutuskan.'),
    h('div', { class: 'mt-4' }, fakta()),
    h('h3', { class: 'mt-6 mb-2.5 text-[18px] font-semibold' }, 'Coba lima skenario'),
    daftarSkenario(false),
    h('p', { class: 'mt-5 text-[14px] leading-snug text-redup' }, `Dibuat Tim Cek Ombak (Gio, Mario, Maxi) untuk Tech League 2026. Warungnya contoh, dan "hari ini" di aplikasi adalah ${tanggalLengkap(period.today).split(', ')[1]}. Mode AI: ${ai.label} (${ai.detail}).`)]);
}

const LEMBAR = { bukti: lembarBukti, hari: lembarHari, lupa: lembarLupa, ringkasan: lembarRingkasan, tentang: lembarTentang };

/* ================================================================== */
/* 12. Menggambar semuanya                                             */
/* ================================================================== */

const TAB = [['catat', 'Catat', 'catat', tabCatat], ['stok', 'Stok & Belanja', 'belanja', tabStok], ['laporan', 'Laporan', 'laporan', tabLaporan], ['riwayat', 'Riwayat AI', 'riwayat', tabRiwayat]];
let layarTerakhir = '';
let fokusSebelumLembar = null;

function gambar() {
  if (!S.status) return;
  const isi = S.draf ? (S.draf.plan ? layarSaran : layarCek)(S.draf) : [TAB.find(([id]) => id === S.tab)[3]()];
  tempelAnak($('isi'), isi);

  $('menu').hidden = !!S.draf;
  tempelAnak($('menu'), TAB.map(([id, label, gambarTab]) => h('button', { type: 'button', 'aria-current': S.tab === id ? 'page' : null, onclick: () => bukaTab(id), class: cx('relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[13px] leading-none font-medium', S.tab === id ? 'text-laut-700' : 'text-redup hover:text-tinta') },
    h('span', { class: cx('grid h-7 w-12 place-items-center rounded-full', S.tab === id && 'bg-es') }, ikon(gambarTab, 'size-[22px]')), label,
    id === 'catat' && S.menunggu.length > 0 && h('span', { class: 'absolute top-0.5 left-1/2 ml-3 grid h-5 min-w-5 place-items-center rounded-full bg-koral-tua px-1 text-[13px] leading-none font-bold text-white' }, h('span', { class: 'sr-only' }, 'draf menunggu: '), S.menunggu.length))));

  // Lembar: selama terbuka, layar di belakangnya tidak bisa disentuh
  const terbuka = !!$('lembar-isi');
  tempelAnak($('lembar'), S.lembar ? [LEMBAR[S.lembar.jenis](S.lembar)] : []);
  for (const id of ['isi', 'menu']) $(id).inert = !!S.lembar;
  if (S.lembar && !terbuka) { fokusSebelumLembar = document.activeElement; $('lembar-isi').focus(); }
  if (!S.lembar && terbuka) { if (fokusSebelumLembar?.isConnected) fokusSebelumLembar.focus({ preventScroll: true }); fokusSebelumLembar = null; }

  $('kabar').style.bottom = S.draf ? '172px' : '84px';
  tempelAnak($('kabar'), S.kabar ? [h('div', { class: cx('kabar pointer-events-auto flex items-center gap-2 rounded-2xl py-2 pr-1.5 pl-4 text-[15px] leading-snug font-medium text-white shadow-[0_8px_24px_rgba(4,22,36,0.35)]', S.kabar.awas ? 'bg-koral-tua' : 'bg-laut-950') },
    S.kabar.proses && h('i', { class: 'size-2.5 shrink-0 animate-pulse rounded-full bg-koral' }),
    h('p', { class: cx('min-w-0 flex-1', S.kabar.proses ? 'py-2.5' : 'py-1') }, S.kabar.teks),
    S.kabar.laporan && h('button', { type: 'button', onclick: () => bukaTab('laporan'), class: 'min-h-11 shrink-0 rounded-xl px-2 font-semibold underline underline-offset-4' }, 'Lihat laporan'),
    !S.kabar.proses && h('button', { type: 'button', 'aria-label': 'Tutup pemberitahuan', onclick: () => { S.kabar = null; gambar(); }, class: 'grid size-11 shrink-0 place-items-center rounded-xl' }, ikon('tutup')))] : []);

  const { ai } = S.status;
  $('mode-ai').textContent = ai.mode === 'live' ? `${ai.label} (${ai.detail})` : ai.label;
  $('mode-titik').style.background = ai.mode === 'live' ? '#5BD69A' : '#F6B24A';
  $('tombol-tentang').title = `${ai.label}: ${ai.detail}`;
  tempelAnak($('cetak'), [halamanRingkasan()]);

  // Pindah layar: pembaca layar diarahkan ke judul yang baru
  const layar = S.draf ? `draf-${S.draf.id}` : S.tab;
  if (layarTerakhir && layar !== layarTerakhir && !S.lembar) $('isi').querySelector('h1')?.focus({ preventScroll: true });
  layarTerakhir = layar;
}

/* ================================================================== */
/* 13. Mulai                                                           */
/* ================================================================== */

/** Tunggu Tailwind dari CDN. Kalau lama atau gagal, pakai salinan di server ini supaya tampilannya tetap utuh. */
function tungguGaya() {
  return new Promise((siap) => {
    const uji = document.body.appendChild(h('div', { class: 'hidden' }));
    const awal = performance.now();
    let cadangan = false;
    (function periksa() {
      const lama = performance.now() - awal;
      if (getComputedStyle(uji).display === 'none' || lama > 10000) { uji.remove(); siap(); return; }
      if (!cadangan && (lama > 2500 || !navigator.onLine)) { cadangan = true; document.head.append(h('script', { src: '/static/tailwind-cadangan.js' })); }
      setTimeout(periksa, 40);
    }());
  });
}

/** Tombol "kembali" di HP menutup lembar atau draf dulu, tidak langsung keluar dari aplikasi. */
function jagaTombolKembali() {
  const pasang = () => history.pushState({ cekOmbak: true }, '');
  document.addEventListener('click', pasang, { once: true });
  window.addEventListener('popstate', () => {
    if (S.lembar) tutupLembar();
    else if (S.draf) tutupDraf();
    else if (S.tab !== 'catat') bukaTab('catat');
    else { history.back(); return; }
    pasang();
  });
}

document.addEventListener('keydown', (e) => {
  if (!S.lembar) return;
  if (e.key === 'Escape') { tutupLembar(); return; }
  if (e.key !== 'Tab') return;
  const daftar = [...$('lembar-isi').querySelectorAll('button, a[href], input, select')].filter((x) => x.offsetParent);
  const [awal, akhir] = [daftar[0], daftar.at(-1)];
  const luar = !$('lembar-isi').contains(document.activeElement) || document.activeElement === $('lembar-isi');
  if (e.shiftKey && (luar || document.activeElement === awal)) { e.preventDefault(); akhir.focus(); } else if (!e.shiftKey && (luar || document.activeElement === akhir)) { e.preventDefault(); awal.focus(); }
});

(async function mulai() {
  $('huruf').media = 'all';
  $('tombol-reset').onclick = resetData;
  $('tombol-tentang').onclick = () => { if (S.status) bukaLembar({ jenis: 'tentang' }); };
  $('fakta-samping').append(fakta());
  $('skenario-samping').append(daftarSkenario(true));
  try { await muatData(); } catch (galat) { $('muat-teks').textContent = `${galat.message} Lalu muat ulang halaman ini.`; return; }
  gambar();
  await tungguGaya();
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('siap')));
  jagaTombolKembali();
}());
