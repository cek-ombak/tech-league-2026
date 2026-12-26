// Mode terang atau gelap (F37). Dimuat paling awal supaya layar tidak berkedip putih.
const KUNCI_TEMA = "cek_ombak_tema";

function temaSekarang() {
  return document.documentElement.dataset.tema === "gelap" ? "gelap" : "terang";
}

function pasangTema(tema) {
  document.documentElement.dataset.tema = tema;
  try { localStorage.setItem(KUNCI_TEMA, tema); } catch {}
}

(() => {
  let tema = null;
  try { tema = localStorage.getItem(KUNCI_TEMA); } catch {}
  document.documentElement.dataset.tema = tema === "gelap" ? "gelap" : "terang";
})();
