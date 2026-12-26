// Nama aplikasi dan bahasa. File ini harus dimuat paling dulu.

// Ganti nama aplikasi cukup di sini.
const NAMA_APLIKASI = "Cek Ombak";

const KUNCI_BAHASA = "cek_ombak_bahasa";

function muatBahasa() {
  const diAlamat = new URLSearchParams(location.search).get("bahasa");
  if (diAlamat === "en" || diAlamat === "id") return diAlamat;
  try { return localStorage.getItem(KUNCI_BAHASA) === "en" ? "en" : "id"; } catch { return "id"; }
}

const BAHASA = muatBahasa();
const LOKAL = BAHASA === "en" ? "en-GB" : "id-ID";

// Pilih tulisan sesuai bahasa: L("Simpan", "Save")
const L = (indonesia, english) => (BAHASA === "en" ? english : indonesia);

function simpanBahasa(kode) {
  try { localStorage.setItem(KUNCI_BAHASA, kode); return true; } catch { return false; }
}

// Tulisan tetap di HTML: <h2 data-en="History">Riwayat</h2>
function terjemahkanHalaman() {
  document.documentElement.lang = BAHASA;
  const judul = document.querySelector("title");
  if (BAHASA === "en") {
    document.querySelectorAll("[data-en]").forEach((el) => { el.textContent = el.dataset.en; });
    document.querySelectorAll("[data-en-label]").forEach((el) => el.setAttribute("aria-label", el.dataset.enLabel));
    document.querySelectorAll("[data-en-placeholder]").forEach((el) => { el.placeholder = el.dataset.enPlaceholder; });
  }
  document.title = `${judul.textContent} | ${NAMA_APLIKASI}`;
}
