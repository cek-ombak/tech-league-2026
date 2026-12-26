// Penghubung ke server. Server membaca tulisan, menghitung, dan menyimpan catatan yang sudah disetujui.
// Salinannya tetap ada di browser, jadi halaman lain masih bisa dibuka saat server sedang tidak terhubung.

const PUNYA_SERVER = location.protocol.startsWith("http");
const KUNCI_SALINAN = KUNCI_STATE + "_salinan"; // { revisi, kotor }: kotor berarti ada perubahan yang belum sampai ke server
const KUNCI_PESAN = "cek_ombak_pesan";
const hubungan = { nyala: false, revisi: 0, ai: null, urutan: 0, antrean: Promise.resolve() };

const PESAN_PUTUS = PUNYA_SERVER
  ? L("Belum terhubung ke server. Cek internet, lalu coba lagi.", "Not connected to the server. Check your internet, then try again.")
  : L("Halaman ini dibuka langsung dari file. Nyalakan dulu lewat jalankan.command supaya catatannya bisa dibaca.", "This page was opened straight from a file. Start it with jalankan.command so your records can be read.");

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
  Object.assign(state, stateAwal(), milik);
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
      if (e.kode === "putus" || e.status >= 500) { hubungan.nyala = false; return; }
      const { isi: asli, revisi } = await api("GET", "keadaan").catch(() => ({}));
      if (!asli) { hubungan.nyala = false; return; }
      terimaDariServer(state, asli, revisi);
      muatUlangKarena(e.pesan);
    }
  });
  return hubungan.antrean;
}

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
