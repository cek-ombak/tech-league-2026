// Tampilan Sauh (HP dan laptop). Penghubung ke server ada di sambungan.js.

const tampilkan = (id, ya) => {
  const el = ambil(id);
  if (el) el.hidden = !ya;
};

const SISI_FOTO = 1600; // foto dikecilkan dulu supaya cepat terkirim
const BATAS_JUMLAH_WAJAR = 9999; // EDGE_CASES B4
const BATAS_RIWAYAT = 300;

function stateAwal() {
  return {
    drafCatatan: null, // null berarti belum menulis apa-apa
    uang: DATA.uang || 0,
    catatanTersimpan: [],
    barangBaru: [], // barang yang ditambahkan pengguna
    perubahanStok: [], // urut dari yang paling lama
    rencana: null,
    tawaran: null,
    jawabanKosong: null, // untuk laporan contoh
    hariKosong: {}, // tanggal yang ditandai tutup atau lupa
    statusKalender: "tawar",
    jadwal: [], // catatan dan tagihan yang ditambahkan sendiri di kalender
    ditunda: null, // urusan yang ditunda hari ini
    langganan: null, // diisi data contoh saat pertama dibuka
    riwayat: [],
  };
}

function muatState() {
  try {
    const raw = localStorage.getItem(KUNCI_STATE);
    if (!raw) return stateAwal();
    return rapikanState(JSON.parse(raw));
  } catch {
    return stateAwal();
  }
}

// Data di browser bisa rusak atau berasal dari versi lama. Bagian yang rusak kembali ke awal, sisanya tetap dipakai.
function rapikanState(isi) {
  const awal = stateAwal();
  const objek = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  if (!objek(isi)) return awal;
  const hasil = { ...awal, ...isi };
  ["catatanTersimpan", "barangBaru", "perubahanStok", "riwayat", "jadwal"].forEach((k) => {
    hasil[k] = Array.isArray(hasil[k]) ? hasil[k].filter(objek) : [];
  });
  ["rencana", "tawaran", "ditunda", "langganan"].forEach((k) => { if (!objek(hasil[k])) hasil[k] = null; });
  if (!objek(hasil.hariKosong)) hasil.hariKosong = {};
  if (!Number.isFinite(hasil.uang) || hasil.uang < 0) hasil.uang = awal.uang;
  if (typeof hasil.drafCatatan !== "string") hasil.drafCatatan = null;
  if (!["tawar", "ada", "batal"].includes(hasil.statusKalender)) hasil.statusKalender = awal.statusKalender;
  if (hasil.ditunda && !Array.isArray(hasil.ditunda.kode)) hasil.ditunda = null;
  if (hasil.tawaran && !Array.isArray(hasil.tawaran.daftar)) hasil.tawaran = null;
  const l = hasil.langganan;
  if (l && !(Array.isArray(l.tempat) && Array.isArray(l.janji) && l.tempat.every((t) => objek(t) && objek(t.harga) && objek(t.tanggalHarga) && Array.isArray(t.catatan)))) hasil.langganan = null;
  hasil.jadwal = hasil.jadwal.filter((j) => typeof j.nama === "string" && j.nama && /^\d{4}-\d{2}-\d{2}$/.test(j.tanggal));
  hasil.barangBaru = hasil.barangBaru.filter((b) => typeof b.nama === "string" && typeof b.id === "string" && Number.isFinite(b.stok));
  const jumlahBarang = (DATA.barang || []).filter((b) => !b.sendiri).length + hasil.barangBaru.length;
  hasil.perubahanStok = hasil.perubahanStok.filter((p) => Number.isInteger(p.barang) && p.barang >= 0 && p.barang < jumlahBarang && (Number.isFinite(p.ubah) || Number.isFinite(p.jadi)));
  return hasil;
}

function simpanState(state) {
  try { localStorage.setItem(KUNCI_STATE, JSON.stringify(state)); } catch {}
  salinan({ revisi: hubungan.revisi || salinan().revisi || 0, kotor: true });
  kirimState(state);
}

// Setiap langkah dan keputusan masuk riwayat, lengkap dengan waktunya.
function catatJejak(state, alat, detail, izin = false) {
  state.riwayat = [{ alat, izin, detail, waktu: new Date().toISOString() }, ...(state.riwayat || [])].slice(0, BATAS_RIWAYAT);
  simpanState(state);
}

// Mengisi tulisan dari data. Contoh di HTML: <h1 data-isi="laporan.judul">
function isiTulisan() {
  document.querySelectorAll("[data-isi]").forEach((el) => {
    el.textContent = el.dataset.isi.split(".").reduce((o, k) => (o == null ? o : o[k]), DATA) ?? "";
  });
}

// "Selamat pagi, Gio!" sesuai jam di HP pengguna.
function sapaanWaktu(namaPanggilan) {
  const jam = new Date().getHours();
  const waktu = jam < 4 ? L("Selamat malam", "Good evening")
    : jam < 11 ? L("Selamat pagi", "Good morning")
    : jam < 15 ? L("Selamat siang", "Good afternoon")
    : jam < 18 ? L("Selamat sore", "Good afternoon")
    : L("Selamat malam", "Good evening");
  return `${waktu}${namaPanggilan ? ", " + namaPanggilan : ""}!`;
}

// Semua tulisan pengguna dibuat dengan textContent (mencegah XSS — EDGE_CASES B6).
function buat(tag, kelas, teks) {
  const el = document.createElement(tag);
  if (kelas) el.className = kelas;
  if (teks !== undefined) el.textContent = teks;
  return el;
}

function tombolBulat(tulisan, keterangan, aksi) {
  const el = buat("button", "tombol-bulat", tulisan);
  el.type = "button";
  el.setAttribute("aria-label", keterangan);
  el.onclick = aksi;
  return el;
}

function gambarIkon(d) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  svg.append(path);
  return svg;
}

// Maskot cuma hiasan, jadi pembaca layar cukup membaca tulisannya.
function gambarMaskot(versi = USAHA) {
  const img = buat("img", "maskot");
  img.src = `gambar/maskot/${versi}.svg`;
  img.alt = "";
  return img;
}

function pesanKosong(tag, tulisan, versi) {
  const el = buat(tag, "daftar-kosong bermaskot");
  el.append(gambarMaskot(versi), buat("span", "", tulisan));
  return el;
}

const NAMA_ASAL = { ketikan: L("Ketikan", "Typed"), foto: L("Foto nota", "Receipt photo"), belanja: L("Belanja", "Purchase") };
const BATAS_CATATAN = 400;
const CATATAN_TAMPIL = 3;

function hitungSisaHari(stok, lakuPerHari) {
  if (!lakuPerHari || lakuPerHari <= 0) return null; // EDGE_CASES A2
  return Math.max(0, Math.floor(stok / lakuPerHari));
}

// ---------- Navigasi bersama (Bar atas datar + menu bawah HP) ----------
const MENU = [
  ["catat", "index.html", L("Catat", "Record"), "M4 20h4L19 9l-4-4L4 16z"],
  PAKAI_TAWARAN
    ? ["tawaran", "tawaran.html", L("Tawaran", "Offers"), "M12 4v16M7 20h10M5 7h14M5 7l-3 6h6zM19 7l-3 6h6z"]
    : ["saran", "saran.html", L("Belanja", "Supplies"), "M3 4h2l2.5 11h10L20 7H6M9 19.5h.01M16.5 19.5h.01"],
  ["laporan", "laporan.html", L("Laporan", "Report"), "M5 20V11M12 20V4M19 20v-6"],
  ["kalender", "kalender.html", L("Kalender", "Calendar"), "M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7"],
];

const IKON_BULAN = "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z";
const IKON_MATAHARI = "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4";

// Tombol untuk pindah antara mode terang dan gelap. Tulisannya menyebut mode yang akan dipasang.
function tombolTema() {
  const btn = buat("button", "tombol-tema");
  btn.type = "button";
  const gambar = () => {
    const gelap = document.documentElement.dataset.tema === "gelap";
    const nama = gelap ? L("Terang", "Light") : L("Gelap", "Dark");
    btn.setAttribute("aria-label", gelap ? L("Ganti ke mode terang", "Switch to light mode") : L("Ganti ke mode gelap", "Switch to dark mode"));
    btn.title = btn.getAttribute("aria-label");
    btn.replaceChildren(gambarIkon(gelap ? IKON_MATAHARI : IKON_BULAN), buat("span", "", nama));
  };
  btn.onclick = () => {
    pasangTema(document.documentElement.dataset.tema === "gelap" ? "terang" : "gelap");
    const pilihan = ambil("tema"); // pilihan di halaman Profil ikut berubah
    if (pilihan) pilihan.value = pilihanTema();
  };
  // Ikut berubah juga kalau temanya diganti dari pilihan di Profil atau dari pengaturan perangkat.
  new MutationObserver(gambar).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
  gambar();
  return btn;
}

function pasangKerangka(aktif) {
  const topbar = ambil("topbar");
  if (topbar) {
    const isi = buat("div", "topbar-isi");

    const merek = buat("a", "merek");
    merek.href = "index.html";
    const ikon = buat("img", "merek-ikon");
    ikon.src = "gambar/logo.svg";
    ikon.alt = "";
    merek.append(ikon, buat("span", "merek-nama", NAMA_APLIKASI));

    const navAtas = buat("nav", "nav-atas");
    navAtas.setAttribute("aria-label", L("Navigasi utama", "Main navigation"));
    MENU.forEach(([kode, link, nama]) => {
      const a = buat("a", "", nama);
      a.href = link;
      if (kode === aktif) a.setAttribute("aria-current", "page");
      navAtas.append(a);
    });

    const kanan = buat("div", "topbar-kanan");
    const linkRiwayat = buat("a", "link-polos", L("Riwayat", "History"));
    linkRiwayat.href = "riwayat.html";
    if (aktif === "riwayat") linkRiwayat.setAttribute("aria-current", "page");
    const linkGanti = buat("a", "link-polos", L("Profil", "Profile"));
    linkGanti.href = "mulai.html";
    kanan.append(buat("span", "tag-contoh", L("Data contoh", "Sample data")), linkRiwayat, linkGanti, tombolTema());

    isi.append(merek, navAtas, kanan);
    topbar.replaceChildren(isi);
  }

  const navHp = ambil("menu");
  if (navHp) {
    navHp.replaceChildren(...MENU.map(([kode, link, nama, d]) => {
      const a = buat("a");
      a.href = link;
      if (kode === aktif) a.setAttribute("aria-current", "page");
      a.append(gambarIkon(d), document.createTextNode(nama));
      return a;
    }));
  }
}

// ---------- Dialog bersama ----------
function pastikanDialog(id, judul) {
  let d = ambil(id);
  if (d) return d;
  d = buat("dialog", "lembar");
  d.id = id;
  const kepala = buat("div", "lembar-kepala");
  kepala.append(buat("h2", "", judul));
  const tutup = buat("button", "tombol-tutup", "×");
  tutup.type = "button";
  tutup.setAttribute("aria-label", L("Tutup", "Close"));
  tutup.onclick = () => d.close();
  kepala.append(tutup);
  const isi = buat("div", "lembar-isi");
  isi.id = id + "-isi";
  d.append(kepala, isi);
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  document.body.append(d);
  return d;
}



function bukaDialogReset() {
  const d = pastikanDialog("dialog-reset", L("Hapus catatan ini?", "Delete these records?"));
  const isi = ambil("dialog-reset-isi");
  const baris = buat("div", "tombol-baris");
  const batal = buat("button", "tombol netral", L("Batal", "Cancel"));
  batal.type = "button";
  batal.onclick = () => d.close();
  const ya = buat("button", "tombol utama", L("Ya, hapus", "Yes, delete"));
  ya.type = "button";
  ya.onclick = async () => {
    ya.disabled = true;
    try { await api("DELETE", "keadaan"); } catch (e) {
      if (hubungan.nyala) { ya.disabled = false; ya.textContent = L("Gagal. Coba lagi", "Failed. Try again"); return; }
    }
    try { localStorage.removeItem(KUNCI_STATE); localStorage.removeItem(KUNCI_SALINAN); } catch {}
    titipTulisan(null);
    d.close();
    window.location.reload();
  };
  baris.append(batal, ya);
  isi.replaceChildren(
    buat("p", "kecil", L("Catatan, keputusan, dan riwayat usaha ini akan dihapus. Data usaha lain tidak berubah.", "Records, decisions and history for this job will be deleted. Other jobs are not affected.")),
    baris
  );
  if (typeof d.showModal === "function") d.showModal();
}

// ---------- Gambar suasana ----------
const gambarUsaha = (kode) => `gambar/${kode}.svg`;
// Gambarnya sama di dua mode, cuma beda siang dan malam. CSS yang memilih sesuai mode.
const pasangPanggung = (kode) => {
  const { style } = ambil("panggung");
  style.setProperty("--siang", `url("${gambarUsaha(`siang/${kode}`)}")`);
  style.setProperty("--malam", `url("${gambarUsaha(`malam/${kode}`)}")`);
};

function pasangPintasan() {
  const isi = [
    ["langganan", "langganan.html", L("Langganan", "Regulars")],
    PAKAI_UTANG ? ["utang", "utang.html", L("Utang", "Debts")] : ["belanja", "saran.html", L("Belanja", "Supplies")],
    ["riwayat", "riwayat.html", L("Riwayat", "History")],
  ];
  ambil("pintasan").replaceChildren(...isi.map(([ikon, link, tulisan]) => {
    const a = buat("a");
    a.href = link;
    const img = buat("img");
    img.src = `gambar/ikon-${ikon}.svg`;
    img.alt = "";
    a.append(img, buat("span", "", tulisan));
    return a;
  }));
}

