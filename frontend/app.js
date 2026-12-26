// Prototipe tampilan Cek Ombak (HP & Laptop).
// AI dan backend belum tersambung: perubahan disimpan sementara di browser
// (localStorage) agar alur bisa dicoba tanpa server. Semua data angka adalah contoh.

const ambil = (id) => document.getElementById(id);
const rupiah = (angka) => {
  const n = Number(angka) || 0;
  return (n < 0 ? "−Rp" : "Rp") + Math.abs(Math.round(n)).toLocaleString(LOKAL);
};
const tampilkan = (id, ya) => {
  const el = ambil(id);
  if (el) el.hidden = !ya;
};

const BATAS_FOTO_BYTE = 5 * 1024 * 1024; // 5 MB (EDGE_CASES J6)
const BATAS_JUMLAH_WAJAR = 9999; // EDGE_CASES B4
const BATAS_RIWAYAT = 300;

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
const KUNCI_STATE = "cek_ombak_state_v4_" + USAHA;

function stateAwal() {
  return {
    drafCatatan: null, // null berarti masih memakai contoh
    uang: DATA.uang || 0,
    catatanTersimpan: [],
    rencana: null,
    tawaran: null,
    jawabanKosong: null,
    statusKalender: "tawar",
    riwayat: [],
  };
}

function muatState() {
  try {
    const raw = localStorage.getItem(KUNCI_STATE);
    if (!raw) return stateAwal();
    return { ...stateAwal(), ...JSON.parse(raw) };
  } catch {
    return stateAwal();
  }
}

