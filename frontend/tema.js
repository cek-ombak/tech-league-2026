// Mode terang atau gelap (F37). Dimuat paling awal supaya layar tidak berkedip putih.
// Biasanya ikut pengaturan HP atau laptop. Pengguna bisa menguncinya di halaman Profil.
const KUNCI_TEMA = "cek_ombak_tema";
const gelapDiPerangkat = window.matchMedia("(prefers-color-scheme: dark)");

// "ikut", "terang", atau "gelap"
function pilihanTema() {
  try {
    const p = localStorage.getItem(KUNCI_TEMA);
    return p === "terang" || p === "gelap" ? p : "ikut";
  } catch { return "ikut"; }
}

function terapkanTema(pilihan = pilihanTema()) {
  const gelap = pilihan === "ikut" ? gelapDiPerangkat.matches : pilihan === "gelap";
  document.documentElement.dataset.tema = gelap ? "gelap" : "terang";
  let warna = document.querySelector('meta[name="theme-color"]'); // warna bilah browser di HP
  if (!warna) {
    warna = document.createElement("meta");
    warna.name = "theme-color";
    document.head.append(warna);
  }
  warna.content = gelap ? "#10151E" : "#E9F6E7";
}

function pasangTema(pilihan) {
  try { localStorage.setItem(KUNCI_TEMA, pilihan); } catch {}
  terapkanTema(pilihan);
}

terapkanTema();
gelapDiPerangkat.addEventListener?.("change", () => terapkanTema());