// ---------- Dipakai beberapa halaman ----------
const HARI_BELANJA = 7;

// Tombol "Kenapa?" (F36): semua angka datang dari hitungan kode, bukan tebakan AI.
function kotakKenapa(baris, tentang, tulisan = L("Kenapa?", "Why?")) {
  const d = buat("details", "kenapa");
  const s = buat("summary", "", tulisan);
  s.setAttribute("aria-label", tulisan + " " + tentang);
  const isi = buat("dl");
  baris.forEach(([label, nilai]) => {
    const b = buat("div");
    b.append(buat("dt", "", label), buat("dd", "tabular", nilai));
    isi.append(b);
  });
  d.append(s, isi);
  return d;
}

// ---------- Stok berubah otomatis (F4) ----------
// Stok selalu dihitung ulang dari stok awal ditambah semua perubahan, satu per satu.
// Karena itu catatan bisa dibatalkan atau diperbaiki tanpa merusak angka lain (F15).
// Isi satu perubahan: { catatan, barang, jenis, waktu } dengan salah satu dari
//   ubah: ditambah atau dikurangi sekian
//   jadi: hasil hitung sendiri, stok langsung menjadi angka ini
function hitungStok(perubahan) {
  const stok = DATA.barang.map((b) => (b.stokAwal ??= b.stok));
  const langkah = DATA.barang.map(() => []);
  let minus = null;
  perubahan.forEach((p) => {
    const lama = stok[p.barang];
    const baru = p.jadi ?? Math.round((lama + p.ubah) * 1000) / 1000;
    if (baru < 0 && !minus) minus = { barang: p.barang, tersedia: lama, catatan: p.catatan };
    stok[p.barang] = baru;
    langkah[p.barang].push({ ...p, lama, baru });
  });
  return { stok, langkah, minus };
}

function segarkanStok(state) {
  if (!DATA.barang) return;
  const { stok, langkah } = hitungStok(state.perubahanStok);
  DATA.barang.forEach((b, i) => { b.stok = Math.max(0, stok[i]); b.langkah = langkah[i]; });
}

// Mengganti semua perubahan milik satu catatan. Ditolak kalau ada stok yang menjadi minus.
function gantiPerubahan(state, idCatatan, baru) {
  const lama = state.perubahanStok;
  const letak = lama.findIndex((p) => p.catatan === idCatatan);
  const sisa = lama.filter((p) => p.catatan !== idCatatan);
  const tempat = letak < 0 ? sisa.length : lama.slice(0, letak).length;
  const hasil = [...sisa.slice(0, tempat), ...baru, ...sisa.slice(tempat)];
  const { minus } = hitungStok(hasil);
  if (minus) return minus;
  state.perubahanStok = hasil;
  segarkanStok(state);
  return null;
}

// Harga mengikuti catatan terakhir, jadi ikut kembali kalau catatannya dibatalkan.
function segarkanHarga(state) {
  const semua = [...(DATA.barang || []), ...(DATA.kenal ??= [])];
  [...state.catatanTersimpan].reverse().forEach((c) => (c.baris || []).forEach((r) => {
    if (!r.hargaSatuan) return;
    let b = semua.find((x) => x.id === r.barang) || semua.find((x) => x.nama.toLowerCase() === r.nama.toLowerCase());
    if (!b && r.jenis === "sale") { // barang yang dijual tapi tidak ada di daftar stok
      b = { id: "k:" + r.nama.toLowerCase(), nama: r.nama, satuan: r.satuan };
      semua.push(b);
      DATA.kenal.push(b);
    }
    if (!b || (b.hargaPada && b.hargaPada > c.tanggal)) return; // sudah diubah sendiri sesudah catatan ini
    if (r.jenis === "purchase") b.harga = Math.round(r.hargaSatuan);
    else if (r.jenis === "sale" && !b.jual) b.jual = Math.round(r.hargaSatuan);
  }));
}

function simpanCatatanBaru(state, catatan) {
  const ada = state.catatanTersimpan.some((c) => c.id === catatan.id);
  state.catatanTersimpan = ada
    ? state.catatanTersimpan.map((c) => (c.id === catatan.id ? catatan : c))
    : [catatan, ...state.catatanTersimpan].filter((c, i) => i < BATAS_CATATAN || (c.baris || []).some((b) => b.pihak)); // catatan utang tidak dibuang, supaya sisanya benar
}

// ---------- Tambah barang sendiri (F38) ----------
const BATAS_BARANG = 50;
const BATAS_JADWAL = 300;

// Barang disimpan berdasarkan urutannya, jadi semua yang menunjuk ke urutan ikut digeser.
function hapusBarang(state, i) {
  const mulai = DATA.barang.length - state.barangBaru.length;
  const geser = (n) => (n > i ? n - 1 : n);
  state.barangBaru.splice(i - mulai, 1);
  DATA.barang.splice(i, 1);
  state.perubahanStok = state.perubahanStok.filter((p) => p.barang !== i).map((p) => ({ ...p, barang: geser(p.barang) }));
  if (state.rencana) state.rencana = null;
  const l = state.langganan;
  if (l) {
    const pindah = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => Number(k) !== i).map(([k, v]) => [geser(Number(k)), v]));
    l.tempat.forEach((t) => { t.harga = pindah(t.harga); t.tanggalHarga = pindah(t.tanggalHarga); });
    l.janji = l.janji.filter((j) => j.produk !== i).map((j) => ({ ...j, produk: geser(j.produk) }));
    l.produk = l.produk === i ? 0 : geser(l.produk);
  }
  segarkanStok(state);
}

function bukaBarang(state, i, sesudah) {
  const lama = i === null ? null : DATA.barang[i];
  const kata = DATA.kataPakai[0].toUpperCase() + DATA.kataPakai.slice(1);
  const nama = isian(L("Nama barang", "Item name"), lama && lama.nama, { teks: true, contoh: L("Contoh: Gula pasir", "Example: Sugar") });
  const satuan = isian(L("Satuan", "Unit"), lama && lama.satuan, { teks: true, contoh: L("Contoh: kg, bungkus, botol", "Example: kg, packs, bottles") });
  const stok = isian(L("Sisa sekarang", "Left now"), lama ? lama.stok : "", { maks: BATAS_JUMLAH_WAJAR, contoh: L("Contoh: 3", "Example: 3") });
  const laku = isian(L(`${kata} per hari, kira-kira. Boleh dikosongkan`, `${kata} per day, roughly. Optional`), lama ? lama.lakuPerHari || "" : "", { maks: BATAS_JUMLAH_WAJAR, wajib: false, contoh: L("Contoh: 1", "Example: 1") });
  const harga = isian(L("Harga beli satuannya (Rp)", "Cost per unit (Rp)"), lama ? lama.harga : "", { maks: 100000000, contoh: L("Contoh: 15000", "Example: 15000") });
  nama.input.maxLength = 30;
  satuan.input.maxLength = 12;
  const jual = isian(L("Harga jual satuannya (Rp). Boleh dikosongkan", "Selling price per unit (Rp). Optional"), lama ? lama.jual || "" : "", { maks: 100000000, wajib: false, contoh: L("Contoh: 17000", "Example: 17000") });
  const kolom = [nama, satuan, stok, laku, harga, ...(DATA.barang.some((b) => b.jual) ? [jual] : [])];
  const isi = kolom.map((k) => k.el);
  if (lama) {
    const hapus = buat("button", "tautan-samar", L("Hapus barang ini", "Delete this item"));
    hapus.type = "button";
    hapus.onclick = () => bukaDialogYakin(
      L(`Hapus ${lama.nama}?`, `Delete ${lama.nama}?`),
      [buat("p", "kecil", L("Stok dan harganya ikut terhapus. Rencana belanja yang belum datang juga dibatalkan.", "Its stock and prices are deleted too. Any plan that has not arrived is cancelled."))],
      L("Ya, hapus", "Yes, delete"),
      () => { hapusBarang(state, i); catatJejak(state, "hapus_barang", lama.nama, true); sesudah("hapus", lama); }
    );
    isi.push(hapus);
  }
  bukaDialogYakin(lama ? L("Ubah barang", "Edit item") : L("Tambah barang", "Add an item"), isi, L("Simpan", "Save"), () => {
    if (kolom.map((k) => k.baca()).some((h) => !h.benar)) return PESAN_ANGKA;
    const n = nama.input.value.trim();
    if (!lama && DATA.barang.length >= BATAS_BARANG) return L(`Paling banyak ${BATAS_BARANG} barang.`, `Up to ${BATAS_BARANG} items.`);
    if (DATA.barang.some((b, k) => k !== i && b.nama.toLowerCase() === n.toLowerCase())) {
      nama.input.setAttribute("aria-invalid", "true");
      return L("Barang ini sudah ada. Pakai nama yang beda, ya.", "This item already exists. Please use a different name.");
    }
    if (!Number.isInteger(stok.baca().nilai) && !/^(kg|kilo|liter|litres?)$/i.test(satuan.input.value.trim())) { stok.input.setAttribute("aria-invalid", "true"); return L("Sisa barang harus angka bulat.", "The amount left must be a whole number."); }
    if (harga.baca().nilai < 1) { harga.input.setAttribute("aria-invalid", "true"); return L("Isi harga belinya dulu.", "Enter the cost first."); }
    const baru = { nama: n, satuan: satuan.input.value.trim(), lakuPerHari: laku.baca().nilai || 0, harga: Math.round(harga.baca().nilai), jual: Math.round(jual.baca().nilai || 0) || null, hargaPada: new Date().toISOString(), sendiri: true };
    if (lama) {
      const stokBaru = stok.baca().nilai;
      const letak = i - (DATA.barang.length - state.barangBaru.length);
      Object.assign(state.barangBaru[letak], baru);
      Object.assign(lama, baru);
      if (stokBaru !== lama.stok) {
        const id = idBaru();
        gantiPerubahan(state, id, [{ catatan: id, barang: i, jenis: L("Dihitung ulang", "Recounted"), jadi: stokBaru, waktu: new Date().toISOString() }]);
      }
    } else {
      baru.id = idBaru();
      baru.stok = stok.baca().nilai;
      state.barangBaru.push(baru);
      DATA.barang.push({ ...baru });
      segarkanStok(state);
    }
    catatJejak(state, lama ? "ubah_barang" : "tambah_barang", `${baru.nama}, ${rupiah(baru.harga)} / ${baru.satuan}`, true);
    sesudah(lama ? "ubah" : "tambah", baru);
  });
}

function tautanUbahBarang(state, i, sesudah) {
  const el = buat("button", "tautan-samar", L("Ubah barang", "Edit item"));
  el.type = "button";
  el.setAttribute("aria-label", L("Ubah barang ", "Edit item ") + DATA.barang[i].nama);
  el.onclick = () => bukaBarang(state, i, sesudah);
  return el;
}