function simpanState(state) {
  try { localStorage.setItem(KUNCI_STATE, JSON.stringify(state)); } catch {}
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

const NAMA_ASAL = { ketikan: L("Ketikan", "Typed"), foto: L("Foto nota", "Receipt photo") };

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
const IKON_OMBAK = "M3 14c2.5-3 5-3 7.5 0s5 3 7.5 0l3-3M3 9c2.5-3 5-3 7.5 0s5 3 7.5 0";

function pasangKerangka(aktif) {
  const topbar = ambil("topbar");
  if (topbar) {
    const isi = buat("div", "topbar-isi");

    const merek = buat("a", "merek");
    merek.href = "index.html";
    const ikon = buat("div", "merek-ikon");
    ikon.append(gambarIkon(IKON_OMBAK));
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
    kanan.append(buat("span", "tag-contoh", L("Data contoh", "Sample data")), linkRiwayat, linkGanti);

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
  ya.onclick = () => {
    try { localStorage.removeItem(KUNCI_STATE); } catch {}
    d.close();
    window.location.reload();
  };
  baris.append(batal, ya);
  isi.replaceChildren(
    buat("p", "kecil", L("Catatan, keputusan, dan riwayat usaha ini akan dihapus dari HP atau laptop ini. Data usaha lain tidak berubah.", "Records, decisions and history for this job will be deleted from this device. Other jobs are not affected.")),
    baris
  );
  if (typeof d.showModal === "function") d.showModal();
}

// ---------- Gambar suasana ----------
const gambarUsaha = (kode) => `gambar/${kode}.svg`;
const pasangPanggung = (kode) => { ambil("panggung").style.backgroundImage = `url("${gambarUsaha(kode)}")`; };

function pasangPintasan() {
  const isi = [
    PAKAI_TAWARAN ? ["tawaran", "tawaran.html", L("Tawaran", "Offers")] : ["belanja", "saran.html", L("Belanja", "Supplies")],
    ["laporan", "laporan.html", L("Laporan", "Report")],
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

// ---------- 1. Catat ----------
function halamanCatat(state) {
  const catatanEl = ambil("catatan");
  catatanEl.value = state.drafCatatan ?? DATA.contohCatatan;
  catatanEl.placeholder = L("Contoh: ", "Example: ") + DATA.contohCatatan;

  pasangPanggung(USAHA);
  pasangPintasan();
  ambil("sapaan").textContent = sapaanWaktu(profil && profil.nama);
  ambil("ajakan").textContent = profil && profil.pekerjaan
    ? L(`Ada catatan baru untuk ${profil.pekerjaan}?`, `Anything new for ${profil.pekerjaan}?`)
    : DATA.sapaan[new Date().getDate() % DATA.sapaan.length];
  ambil("peringatan").textContent = DATA.peringatan || "";
  tampilkan("peringatan", !!DATA.peringatan);
  ambil("judul-samping").textContent = PAKAI_TAWARAN ? DATA.judulBiaya : DATA.judulStok;
  ambil("link-samping").href = PAKAI_TAWARAN ? "tawaran.html" : "saran.html";
  ambil("link-samping").textContent = PAKAI_TAWARAN ? L("Bandingkan tawaran pembeli →", "Compare buyer offers →") : L("Lihat saran belanja →", "See what to buy →");

  const daftarStok = ambil("stok");
  if (PAKAI_TAWARAN) {
    daftarStok.replaceChildren(...DATA.biaya.map((b) => {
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
        buat("div", "kecil tabular", sisa === null
          ? L(`Sisa ${b.stok} ${b.satuan} · belum ${DATA.kataPakai}`, `${b.stok} ${b.satuan} left · not used yet`)
          : L(`Sisa ${b.stok} ${b.satuan}`, `${b.stok} ${b.satuan} left`))
      );

      let kelas = "status";
      let bentuk = "titik kotak";
      let teks = L(`${sisa} hari lagi`, `${sisa} days left`);
      if (b.stok <= 0) { kelas = "status bahaya"; bentuk = "titik"; teks = L("Habis", "Out"); }
      else if (sisa === null) { kelas = "status netral"; bentuk = "titik kotak"; teks = L("Baru", "New"); }
      else if (sisa <= 2) { kelas = "status oranye"; bentuk = "titik"; teks = L(`${sisa} hari lagi`, `${sisa} days left`); }
      else if (sisa <= 4) { kelas = "status kuning"; bentuk = "titik segitiga"; teks = L(`${sisa} hari lagi`, `${sisa} days left`); }

      const badge = buat("span", kelas);
      const t = buat("span", bentuk);
      t.setAttribute("aria-hidden", "true");
      badge.append(t, document.createTextNode(teks));
      li.append(kiri, badge);
      return li;
    }));
  }

  // Tampilkan "Baru dicatat" hanya bila sudah ada catatan 
  const blokAktivitas = ambil("blok-aktivitas");
  const daftarAktivitas = ambil("aktivitas-sesi");
  if (blokAktivitas && daftarAktivitas && state.catatanTersimpan.length) {
    blokAktivitas.hidden = false;
    daftarAktivitas.replaceChildren(...state.catatanTersimpan.map((c) => {
      const li = buat("li", "baris");
      const kiri = buat("div", "susun-rapat");
      kiri.append(buat("div", "nama", c.ringkas), buat("div", "samar tabular", c.waktu));
      li.append(kiri, buat("span", "status netral", NAMA_ASAL[c.asal]));
      return li;
    }));
  }

  catatanEl.addEventListener("input", () => {
    state.drafCatatan = catatanEl.value;
    simpanState(state);
    tampilkan("pesan", false);
  });

  ambil("rapikan").addEventListener("click", (e) => {
    const isi = catatanEl.value.trim();
    if (!isi) {
      e.preventDefault();
      const p = ambil("pesan");
      p.className = "pesan-inline error";
      p.textContent = L("Tulis kejadian hari ini dulu ya.", "Write what happened today first.");
      p.hidden = false;
      catatanEl.focus();
      return;
    }
    state.drafCatatan = isi === DATA.contohCatatan ? null : isi;
    catatJejak(state, "baca_catatan", L(`Menyiapkan draf dari ketikan: "${isi.slice(0, 60)}${isi.length > 60 ? "…" : ""}"`, `Prepared a draft from: "${isi.slice(0, 60)}${isi.length > 60 ? "…" : ""}"`));
  });

  const dlgFoto = ambil("dialog-foto");
  if (dlgFoto) {
    dlgFoto.querySelectorAll("[data-tutup]").forEach((btn) => { btn.onclick = () => dlgFoto.close(); });
    dlgFoto.addEventListener("click", (e) => { if (e.target === dlgFoto) dlgFoto.close(); });
    ambil("foto").onclick = () => dlgFoto.showModal();
  }

  const inputFoto = ambil("input-foto");
  if (inputFoto) {
    let urlFoto = null;
    inputFoto.onchange = () => {
      const file = inputFoto.files && inputFoto.files[0];
      const status = ambil("status-foto");
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        status.className = "pesan-inline error";
        status.textContent = L("File harus berupa gambar (JPG, PNG, atau WebP).", "The file must be an image (JPG, PNG or WebP).");
        status.hidden = false;
        inputFoto.value = "";
        return;
      }
      if (file.size > BATAS_FOTO_BYTE) {
        status.className = "pesan-inline error";
        status.textContent = L("Ukuran foto terlalu besar (maksimal 5 MB).", "The photo is too large (5 MB maximum).");
        status.hidden = false;
        inputFoto.value = "";
        return;
      }
      if (urlFoto) URL.revokeObjectURL(urlFoto);
      urlFoto = URL.createObjectURL(file);
      const img = ambil("pratinjau-foto");
      img.src = urlFoto;
      img.hidden = false;
      status.className = "pesan-inline";
      status.textContent = L(`"${file.name}" dimuat lokal. Pembaca foto AI belum tersambung.`, `"${file.name}" opened on this device. AI photo reading is not connected yet.`);
      status.hidden = false;
    };
  }

}

// ---------- 2. Periksa ----------
function halamanPeriksa(state) {
  const { baca, tanya } = DATA.periksa;

  // Contoh tampilan menunggu. Nanti lamanya mengikuti jawaban AI yang sebenarnya.
  ambil("gambar-tunggu").style.backgroundImage = `url("${gambarUsaha(USAHA)}")`;
  setTimeout(() => {
    tampilkan("tunggu", false);
    tampilkan("isi-periksa", true);
  }, 900);
  const jumlah = Object.fromEntries(baca.map((b) => [b.kode, b.jumlah]));
  let tersimpan = false;

  ambil("dibaca").replaceChildren(...baca.map((b) => {
    const li = buat("li", "baris");
    const kiri = buat("div", "susun-rapat");
    kiri.append(buat("div", "nama", b.nama), buat("div", "kecil", b.jenis));
    const angka = buat("b", "", b.jumlah);
    const geser = (n) => () => {
      if (tersimpan) return;
      jumlah[b.kode] = Math.min(BATAS_JUMLAH_WAJAR, Math.max(0, jumlah[b.kode] + n));
      angka.textContent = jumlah[b.kode];
    };
    const pengatur = buat("div", "pengatur");
    pengatur.append(tombolBulat("−", L("Kurangi ", "Decrease ") + b.nama, geser(-1)), angka, tombolBulat("+", L("Tambah ", "Increase ") + b.nama, geser(1)));
    li.append(kiri, pengatur);
    return li;
  }));

  const kotakAsli = ambil("teks-asli");
  kotakAsli.textContent = state.drafCatatan ?? DATA.contohCatatan;

  // Selama AI belum tersambung, hasil bacaan selalu contoh yang sama.
  tampilkan("bukan-contoh", state.drafCatatan !== null);

  const inputJawab = ambil("jawaban");
  inputJawab.placeholder = L("Contoh: ", "Example: ") + tanya.contoh;
  const PESAN_ISI = L(`Isi jumlah ${tanya.nama.toLowerCase()} dulu, baru bisa disimpan.`, `Enter the number for ${tanya.nama.toLowerCase()} before saving.`);
  const pesan = ambil("pesan");
  pesan.textContent = PESAN_ISI;
  inputJawab.oninput = () => {
    const raw = inputJawab.value.trim();
    if (raw === "") {
      pesan.className = "pesan-inline";
      pesan.textContent = PESAN_ISI;
    } else if (!/^\d+$/.test(raw) || Number(raw) > BATAS_JUMLAH_WAJAR) {
      pesan.className = "pesan-inline error";
      pesan.textContent = L(`Masukkan angka bulat antara 0 sampai ${BATAS_JUMLAH_WAJAR}.`, `Enter a whole number from 0 to ${BATAS_JUMLAH_WAJAR}.`);
    } else {
      pesan.className = "pesan-inline sukses";
      pesan.textContent = L("Sudah lengkap. Tekan Simpan kalau angkanya benar.", "All filled in. Press Save if the numbers are right.");
    }
  };

  ambil("simpan").onclick = () => {
    if (tersimpan) return;
    const raw = inputJawab.value.trim();
    if (raw === "" || !/^\d+$/.test(raw) || Number(raw) > BATAS_JUMLAH_WAJAR) {
      pesan.className = "pesan-inline error";
      pesan.textContent = L(`Jumlah ${tanya.nama.toLowerCase()} harus angka bulat 0–${BATAS_JUMLAH_WAJAR}.`, `The number for ${tanya.nama.toLowerCase()} must be a whole number, 0–${BATAS_JUMLAH_WAJAR}.`);
      inputJawab.focus();
      return;
    }

    tersimpan = true;
    ambil("simpan").disabled = true;
    document.querySelectorAll("#dibaca button, #jawaban").forEach((el) => { el.disabled = true; });

    const ringkas = [
      ...baca.map((b) => {
        const [aksi, satuan] = b.jenis.split(", ");
        return `${b.nama} ${aksi.toLowerCase()} ${jumlah[b.kode]}${satuan ? " " + satuan : ""}`;
      }),
      `${tanya.nama} ${tanya.hasil} ${Number(raw)} ${tanya.satuan}`,
    ].join(", ");
    const waktu = new Date().toLocaleTimeString(LOKAL, { hour: "2-digit", minute: "2-digit" });
    state.catatanTersimpan = [{ ringkas, waktu: L(`Hari ini · ${waktu}`, `Today · ${waktu}`), asal: "ketikan" }, ...state.catatanTersimpan].slice(0, 5);
    catatJejak(state, "simpan_catatan", ringkas, true);

    pesan.className = "pesan-inline sukses";
    pesan.textContent = L("Sudah disimpan di HP atau laptop ini. Angka contoh belum berubah.", "Saved on this device. Sample numbers have not changed.");
    ambil("lanjut").href = PAKAI_TAWARAN ? "tawaran.html" : "saran.html";
    ambil("lanjut").textContent = PAKAI_TAWARAN ? L("Bandingkan tawaran", "Compare offers") : L("Lihat saran belanja", "See what to buy");
    tampilkan("sebelum", false);
    ambil("judul-selamat").textContent = L("Catatan sudah disimpan", "Record saved");
    const hasil = [
      ...baca.map((b) => [jumlah[b.kode], b.nama, b.jenis.split(", ")[0]]),
      [`${Number(raw)} ${tanya.satuan}`, tanya.nama, tanya.hasil[0].toUpperCase() + tanya.hasil.slice(1)],
    ];
    ambil("hasil-catatan").replaceChildren(...hasil.map(([angka, namaBarang, ket]) => {
      const li = buat("li");
      li.append(buat("b", "", angka), buat("span", "", `${namaBarang} ${ket.toLowerCase()}`));
      return li;
    }));
    ambil("selamat").showModal();
  };
}

// ---------- 3. Saran belanja ----------
function halamanSaran(state) {
  const jumlah = state.rencana && state.rencana.jumlah
    ? [...state.rencana.jumlah]
    : DATA.barang.map((b) => b.saran);
  let sedangUbah = false;
  let keputusan = state.rencana ? state.rencana.status : "";
  const PESAN_AWAL = L("Belum disimpan sebelum kamu menekan Setuju.", "Nothing is saved until you press Approve.");

  const hitungTotal = () => DATA.barang.reduce((t, b, i) => t + b.harga * jumlah[i], 0);
  const inputUang = ambil("input-uang");
  if (inputUang) {
    inputUang.value = state.uang;
    inputUang.addEventListener("input", () => {
      const raw = inputUang.value.trim();
      const val = Number(raw);
      if (raw === "" || Number.isNaN(val) || !Number.isFinite(val) || val < 0 || val > 100000000) {
        ambil("pesan-uang").textContent = L("Masukkan nominal uang yang wajar (Rp0 – Rp100.000.000).", "Enter an amount between Rp0 and Rp100,000,000.");
        ambil("pesan-uang").hidden = false;
        return;
      }
      ambil("pesan-uang").hidden = true;
      state.uang = Math.floor(val);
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
        buat("div", "kecil tabular", L(`Sisa ${b.stok} ${b.satuan} · ${DATA.kataPakai} ±${b.lakuPerHari}/hari`, `${b.stok} ${b.satuan} left · ${DATA.kataPakai} ±${b.lakuPerHari}/day`))
      );
      atas.append(kiri, buat("span", "nama tabular", rupiah(b.harga * jumlah[i])));

      const bawah = buat("div", "baris");
      bawah.append(buat("span", "samar tabular", `${rupiah(b.harga)} / ${b.satuan}`));
      if (sedangUbah && !keputusan) {
        const geser = (n) => () => {
          jumlah[i] = Math.min(BATAS_JUMLAH_WAJAR, Math.max(0, jumlah[i] + n));
          ambil("pesan").className = "pesan-inline";
          ambil("pesan").textContent = PESAN_AWAL;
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
        bawah.append(buat("span", "status", L(`Beli ${jumlah[i]} ${b.satuan}`, `Buy ${jumlah[i]} ${b.satuan}`)));
      }
      li.append(atas, bawah);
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
  }

  function putuskan(hasil, pesan, kelas) {
    keputusan = hasil;
    sedangUbah = false;
    const p = ambil("pesan");
    p.className = "pesan-inline " + (kelas || "");
    p.textContent = pesan;
    if (hasil === "setuju" || hasil === "tolak") {
      state.rencana = { status: hasil, jumlah: [...jumlah], total: hitungTotal() };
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
  ambil("ulang").onclick = () => putuskan("", PESAN_AWAL);
  ambil("setuju").onclick = () => {
    if (keputusan === "setuju") return;
    const total = hitungTotal();
    if (total === 0) {
      const p = ambil("pesan");
      p.className = "pesan-inline error";
      p.textContent = L("Pilih minimal satu barang.", "Choose at least one item.");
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
    putuskan("setuju", L("Rencana belanja sudah disimpan di HP atau laptop ini.", "Purchase plan saved on this device."), "sukses");
  };

  const p = ambil("pesan");
  p.className = keputusan === "setuju" ? "pesan-inline sukses" : "pesan-inline";
  p.textContent = keputusan === "setuju"
    ? L("Rencana ini sudah kamu setujui.", "You approved this plan.")
    : keputusan === "tolak"
    ? L("Saran ditolak. Tidak ada yang disimpan.", "Suggestion rejected. Nothing was saved.")
    : PESAN_AWAL;
  gambar();
}

// ---------- 4. Laporan ----------
function halamanLaporan(state) {
  const { masuk, keluar, bukti, kosong } = DATA.laporan;
  const selisih = masuk - keluar;
  const terbesar = Math.max(masuk, keluar, 1);

  const elSelisih = ambil("selisih");
  elSelisih.textContent = rupiah(selisih);
  if (selisih < 0) elSelisih.classList.add("minus");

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
      kiri.append(buat("div", "nama", b.nama), buat("div", "kecil tabular", `${b.tanggal} · ${rupiah(b.jumlah)}`));
      li.append(kiri, buat("span", "status " + (b.asal === "ketikan" ? "oranye" : ""), NAMA_ASAL[b.asal]));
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
function linkGoogleCalendar(j) {
  const waktu = (jam) => j.tanggal.replaceAll("-", "") + "T" + jam.replace(":", "") + "00";
  const isi = new URLSearchParams({
    action: "TEMPLATE", text: j.judul, details: j.isi,
    dates: waktu(j.mulai) + "/" + waktu(j.selesai), ctz: "Asia/Jakarta",
  });
  return "https://calendar.google.com/calendar/render?" + isi;
}

function halamanKalender(state) {
  const { hariIni, tanda, usulan, tagihan, labelRencana } = DATA.kalender;
  const NAMA_TANDA = { rencana: labelRencana, "jatuh-tempo": L("Jatuh tempo", "Due"), kosong: L("Belum dicatat", "Not recorded") };
  const keTanggal = (kunci) => new Date(kunci + "T00:00:00");
  const keKunci = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const tulis = (kunci, pilihan) => keTanggal(kunci).toLocaleDateString(LOKAL, pilihan);
  const [tahun, bulan] = hariIni.split("-").map(Number);
  let saring = "semua";
  let dipilih = null;

  pasangPanggung(USAHA);
  ambil("tanggal-besar").textContent = tulis(hariIni, { weekday: "long", day: "numeric", month: "long" });
  ambil("nama-bulan").textContent = tulis(hariIni, { month: "long", year: "numeric" });

  // Yang tampil: hari kosong, tagihan, dan pengingat yang sudah disetujui.
  function daftarJadwal() {
    const isi = Object.entries(tanda).filter(([, jenis]) => jenis !== "rencana").map(([tanggal, jenis]) => jenis === "kosong"
      ? { tanggal, jenis, ikon: "kosong", nama: L("Belum ada catatan", "No record yet"), ket: tulis(tanggal, { weekday: "long", day: "numeric", month: "short" }) }
      : { tanggal, jenis, ikon: "tagihan", nama: tagihan.nama, ket: `${tagihan.tanggal} · ${rupiah(tagihan.jumlah)}` });
    if (state.statusKalender === "ada") {
      isi.push({ tanggal: usulan.tanggal, jenis: "rencana", ikon: usulan.ikon, nama: usulan.judul, pengingat: true,
        ket: `${tulis(usulan.tanggal, { weekday: "long", day: "numeric", month: "short" })} · ${usulan.mulai.replace(":", L(".", ":"))}` });
    }
    // Yang akan datang lebih dulu, lalu hari yang sudah lewat.
    const lewat = (x) => (x.tanggal < hariIni ? 1 : 0);
    return isi.sort((a, b) => lewat(a) - lewat(b) || a.tanggal.localeCompare(b.tanggal));
  }

  function tandaTanggal(kunci) {
    const jenis = state.statusKalender === "ada" && kunci === usulan.tanggal ? "rencana" : tanda[kunci];
    return jenis ? buat("span", "tanda " + jenis) : null;
  }

  function tombolTanggal(kunci, kelas) {
    const el = buat("button", kelas + (kunci === hariIni ? " hari-ini" : ""));
    el.type = "button";
    const jenis = state.statusKalender === "ada" && kunci === usulan.tanggal ? "rencana" : tanda[kunci];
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
    for (let t = 1; t <= jumlahHari; t++) kotak.push(tombolTanggal(`${hariIni.slice(0, 8)}${String(t).padStart(2, "0")}`, "tanggal"));
    ambil("kalender").replaceChildren(...kotak);

    ambil("saringan").replaceChildren(...[["semua", L("Semua", "All")], ...Object.entries(NAMA_TANDA)].map(([kode, tulisan]) => {
      const el = buat("button", "", tulisan);
      el.type = "button";
      el.setAttribute("aria-pressed", String(saring === kode && !dipilih));
      el.onclick = () => { saring = kode; dipilih = null; gambar(); ambil("saringan").querySelector('[aria-pressed="true"]').focus(); };
      return el;
    }));

    const tampil = semua.filter((x) => (dipilih ? x.tanggal === dipilih : saring === "semua" || x.jenis === saring));
    ambil("judul-jadwal").textContent = dipilih ? tulis(dipilih, { weekday: "long", day: "numeric", month: "long" }) : L("Jadwalmu", "Your schedule");
    tampilkan("semua-jadwal", !!dipilih);
    ambil("jadwal").replaceChildren(...(tampil.length ? tampil.map(kartuJadwal) : [buat("li", "daftar-kosong", L("Tidak ada jadwal.", "Nothing scheduled."))]));

    const depan = semua.filter((x) => x.tanggal >= hariIni).length;
    ambil("ringkas").textContent = depan ? L(`${depan} jadwal terdekat`, `${depan} coming up`) : L("Tidak ada jadwal terdekat", "Nothing coming up");
    tampilkan("usulan", state.statusKalender === "tawar");
    tampilkan("batal", state.statusKalender === "batal");
  }

  function kartuJadwal(x) {
    const li = buat("li", "kartu-jadwal");
    const img = buat("img");
    img.src = `gambar/ikon-${x.ikon}.svg`;
    img.alt = "";
    const teks = buat("div", "susun-rapat");
    const label = buat("span", "status " + { rencana: "", "jatuh-tempo": "oranye", kosong: "netral" }[x.jenis], NAMA_TANDA[x.jenis]);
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
    return li;
  }

  function putuskan(status, detail) {
    state.statusKalender = status;
    dipilih = null;
    saring = "semua";
    if (detail) catatJejak(state, "simpan_pengingat", detail, true);
    else simpanState(state);
    gambar();
  }

  ambil("setuju").onclick = () => putuskan("ada", L(`Setuju dibuatkan pengingat: ${usulan.judul}.`, `Approved reminder: ${usulan.judul}.`));
  ambil("tolak").onclick = () => putuskan("batal", L(`Pengingat ditolak: ${usulan.judul}.`, `Reminder rejected: ${usulan.judul}.`));
  ambil("ulang").onclick = () => putuskan("tawar");
  ambil("semua-jadwal").onclick = () => { dipilih = null; gambar(); };
  ambil("buka-bulan").onclick = () => {
    const buka = ambil("sebulan").hidden;
    tampilkan("sebulan", buka);
    tampilkan("pekan", !buka);
    ambil("buka-bulan").textContent = buka ? L("Lihat 7 hari", "Show 7 days") : L("Lihat sebulan", "Show month");
    ambil("buka-bulan").setAttribute("aria-expanded", String(buka));
  };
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
    input.value = nilai;
    input.oninput = () => {
      const n = Number(input.value);
      const benar = input.value.trim() !== "" && Number.isFinite(n) && n >= Number(input.min) && n <= maks;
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
      input.type = "number";
      input.min = 0;
      input.inputMode = "decimal";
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
      catatJejak(state, "pilih_tawaran", L(`Memilih ${t.nama} untuk ${isi.berat} kg ${hasil}, uang bersih ${rupiah(uangBersih(t, isi.berat))}.`, `Chose ${t.nama} for ${isi.berat} kg of ${hasil}, receiving ${rupiah(uangBersih(t, isi.berat))}.`), true);
      hitung();
      ambil("balasan").focus();
    };
    el.append(judul, kotak, bawah, pilih);
    return { el, t, tanda, bersih, pilih };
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
      const syarat = (dipilih.potongan ? L(`, potongan ${dipilih.potongan}%`, `, ${dipilih.potongan}% deduction`) : "") + (dipilih.ongkos ? L(`, ongkos ${rupiah(dipilih.ongkos)}`, `, ${rupiah(dipilih.ongkos)} transport`) : "");
      ambil("balasan").value = L(`Halo, saya setuju ${hasil} ${isi.berat} kg dengan harga ${rupiah(dipilih.harga)} per kg${syarat}. Kapan bisa diambil?`, `Hello, I agree to sell ${isi.berat} kg of ${hasil} at ${rupiah(dipilih.harga)} per kg${syarat}. When can you collect it?`);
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
  hitung();
}

// ---------- 7. Riwayat ----------
const NAMA_LANGKAH = {
  baca_catatan: L("Tulisan dirapikan", "Text organised"),
  simpan_catatan: L("Catatan disimpan", "Record saved"),
  simpan_rencana: L("Keputusan belanja", "Purchase decision"),
  pilih_tawaran: L("Tawaran dipilih", "Offer chosen"),
  jawab_kosong: L("Hari kosong dijawab", "Missing day answered"),
  simpan_pengingat: L("Keputusan pengingat", "Reminder decision"),
};

function halamanRiwayat(state) {
  let filter = "semua";
  const tanggal = (iso) => new Date(iso).toLocaleDateString(LOKAL, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function gambar() {
    const cocok = state.riwayat.filter((r) =>
      filter === "semua" || (filter === "catatan" ? r.alat === "simpan_catatan" : r.izin && r.alat !== "simpan_catatan"));
    if (!cocok.length) {
      ambil("isi-riwayat").replaceChildren(buat("p", "daftar-kosong", L("Belum ada riwayat di sini. Coba buat catatan dulu.", "No history here yet. Try making a record first.")));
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
        li.append(kiri, buat("span", "status " + (r.izin ? "oranye" : ""), r.izin ? L("Keputusanmu", "Your decision") : L("Langkah AI", "AI step")));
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
    if (kode) pasangPanggung(kode);
    tampilkan("isian-pekerjaan", kode === "umum");
  };
  ambil("form-mulai").onchange = sesuaikan;
  ambil("pekerjaan").value = (profil && profil.pekerjaan) || "";
  document.querySelectorAll("[data-bahasa]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.bahasa === BAHASA));
    btn.onclick = () => {
      if (simpanBahasa(btn.dataset.bahasa)) location.href = "mulai.html";
      else location.href = "mulai.html?bahasa=" + btn.dataset.bahasa;
    };
  });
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
  ambil("form-mulai").onsubmit = (e) => {
    e.preventDefault();
    const usaha = new FormData(e.target).get("usaha");
    if (!usaha) return;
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
  HALAMAN[nama](muatState());
}
