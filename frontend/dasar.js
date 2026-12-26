// Dipakai semua file lain: profil pengguna, pekerjaan yang dipilih, dan cara menulis angka.

const ambil = (id) => document.getElementById(id);
const rupiah = (angka) => {
  const n = Number(angka) || 0;
  return (n < 0 ? "−Rp" : "Rp") + Math.abs(Math.round(n)).toLocaleString(LOKAL);
};
const angka = (n) => Number(n).toLocaleString(LOKAL, { maximumFractionDigits: 3 }); // 2.5 menjadi 2,5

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
const PAKAI_TAWARAN = !!DATA.tawaran; // petani dan nelayan menjual hasil, bukan belanja stok

// Catatan tiap jenis usaha disimpan terpisah, jadi tidak tercampur saat berganti.
const KUNCI_STATE = "cek_ombak_state_v5_" + USAHA;