const waktuCatatan = (iso) => new Date(iso).toLocaleString(LOKAL, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const bertanda = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + angka(Math.abs(n));

// Barang datang: stok bertambah setelah jumlahnya dipastikan pengguna.
function catatBarangDatang(state, daftar) {
  const isi = daftar.filter((x) => x.jumlah > 0);
  if (!isi.length) return;
  const id = idBaru();
  const waktu = new Date().toISOString();
  gantiPerubahan(state, id, isi.map((x) => ({ catatan: id, barang: x.barang, jenis: L("Barang datang", "Delivered"), ubah: x.jumlah, waktu })));
  const ringkas = isi.map((x) => `${DATA.barang[x.barang].nama} +${angka(x.jumlah)} ${DATA.barang[x.barang].satuan}`).join(", ");
  // Uangnya ikut masuk laporan: yang benar-benar dibayar kalau diisi, atau harga yang tertulis di daftar barang.
  const baris = isi.map((x) => {
    const b = DATA.barang[x.barang];
    const total = x.dibayar ?? Math.round(b.harga * x.jumlah);
    return { barang: b.id, nama: b.nama, jenis: "purchase", jumlah: x.jumlah, satuan: b.satuan, hargaSatuan: x.dibayar === undefined ? b.harga : Math.round((total / x.jumlah) * 100) / 100, total };
  });
  simpanCatatanBaru(state, { id, ringkas, teks: L("Belanja datang", "Purchase arrived"), tanggal: waktu, hari: hariLokal(), asal: "belanja", baris, masuk: 0, keluar: baris.reduce((t, b) => t + b.total, 0) });
  catatJejak(state, "tambah_stok", ringkas, true);
}

function bukaDialogYakin(judul, isi, tulisanYa, aksi) {
  const d = pastikanDialog("dialog-yakin", judul);
  d.querySelector("h2").textContent = judul;
  const pesan = buat("p", "pesan-inline error");
  pesan.setAttribute("role", "alert");
  pesan.hidden = true;
  const baris = buat("div", "tombol-baris");
  const tidak = buat("button", "tombol netral", L("Batal", "Cancel"));
  tidak.type = "button";
  tidak.onclick = () => d.close();
  const ya = buat("button", "tombol utama", tulisanYa);
  ya.type = "button";
  ya.onclick = () => {
    const masalah = aksi();
    if (masalah) { pesan.textContent = masalah; pesan.hidden = false; } else d.close();
  };
  baris.append(tidak, ya);
  ambil("dialog-yakin-isi").replaceChildren(...isi, pesan, baris);
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

// Barang yang habis paling lama dua hari lagi. Dipakai halaman Catat dan pengingat di Kalender,
// supaya dua-duanya selalu sama dengan stok yang sekarang.
function stokMauHabis() {
  const semua = (DATA.barang || [])
    .map((b) => ({ b, sisa: hitungSisaHari(b.stok, b.lakuPerHari) }))
    .filter((x) => x.sisa !== null && x.sisa <= 2);
  if (!semua.length) return null;
  const hari = Math.min(...semua.map((x) => x.sisa));
  const duluan = semua.filter((x) => x.sisa === hari); // judul hanya menyebut yang habisnya paling cepat
  const daftarNama = duluan.map((x, i) => (i ? x.b.nama.toLowerCase() : x.b.nama));
  const nama = daftarNama.length > 1 ? daftarNama.slice(0, -1).join(", ") + L(" dan ", " and ") + daftarNama.at(-1) : daftarNama[0];
  const judul = hari > 0 ? L(`${nama} habis ${hari} hari lagi`, `${nama} will run out in ${hari} day${hari === 1 ? "" : "s"}`)
    : duluan.every((x) => x.b.stok <= 0) ? L(`${nama} sudah habis`, `${nama} ran out`) : L(`${nama} habis hari ini`, `${nama} will run out today`);
  return { semua, judul };
}

// Hari yang belum dicatat di bulan ini, sejak catatan pertama sampai kemarin. null kalau belum punya catatan sendiri.
// Aturannya sama dengan backend/laporan.py.
function hariBelumDicatat(state) {
  const hari = state.catatanTersimpan.filter((c) => c.baris && c.hari).map((c) => c.hari).sort();
  if (!hari.length) return null;
  const hariIni = hariLokal();
  const awalBulan = hariIni.slice(0, 8) + "01";
  let jumlah = 0;
  for (let h = hari[0] > awalBulan ? hari[0] : awalBulan; h < hariIni; h = tambahHari(h, 1)) if (!hari.includes(h) && !state.hariKosong[h]) jumlah++;
  return jumlah;
}

// ---------- Yang perlu diurus hari ini (F35) ----------
// Urutannya: yang paling cepat merugikan lebih dulu. Paling banyak tiga urusan.
function urusanHariIni(state) {
  const semua = [];
  const { hariIni, tagihan, tanda } = DATA.kalender;

  if (PAKAI_TAWARAN) {
    if (!state.tawaran || state.tawaran.pilihan === null) {
      const { berat, daftar } = state.tawaran || DATA.tawaran;
      const nilai = daftar.map((t) => uangBersih(t, berat));
      const urut = [...nilai].sort((a, b) => b - a);
      if (urut[0] > urut[1]) {
        const juara = daftar[nilai.indexOf(urut[0])];
        semua.push({
          kode: "tawaran", ikon: "tawaran", link: "tawaran.html", aksi: L("Bandingkan", "See offers"),
          judul: L(`${juara.nama} lebih untung ${rupiah(urut[0] - urut[1])}`, `${juara.nama} pays ${rupiah(urut[0] - urut[1])} more`),
          kenapa: daftar.map((t, i) => [t.nama, rupiah(nilai[i])]),
        });
      }
    }
  } else if (!state.rencana) {
    const habis = stokMauHabis();
    if (habis) {
      semua.push({
        kode: "stok", ikon: "belanja", link: "saran.html", aksi: L("Lihat saran", "See plan"),
        judul: habis.judul,
        kenapa: habis.semua.map((x) => [x.b.nama, L(`sisa ${angka(x.b.stok)}, ${DATA.kataPakai} ${angka(x.b.lakuPerHari)} per hari`, `${angka(x.b.stok)} left, ${DATA.kataPakai} ${angka(x.b.lakuPerHari)} per day`)]),
      });
    }
  }

  if (state.rencana && state.rencana.status === "setuju" && state.rencana.tanggal && state.rencana.tanggal < hariLokal()) semua.push({
    kode: "datang", ikon: "belanja", link: "saran.html", aksi: L("Cek barang", "Check it"),
    judul: L("Belanjaanmu sudah datang?", "Has your order arrived?"),
    kenapa: [[L("Disetujui", "Approved"), tglPendek(state.rencana.tanggal)], [L("Total", "Total"), rupiah(state.rencana.total)]],
  });

  // Janji dari halaman Langganan yang dibuat sebelum hari ini dan belum dicek (F28).
  const j = muatLangganan(state).janji.filter((x) => x.tanggal < hariLokal()).sort((x, y) => x.tanggal.localeCompare(y.tanggal))[0];
  if (j) semua.push({
    kode: "janji", ikon: "janji", link: "langganan.html", aksi: L("Cek janji", "Check it"),
    judul: L(`${j.nama} menepati janji?`, `Did ${j.nama} keep the promise?`),
    kenapa: [[L("Tanggal janji", "Promise date"), tglPendek(j.tanggal)], [L("Yang dijanjikan", "Promised"), rupiah(j.janji)]],
  });

  // Jadwal yang ditulis sendiri untuk hari ini, dan tagihan yang sudah dekat atau terlewat.
  state.jadwal.filter((x) => x.tanggal === hariIni || (x.jenis === "tagihan" && x.tanggal < tambahHari(hariIni, 4))).sort((a, b) => a.tanggal.localeCompare(b.tanggal)).slice(0, 2).forEach((x) => semua.push({
    kode: "jadwal-" + x.id, ikon: x.jenis === "tagihan" ? "tagihan" : "janji", link: "kalender.html", aksi: L("Buka kalender", "Open calendar"),
    judul: x.tanggal < hariIni ? L(`${x.nama} sudah lewat`, `${x.nama} is overdue`) : x.tanggal === hariIni ? L(`${x.nama} hari ini`, `${x.nama} today`) : L(`${x.nama} ${tglPendek(x.tanggal)}`, `${x.nama} on ${tglPendek(x.tanggal)}`),
    kenapa: [[L("Tanggal", "Date"), tglPendek(x.tanggal)], ...(x.jam ? [[L("Jam", "Time"), x.jam]] : []), ...(x.jumlah ? [[L("Jumlah", "Amount"), rupiah(x.jumlah)]] : [])],
  }));

  // Utang yang sudah lama belum dibayar (F22).
  const lama = PAKAI_UTANG && daftarUtang(state.catatanTersimpan).filter((o) => o.sisa > 0 && umurHari(o.sejak) >= HARI_INGATKAN_UTANG).sort((a, b) => a.sejak.localeCompare(b.sejak))[0];
  if (lama) semua.push({
    kode: "utang", ikon: "utang", link: "utang.html", aksi: L("Buka utang", "Open debts"),
    judul: L(`${lama.nama} belum bayar ${rupiah(lama.sisa)}`, `${lama.nama} still owes ${rupiah(lama.sisa)}`),
    kenapa: [[L("Sejak", "Since"), tglPendek(lama.sejak)], [L("Sudah", "For"), L(`${umurHari(lama.sejak)} hari`, `${umurHari(lama.sejak)} days`)]],
  });

  const tempo = Object.keys(tanda).find((t) => tanda[t] === "jatuh-tempo" && t >= hariIni);
  if (tempo) {
    const hari = Math.round((new Date(tempo + "T00:00:00") - new Date(hariIni + "T00:00:00")) / 86400000);
    if (hari <= 7) semua.push({
      kode: "tagihan", ikon: "tagihan", link: "kalender.html", aksi: L("Buka kalender", "Open calendar"),
      judul: hari ? L(`${tagihan.nama} ${hari} hari lagi`, `${tagihan.nama} in ${hari} days`) : L(`${tagihan.nama} hari ini`, `${tagihan.nama} today`),
      kenapa: [[L("Jatuh tempo", "Due"), tagihan.tanggal], [L("Jumlah", "Amount"), rupiah(tagihan.jumlah)]],
    });
  }

  const belum = hariBelumDicatat(state);
  if (belum === null ? !state.jawabanKosong : belum > 0) semua.push({
    kode: "kosong", ikon: "kosong", link: "laporan.html", aksi: L("Buka laporan", "Open report"),
    judul: belum ? L(`${belum} hari belum dicatat`, `${belum} day${belum > 1 ? "s" : ""} not recorded`) : DATA.laporan.kosong.judul,
    kenapa: [[L("Akibatnya", "Effect"), L("laporannya belum lengkap", "the report is incomplete")]],
  });
  return semua;
}

function pasangUrusan(state) {
  const semua = urusanHariIni(state);
  const ditunda = () => (state.ditunda && state.ditunda.tanggal === hariLokal() ? state.ditunda.kode : []);

  if (!state.riwayat.some((r) => r.alat === "cek_harian" && new Date(r.waktu).toDateString() === new Date().toDateString())) {
    catatJejak(state, "cek_harian", L(`Memeriksa stok, janji, tagihan, dan hari kosong. ${semua.length} hal ditemukan.`, `Checked stock, promises, bills and missing days. ${semua.length} found.`));
  }

  // Satu baris saja supaya kotak catatan langsung kelihatan. Alasan dan tombolnya muncul setelah ditekan.
  function gambar(fokus) {
    const tampil = semua.filter((u) => !ditunda().includes(u.kode)).slice(0, 3);
    const tempat = ambil("urusan");
    if (!tampil.length) {
      const p = buat("p", "pesan-inline sukses", semua.length ? L("Sisanya ditunda sampai besok.", "The rest can wait until tomorrow.") : L("Semua sudah beres hari ini.", "All done for today."));
      tempat.replaceChildren(p);
      if (semua.length) {
        const lagi = buat("button", "tautan-samar", L("Tampilkan lagi", "Show again"));
        lagi.type = "button";
        lagi.onclick = () => { state.ditunda = null; simpanState(state); gambar(true); };
        tempat.append(lagi);
      }
      if (fokus) tempat.querySelector("button")?.focus();
      return;
    }
    const u = tampil[0];
    const kartu = buat("details", "bidang urusan");
    kartu.open = !!fokus;
    const ringkas = buat("summary");
    const img = buat("img");
    img.src = `gambar/ikon-${u.ikon}.svg`;
    img.alt = "";
    const lihat = buat("span", "lihat");
    const tulisLihat = () => { lihat.textContent = kartu.open ? L("Tutup", "Close") : tampil.length > 1 ? L(`Lihat (${tampil.length})`, `View (${tampil.length})`) : L("Lihat", "View"); };
    kartu.addEventListener("toggle", tulisLihat);
    tulisLihat();
    ringkas.append(img, buat("span", "nama", u.judul), lihat);
    const tombol = buat("div", "tombol-baris");
    const nanti = buat("button", "tombol netral", L("Nanti", "Later"));
    nanti.type = "button";
    nanti.onclick = () => {
      state.ditunda = { tanggal: hariLokal(), kode: [...ditunda(), u.kode] };
      simpanState(state);
      gambar(true);
    };
    const buka = buat("a", "tombol", u.aksi);
    buka.href = u.link;
    tombol.append(nanti, buka);
    kartu.append(ringkas, kotakKenapa(u.kenapa, u.judul), tombol);
    tempat.replaceChildren(kartu);
    if (tampil.length > 1) kartu.append(buat("p", "samar", L(`Masih ada ${tampil.length - 1} lagi setelah ini.`, `${tampil.length - 1} more after this.`)));
    if (fokus) buka.focus();
  }
  gambar();
}

// ---------- Catat dengan suara (F17) ----------
// Memakai pengubah suara bawaan browser. Hasilnya tetap teks biasa yang harus diperiksa.
// Chrome di Android mengirim ulang ucapan dari awal ("kopi", "kopi laku", "kopi laku lima").
// Potongan yang cuma mengulang dan memanjangkan ucapan sebelumnya menggantikannya, bukan disambung.
function gabungUcapan(potongan) {
  const kunci = (t) => t.toLowerCase().replace(/[.,!?]/g, "").replace(/\s+/g, " ").trim();
  const hasil = [];
  potongan.map((t) => t.trim()).filter(Boolean).forEach((teks) => {
    const baru = kunci(teks);
    for (let i = 0; i < hasil.length; i++) { // bandingkan dengan semua ucapan, lalu dengan ujungnya saja
      const lama = kunci(hasil.slice(i).join(" "));
      if (baru === lama || baru.startsWith(`${lama} `)) { hasil.length = i; break; }
    }
    hasil.push(teks);
  });
  return hasil.join(" ");
}

function pasangSuara(state) {
  const Pengenal = window.SpeechRecognition || window.webkitSpeechRecognition;
  const tombol = ambil("bicara");
  const tulisan = ambil("tulisan-bicara");
  const kotak = ambil("catatan");
  let aktif = null;

  const beri = (teks, kelas = "") => {
    const p = ambil("pesan");
    p.className = "pesan-inline " + kelas;
    p.textContent = teks;
    p.hidden = false;
  };
  const selesai = () => {
    aktif = null;
    tampilkan("kapten-dengar", false);
    tombol.classList.remove("merekam");
    tulisan.textContent = L("Bicara", "Speak");
  };

  tombol.onclick = () => {
    if (aktif) { aktif.stop(); return; }
    if (!Pengenal) {
      beri(L("Browser ini belum bisa mendengar suara. Pakai tombol mikrofon di papan ketik HP kamu.", "This browser cannot listen yet. Use the microphone key on your keyboard."));
      kotak.focus();
      return;
    }
    const awal = kotak.value.trim() === DATA.contohCatatan ? "" : kotak.value.trim();
    let gagal = false;
    let dapat = false;
    const p = new Pengenal();
    p.lang = BAHASA === "en" ? "en-US" : "id-ID";
    // Di Android berhenti sendiri setelah satu ucapan. HP lipat dan tablet bisa mengaku sebagai Linux, jadi layar sentuhnya ikut dicek.
    const android = /Android/i.test(navigator.userAgent) || (/Linux/i.test(navigator.userAgent) && navigator.maxTouchPoints > 0);
    p.continuous = !android;
    p.interimResults = true;
    p.onresult = (e) => {
      if (aktif !== p) return; // hasil yang datang terlambat tidak menimpa tulisan yang sudah dibetulkan
      const ucapan = gabungUcapan([...e.results].map((x) => x[0].transcript));
      if (!ucapan) return;
      dapat = true;
      kotak.value = awal ? `${awal}, ${ucapan}` : ucapan;
      kotak.dispatchEvent(new Event("input", { bubbles: true })); // disimpan sebagai draf, sama seperti diketik
    };
    p.onerror = (e) => {
      if (e.error === "aborted") return;
      gagal = true;
      beri({
        "not-allowed": L("Mikrofon belum diizinkan. Izinkan dulu di browser, atau ketik saja.", "The microphone is not allowed yet. Allow it in the browser, or type instead."),
        "no-speech": L("Suaranya belum terdengar. Coba lagi lebih dekat.", "No voice heard. Try again, a little closer."),
        network: L("Butuh internet untuk mendengar suara. Ketik dulu, ya.", "Listening needs internet. Please type for now."),
      }[e.error] || L("Suaranya belum terbaca. Coba lagi, atau ketik saja.", "Could not catch that. Try again, or type instead."), "error");
    };
    p.onend = () => {
      selesai();
      if (gagal) return;
      if (dapat) beri(L("Baca lagi tulisannya. Kalau sudah benar, tekan Lanjut. Mau menambah? Tekan Bicara lagi.", "Read it again. If it looks right, press Continue. To add more, press Speak again."), "sukses");
      else tampilkan("pesan", false);
    };
    try {
      p.start();
      aktif = p;
      tombol.classList.add("merekam");
      tulisan.textContent = L("Selesai", "Done");
      tampilkan("pesan", false);
      tampilkan("kapten-dengar", true);
    } catch { selesai(); }
  };
  window.addEventListener("pagehide", () => { if (aktif) aktif.abort(); });
}

// Biaya awal ditambah biaya dan belanja yang sudah dicatat sendiri (petani dan nelayan).
function biayaSekarang(state) {
  const hasil = DATA.biaya.map((b) => ({ ...b }));
  state.catatanTersimpan.forEach((c) => (c.baris || []).forEach((r) => {
    if (!["expense", "purchase"].includes(r.jenis) || !r.total) return;
    const ada = hasil.find((b) => b.nama.toLowerCase() === r.nama.toLowerCase());
    if (ada) { ada.jumlah += r.total; ada.ket = L("Ditambah catatanmu", "Including your records"); }
    else hasil.push({ nama: r.nama, ket: L("Dari catatanmu", "From your records"), jumlah: r.total });
  }));
  return hasil.sort((a, b) => b.jumlah - a.jumlah);
}

// ---------- 1. Catat ----------
function halamanCatat(state) {
  const catatanEl = ambil("catatan");
  catatanEl.value = tulisanTitipan() ?? state.drafCatatan ?? "";
  catatanEl.placeholder = L("Misalnya: ", "For example: ") + DATA.contohCatatan;
  const pakaiContoh = ambil("pakai-contoh");
  const aturContoh = () => tampilkan("pakai-contoh", !catatanEl.value.trim());
  pakaiContoh.onclick = () => { catatanEl.value = DATA.contohCatatan; catatanEl.dispatchEvent(new Event("input", { bubbles: true })); catatanEl.focus(); };
  aturContoh();

  // Contoh pertanyaan (F41). Menekan salah satunya sama dengan menuliskannya lalu menekan Lanjut.
  ambil("contoh-tanya").replaceChildren(...[
    ...(PAKAI_UTANG ? [L("Minggu ini yang paling laku apa?", "What sold the most this week?")] : []),
    L("Uang keluar bulan ini berapa?", "How much money out this month?"),
    PAKAI_UTANG ? L("Siapa yang masih ngutang?", "Who still owes me?") : L("Apa yang mau habis?", "What is running low?"),
  ].map((soal) => {
    const t = buat("button", "", soal);
    t.type = "button";
    t.onclick = () => { catatanEl.value = soal; catatanEl.dispatchEvent(new Event("input", { bubbles: true })); ambil("rapikan").click(); };
    return t;
  }));

  pasangPanggung(USAHA);
  pasangPintasan();
  ambil("sapaan").textContent = sapaanWaktu(profil && profil.nama);
  ambil("ajakan").textContent = profil && profil.pekerjaan
    ? L(`Ada catatan baru untuk ${profil.pekerjaan}?`, `Anything new for ${profil.pekerjaan}?`)
    : DATA.sapaan[new Date().getDate() % DATA.sapaan.length];
  ambil("peringatan").textContent = DATA.peringatan || "";
  tampilkan("peringatan", !!DATA.peringatan);
  pasangUrusan(state);
  pasangSuara(state);
  ambil("judul-samping").textContent = PAKAI_TAWARAN ? DATA.judulBiaya : DATA.judulStok;
  ambil("link-samping").href = PAKAI_TAWARAN ? "tawaran.html" : "saran.html";
  ambil("link-samping").textContent = PAKAI_TAWARAN ? L("Bandingkan tawaran pembeli", "Compare buyer offers") : L("Lihat saran belanja", "See what to buy");

  const daftarStok = ambil("stok");
  if (PAKAI_TAWARAN) {
    daftarStok.replaceChildren(...biayaSekarang(state).map((b) => {
      const li = buat("li", "baris");
      const kiri = buat("div", "susun-rapat");
      kiri.append(buat("div", "nama", b.nama), buat("div", "kecil", b.ket));
      li.append(kiri, buat("span", "nama tabular", rupiah(b.jumlah)));
      return li;
    }));
  } else if (!DATA.barang.length) {
    daftarStok.replaceChildren(buat("li", "daftar-kosong", L("Belum ada barang. Pakai data contoh?", "No items yet. Use sample data?")));
  } else {
    const urut = [...DATA.barang].sort((a, b) => (hitungSisaHari(a.stok, a.lakuPerHari) ?? 999) - (hitungSisaHari(b.stok, b.lakuPerHari) ?? 999));
    daftarStok.replaceChildren(...urut.map((b) => {
      const sisa = hitungSisaHari(b.stok, b.lakuPerHari);
      const li = buat("li", "baris");
      const kiri = buat("div", "susun-rapat");
      kiri.append(
        buat("div", "nama", b.nama),
        buat("div", "kecil tabular", sisa === null && !(b.langkah || []).some((p) => ["sale", "used", "left"].includes(p.jenis))
          ? L(`Sisa ${angka(b.stok)} ${b.satuan}, belum ${DATA.kataPakai}`, `${angka(b.stok)} ${b.satuan} left, not used yet`)
          : L(`Sisa ${angka(b.stok)} ${b.satuan}`, `${angka(b.stok)} ${b.satuan} left`))
      );

      let kelas = "status";
      let bentuk = "titik kotak";
      const hariLagi = sisa === 0 ? L("Habis hari ini", "Out today") : L(`${sisa} hari lagi`, sisa === 1 ? "1 day left" : `${sisa} days left`);
      let teks = hariLagi;
      if (b.stok <= 0) { kelas = "status bahaya"; bentuk = "titik"; teks = L("Habis", "Out"); }
      else if (sisa === null) { kelas = "status netral"; bentuk = "titik kotak"; teks = L("Baru", "New"); }
      else if (sisa <= 2) { kelas = "status oranye"; bentuk = "titik"; teks = hariLagi; }
      else if (sisa <= 4) { kelas = "status kuning"; bentuk = "titik segitiga"; teks = hariLagi; }

      const badge = buat("span", kelas);
      const t = buat("span", bentuk);
      t.setAttribute("aria-hidden", "true");
      badge.append(t, document.createTextNode(teks));
      li.append(kiri, badge);
      if (b.langkah && b.langkah.length) {
        li.append(kotakKenapa([
          [L("Stok awal", "Starting stock"), angka(b.stokAwal)],
          ...b.langkah.slice(-5).map((p) => [`${JENIS[p.jenis] || p.jenis}, ${waktuCatatan(p.waktu)}`, p.ubah === undefined ? `= ${angka(p.jadi)}` : bertanda(p.ubah)]),
          [L("Sekarang", "Now"), `${angka(b.stok)} ${b.satuan}`],
        ], b.nama, L("Lihat perubahan", "See changes")));
      }
      return li;
    }));
  }

  if (!PAKAI_TAWARAN) {
    tampilkan("tambah-barang-catat", true);
    ambil("tambah-barang-catat").onclick = () => bukaBarang(state, null, () => location.reload());
  }

  // Tampilkan "Baru dicatat" hanya bila sudah ada catatan
  if (state.catatanTersimpan.length) {
    ambil("blok-aktivitas").hidden = false;
    ambil("aktivitas-sesi").replaceChildren(...state.catatanTersimpan.slice(0, CATATAN_TAMPIL).map((c) => {
      const li = buat("li", "baris");
      const kiri = buat("div", "susun-rapat");
      kiri.append(buat("div", "nama", c.ringkas), buat("div", "samar tabular", c.hari && c.hari !== hariLokal(new Date(c.tanggal)) ? L(`Untuk ${tglPendek(c.hari)}`, `For ${tglPendek(c.hari)}`) : waktuCatatan(c.tanggal)));
      if (c.id) {
        const aksi = buat("div", "tautan-baris");
        if (c.baris && c.asal !== "belanja") {
          const perbaiki = buat("a", "tautan-samar", L("Perbaiki", "Fix"));
          const alamat = new URLSearchParams(location.search);
          alamat.set("ubah", c.id);
          perbaiki.href = "periksa.html?" + alamat;
          perbaiki.setAttribute("aria-label", L("Perbaiki ", "Fix ") + c.ringkas);
          aksi.append(perbaiki);
        }
        const batal = buat("button", "tautan-samar", L("Batalkan", "Undo"));
        batal.type = "button";
        batal.setAttribute("aria-label", L("Batalkan ", "Undo ") + c.ringkas);
        batal.onclick = () => bukaDialogYakin(
          L("Batalkan catatan ini?", "Undo this record?"),
          [buat("p", "", c.ringkas), buat("p", "kecil", DATA.barang ? L("Stoknya dikembalikan seperti sebelum catatan ini.", "Stock goes back to what it was without this record.") : L("Catatan ini dihapus dari daftar.", "This record is removed from the list."))],
          L("Ya, batalkan", "Yes, undo"),
          () => {
            if (daftarUtangMinus(state.catatanTersimpan.filter((x) => x.id !== c.id))) return L("Belum bisa dibatalkan, utang di catatan ini sudah dibayar. Batalkan dulu pembayarannya.", "Cannot undo yet, the debt in this record was already paid. Undo the payment first.");
            const minus = DATA.barang && gantiPerubahan(state, c.id, []);
            if (minus) return L(`Belum bisa dibatalkan, stok ${DATA.barang[minus.barang].nama.toLowerCase()} jadi minus. Batalkan dulu catatan yang lebih baru.`, `Cannot undo yet, ${DATA.barang[minus.barang].nama.toLowerCase()} would go below zero. Undo the newer record first.`);
            state.catatanTersimpan = state.catatanTersimpan.filter((x) => x.id !== c.id);
            catatJejak(state, "batal_catatan", c.ringkas, true);
            location.reload();
          }
        );
        aksi.append(batal);
        kiri.append(aksi);
      }
      li.append(kiri, buat("span", "status netral", NAMA_ASAL[c.asal]));
      return li;
    }));
  }

  catatanEl.addEventListener("input", () => {
    state.drafCatatan = catatanEl.value === DATA.contohCatatan ? null : catatanEl.value; // contoh tidak ikut kalau bahasanya diganti
    titipTulisan(catatanEl.value);
    simpanState(state);
    tampilkan("pesan", false);
    aturContoh();
  });

  const beriTahu = (teks) => {
    const p = ambil("pesan");
    p.className = "pesan-inline error";
    p.textContent = teks;
    p.hidden = false;
  };
  let sedangPindah = false;
  ambil("rapikan").addEventListener("click", async (e) => {
    e.preventDefault();
    if (sedangPindah) return;
    const isi = catatanEl.value.trim();
    if (!isi) {
      beriTahu(L("Tulis kejadian hari ini dulu ya.", "Write what happened today first."));
      catatanEl.focus();
      return;
    }
    state.drafCatatan = isi;
    titipTulisan(isi);
    simpanState(state);
    sedangPindah = true;
    const terjangkau = await serverTerjangkau();
    if (terjangkau && !BISA_SIMPAN) await hubungan.antrean; // tulisannya harus sampai ke server dulu, karena browser ini tidak bisa menyimpan
    sedangPindah = false;
    if (!terjangkau) return beriTahu(L("Internetnya putus. Tulisanmu masih ada di sini. Coba lagi setelah tersambung.", "You are offline. Your text is still here. Try again once you are connected."));
    location.href = denganPilihan("periksa.html");
  });

  const dlgFoto = ambil("dialog-foto");
  if (dlgFoto) {
    dlgFoto.querySelectorAll("[data-tutup]").forEach((btn) => { btn.onclick = () => dlgFoto.close(); });
    dlgFoto.addEventListener("click", (e) => { if (e.target === dlgFoto) dlgFoto.close(); });
    ambil("foto").onclick = () => dlgFoto.showModal();
  }

  pasangFoto(state);
}

// ---------- 3. Saran belanja ----------
const kebutuhan = (b) => (b.lakuPerHari > 0 ? Math.max(0, Math.ceil(b.lakuPerHari * HARI_BELANJA - b.stok)) : 0);

// Yang paling cepat habis dibelikan dulu, totalnya tidak pernah melebihi uang (F5).
function sesuaiUang(uang) {
  const hasil = DATA.barang.map(() => 0);
  let sisa = uang;
  DATA.barang
    .map((b, i) => ({ b, i, hari: hitungSisaHari(b.stok, b.lakuPerHari) ?? Infinity }))
    .sort((x, y) => x.hari - y.hari)
    .forEach(({ b, i }) => {
      hasil[i] = Math.min(kebutuhan(b), Math.floor(sisa / b.harga));
      sisa -= hasil[i] * b.harga;
    });
  return hasil;
}

function halamanSaran(state) {
  const jumlah = state.rencana && state.rencana.jumlah
    ? DATA.barang.map((_, i) => state.rencana.jumlah[i] || 0) // barang yang baru ditambah belum ada di rencana lama
    : sesuaiUang(state.uang);
  let diubahSendiri = false; // sekali pengguna mengubah jumlah, angkanya tidak ditimpa lagi
  let sedangUbah = false;
  let keputusan = state.rencana ? state.rencana.status : "";
  const PESAN_AWAL = L("Belum disimpan sebelum kamu menekan Setuju.", "Nothing is saved until you press Approve.");

  const hitungTotal = () => DATA.barang.reduce((t, b, i) => t + b.harga * jumlah[i], 0);
  const inputUang = ambil("input-uang");
  if (inputUang) {
    jadikanKotakAngka(inputUang).value = tulisAngka(state.uang);
    inputUang.addEventListener("input", () => {
      const val = bacaAngka(inputUang.value);
      if (val === null || !Number.isFinite(val) || val < 0 || val > 100000000) {
        ambil("pesan-uang").textContent = L("Masukkan nominal uang yang wajar (Rp0 – Rp100.000.000).", "Enter an amount between Rp0 and Rp100,000,000.");
        ambil("pesan-uang").hidden = false;
        return;
      }
      ambil("pesan-uang").hidden = true;
      state.uang = Math.floor(val);
      if (!diubahSendiri && keputusan !== "tolak") {
        sesuaiUang(state.uang).forEach((n, i) => { jumlah[i] = n; });
        pesanAwal();
      }
      if (keputusan === "setuju") {
        keputusan = "";
        state.rencana = null;
        const p = ambil("pesan");
        p.className = "pesan-inline";
        p.textContent = L("Anggaran berubah. Periksa ulang lalu tekan Setuju lagi.", "The budget changed. Check again, then press Approve.");
      }
      simpanState(state);
      gambar();
    });
  }

  const terbuka = new Set(); // "Kenapa?" yang sedang dibuka
  function sesudahBarang(aksi, b) {
    if (aksi === "tambah" && diubahSendiri) jumlah.push(kebutuhan(DATA.barang.at(-1)));
    else { diubahSendiri = false; jumlah.splice(0, jumlah.length, ...sesuaiUang(state.uang)); }
    terbuka.clear();
    pesanAwal();
    gambar();
    if (aksi === "hapus") return;
    const p = ambil("pesan");
    if (!b.lakuPerHari) p.textContent = L(`${b.nama} sudah disimpan. Tekan Ubah untuk mengisi jumlah belinya.`, `${b.nama} is saved. Press Edit to set how many to buy.`);
    ambil("barang").lastElementChild.scrollIntoView({ block: "center" });
  }
  ambil("tambah-barang").onclick = () => bukaBarang(state, null, sesudahBarang);

  // Barang yang tidak kebagian uang tetap disebutkan.
  function pesanAwal() {
    const p = ambil("pesan");
    const kurang = DATA.barang.filter((b, i) => jumlah[i] < kebutuhan(b));
    p.className = "pesan-inline";
    p.textContent = !DATA.barang.some((b) => kebutuhan(b) > 0) ? L(`Belum perlu belanja. Stoknya cukup untuk ${HARI_BELANJA} hari.`, `No need to buy yet. You have enough for ${HARI_BELANJA} days.`)
      : kurang.length && !diubahSendiri ? L(`Uangnya belum cukup untuk semua. Yang kurang: ${kurang.map((b) => b.nama.toLowerCase()).join(", ")}.`, `The money does not cover everything. Still short: ${kurang.map((b) => b.nama.toLowerCase()).join(", ")}.`)
      : PESAN_AWAL;
  }

  function gambar() {
    const total = hitungTotal();
    const sisa = state.uang - total;
    const persen = state.uang > 0 ? Math.min(100, Math.round((total / state.uang) * 100)) : (total > 0 ? 100 : 0);

    ambil("barang").replaceChildren(...DATA.barang.map((b, i) => {
      const li = buat("li", "susun");
      const atas = buat("div", "baris");
      const kiri = buat("div", "susun-rapat");
      kiri.append(
        buat("div", "nama", b.nama),
        buat("div", "kecil tabular", L(`Sisa ${angka(b.stok)} ${b.satuan}`, `${angka(b.stok)} ${b.satuan} left`) + (b.lakuPerHari ? L(`, ${DATA.kataPakai} ±${angka(b.lakuPerHari)}/hari`, `, ${DATA.kataPakai} ±${angka(b.lakuPerHari)}/day`) : ""))
      );
      atas.append(kiri, buat("span", "nama tabular", rupiah(b.harga * jumlah[i])));

      const bawah = buat("div", "baris");
      bawah.append(buat("span", "samar tabular", `${rupiah(b.harga)} / ${b.satuan}`));
      if (sedangUbah && !keputusan) {
        const geser = (n) => () => {
          jumlah[i] = Math.min(BATAS_JUMLAH_WAJAR, Math.max(0, jumlah[i] + n));
          diubahSendiri = true;
          pesanAwal();
          gambar();
          ambil("barang").children[i]?.querySelectorAll("button")[n < 0 ? 0 : 1]?.focus();
        };
        const pengatur = buat("div", "pengatur");
        pengatur.append(
          tombolBulat("−", L("Kurangi ", "Decrease ") + b.nama, geser(-1)),
          buat("b", "", jumlah[i]),
          tombolBulat("+", L("Tambah ", "Increase ") + b.nama, geser(1))
        );
        bawah.append(pengatur);
      } else {
        bawah.append(!jumlah[i] && !kebutuhan(b)
          ? buat("span", "status netral", b.lakuPerHari ? L("Masih cukup", "Enough for now") : L("Belum tahu", "Not sure yet"))
          : buat("span", "status", L(`Beli ${jumlah[i]} ${b.satuan}`, `Buy ${jumlah[i]} ${b.satuan}`)));
      }
      const perlu = kebutuhan(b);
      const kenapa = kotakKenapa([
        [L("Sisa sekarang", "Left now"), `${angka(b.stok)} ${b.satuan}`],
        [L(`${DATA.kataPakai[0].toUpperCase() + DATA.kataPakai.slice(1)} per hari`, `${DATA.kataPakai[0].toUpperCase() + DATA.kataPakai.slice(1)} per day`), `${angka(b.lakuPerHari)} ${b.satuan}`],
        [L(`Butuh untuk ${HARI_BELANJA} hari`, `Needed for ${HARI_BELANJA} days`), `${angka(b.lakuPerHari * HARI_BELANJA)} ${b.satuan}`],
        [L("Jadi perlu beli", "So you need"), `${perlu} ${b.satuan}`],
        ...(jumlah[i] !== perlu ? [[diubahSendiri || keputusan ? L("Yang dipilih", "Chosen") : L("Cukup uangnya untuk", "Budget covers"), `${jumlah[i]} ${b.satuan}`]] : []),
      ], b.nama);
      kenapa.open = terbuka.has(i);
      kenapa.ontoggle = () => { if (kenapa.open) terbuka.add(i); else terbuka.delete(i); };
      li.append(atas, bawah);
      if (b.lakuPerHari) li.append(kenapa);
      if (b.sendiri && !keputusan) li.append(tautanUbahBarang(state, i, sesudahBarang));
      return li;
    }));

    ambil("total").textContent = rupiah(total);
    ambil("sisa").textContent = sisa >= 0 ? L(`Sisa uang ${rupiah(sisa)}`, `${rupiah(sisa)} left over`) : L(`Kurang ${rupiah(-sisa)} dari anggaran`, `${rupiah(-sisa)} over budget`);
    const meter = ambil("meter-anggaran");
    if (meter) {
      meter.className = "batang" + (sisa < 0 ? " lebih" : "");
      meter.style.width = persen + "%";
    }
    ambil("ubah").textContent = sedangUbah ? L("Selesai", "Done") : L("Ubah", "Edit");
    ambil("setuju").textContent = L(`Setuju ${rupiah(total)}`, `Approve ${rupiah(total)}`);
    tampilkan("memilih", !keputusan);
    tampilkan("selesai", !!keputusan);
    tampilkan("tambah-barang", !keputusan);
    tampilkan("datang", keputusan === "setuju");
  }

  function putuskan(hasil, pesan, kelas) {
    keputusan = hasil;
    sedangUbah = false;
    const p = ambil("pesan");
    p.className = "pesan-inline " + (kelas || "");
    p.textContent = pesan;
    if (hasil === "setuju" || hasil === "tolak") {
      state.rencana = { status: hasil, jumlah: [...jumlah], total: hitungTotal(), tanggal: hariLokal() };
      catatJejak(
        state,
        "simpan_rencana",
        hasil === "setuju"
          ? L(`Setuju belanja ${rupiah(hitungTotal())}.`, `Approved purchase of ${rupiah(hitungTotal())}.`)
          : L("Saran belanja ditolak.", "Purchase suggestion rejected."),
        true
      );
    } else {
      state.rencana = null;
      simpanState(state);
    }
    gambar();
  }

  ambil("ubah").onclick = () => { sedangUbah = !sedangUbah; gambar(); };
  ambil("tolak").onclick = () => putuskan("tolak", L("Saran ditolak. Tidak ada yang disimpan.", "Suggestion rejected. Nothing was saved."));
  ambil("ulang").onclick = () => { putuskan("", PESAN_AWAL); pesanAwal(); };
  ambil("datang").onclick = () => {
    const dipesan = DATA.barang.map((b, i) => ({ b, i })).filter(({ i }) => jumlah[i] > 0);
    const kolom = dipesan.map(({ b, i }) => ({ i, ...isian(`${b.nama} (${b.satuan})`, jumlah[i], { maks: BATAS_JUMLAH_WAJAR }) }));
    bukaDialogYakin(
      L("Yang datang berapa?", "How many arrived?"),
      [buat("p", "kecil", L("Betulkan kalau jumlahnya beda dari pesanan.", "Correct it if the amount differs from your order.")), ...kolom.map((k) => k.el)],
      L("Tambah stok", "Add to stock"),
      () => {
        const hasil = kolom.map((k) => ({ barang: k.i, ...k.baca() }));
        if (hasil.some((h) => !h.benar)) return PESAN_ANGKA;
        if (!hasil.some((h) => h.nilai > 0)) return L("Isi minimal satu barang yang datang.", "Enter at least one item that arrived.");
        state.rencana = null;
        catatBarangDatang(state, hasil.map((h) => ({ barang: h.barang, jumlah: h.nilai })));
        keputusan = "";
        diubahSendiri = false;
        sesuaiUang(state.uang).forEach((n, i) => { jumlah[i] = n; });
        gambar();
        const p = ambil("pesan");
        p.className = "pesan-inline sukses";
        p.textContent = L("Stok sudah bertambah. Kalau salah, bisa dibatalkan di halaman Catat.", "Stock updated. If something is wrong, you can undo it on the Record page.");
      }
    );
  };
  ambil("setuju").onclick = () => {
    if (keputusan === "setuju") return;
    const total = hitungTotal();
    if (total === 0) {
      const p = ambil("pesan");
      p.className = "pesan-inline error";
      const perlu = DATA.barang.filter((b) => kebutuhan(b) > 0);
      p.textContent = perlu.length && !diubahSendiri && perlu.every((b) => b.harga > state.uang)
        ? L("Uangnya belum cukup untuk satu barang pun. Naikkan dulu uang yang tersedia.", "The money does not cover a single item yet. Raise the amount first.")
        : L("Pilih minimal satu barang.", "Choose at least one item.");
      return;
    }
    if (total > state.uang) {
      const p = ambil("pesan");
      p.className = "pesan-inline error";
      p.textContent = state.uang <= 0
        ? L("Uang belanja Rp0. Naikkan anggaran dulu atau tolak saran ini.", "The budget is Rp0. Raise it or reject this suggestion.")
        : L(`Uang belum cukup (kurang ${rupiah(total - state.uang)}). Kurangi jumlah barang dulu.`, `Not enough money (${rupiah(total - state.uang)} short). Reduce the items first.`);
      return;
    }
    putuskan("setuju", L("Rencana belanja sudah disimpan. Stok baru bertambah setelah barangnya datang.", "Purchase plan saved. Stock goes up once the goods arrive."), "sukses");
  };

  const p = ambil("pesan");
  p.className = keputusan === "setuju" ? "pesan-inline sukses" : "pesan-inline";
  p.textContent = keputusan === "setuju"
    ? L("Rencana ini sudah kamu setujui.", "You approved this plan.")
    : keputusan === "tolak"
    ? L("Saran ditolak. Tidak ada yang disimpan.", "Suggestion rejected. Nothing was saved.")
    : PESAN_AWAL;
  if (!keputusan) pesanAwal();
  gambar();
}

// ---------- 4. Laporan ----------
function laporanContoh(state) {
  const { masuk, keluar, bukti, kosong } = DATA.laporan;
  const selisih = masuk - keluar;
  const terbesar = Math.max(masuk, keluar, 1);

  const elSelisih = ambil("selisih");
  elSelisih.textContent = rupiah(selisih);
  elSelisih.classList.toggle("minus", selisih < 0);
  tampilkan("kotak-kosong", true);
  tampilkan("saring-bukti", true);
  tampilkan("bagian-laku", false);
  ambil("judul-laporan").textContent = DATA.laporan.judul;
  ambil("ket-laporan").textContent = L("Data contoh. ", "Sample data. ") + DATA.laporan.ket;
  ambil("judul-kosong").textContent = kosong.judul;
  ambil("tutup").textContent = kosong.libur;

  ambil("masuk").textContent = rupiah(masuk);
  ambil("keluar").textContent = rupiah(keluar);
  ambil("batang-masuk").style.width = (masuk / terbesar) * 100 + "%";
  ambil("batang-keluar").style.width = (keluar / terbesar) * 100 + "%";

  let filterAktif = "semua";
  const daftarBukti = ambil("bukti");
  function gambarBukti() {
    const tersaring = filterAktif === "semua" ? bukti : bukti.filter((b) => b.asal === filterAktif);
    if (!tersaring.length) {
      daftarBukti.replaceChildren(buat("li", "daftar-kosong", L("Belum ada bukti di sini.", "No evidence here yet.")));
      return;
    }
    daftarBukti.replaceChildren(...tersaring.map((b) => {
      const li = buat("li", "baris");
      const kiri = buat("div", "susun-rapat");
      kiri.append(buat("div", "nama", b.nama), buat("div", "kecil tabular", `${b.tanggal}, ${rupiah(b.jumlah)}`));
      li.append(kiri, buat("span", "status " + (b.asal === "ketikan" ? "kuning" : ""), NAMA_ASAL[b.asal]));
      return li;
    }));
  }

  document.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.onclick = () => {
      filterAktif = btn.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("aktif", b === btn));
      gambarBukti();
    };
  });
  gambarBukti();

  function gambarKosong() {
    const sudah = !!state.jawabanKosong;
    ambil("tanya").textContent = state.jawabanKosong === "tutup"
      ? kosong.hasilLibur
      : state.jawabanKosong === "lupa"
      ? L("Ditandai lupa. Angkanya tidak diisi AI.", "Marked as forgotten. AI will not fill in the numbers.")
      : kosong.soal;
    tampilkan("pilihan", !sudah);
    tampilkan("ganti", sudah);
  }
  ambil("tutup").onclick = () => { state.jawabanKosong = "tutup"; catatJejak(state, "jawab_kosong", kosong.hasilLibur, true); gambarKosong(); };
  ambil("lupa").onclick = () => { state.jawabanKosong = "lupa"; catatJejak(state, "jawab_kosong", L("Ditandai lupa mencatat.", "Marked as forgotten."), true); gambarKosong(); };
  ambil("ganti").onclick = () => { state.jawabanKosong = null; simpanState(state); gambarKosong(); };
  gambarKosong();
}

