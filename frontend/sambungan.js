// Penghubung ke server. Server membaca tulisan, menghitung, dan menyimpan catatan yang sudah disetujui.
// Salinannya tetap ada di browser, jadi halaman lain masih bisa dibuka saat server sedang tidak terhubung.

const PUNYA_SERVER = location.protocol.startsWith("http");
const KUNCI_SALINAN = KUNCI_STATE + "_salinan"; // { revisi, kotor }: kotor berarti ada perubahan yang belum sampai ke server
const KUNCI_PESAN = "cek_ombak_pesan";

// Tulisan yang belum disimpan dititipkan per tab. Kalau cuma ikut data bersama, tulisannya bisa tertimpa tab lain.
const KUNCI_TULISAN = `cek_ombak_tulisan_${USAHA}`;
function titipTulisan(teks) {
  try { if (teks === null) sessionStorage.removeItem(KUNCI_TULISAN); else sessionStorage.setItem(KUNCI_TULISAN, teks); } catch {}
}
function tulisanTitipan() {
  try { return sessionStorage.getItem(KUNCI_TULISAN); } catch { return null; }
}
const hubungan = { nyala: false, revisi: 0, ai: null, urutan: 0, antrean: Promise.resolve() };

const PESAN_PUTUS = PUNYA_SERVER
  ? L("Belum terhubung ke server. Cek internet, lalu coba lagi.", "Not connected to the server. Check your internet, then try again.")
  : L("Halaman ini dibuka langsung dari file. Nyalakan dulu lewat jalankan.command supaya catatannya bisa dibaca.", "This page was opened straight from a file. Start it with jalankan.command so your records can be read.");

// Dicek sebelum pindah halaman, supaya internet yang putus tidak berujung di halaman error browser.
// Server yang cuma lambat tetap dianggap ada, karena halaman berikutnya yang akan menunggu.
async function serverTerjangkau() {
  if (!PUNYA_SERVER) return true;
  if (navigator.onLine === false) return false;
  try {
    await fetch("api/status", { signal: AbortSignal.timeout(5000), cache: "no-store" });
    return true;
  } catch (e) { return e.name === "TimeoutError"; }
}

async function api(metode, jalur, isi, { batas = 30000, cari = {} } = {}) {
  if (!PUNYA_SERVER) throw { pesan: PESAN_PUTUS, kode: "putus" };
  const alamat = `api/${jalur}?` + new URLSearchParams({ usaha: USAHA, bahasa: BAHASA, ...cari });
  const berkas = isi instanceof FormData;
  let jawaban;
  try {
    jawaban = await fetch(alamat, {
      method: metode, signal: AbortSignal.timeout(batas), credentials: "same-origin",
      headers: isi && !berkas ? { "Content-Type": "application/json" } : {},
      body: berkas ? isi : isi && JSON.stringify(isi),
    });
  } catch {
    throw { pesan: PESAN_PUTUS, kode: "putus" };
  }
  const data = await jawaban.json().catch(() => null);
  if (jawaban.ok && data) return data;
  throw { pesan: data && typeof data.detail === "string" ? data.detail : L("Servernya sedang bermasalah. Coba lagi sebentar.", "The server has a problem. Try again shortly."), kode: (data && data.kode) || "", status: jawaban.status };
}

function salinan(baru) {
  try {
    if (baru) localStorage.setItem(KUNCI_SALINAN, JSON.stringify(baru));
    return baru || JSON.parse(localStorage.getItem(KUNCI_SALINAN)) || {};
  } catch { return {}; }
}

// Barang dikirim lengkap dengan harga dan sebutannya, supaya server tahu "indomie" itu mi instan.
const barangUntukServer = (b) => ({
  id: b.id, nama: b.nama, satuan: b.satuan, stokAwal: b.stokAwal ?? 0, lakuPerHari: b.lakuPerHari || 0,
  harga: b.harga || null, jual: b.jual || null, sebutan: b.sebutan || [], keterangan: b.keterangan || [], isi: b.isi || {}, biasanya: b.biasanya || null,
});

function terimaDariServer(state, isi, revisi) {
  const { barang, kenal, ...milik } = isi;
  Object.assign(state, rapikanState(milik));
  hubungan.revisi = revisi;
  try { localStorage.setItem(KUNCI_STATE, JSON.stringify(state)); } catch {}
  salinan({ revisi, kotor: false });
}

function muatUlangKarena(pesan) {
  try { sessionStorage.setItem(KUNCI_PESAN, pesan); } catch {}
  location.reload();
}

