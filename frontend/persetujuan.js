// Persetujuan sebelum mulai: apa yang terjadi pada tulisan, foto, dan suara pengguna.
// Kalau isinya berubah, naikkan VERSI_SETUJU supaya semua orang ditanya lagi.
const VERSI_SETUJU = 1;
const KUNCI_SETUJU = "cek_ombak_setuju";

function sudahSetuju() {
  try { return JSON.parse(localStorage.getItem(KUNCI_SETUJU))?.versi === VERSI_SETUJU; } catch { return false; }
}
function simpanSetuju() {
  try { localStorage.setItem(KUNCI_SETUJU, JSON.stringify({ versi: VERSI_SETUJU, waktu: new Date().toISOString() })); } catch {}
}

const poinSetuju = () => [
  [L("Privasimu dijaga", "Your privacy is protected"), L("Catatanmu terpisah dari pengguna lain dan tidak kami jual. Foto nota tidak kami simpan.", "Your records are kept apart from other users and we never sell them. We don't keep receipt photos.")],
  [L("Dibaca AI Google", "Read by Google AI"), L("Tulisan dan fotomu dikirim ke Gemini. Jangan isi nomor KTP, rekening, atau kata sandi.", "Your text and receipt photos are sent to Gemini. Don't enter ID, bank or password details.")],
  [L("Kamu yang memutuskan", "You decide"), L("AI bisa salah. Catatan baru tersimpan setelah kamu periksa dan setujui.", "AI can be wrong. A record is saved only after you check and approve it.")],
  [L("Bisa dihapus", "You can delete it"), L("Hapus kapan saja lewat Riwayat.", "Delete any time from History.")],
];

const rincianSetuju = () => [
  L("Catatanmu disimpan di server Cek Ombak dan di browser ini. Tim pengelola bisa membukanya kalau perlu memperbaiki masalah.", "Your records are kept on the Cek Ombak server and in this browser. Our team can open them if a problem needs fixing."),
  L("Foto nota tidak disimpan di server kami. Setelah dibaca, langsung dibuang.", "Receipt photos are not stored on our server. They are discarded once read."),
  L("Kalau pakai Bicara, suaramu diubah jadi tulisan oleh layanan browser. Cek Ombak hanya menerima tulisannya.", "If you use Speak, your browser's service turns your voice into text. Cek Ombak only receives the text."),
  L("Kami memakai Gemini versi gratis. Google boleh memakai isinya untuk mengembangkan layanannya, dan petugasnya bisa ikut membaca.", "We use the free version of Gemini. Google may use what is sent to improve its services, and its reviewers may read it."),
  L("Menghapus catatan di sini tidak menghapus yang sudah dikirim ke Google.", "Deleting records here does not delete what was already sent to Google."),
  L("Aplikasi ini masih versi lomba, jadi simpan juga catatan penting di tempat lain.", "This is still a competition version, so keep important records somewhere else too."),
];

// Hasilnya true kalau disetujui, false kalau ditutup. Dengan { baca: true } isinya hanya ditampilkan ulang.
function mintaSetuju({ baca = false } = {}) {
  const d = pastikanDialog("dialog-setuju", L("Sebelum mulai", "Before you start"));
  d.querySelector("h2").textContent = baca ? L("Privasi dan aturan pakai", "Privacy and rules") : L("Sebelum mulai", "Before you start");
  const daftar = buat("ul", "poin-setuju");
  daftar.append(...poinSetuju().map(([judul, isi]) => {
    const li = buat("li");
    li.append(buat("strong", "", judul), buat("span", "", isi));
    return li;
  }));
  const rinci = buat("details", "rincian-setuju");
  const isiRinci = buat("ul");
  isiRinci.append(...rincianSetuju().map((t) => buat("li", "", t)));
  rinci.append(buat("summary", "", L("Baca selengkapnya", "Read more")), isiRinci);

  return new Promise((selesai) => {
    let hasil = false;
    const tombol = buat("button", "tombol utama", baca ? L("Tutup", "Close") : L("Setuju dan mulai", "Agree and start"));
    tombol.type = "button";
    const salam = buat("div", "salam-maskot");
    salam.append(gambarMaskot("menyapa"), buat("p", "", L("Catatanmu aku jaga, ya!", "I'll look after your records!")));
    const kaki = buat("div", "kaki-setuju"); // menempel di bawah supaya tombolnya selalu kelihatan
    if (!baca) {
      const label = buat("label", "centang-stok centang-setuju");
      const kotak = buat("input");
      kotak.type = "checkbox";
      label.append(kotak, buat("span", "", L("Saya berusia 18 tahun ke atas, mengerti, dan setuju.", "I am 18 or older, I understand and I agree.")));
      kotak.onchange = () => { tombol.disabled = !kotak.checked; };
      tombol.disabled = true;
      kaki.append(label);
    }
    tombol.onclick = () => {
      if (!baca) { simpanSetuju(); hasil = true; }
      d.close();
    };
    kaki.append(tombol);
    ambil("dialog-setuju-isi").replaceChildren(salam, daftar, rinci, kaki);
    d.addEventListener("close", () => selesai(hasil), { once: true });
    d.showModal();
    d.scrollTop = 0;
  });
}