// ---------- 5. Kalender ----------
const tambahHari = (kunci, n) => { const d = new Date(kunci + "T00:00:00"); d.setDate(d.getDate() + n); return hariLokal(d); };

function linkGoogleCalendar(j) {
  const polos = (kunci) => kunci.replaceAll("-", "");
  const waktu = (jam) => polos(j.tanggal) + "T" + jam.replace(":", "") + "00";
  const isi = new URLSearchParams({
    action: "TEMPLATE", text: j.judul, details: j.isi,
    dates: j.mulai ? waktu(j.mulai) + "/" + waktu(j.selesai) : polos(j.tanggal) + "/" + polos(tambahHari(j.tanggal, 1)), ctz: "Asia/Jakarta",
  });
  return "https://calendar.google.com/calendar/render?" + isi;
}

function halamanKalender(state) {
  const { hariIni, tanda, tagihan, labelRencana } = DATA.kalender;
  const usulan = { ...DATA.kalender.usulan };
  // Pengingat yang sudah disetujui tetap di tanggalnya, tidak ikut bergeser besoknya.
  if (state.statusKalender === "ada" && state.tanggalPengingat) usulan.tanggal = state.tanggalPengingat;
  // Yang punya daftar stok hanya ditawari kalau stoknya memang mau habis.
  const habis = PAKAI_TAWARAN ? null : stokMauHabis();
  const adaUsulan = PAKAI_TAWARAN || !!habis;
  if (habis) {
    document.querySelector('[data-isi="kalender.usulan.alasan"]').textContent = habis.judul + ".";
    usulan.isi = habis.semua.map((x) => x.b.nama).join(", ");
  }
  const NAMA_TANDA = { rencana: labelRencana, "jatuh-tempo": L("Jatuh tempo", "Due"), catatan: L("Catatanmu", "Your notes"), kosong: L("Belum dicatat", "Not recorded") };
  const keTanggal = (kunci) => new Date(kunci + "T00:00:00");
  const keKunci = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const tulis = (kunci, pilihan) => keTanggal(kunci).toLocaleDateString(LOKAL, pilihan);
  const bulanIni = hariIni.slice(0, 7);
  let bulanDilihat = bulanIni; // "2026-12"
  let saring = "semua";
  let dipilih = null;

  pasangPanggung(USAHA);
  ambil("tanggal-besar").textContent = tulis(hariIni, { weekday: "long", day: "numeric", month: "long" });

  const sudahDicatat = (tanggal) => state.catatanTersimpan.some((c) => c.hari === tanggal);

  // Yang tampil: hari kosong, tagihan, dan pengingat yang sudah disetujui.
  function daftarJadwal() {
    const isi = Object.entries(tanda).filter(([tanggal, jenis]) => jenis !== "rencana" && !(jenis === "kosong" && sudahDicatat(tanggal))).map(([tanggal, jenis]) => jenis === "kosong"
      ? { tanggal, jenis, ikon: "kosong", nama: L("Belum ada catatan", "No record yet"), ket: tulis(tanggal, { weekday: "long", day: "numeric", month: "short" }) }
      : { tanggal, jenis, ikon: "tagihan", nama: tagihan.nama, ket: `${tagihan.tanggal}, ${rupiah(tagihan.jumlah)}` });
    if (state.statusKalender === "ada") {
      isi.push({ tanggal: usulan.tanggal, jenis: "rencana", ikon: usulan.ikon, nama: usulan.judul, pengingat: true,
        ket: `${tulis(usulan.tanggal, { weekday: "long", day: "numeric", month: "short" })}, ${usulan.mulai.replace(":", L(".", ":"))}` });
    }
    state.jadwal.forEach((j) => {
      const tagihannya = j.jenis === "tagihan";
      isi.push({ tanggal: j.tanggal, jenis: tagihannya ? "jatuh-tempo" : "catatan", ikon: tagihannya ? "tagihan" : "janji", nama: j.nama, sendiri: j,
        ket: [tulis(j.tanggal, { weekday: "long", day: "numeric", month: "short" }), j.jam && j.jam.replace(":", L(".", ":")), j.jumlah && rupiah(j.jumlah)].filter(Boolean).join(", ") });
    });
    // Yang akan datang lebih dulu, lalu hari yang sudah lewat.
    const lewat = (x) => (x.tanggal < hariIni ? 1 : 0);
    return isi.sort((a, b) => lewat(a) - lewat(b) || a.tanggal.localeCompare(b.tanggal));
  }

  function jenisPada(kunci) {
    if (state.statusKalender === "ada" && kunci === usulan.tanggal) return "rencana";
    const milik = state.jadwal.filter((j) => j.tanggal === kunci);
    if (milik.length) return milik.some((j) => j.jenis === "tagihan") ? "jatuh-tempo" : "catatan";
    return tanda[kunci] === "kosong" && sudahDicatat(kunci) ? undefined : tanda[kunci];
  }

  function tandaTanggal(kunci) {
    const jenis = jenisPada(kunci);
    return jenis ? buat("span", "tanda " + jenis) : null;
  }

  function tombolTanggal(kunci, kelas) {
    const el = buat("button", kelas + (kunci === hariIni ? " hari-ini" : ""));
    el.type = "button";
    const jenis = jenisPada(kunci);
    el.setAttribute("aria-label", tulis(kunci, { weekday: "long", day: "numeric", month: "long" }) + (jenis ? ", " + NAMA_TANDA[jenis] : ""));
    el.setAttribute("aria-pressed", String(kunci === dipilih));
    el.dataset.tanggal = kunci;
    el.append(buat("span", "", Number(kunci.slice(8))));
    const t = tandaTanggal(kunci);
    if (t) el.append(t);
    el.onclick = () => {
      dipilih = dipilih === kunci ? null : kunci;
      saring = "semua";
      gambar();
      document.querySelector(`.${kelas.split(" ")[0]}[data-tanggal="${kunci}"]`)?.focus();
    };
    return el;
  }

  function gambar() {
    const semua = daftarJadwal();
    const [tahun, bulan] = bulanDilihat.split("-").map(Number);
    ambil("nama-bulan").textContent = tulis(bulanDilihat + "-01", { month: "long", year: "numeric" });

    // Tujuh hari: dua hari ke belakang sampai empat hari ke depan.
    ambil("pekan").replaceChildren(...Array.from({ length: 7 }, (_, i) => {
      const d = keTanggal(hariIni);
      d.setDate(d.getDate() + i - 2);
      const kunci = keKunci(d);
      const kolom = buat("div", "hari-pekan");
      kolom.append(buat("span", "", kunci === hariIni ? L("Hari ini", "Today") : d.toLocaleDateString(LOKAL, { weekday: "short" })), tombolTanggal(kunci, "bulat"));
      return kolom;
    }));

    const kotak = L(["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"], ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]).map((h) => buat("span", "hari", h));
    const kosongDiDepan = (new Date(tahun, bulan - 1, 1).getDay() + 6) % 7;
    for (let i = 0; i < kosongDiDepan; i++) kotak.push(buat("span"));
    const jumlahHari = new Date(tahun, bulan, 0).getDate();
    for (let t = 1; t <= jumlahHari; t++) kotak.push(tombolTanggal(`${bulanDilihat}-${String(t).padStart(2, "0")}`, "tanggal"));
    ambil("kalender").replaceChildren(...kotak);

    ambil("saringan").replaceChildren(...[["semua", L("Semua", "All")], ...Object.entries(NAMA_TANDA)].map(([kode, tulisan]) => {
      const el = buat("button", "", tulisan);
      el.type = "button";
      el.setAttribute("aria-pressed", String(saring === kode && !dipilih));
      el.onclick = () => { saring = kode; dipilih = null; gambar(); ambil("saringan").querySelector('[aria-pressed="true"]').focus(); };
      return el;
    }));

    const bulanLain = bulanDilihat !== bulanIni;
    const tampil = semua.filter((x) => (dipilih ? x.tanggal === dipilih : (saring === "semua" || x.jenis === saring) && (!bulanLain || x.tanggal.startsWith(bulanDilihat))));
    ambil("judul-jadwal").textContent = dipilih ? tulis(dipilih, { weekday: "long", day: "numeric", month: "long" }) : bulanLain ? L("Jadwal ", "Schedule, ") + tulis(bulanDilihat + "-01", { month: "long" }) : L("Jadwalmu", "Your schedule");
    ambil("tulisan-tambah").textContent = dipilih ? L(`Catat di ${tulis(dipilih, { day: "numeric", month: "short" })}`, `Add to ${tulis(dipilih, { day: "numeric", month: "short" })}`) : L("Tambah jadwal", "Add to calendar");
    tampilkan("semua-jadwal", !!dipilih);
    const kartu = [...tampil.map(kartuJadwal), ...(dipilih ? state.catatanTersimpan.filter((c) => c.hari === dipilih).map(kartuCatatan) : [])];
    ambil("jadwal").replaceChildren(...(kartu.length ? kartu : [buat("li", "daftar-kosong", L("Tidak ada jadwal.", "Nothing scheduled."))]));

    const depan = semua.filter((x) => x.tanggal >= hariIni).length;
    ambil("ringkas").textContent = depan ? L(`${depan} jadwal terdekat`, `${depan} coming up`) : L("Tidak ada jadwal terdekat", "Nothing coming up");
    tampilkan("usulan", state.statusKalender === "tawar" && adaUsulan && !bulanLain);
    tampilkan("batal", state.statusKalender === "batal" && adaUsulan && !bulanLain);
  }

  function kartuJadwal(x) {
    const li = buat("li", "kartu-jadwal");
    const img = buat("img");
    img.src = `gambar/ikon-${x.ikon}.svg`;
    img.alt = "";
    const teks = buat("div", "susun-rapat");
    const label = buat("span", "status " + { rencana: "", catatan: "biru", "jatuh-tempo": "oranye", kosong: "netral" }[x.jenis], NAMA_TANDA[x.jenis]);
    teks.append(label, buat("div", "nama", x.nama), buat("div", "kecil", x.ket));
    li.append(img, teks);
    if (x.pengingat) {
      const aksi = buat("div", "aksi-jadwal");
      const google = buat("a", "tombol", L("Simpan ke Google Calendar", "Save to Google Calendar"));
      google.id = "google";
      google.href = linkGoogleCalendar(usulan);
      google.target = "_blank";
      google.rel = "noopener";
      const hapus = buat("button", "tombol teks", L("Hapus pengingat", "Delete reminder"));
      hapus.type = "button";
      hapus.onclick = () => putuskan("batal", L(`Pengingat dihapus: ${usulan.judul}.`, `Reminder deleted: ${usulan.judul}.`));
      aksi.append(google, hapus);
      li.append(aksi);
    }
    if (x.sendiri) {
      const aksi = buat("div", "aksi-jadwal");
      const google = buat("a", "tombol", L("Simpan ke Google Calendar", "Save to Google Calendar"));
      const j = x.sendiri;
      const sejam = j.jam && (j.jam < "23" ? String(Number(j.jam.slice(0, 2)) + 1).padStart(2, "0") + j.jam.slice(2) : "23:59");
      google.href = linkGoogleCalendar({ judul: j.nama, isi: j.jumlah ? rupiah(j.jumlah) : "", tanggal: j.tanggal, mulai: j.jam, selesai: sejam });
      google.target = "_blank";
      google.rel = "noopener";
      const ubah = buat("button", "tombol teks", L("Ubah atau hapus", "Edit or delete"));
      ubah.type = "button";
      ubah.onclick = () => bukaJadwal(j);
      aksi.append(google, ubah);
      li.append(aksi);
    }
    return li;
  }

  // Catatan yang sudah disimpan di tanggal itu ikut terlihat, supaya bulan lalu juga bisa dibaca lagi.
  function kartuCatatan(c) {
    const li = buat("li", "kartu-jadwal");
    const img = buat("img");
    img.src = "gambar/ikon-riwayat.svg";
    img.alt = "";
    const teks = buat("div", "susun-rapat");
    const uang = [c.masuk && `+${rupiah(c.masuk)}`, c.keluar && `−${rupiah(c.keluar)}`].filter(Boolean).join(", ");
    teks.append(buat("span", "status netral", L("Sudah dicatat", "Recorded")), buat("div", "nama", c.ringkas));
    if (uang) teks.append(buat("div", "kecil tabular", uang));
    li.append(img, teks);
    return li;
  }

  function pindahBulan(n) {
    const [t, b] = bulanDilihat.split("-").map(Number);
    bulanDilihat = hariLokal(new Date(t, b - 1 + n, 1)).slice(0, 7);
    dipilih = null;
    bukaSebulan(true);
    gambar();
  }

  function bukaSebulan(buka) {
    tampilkan("sebulan", buka);
    tampilkan("pekan", !buka);
    ambil("buka-bulan").textContent = buka ? (bulanDilihat === bulanIni ? L("Lihat 7 hari", "Show 7 days") : L("Ke hari ini", "Back to today")) : L("Lihat sebulan", "Show month");
    ambil("buka-bulan").setAttribute("aria-expanded", String(buka));
  }

  // ---------- Menulis sendiri di kalender (F40) ----------
  function bukaJadwal(lama) {
    const nama = isian(L("Apa yang mau dicatat", "What is it"), lama ? lama.nama : "", { teks: true, contoh: L("Contoh: Belanja ke grosir", "Example: Go to the wholesaler") });
    const jenis = buat("select");
    [["catatan", L("Catatan atau rencana", "Note or plan")], ["tagihan", L("Tagihan yang harus dibayar", "Bill to pay")]].forEach(([kode, tulisan]) => { const o = buat("option", "", tulisan); o.value = kode; jenis.append(o); });
    jenis.value = lama ? lama.jenis : "catatan";
    const kotakJenis = buat("label", "isian-dialog", L("Jenis", "Type"));
    kotakJenis.append(jenis);
    const kotakWaktu = (tulisan, tipe, nilai) => {
      const el = buat("label", "isian-dialog", tulisan);
      const input = buat("input");
      input.type = tipe;
      input.value = nilai || "";
      el.append(input);
      return { el, input };
    };
    const tanggal = kotakWaktu(L("Tanggal", "Date"), "date", lama ? lama.tanggal : dipilih || (bulanDilihat === bulanIni ? hariIni : bulanDilihat + "-01"));
    tanggal.input.min = "2020-01-01";
    tanggal.input.max = "2099-12-31";
    const jam = kotakWaktu(L("Jam. Boleh dikosongkan", "Time. Optional"), "time", lama && lama.jam);
    const jumlah = isian(L("Jumlah uangnya (Rp). Boleh dikosongkan", "Amount (Rp). Optional"), lama ? lama.jumlah : "", { wajib: false, maks: 1000000000, contoh: L("Contoh: 150000", "Example: 150000") });
    const sesuai = () => { jumlah.el.hidden = jenis.value !== "tagihan"; };
    jenis.onchange = sesuai;
    sesuai();
    const isi = [nama.el, kotakJenis, tanggal.el, jam.el, jumlah.el];
    const selesai = (detail) => { catatJejak(state, "simpan_jadwal", detail, true); gambar(); };
    if (lama) {
      const hapus = buat("button", "tautan-samar", L("Hapus jadwal ini", "Delete this"));
      hapus.type = "button";
      hapus.onclick = () => {
        ambil("dialog-yakin").close();
        state.jadwal = state.jadwal.filter((j) => j !== lama);
        selesai(L(`${lama.nama} dihapus.`, `${lama.nama} deleted.`));
      };
      isi.push(hapus);
    }
    bukaDialogYakin(lama ? L("Ubah jadwal", "Edit schedule") : L("Tambah jadwal", "Add to calendar"), isi, L("Simpan", "Save"), () => {
      const tgl = tanggal.input.value;
      const tglBenar = /^20\d\d-\d\d-\d\d$/.test(tgl);
      tanggal.input.setAttribute("aria-invalid", String(!tglBenar));
      if ([nama, jumlah].map((k) => k.baca()).some((h) => !h.benar) || !tglBenar) return PESAN_ANGKA;
      if (!lama && state.jadwal.length >= BATAS_JADWAL) return L(`Paling banyak ${BATAS_JADWAL} jadwal. Hapus yang lama dulu.`, `Up to ${BATAS_JADWAL} entries. Delete old ones first.`);
      const baru = { nama: nama.input.value.trim(), jenis: jenis.value, tanggal: tgl, jam: jam.input.value || "", jumlah: jenis.value === "tagihan" ? jumlah.baca().nilai : null };
      if (lama) Object.assign(lama, baru); else state.jadwal.push({ id: idBaru(), ...baru });
      bulanDilihat = tgl.slice(0, 7);
      dipilih = tgl;
      saring = "semua";
      if (bulanDilihat !== bulanIni) bukaSebulan(true);
      selesai(`${baru.nama}, ${tglPendek(tgl)}`);
    });
  }

  function putuskan(status, detail) {
    if (status === "tawar") usulan.tanggal = DATA.kalender.usulan.tanggal;
    state.statusKalender = status;
    state.tanggalPengingat = status === "ada" ? usulan.tanggal : null;
    dipilih = null;
    saring = "semua";
    if (detail) catatJejak(state, "simpan_pengingat", detail, true);
    else simpanState(state);
    gambar();
    // Isi di bawahnya bergeser naik. Klik kedua yang terlalu cepat jangan sampai mengenai tombol lain.
    const bawah = ambil("jadwal").closest("section");
    bawah.inert = true;
    setTimeout(() => { bawah.inert = false; }, 500);
  }

  ambil("setuju").onclick = () => putuskan("ada", L(`Setuju dibuatkan pengingat: ${usulan.judul}.`, `Approved reminder: ${usulan.judul}.`));
  ambil("tolak").onclick = () => putuskan("batal", L(`Pengingat ditolak: ${usulan.judul}.`, `Reminder rejected: ${usulan.judul}.`));
  ambil("ulang").onclick = () => putuskan("tawar");
  ambil("semua-jadwal").onclick = () => { dipilih = null; gambar(); };
  ambil("buka-bulan").onclick = () => {
    const buka = ambil("sebulan").hidden;
    if (!buka) { bulanDilihat = bulanIni; dipilih = null; }
    bukaSebulan(buka);
    gambar();
  };
  ambil("bulan-lalu").onclick = () => pindahBulan(-1);
  ambil("bulan-depan").onclick = () => pindahBulan(1);
  ambil("tambah-jadwal").onclick = () => bukaJadwal(null);
  gambar();
}

