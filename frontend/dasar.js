// Dipakai semua file lain: profil pengguna, pekerjaan yang dipilih, dan cara menulis angka.

const ambil = (id) => document.getElementById(id);
const rupiah = (angka) => {
  const n = Number(angka) || 0;
  return (n < 0 ? "−Rp" : "Rp") + Math.abs(Math.round(n)).toLocaleString(LOKAL);
};
const angka = (n) => Number(n).toLocaleString(LOKAL, { maximumFractionDigits: 3 }); // 2.5 menjadi 2,5

// ---------- Kotak angka ----------
// Kotak angka bawaan browser membaca "15.000" sebagai 15. Karena itu angkanya dibaca sendiri:
// "15.000" = 15000, "2,5" = 2.5, "50rb" = 50000. Kosong menjadi null, yang bukan angka menjadi NaN.
function bacaAngka(teks) {
  const t = String(teks).toLowerCase().replace(/\s+/g, "").replace(/^rp\.?/, "");
  if (!t) return null;
  const [, isi, kali] = t.match(/^(-?[\d.,]+)(rb|ribu|k|jt|juta)?$/) || [];
  if (!isi) return NaN;
  let n = NaN;
  if (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(isi)) n = Number(isi.replaceAll(".", "").replace(",", "."));
  else if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(isi)) n = Number(isi.replaceAll(",", ""));
  else if (/^-?\d+([.,]\d+)?$/.test(isi)) n = Number(isi.replace(",", "."));
  return Math.round(n * (kali ? (kali[0] === "j" ? 1e6 : 1e3) : 1) * 1000) / 1000;
}

// Kebalikannya. Pecahan tiga angka diberi nol di belakang, supaya "1,125" tidak terbaca seribu lebih.
function tulisAngka(n) {
  if (n === null || n === undefined || n === "" || !Number.isFinite(Number(n))) return "";
  const hasil = angka(n);
  return /[.,]\d{3}$/.test(hasil) && !Number.isInteger(Number(n)) ? hasil + "0" : hasil;
}

function jadikanKotakAngka(input) {
  input.type = "text";
  input.inputMode = "decimal";
  input.autocomplete = "off";
  input.addEventListener("blur", () => { const n = bacaAngka(input.value); if (Number.isFinite(n)) input.value = tulisAngka(n); });
  return input;
}

// ---------- Profil: nama panggilan dan jenis usaha ----------
const KUNCI_PROFIL = "cek_ombak_profil";

function muatProfil() {
  try {
    const p = JSON.parse(localStorage.getItem(KUNCI_PROFIL));
    return p && Object.hasOwn(DATA_USAHA, p.usaha) ? p : null;
  } catch {
    return null;
  }
}

function simpanProfil(p) {
  try { localStorage.setItem(KUNCI_PROFIL, JSON.stringify(p)); return true; } catch { return false; }
}

// Cadangan lewat alamat (?usaha=petani), kalau browser menolak menyimpan data.
const usahaDiAlamat = new URLSearchParams(location.search).get("usaha");
const profil = muatProfil() || (Object.hasOwn(DATA_USAHA, usahaDiAlamat || "") ? { nama: "", usaha: usahaDiAlamat } : null);
const USAHA = profil ? profil.usaha : "warung";
const DATA = DATA_USAHA[USAHA];

// Kalau browser menolak menyimpan, pilihan pekerjaan ikut dibawa di alamat setiap pindah halaman.
const BISA_SIMPAN = (() => {
  try { localStorage.setItem("cek_ombak_tes", "1"); localStorage.removeItem("cek_ombak_tes"); return true; } catch { return false; }
})();
function denganPilihan(alamat) {
  if (BISA_SIMPAN) return alamat;
  const [jalur, cari = ""] = alamat.split("?");
  const isi = new URLSearchParams(cari);
  isi.set("usaha", USAHA);
  if (BAHASA === "en") isi.set("bahasa", "en");
  return `${jalur}?${isi}`;
}
if (!BISA_SIMPAN) document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (a && /^[a-z]+\.html/.test(a.getAttribute("href"))) a.setAttribute("href", denganPilihan(a.getAttribute("href")));
}, true);

// ---------- Tanggal contoh ikut hari asli ----------
// Data contoh ditulis dengan patokan 26 Desember 2026. Rencana, tagihan, dan usulan
// digeser supaya jaraknya ke hari ini tetap sama. Hari kosong tidak digeser,
// karena itu kejadian lama yang juga disebut di laporan contoh.
function geserKalender(k, sekarang = new Date()) {
  const keTanggal = (kunci) => new Date(kunci + "T00:00:00");
  const keKunci = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hariIni = keKunci(sekarang);
  const selisih = Math.round((keTanggal(hariIni) - keTanggal(k.hariIni)) / 86400000);
  const geser = (kunci) => { const d = keTanggal(kunci); d.setDate(d.getDate() + selisih); return keKunci(d); };
  const namaHari = (kunci) => keTanggal(kunci).toLocaleDateString(LOKAL, { weekday: "long" });

  const isi = Object.entries(k.tanda);
  const kosong = isi.filter(([, jenis]) => jenis === "kosong");
  const lain = isi.filter(([, jenis]) => jenis !== "kosong").map(([kunci, jenis]) => [geser(kunci), jenis]);
  const tempo = lain.find(([, jenis]) => jenis === "jatuh-tempo");
  const tanggal = geser(k.usulan.tanggal);
  return {
    ...k, hariIni,
    tanda: Object.fromEntries([...lain, ...kosong]),
    usulan: { ...k.usulan, tanggal, soal: k.usulan.soal.replace(/Senin|Monday/, namaHari(tanggal)) },
    tagihan: { ...k.tagihan, tanggal: tempo ? keTanggal(tempo[0]).toLocaleDateString(LOKAL, { weekday: "long", day: "numeric", month: "short" }) : k.tagihan.tanggal },
  };
}
DATA.kalender = geserKalender(DATA.kalender);
const PAKAI_TAWARAN = !!DATA.tawaran; // petani dan nelayan menjual hasil, bukan belanja stok

// Catatan tiap jenis usaha disimpan terpisah, jadi tidak tercampur saat berganti.
const KUNCI_STATE = "cek_ombak_state_v5_" + USAHA;