// Semua perubahan dikirim berurutan. Yang terakhir selalu menang.
function kirimState(state) {
  if (!hubungan.nyala) return Promise.resolve();
  const urutan = ++hubungan.urutan;
  hubungan.antrean = hubungan.antrean.then(async () => {
    if (urutan !== hubungan.urutan) return; // sudah ada perubahan yang lebih baru di belakangnya
    const isi = { ...state, barang: (DATA.barang || []).map(barangUntukServer), kenal: (DATA.kenal || []).map(barangUntukServer) };
    try {
      const { revisi } = await api("PUT", "keadaan", { isi, revisi: hubungan.revisi });
      hubungan.revisi = revisi;
      if (urutan === hubungan.urutan) salinan({ revisi, kotor: false });
    } catch (e) {
      if (e.kode === "putus" || e.status >= 500) { tandaiPutus(); return; }
      const { isi: asli, revisi } = await api("GET", "keadaan").catch(() => ({}));
      if (asli === null && e.status === 400) { // server menolak dan belum punya salinan: mulai dari contoh, data lamanya disisihkan
        try { localStorage.setItem(KUNCI_STATE + "_rusak", JSON.stringify(state)); localStorage.removeItem(KUNCI_STATE); localStorage.removeItem(KUNCI_SALINAN); } catch {}
        muatUlangKarena(L("Data lama di browser ini rusak, jadi dimulai lagi dari contoh.", "The old data in this browser was damaged, so this starts again from the sample."));
        return;
      }
      if (!asli) { tandaiPutus(); return; }
      terimaDariServer(state, asli, revisi);
      muatUlangKarena(e.pesan);
    }
  });
  return hubungan.antrean;
}

// ---------- Kabar koneksi ----------
// Perubahan tetap disimpan di browser dan dikirim sendiri saat halaman dibuka lagi.
const JEDA_CEK = 8000;
function tandaiPutus() {
  hubungan.nyala = false;
  const main = [...document.querySelectorAll("main")].find((m) => !m.hidden);
  if (ambil("kabar-koneksi") || !main || document.body.dataset.halaman === "periksa") return; // halaman Periksa punya pesannya sendiri
  const kotak = buat("div", "pesan-inline kabar-koneksi");
  kotak.id = "kabar-koneksi";
  kotak.setAttribute("role", "status");
  const tulisan = buat("span", "", PUNYA_SERVER
    ? L("Belum terhubung. Perubahanmu disimpan dulu di sini.", "Not connected. Your changes are kept here for now.")
    : PESAN_PUTUS);
  const maskot = gambarMaskot("aduh");
  kotak.append(maskot, tulisan);
  main.prepend(kotak);
  if (!PUNYA_SERVER) return;
  const cek = setInterval(async () => {
    try { await api("GET", "status", null, { batas: 5000 }); } catch { return; }
    clearInterval(cek);
    tulisan.textContent = L("Sudah terhubung lagi.", "Connected again.");
    maskot.src = "gambar/maskot/menyapa.svg";
    const muat = buat("button", "", L("Muat ulang", "Reload"));
    muat.type = "button";
    muat.onclick = () => location.reload();
    kotak.append(muat);
  }, JEDA_CEK);
}

// Kalau ada bagian yang rusak, pengguna diberi tahu dan tidak dibiarkan melihat layar kosong.
function kabarkanRusak(e) {
  if (typeof buat !== "function" || ambil("kabar-rusak") || (e.filename && !e.filename.startsWith(location.origin))) return; // bukan dari kode kita
  if (/ResizeObserver|Script error/.test(e.message || "")) return;
  const main = [...document.querySelectorAll("main")].find((m) => !m.hidden) || document.body;
  const kotak = buat("div", "pesan-inline error kabar-koneksi");
  kotak.id = "kabar-rusak";
  kotak.setAttribute("role", "alert");
  const muat = buat("button", "", L("Muat ulang", "Reload"));
  muat.type = "button";
  muat.onclick = () => location.reload();
  kotak.append(buat("span", "", L("Ada bagian yang gagal dimuat. Catatan yang sudah disimpan tetap aman.", "Part of this page failed to load. Your saved records are safe.")), muat);
  main.prepend(kotak);
}
window.addEventListener("error", kabarkanRusak);
window.addEventListener("unhandledrejection", (e) => kabarkanRusak({ message: String(e.reason && e.reason.message || "") }));

// Tombol kembali di HP bisa menampilkan halaman lama. Muat ulang supaya angkanya yang terbaru.
window.addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });

// Dipanggil sekali tiap halaman dibuka. Hasilnya true kalau servernya menjawab.
async function sambung(state, batas = 4000) {
  if (hubungan.nyala) return true;
  let data;
  try { data = await api("GET", "keadaan", null, { batas }); } catch { return false; }
  const { revisi, kotor } = salinan();
  hubungan.revisi = data.revisi;
  hubungan.ai = data.ai;
  hubungan.nyala = true;
  hubungan.perluKirim = !data.isi || (kotor && revisi === data.revisi);
  if (!hubungan.perluKirim) terimaDariServer(state, data.isi, data.revisi);
  return true;
}