// ---------- 6. Bandingkan tawaran (petani dan nelayan) ----------
function uangBersih(t, berat) {
  return Math.round(t.harga * berat * (1 - t.potongan / 100) - t.ongkos);
}

function halamanTawaran(state) {
  const { hasil, berat, daftar } = DATA.tawaran;
  const isi = state.tawaran || { berat, daftar: daftar.map((t) => ({ ...t })), pilihan: null };
  const KOLOM = [
    ["harga", L("Harga per kg (Rp)", "Price per kg (Rp)"), 10000000],
    ["potongan", L("Potongan (%)", "Deduction (%)"), 100],
    ["ongkos", L("Ongkos (Rp)", "Transport (Rp)"), 100000000],
  ];
  const salah = new Set();

  ambil("judul-tawaran").textContent = L(`Tawaran untuk ${hasil}`, `Offers for ${hasil}`);
  tampilkan("batas-laut", USAHA === "nelayan");

  // Mengubah angka membatalkan pilihan lama, supaya persetujuan selalu untuk angka yang terlihat.
  function pasangInput(input, nilai, maks, simpanNilai) {
    const min = Number(input.min) || 0; // sebelum diubah jadi kotak tulisan
    jadikanKotakAngka(input).value = tulisAngka(nilai);
    input.oninput = () => {
      const n = bacaAngka(input.value);
      const benar = Number.isFinite(n) && n >= min && n <= maks;
      input.setAttribute("aria-invalid", String(!benar));
      if (benar) { salah.delete(input); simpanNilai(n); } else salah.add(input);
      isi.pilihan = null;
      state.tawaran = isi;
      simpanState(state);
      hitung();
    };
  }

  const kartu = isi.daftar.map((t, i) => {
    const el = buat("section", "bidang susun");
    const judul = buat("div", "baris");
    const tanda = buat("span", "status", L("Paling untung", "Best deal"));
    judul.append(buat("h2", "", t.nama), tanda);
    const kotak = buat("div", "isian-tawaran");
    KOLOM.forEach(([kunci, label, maks]) => {
      const l = buat("label", "", label);
      const input = buat("input");
      pasangInput(input, t[kunci], maks, (n) => { t[kunci] = n; });
      l.append(input);
      kotak.append(l);
    });
    const bersih = buat("span", "angka");
    const bawah = buat("div", "baris");
    bawah.append(buat("span", "kecil", L("Uang yang diterima", "You receive")), bersih);
    const pilih = buat("button", "tombol", L("Pilih ", "Choose ") + t.nama);
    pilih.type = "button";
    pilih.onclick = () => {
      isi.pilihan = i;
      state.tawaran = isi;
      catatJejak(state, "pilih_tawaran", L(`Memilih ${t.nama} untuk ${angka(isi.berat)} kg ${hasil}, uang bersih ${rupiah(uangBersih(t, isi.berat))}.`, `Chose ${t.nama} for ${angka(isi.berat)} kg of ${hasil}, receiving ${rupiah(uangBersih(t, isi.berat))}.`), true);
      hitung();
      ambil("balasan").focus();
    };
    // Ingatan dari halaman Langganan ikut tampil kalau pembelinya pernah dicatat (F29).
    const dikenal = muatLangganan(state).tempat.find((x) => x.nama === t.nama);
    const ingat = dikenal && pesanIngatan(dikenal);
    const kotakIngat = buat("div", "ingatan");
    if (ingat) kotakIngat.append(buat("span", "status " + ingat.kelas, ingat.label), buat("p", "kecil", ingat.isi));
    kotakIngat.hidden = !ingat;
    const tempatKenapa = buat("div");
    el.append(judul, kotak, bawah, tempatKenapa, kotakIngat, pilih);
    return { el, t, tanda, bersih, pilih, tempatKenapa };
  });
  ambil("daftar-tawaran").replaceChildren(...kartu.map((k) => k.el));
  pasangInput(ambil("berat"), isi.berat, 100000, (n) => { isi.berat = n; });

  function hitung() {
    const ada = salah.size > 0;
    const nilai = kartu.map((k) => uangBersih(k.t, isi.berat));
    const terbesar = Math.max(...nilai);
    const seri = nilai.filter((n) => n === terbesar).length > 1;
    kartu.forEach((k, i) => {
      k.bersih.textContent = ada ? "–" : rupiah(nilai[i]);
      k.bersih.classList.toggle("minus", !ada && nilai[i] < 0);
      k.tanda.hidden = ada || seri || nilai[i] !== terbesar || terbesar <= 0;
      k.pilih.disabled = ada;
      const buka = !!k.tempatKenapa.querySelector("details[open]");
      const kotor = Math.round(k.t.harga * isi.berat);
      const kenapa = kotakKenapa([
        [`${rupiah(k.t.harga)} × ${angka(isi.berat)} kg`, rupiah(kotor)],
        [L(`Potongan ${angka(k.t.potongan)}%`, `Deduction ${angka(k.t.potongan)}%`), rupiah(-kotor * k.t.potongan / 100)],
        [L("Ongkos", "Transport"), rupiah(-k.t.ongkos)],
        [L("Uang yang diterima", "You receive"), rupiah(nilai[i])],
      ], k.t.nama);
      kenapa.open = buka;
      k.tempatKenapa.replaceChildren(...(ada ? [] : [kenapa]));
      k.pilih.className = "tombol" + (isi.pilihan === i ? " sekunder" : "");
      k.pilih.textContent = (isi.pilihan === i ? L("Dipilih: ", "Chosen: ") : L("Pilih ", "Choose ")) + k.t.nama;
    });

    const p = ambil("alasan");
    p.className = "pesan-inline" + (ada ? " error" : "");
    if (ada) p.textContent = L("Ada angka yang belum benar. Periksa kotak bertanda merah.", "Some numbers are not right. Check the boxes marked in red.");
    else if (seri) p.textContent = L("Uang yang diterima sama. Pilih pembeli yang paling kamu percaya.", "Both pay the same. Choose the buyer you trust most.");
    else {
      const urut = [...nilai].sort((a, b) => b - a);
      const juara = kartu[nilai.indexOf(terbesar)].t;
      const termahal = [...isi.daftar].sort((a, b) => b.harga - a.harga)[0];
      p.textContent = L(`${juara.nama} lebih besar ${rupiah(urut[0] - urut[1])}`, `${juara.nama} pays ${rupiah(urut[0] - urut[1])} more`) +
        (termahal.harga > juara.harga ? L(`, walaupun harga per kg ${termahal.nama} lebih tinggi.`, `, even though ${termahal.nama} offers a higher price per kg.`) : ".");
    }

    const dipilih = isi.pilihan === null ? null : isi.daftar[isi.pilihan];
    tampilkan("blok-balasan", !!dipilih && !ada);
    if (dipilih) {
      const syarat = (dipilih.potongan ? L(`, potongan ${angka(dipilih.potongan)}%`, `, ${angka(dipilih.potongan)}% deduction`) : "") + (dipilih.ongkos ? L(`, ongkos ${rupiah(dipilih.ongkos)}`, `, ${rupiah(dipilih.ongkos)} transport`) : "");
      ambil("balasan").value = L(`Halo, saya setuju ${hasil} ${angka(isi.berat)} kg dengan harga ${rupiah(dipilih.harga)} per kg${syarat}. Kapan bisa diambil?`, `Hello, I agree to sell ${angka(isi.berat)} kg of ${hasil} at ${rupiah(dipilih.harga)} per kg${syarat}. When can you collect it?`);
      ambil("status-salin").textContent = L("Belum dikirim. Periksa dulu, lalu kirim sendiri ke pembeli.", "Not sent. Check it, then send it to the buyer yourself.");
    }
  }

  ambil("salin").onclick = async () => {
    const teks = ambil("balasan").value;
    try {
      await navigator.clipboard.writeText(teks);
      ambil("status-salin").textContent = L("Tersalin. Tempel di chat pembeli kalau sudah benar.", "Copied. Paste it in the chat if it looks right.");
    } catch {
      ambil("balasan").select();
      ambil("status-salin").textContent = L("Tulisannya sudah ditandai. Salin manual, ya.", "The text is selected. Please copy it manually.");
    }
  };

  // Menyimpan janji pembeli yang dipilih, supaya bisa dicek setelah dibayar (F28).
  ambil("simpan-janji").onclick = () => {
    const t = isi.pilihan === null ? null : isi.daftar[isi.pilihan];
    if (!t || salah.size) return;
    const data = muatLangganan(state);
    let tempat = data.tempat.find((x) => x.nama === t.nama);
    if (!tempat) {
      tempat = { id: idBaru(), nama: t.nama, alamat: "", harga: {}, tanggalHarga: {}, catatan: [] };
      data.tempat.push(tempat);
    }
    const janji = uangBersih(t, isi.berat);
    const sama = data.janji.some((j) => j.tempat === tempat.id && j.janji === janji && j.jumlah === isi.berat && j.tanggal === hariLokal());
    if (!sama) {
      tempat.harga[0] = t.harga;
      tempat.tanggalHarga[0] = hariLokal();
      tempat.potongan = t.potongan;
      tempat.ongkos = t.ongkos;
      data.janji.unshift({ id: idBaru(), tempat: tempat.id, nama: t.nama, produk: 0, jumlah: isi.berat, harga: t.harga, janji, tanggal: hariLokal() });
      catatJejak(state, "simpan_kesepakatan", L(`${t.nama}: ${hasil} ${angka(isi.berat)} kg, ${rupiah(janji)}.`, `${t.nama}: ${angka(isi.berat)} kg of ${hasil}, ${rupiah(janji)}.`), true);
    }
    location.href = "langganan.html" + location.search;
  };
  hitung();
}

// ---------- 7. Riwayat ----------
const NAMA_LANGKAH = {
  baca_catatan: L("Tulisan dibaca", "Text read"),
  simpan_catatan: L("Catatan disimpan", "Record saved"),
  simpan_rencana: L("Keputusan belanja", "Purchase decision"),
  pilih_tawaran: L("Tawaran dipilih", "Offer chosen"),
  jawab_kosong: L("Hari kosong dijawab", "Missing day answered"),
  perbaiki_catatan: L("Catatan diperbaiki", "Record fixed"),
  batal_catatan: L("Catatan dibatalkan", "Record undone"),
  tambah_stok: L("Barang datang", "Goods arrived"),
  tambah_barang: L("Barang ditambahkan", "Item added"),
  ubah_barang: L("Barang diubah", "Item edited"),
  hapus_barang: L("Barang dihapus", "Item deleted"),
  cek_harian: L("Urusan hari ini diperiksa", "Today's tasks checked"),
  simpan_tempat: L("Data langganan diubah", "Regular updated"),
  simpan_kesepakatan: L("Kesepakatan disimpan", "Deal saved"),
  cek_janji: L("Janji dicek", "Promise checked"),
  simpan_pengingat: L("Keputusan pengingat", "Reminder decision"),
  simpan_jadwal: L("Jadwal diubah", "Schedule changed"),
};

function halamanRiwayat(state) {
  const CATATAN = ["simpan_catatan", "perbaiki_catatan", "batal_catatan", "tambah_stok"];
  let filter = "semua";
  const tanggal = (iso) => new Date(iso).toLocaleDateString(LOKAL, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function gambar() {
    const cocok = state.riwayat.filter((r) =>
      filter === "semua" || (filter === "catatan" ? CATATAN.includes(r.alat) : r.izin && !CATATAN.includes(r.alat)));
    if (!cocok.length) {
      ambil("isi-riwayat").replaceChildren(pesanKosong("p", L("Belum ada riwayat di sini. Coba buat catatan dulu.", "No history here yet. Try making a record first."), "tidur"));
      return;
    }
    const kelompok = new Map();
    cocok.forEach((r) => {
      const t = tanggal(r.waktu);
      if (!kelompok.has(t)) kelompok.set(t, []);
      kelompok.get(t).push(r);
    });
    ambil("isi-riwayat").replaceChildren(...[...kelompok].map(([t, daftar]) => {
      const bagian = buat("section", "susun");
      const ul = buat("ul", "daftar");
      ul.append(...daftar.map((r) => {
        const li = buat("li", "baris");
        const kiri = buat("div", "susun-rapat");
        const jam = new Date(r.waktu).toLocaleTimeString(LOKAL, { hour: "2-digit", minute: "2-digit" });
        kiri.append(buat("div", "nama", NAMA_LANGKAH[r.alat] || r.alat), buat("div", "kecil", r.detail), buat("div", "samar tabular", jam));
        if (r.hitungan && r.hitungan.length) kiri.append(kotakKenapa(r.hitungan, r.detail, L("Lihat hitungan", "See the maths")));
        li.append(kiri, buat("span", "status " + (r.izin ? "kuning" : ""), r.izin ? L("Keputusanmu", "Your decision") : L("Otomatis", "Automatic")));
        return li;
      }));
      bagian.append(buat("h2", "", t), ul);
      return bagian;
    }));
  }

  document.querySelectorAll("[data-riwayat]").forEach((btn) => {
    btn.onclick = () => {
      filter = btn.dataset.riwayat;
      document.querySelectorAll("[data-riwayat]").forEach((b) => {
        b.classList.toggle("aktif", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      gambar();
    };
  });
  ambil("reset-contoh").onclick = () => bukaDialogReset();
  gambar();
}

// ---------- 0. Halaman pembuka ----------
function halamanMulai() {
  pasangPanggung(profil ? profil.usaha : "umum");
  const sesuaikan = () => {
    const kode = new FormData(ambil("form-mulai")).get("usaha");
    if (kode) {
      pasangPanggung(kode);
      const camar = ambil("maskot-mulai");
      const baju = `gambar/maskot/${kode}.svg`; // bajunya ikut pekerjaan yang dipilih
      if (camar.getAttribute("src") !== baju) {
        camar.src = baju;
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) camar.animate({ translate: ["0", "0 -14px", "0"], scale: ["1", "1.04 .98", "1"] }, { duration: 380, easing: "ease-out" });
      }
    }
    tampilkan("isian-pekerjaan", kode === "umum");
  };
  ambil("form-mulai").onchange = sesuaikan;
  ambil("pekerjaan").value = (profil && profil.pekerjaan) || "";
  document.querySelectorAll("[data-bahasa]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.bahasa === BAHASA));
    btn.onclick = () => {
      if (tulisanTitipan() === DATA.contohCatatan) titipTulisan(null); // contohnya ikut ganti bahasa
      if (simpanBahasa(btn.dataset.bahasa)) location.href = "mulai.html";
      else location.href = "mulai.html?bahasa=" + btn.dataset.bahasa;
    };
  });
  ambil("panggung").append(tombolTema());
  tampilkan("baris-tema", !!profil); // tidak ditanyakan di kunjungan pertama, langsung ikut HP
  ambil("tema").value = pilihanTema();
  ambil("tema").onchange = () => pasangTema(ambil("tema").value);
  ambil("sapaan").textContent = sapaanWaktu(profil && profil.nama);
  ambil("panggilan").value = (profil && profil.nama) || "";
  ambil("mulai").textContent = profil ? L("Lanjut", "Continue") : L("Mulai", "Start");
  ambil("pilihan-usaha").append(...Object.entries(DATA_USAHA).map(([kode, u]) => {
    const label = buat("label", "pilihan-usaha");
    const radio = buat("input");
    radio.type = "radio";
    radio.name = "usaha";
    radio.value = kode;
    radio.required = true;
    radio.checked = !!profil && profil.usaha === kode;
    const teks = buat("span", "susun-rapat");
    teks.append(buat("span", "nama", u.pilihan.nama), buat("span", "kecil", u.pilihan.ket));
    const foto = buat("span", "foto-bulat");
    foto.style.backgroundImage = `url("${gambarUsaha(kode)}")`;
    label.append(radio, foto, teks);
    return label;
  }));
  sesuaikan();
  ambil("baca-privasi").onclick = () => mintaSetuju({ baca: true });
  ambil("form-mulai").onsubmit = async (e) => {
    e.preventDefault();
    const usaha = new FormData(e.target).get("usaha");
    if (!usaha || (!sudahSetuju() && !(await mintaSetuju()))) return;
    const tersimpan = simpanProfil({
      nama: ambil("panggilan").value.trim(),
      usaha,
      pekerjaan: usaha === "umum" ? ambil("pekerjaan").value.trim() : "",
    });
    location.href = "index.html" + (tersimpan ? "" : "?usaha=" + usaha);
  };
}

// ---------- Inisialisasi ----------
const HALAMAN = {
  catat: halamanCatat,
  periksa: halamanPeriksa,
  saran: halamanSaran,
  tawaran: halamanTawaran,
  laporan: halamanLaporan,
  kalender: halamanKalender,
  riwayat: halamanRiwayat,
  langganan: halamanLangganan,
  utang: halamanUtang,
};

const nama = document.body.dataset.halaman;
terjemahkanHalaman();

if (nama === "mulai") {
  halamanMulai();
} else if (!profil) {
  location.replace("mulai.html"); // kunjungan pertama selalu dimulai dari sapaan
} else if (nama === "saran" && PAKAI_TAWARAN) {
  location.replace("tawaran.html" + location.search);
} else if (nama === "tawaran" && !PAKAI_TAWARAN) {
  location.replace("saran.html" + location.search);
} else {
  isiTulisan();
  pasangKerangka(nama === "periksa" ? "catat" : nama);
  mulaiSetelahSetuju();
}

// Isi awalnya contoh supaya bisa langsung dicoba. Pengguna harus tahu itu bukan datanya sendiri.
// Halaman Catat tidak ikut, karena tandanya sudah ada di bagian urusan dan di bawah daftar stok.
const KUNCI_TAHU_CONTOH = "cek_ombak_tahu_contoh";
function pasangTandaContoh() {
  if (!["saran", "tawaran", "kalender", "langganan"].includes(nama)) return;
  try { if (localStorage.getItem(KUNCI_TAHU_CONTOH)) return; } catch {}
  const kotak = buat("div", "pesan-inline kabar-koneksi");
  const oke = buat("button", "", L("Oke", "OK"));
  oke.type = "button";
  oke.onclick = () => { try { localStorage.setItem(KUNCI_TAHU_CONTOH, "1"); } catch {} kotak.remove(); };
  kotak.append(buat("span", "", L("Ini data contoh, bukan datamu.", "This is sample data, not yours.")), oke);
  document.querySelector("main").prepend(kotak);
}

// Pengguna lama yang belum pernah ditanya juga harus setuju dulu, sebelum ada yang dikirim ke AI.
// Kalau browser menolak menyimpan, cukup ditanya di halaman pembuka supaya tidak muncul terus.
async function mulaiSetelahSetuju() {
  if (BISA_SIMPAN && !sudahSetuju() && !(await mintaSetuju())) { location.href = "mulai.html"; return; }
  bukaHalaman();
}

async function bukaHalaman() {
  const state = muatState();
  if (!(await sambung(state))) tandaiPutus();
  if (DATA.barang) DATA.barang.push(...state.barangBaru.map((b) => ({ ...b })));
  segarkanStok(state);
  segarkanHarga(state);
  if (hubungan.perluKirim) kirimState(state);
  try {
    const pesan = sessionStorage.getItem(KUNCI_PESAN);
    if (pesan) document.querySelector("main").prepend(buat("p", "pesan-inline", pesan));
    sessionStorage.removeItem(KUNCI_PESAN);
  } catch {}
  document.body.classList.remove("memuat");
  pasangTandaContoh();
  HALAMAN[nama](state);
}
