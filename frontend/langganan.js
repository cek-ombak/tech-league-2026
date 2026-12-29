// Peta Langganan, Janji vs Kenyataan, dan Ingatan (F28, F29, F30 di docs/PRODUCT.md).
// Semua hitungan dikerjakan kode di file ini, bukan ditebak AI.
//
// Dua arah pemakaian:
// - beli: warung, dapur, klinik, kantor. Yang dicari total belanja paling kecil.
// - jual: petani dan nelayan. Yang dicari uang bersih paling besar.

const MIN_CATATAN = 3; // di bawah ini, datanya masih terlalu sedikit untuk disimpulkan
const HARI_HARGA_LAMA = 14; // lewat dari ini, harga perlu dicek lagi

// ---------- Hitungan ----------
const totalBeli = (harga, jumlah, ongkos) => Math.round(harga * jumlah + ongkos);
const bersihJual = (harga, jumlah, potongan, ongkos) => Math.round(harga * jumlah * (1 - potongan / 100) - ongkos);

// Hasil plus berarti pengguna dirugikan, minus berarti dapat lebih.
const rugiBeli = (harga, datang, dibayar) => Math.round(dibayar - harga * datang);
const rugiJual = (janji, diterima) => Math.round(janji - diterima);

function ingatan(catatan) {
  const ingkar = catatan.filter((c) => c.rugi > 0 || c.barangKurang);
  if (!catatan.length) return { jenis: "kosong", ingkar };
  if (catatan.length < MIN_CATATAN) return { jenis: "sedikit", ingkar };
  if (ingkar.length * 2 >= catatan.length) return { jenis: "ingkar", ingkar };
  return { jenis: ingkar.length ? "kadang" : "tepat", ingkar };
}

// ---------- Tanggal ----------
const hariLokal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const mundur = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return hariLokal(d); };
const tglPendek = (kunci) => new Date(kunci + "T00:00:00").toLocaleDateString(LOKAL, { day: "numeric", month: "short" });
const umurHari = (kunci) => Math.round((new Date(hariLokal() + "T00:00:00") - new Date(kunci + "T00:00:00")) / 86400000);
const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- Data contoh ----------
const daftarProduk = () => PAKAI_TAWARAN
  ? [{ nama: DATA.tawaran.hasil, satuan: "kg" }]
  : DATA.barang.map((b) => ({ nama: b.nama, satuan: b.satuan }));

function langgananAwal() {
  const riwayat = (rugi) => rugi.map((r, i) => ({ id: idBaru(), tanggal: mundur(6 + i * 7), rugi: r }));
  if (PAKAI_TAWARAN) {
    const [a, b] = DATA.tawaran.daftar;
    const tempat = (t, rugi, umur) => ({ id: idBaru(), nama: t.nama, contoh: true, alamat: "", harga: { 0: t.harga }, tanggalHarga: { 0: mundur(umur) }, potongan: t.potongan, ongkos: t.ongkos, catatan: riwayat(rugi) });
    return { produk: 0, jumlah: DATA.tawaran.berat, tempat: [tempat(a, [88000, 45000, 0, 60000], 1), tempat(b, [0, 0, 0], 2)], janji: [] };
  }
  const bulat = (n) => Math.max(100, Math.round(n / 100) * 100);
  const tempat = (nama, kali, ongkos, rugi, umur) => ({
    id: idBaru(), nama, contoh: true, alamat: "", potongan: 0, ongkos,
    harga: Object.fromEntries(DATA.barang.map((b, i) => [i, bulat(b.harga * kali)])),
    tanggalHarga: Object.fromEntries(DATA.barang.map((_, i) => [i, mundur(umur)])),
    catatan: riwayat(rugi),
  });
  const grosir = tempat(L("Grosir A", "Wholesaler A"), 0.93, 15000, [12000, 8000, 0, 6000], 3);
  const toko = tempat(L("Toko B", "Store B"), 1, 3000, [0, 0, 0, 0], 1);
  const pasar = tempat(L("Pasar C", "Market C"), 0.97, 8000, [0, 0], 20);
  const jumlah = USAHA === "warung" ? 40 : DATA.barang[1].saran;
  return {
    produk: 1, jumlah, tempat: [grosir, toko, pasar],
    janji: [{ id: idBaru(), tempat: grosir.id, nama: grosir.nama, produk: 1, jumlah, harga: grosir.harga[1], janji: grosir.harga[1] * jumlah, tanggal: mundur(2) }],
  };
}

function muatLangganan(state) {
  if (!state.langganan) state.langganan = langgananAwal();
  return state.langganan;
}

// ---------- Tulisan ingatan ----------
function pesanIngatan(tempat) {
  const n = tempat.catatan.length;
  const { jenis, ingkar } = ingatan(tempat.catatan);
  const tanggal = ingkar.map((c) => tglPendek(c.tanggal)).join(", ");
  if (jenis === "kosong") return { kelas: "netral", label: L("Belum ada catatan", "No records yet"), isi: L("Belum pernah ada kesepakatan yang dicek di sini.", "No agreement has been checked here yet.") };
  if (jenis === "sedikit") return { kelas: "netral", label: L("Data masih sedikit", "Little data so far"), isi: L(`Baru ${n} kesepakatan${ingkar.length ? `, ${ingkar.length} tidak sesuai (${tanggal})` : ", semuanya sesuai"}. Belum cukup untuk disimpulkan.`, `Only ${n} agreement(s)${ingkar.length ? `, ${ingkar.length} not as agreed (${tanggal})` : ", all as agreed"}. Not enough to judge.`) };
  if (jenis === "ingkar") return { kelas: "bahaya", label: L("Sering tidak sesuai", "Often not as agreed"), isi: L(`${ingkar.length} dari ${n} kesepakatan tidak sesuai janji (${tanggal}). Minta kesepakatan tertulis dulu.`, `${ingkar.length} of ${n} agreements were not kept (${tanggal}). Ask for it in writing first.`) };
  if (jenis === "kadang") return { kelas: "kuning", label: L("Pernah tidak sesuai", "Sometimes not as agreed"), isi: L(`${ingkar.length} dari ${n} kesepakatan tidak sesuai janji (${tanggal}). Periksa lagi saat barang atau uang diterima.`, `${ingkar.length} of ${n} agreements were not kept (${tanggal}). Double-check on delivery or payment.`) };
  return { kelas: "", label: L("Janji ditepati", "Keeps promises"), isi: L(`${n} dari ${n} kesepakatan sesuai janji.`, `${n} of ${n} agreements were kept.`) };
}

// ---------- Bagian dialog ----------
function isian(label, nilai, { teks = false, maks = 100000000, wajib = true, contoh = "" } = {}) {
  const el = buat("label", "isian-dialog", label);
  const input = buat("input");
  if (teks) { input.type = "text"; input.maxLength = 80; } else jadikanKotakAngka(input);
  input.value = teks ? nilai ?? "" : tulisAngka(nilai);
  input.placeholder = contoh;
  el.append(input);
  const baca = () => {
    const isi = input.value.trim();
    const angka = teks ? null : bacaAngka(isi);
    const benar = teks ? (!wajib || isi !== "") : (isi === "" ? !wajib : Number.isFinite(angka) && angka >= 0 && angka <= maks);
    input.setAttribute("aria-invalid", String(!benar));
    return benar ? { benar, nilai: teks ? isi : (isi === "" ? null : angka) } : { benar };
  };
  return { el, input, baca };
}

function bukaLembar(judul, ...isi) {
  const d = pastikanDialog("dialog-langganan", judul);
  d.querySelector("h2").textContent = judul;
  ambil("dialog-langganan-isi").replaceChildren(...isi);
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  return d;
}

function tombol(tulisan, kelas, aksi) {
  const el = buat("button", "tombol " + (kelas || ""), tulisan);
  el.type = "button";
  el.onclick = aksi;
  return el;
}

const pesanDialog = () => { const p = buat("p", "pesan-inline error"); p.setAttribute("role", "alert"); p.hidden = true; return p; };
const PESAN_ANGKA = L("Ada isian yang belum benar. Periksa kotak bertanda merah.", "Some fields are not right. Check the boxes marked in red.");

// ---------- Halaman Langganan ----------
function halamanLangganan(state) {
  const data = muatLangganan(state);
  const PRODUK = daftarProduk();
  if (!PRODUK[data.produk]) data.produk = 0;
  const produk = () => PRODUK[data.produk];
  const PIHAK = PAKAI_TAWARAN ? L("pembeli", "buyer") : L("tempat", "place");
  const nilaiTempat = (t) => {
    const harga = t.harga[data.produk];
    if (harga == null) return null;
    return PAKAI_TAWARAN ? bersihJual(harga, data.jumlah, t.potongan, t.ongkos) : totalBeli(harga, data.jumlah, t.ongkos);
  };

  ambil("ket-langganan").textContent = PAKAI_TAWARAN
    ? L("Cek dulu sebelum deal. Lihat uang bersihnya dan apakah janjinya biasa ditepati.", "Check before you deal. See what you would receive and whether promises are usually kept.")
    : L("Cek dulu sebelum deal. Lihat harga ditambah ongkos dan apakah janjinya biasa ditepati.", "Check before you deal. See the price plus travel cost and whether promises are usually kept.");
  ambil("judul-tempat").textContent = PAKAI_TAWARAN ? L("Pembeli langganan", "Your buyers") : L("Tempat belanja", "Places to buy");
  ambil("tambah-tempat").textContent = PAKAI_TAWARAN ? L("Tambah pembeli", "Add a buyer") : L("Tambah tempat", "Add a place");

  const pilih = ambil("produk");
  pilih.replaceChildren(...PRODUK.map((p, i) => { const o = buat("option", "", p.nama); o.value = i; return o; }));
  pilih.value = data.produk;
  pilih.onchange = () => { data.produk = Number(pilih.value); gambar(); };

  const jumlah = ambil("jumlah");
  jadikanKotakAngka(jumlah).value = tulisAngka(data.jumlah);
  jumlah.oninput = () => {
    const n = bacaAngka(jumlah.value);
    const benar = Number.isFinite(n) && n > 0 && n <= 100000;
    jumlah.setAttribute("aria-invalid", String(!benar));
    if (benar) { data.jumlah = n; gambar(); }
  };
  ambil("tambah-tempat").onclick = () => bukaTempat(null);

  function gambar() {
    simpanState(state);
    ambil("label-jumlah").textContent = L(`Jumlah (${produk().satuan})`, `Amount (${produk().satuan})`);
    gambarJanji();
    gambarTempat();
  }

  // ---------- Janji yang belum dicek ----------
  function gambarJanji() {
    tampilkan("blok-janji", data.janji.length > 0);
    ambil("daftar-janji").replaceChildren(...data.janji.map((j) => {
      const li = buat("li", "bidang tanya susun");
      const p = PRODUK[j.produk] || produk();
      const teks = buat("div", "susun-rapat");
      teks.append(
        buat("div", "nama", j.nama),
        buat("div", "kecil", `${p.nama} ${angka(j.jumlah)} ${p.satuan} · ${tglPendek(j.tanggal)}`),
        buat("div", "kecil", L(`Janjinya ${rupiah(j.janji)}`, `Agreed: ${rupiah(j.janji)}`))
      );
      li.append(teks, tombol(PAKAI_TAWARAN ? L("Uangnya sudah diterima", "I have been paid") : L("Barangnya sudah datang", "It has arrived"), "utama", () => bukaCek(j)));
      return li;
    }));
  }

  // ---------- Daftar tempat, dari yang paling menguntungkan ----------
  function gambarTempat() {
    const urut = data.tempat.map((t) => ({ t, nilai: nilaiTempat(t) })).sort((a, b) => {
      if (a.nilai === null || b.nilai === null) return (a.nilai === null) - (b.nilai === null);
      return PAKAI_TAWARAN ? b.nilai - a.nilai : a.nilai - b.nilai;
    });
    const seri = urut.length > 1 && urut[0].nilai === urut[1].nilai;
    const terbaik = urut[0] && urut[0].nilai !== null && urut[0].nilai > 0 && !seri && urut.length > 1 ? urut[0].t.id : null;

    if (!urut.length) {
      ambil("daftar-tempat").replaceChildren(buat("p", "daftar-kosong", L(`Belum ada ${PIHAK}. Tambahkan yang paling sering kamu datangi.`, `No ${PIHAK} yet. Add the one you use most.`)));
      return;
    }

    ambil("daftar-tempat").replaceChildren(...urut.map(({ t, nilai }) => {
      const el = buat("section", "bidang susun" + (t.id === terbaik ? " terbaik" : ""));
      const kepala = buat("div", "baris bungkus");
      kepala.append(buat("h3", "nama besar", t.nama));
      if (t.id === terbaik) kepala.append(buat("span", "status", PAKAI_TAWARAN ? L("Uang bersih terbesar", "Highest net") : L("Total termurah", "Lowest total")));
      el.append(kepala);

      if (nilai === null) {
        el.append(buat("p", "kecil", L(`Belum ada harga ${produk().nama.toLowerCase()} di sini.`, `No price for ${produk().nama.toLowerCase()} here yet.`)));
      } else {
        const barisNilai = buat("div", "baris bungkus");
        barisNilai.append(buat("span", "kecil", PAKAI_TAWARAN ? L("Uang yang diterima", "You receive") : L("Total dengan ongkos", "Total with travel")), buat("span", "angka" + (nilai < 0 ? " minus" : ""), rupiah(nilai)));
        const harga = t.harga[data.produk];
        const rinci = [`${rupiah(harga)} / ${produk().satuan}`];
        if (PAKAI_TAWARAN && t.potongan) rinci.push(L(`potongan ${angka(t.potongan)}%`, `${angka(t.potongan)}% deduction`));
        rinci.push(t.ongkos ? L(`ongkos ${rupiah(t.ongkos)}`, `travel ${rupiah(t.ongkos)}`) : L("tanpa ongkos", "no travel cost"));
        el.append(barisNilai, buat("p", "kecil", rinci.join(" · ")));
        const tgl = t.tanggalHarga[data.produk];
        const lama = umurHari(tgl) > HARI_HARGA_LAMA;
        el.append(buat("p", "samar", L(`Harga dari catatanmu, ${tglPendek(tgl)}`, `Price from your records, ${tglPendek(tgl)}`) + (lama ? L(". Sudah lama, cek lagi dulu.", ". This is old, please check again.") : "")));
      }

      const ingat = pesanIngatan(t);
      const kotak = buat("div", "ingatan");
      kotak.append(buat("span", "status " + ingat.kelas, ingat.label), buat("p", "kecil", ingat.isi));
      el.append(kotak);

      const aksi = buat("div", "tombol-baris");
      aksi.append(nilai === null ? tombol(L("Isi harga", "Add price"), "", () => bukaTempat(t)) : tombol(L("Buat kesepakatan", "Make a deal"), "", () => bukaDeal(t)));
      el.append(aksi);

      const kecil = buat("div", "tautan-baris");
      if (t.alamat) {
        const peta = buat("a", "tautan-samar", L("Buka di Maps", "Open in Maps"));
        peta.href = "https://www.google.com/maps/search/?" + new URLSearchParams({ api: 1, query: t.alamat });
        peta.target = "_blank";
        peta.rel = "noopener noreferrer";
        kecil.append(peta);
      }
      const tautan = (tulisan, aksiTautan) => { const b = buat("button", "tautan-samar", tulisan); b.type = "button"; b.onclick = aksiTautan; return b; };
      if (t.catatan.length) kecil.append(tautan(L(`Lihat ${t.catatan.length} catatan`, `See ${t.catatan.length} records`), () => bukaCatatan(t)));
      kecil.append(tautan(t.alamat ? L("Ubah", "Edit") : L("Ubah atau isi lokasi", "Edit or add location"), () => bukaTempat(t)));
      el.append(kecil);
      return el;
    }));
  }

  // ---------- Tambah atau ubah tempat ----------
  function bukaTempat(t) {
    const nama = isian(L("Nama", "Name"), t && t.nama, { teks: true, contoh: PAKAI_TAWARAN ? L("Contoh: Pak Budi pasar ikan", "Example: Budi, fish market") : L("Contoh: Grosir dekat pasar", "Example: Wholesaler near the market") });
    const harga = isian(L(`Harga ${produk().nama.toLowerCase()} per ${produk().satuan} (Rp)`, `Price of ${produk().nama.toLowerCase()} per ${produk().satuan} (Rp)`), t && t.harga[data.produk], { maks: 10000000 });
    const potongan = isian(L("Potongan (%)", "Deduction (%)"), t ? t.potongan : 0, { maks: 100 });
    const ongkos = isian(L("Ongkos ke sana (Rp)", "Travel cost (Rp)"), t ? t.ongkos : 0);
    const alamat = isian(L("Lokasi, boleh dikosongkan", "Location, optional"), t && t.alamat, { teks: true, wajib: false, contoh: L("Nama jalan atau pasar", "Street or market name") });
    const kolom = PAKAI_TAWARAN ? [nama, harga, potongan, ongkos, alamat] : [nama, harga, ongkos, alamat];
    const pesan = pesanDialog();
    const gagal = (teks) => { pesan.textContent = teks; pesan.hidden = false; };
    const simpan = tombol(L("Simpan", "Save"), "utama", () => {
      const hasil = kolom.map((k) => k.baca());
      if (hasil.some((h) => !h.benar)) return gagal(PESAN_ANGKA);
      const namaBaru = nama.input.value.trim();
      if (data.tempat.some((x) => x !== t && x.nama.toLowerCase() === namaBaru.toLowerCase())) {
        nama.input.setAttribute("aria-invalid", "true");
        return gagal(L("Nama ini sudah ada. Tambahkan pembeda, misalnya nama pasarnya.", "This name already exists. Add something to tell them apart, such as the market."));
      }
      const tujuan = t || { id: idBaru(), harga: {}, tanggalHarga: {}, catatan: [], potongan: 0 };
      if (tujuan.harga[data.produk] !== harga.baca().nilai) tujuan.tanggalHarga[data.produk] = hariLokal();
      tujuan.nama = namaBaru;
      tujuan.harga[data.produk] = harga.baca().nilai;
      if (PAKAI_TAWARAN) tujuan.potongan = potongan.baca().nilai;
      tujuan.ongkos = ongkos.baca().nilai;
      tujuan.alamat = alamat.input.value.trim();
      if (!t) data.tempat.push(tujuan);
      data.janji.forEach((j) => { if (j.tempat === tujuan.id) j.nama = namaBaru; });
      catatJejak(state, "simpan_tempat", L(`${namaBaru}: ${rupiah(harga.baca().nilai)} per ${produk().satuan}.`, `${namaBaru}: ${rupiah(harga.baca().nilai)} per ${produk().satuan}.`), true);
      d.close();
      gambar();
    });
    const baris = buat("div", "tombol-baris");
    if (t) baris.append(tombol(L("Hapus", "Delete"), "netral", () => bukaHapus(t)));
    baris.append(simpan);
    const d = bukaLembar(t ? L("Ubah data", "Edit") : ambil("tambah-tempat").textContent, ...kolom.map((k) => k.el), pesan, baris);
  }

  function bukaHapus(t) {
    const baris = buat("div", "tombol-baris");
    const d = bukaLembar(L(`Hapus ${t.nama}?`, `Delete ${t.nama}?`), buat("p", "kecil", L("Harga, catatan, dan janji yang belum dicek dengannya ikut terhapus dari HP atau laptop ini.", "Its prices, records and unchecked agreements will also be deleted from this device.")), baris);
    baris.append(tombol(L("Batal", "Cancel"), "netral", () => d.close()), tombol(L("Ya, hapus", "Yes, delete"), "utama", () => {
      data.tempat = data.tempat.filter((x) => x !== t);
      data.janji = data.janji.filter((j) => j.tempat !== t.id);
      d.close();
      gambar();
    }));
  }

  // ---------- Buat kesepakatan: janji disimpan setelah pengguna setuju ----------
  function bukaDeal(t) {
    const harga = t.harga[data.produk];
    const janji = PAKAI_TAWARAN ? nilaiTempat(t) : Math.round(harga * data.jumlah);
    const p = produk();
    const rincian = buat("ul", "daftar");
    const baris = (a, b) => { const li = buat("li", "baris"); li.append(buat("span", "kecil", a), buat("b", "tabular", b)); return li; };
    rincian.append(
      baris(L("Barang", "Item"), `${p.nama} ${angka(data.jumlah)} ${p.satuan}`),
      baris(L("Harga", "Price"), `${rupiah(harga)} / ${p.satuan}`)
    );
    if (PAKAI_TAWARAN) rincian.append(baris(L("Potongan", "Deduction"), angka(t.potongan) + "%"), baris(L("Ongkos", "Transport"), rupiah(t.ongkos)));
    rincian.append(baris(PAKAI_TAWARAN ? L("Uang yang dijanjikan", "Promised payment") : L("Harga barang yang disepakati", "Agreed price of goods"), rupiah(janji)));

    const ingat = pesanIngatan(t);
    const isi = [];
    if (["bahaya", "kuning"].includes(ingat.kelas)) isi.push(buat("p", "pesan-inline" + (ingat.kelas === "bahaya" ? " error" : ""), ingat.isi));
    isi.push(rincian, buat("p", "kecil", L("Janji ini disimpan supaya nanti bisa dicek. Tidak ada pesan yang dikirim ke siapa pun.", "This is saved so you can check it later. Nothing is sent to anyone.")));
    const aksi = buat("div", "tombol-baris");
    isi.push(aksi);
    const d = bukaLembar(L(`Kesepakatan dengan ${t.nama}`, `Deal with ${t.nama}`), ...isi);
    let sudah = false;
    aksi.append(tombol(L("Batal", "Cancel"), "netral", () => d.close()), tombol(L("Setuju, simpan", "Approve and save"), "utama", () => {
      if (sudah) return;
      sudah = true;
      data.janji.unshift({ id: idBaru(), tempat: t.id, nama: t.nama, produk: data.produk, jumlah: data.jumlah, harga, janji, tanggal: hariLokal() });
      catatJejak(state, "simpan_kesepakatan", L(`${t.nama}: ${p.nama} ${angka(data.jumlah)} ${p.satuan}, ${rupiah(janji)}.`, `${t.nama}: ${angka(data.jumlah)} ${p.satuan} of ${p.nama}, ${rupiah(janji)}.`), true);
      d.close();
      gambar();
      ambil("blok-janji").scrollIntoView({ block: "center" });
    }));
  }

  // ---------- Cek janji ----------
  function bukaCek(j) {
    const p = PRODUK[j.produk] || produk();
    const datang = isian(L(`Yang datang berapa ${p.satuan}?`, `How many ${p.satuan} arrived?`), "", { maks: 100000, contoh: L("Contoh: ", "Example: ") + j.jumlah });
    const uang = isian(PAKAI_TAWARAN ? L("Uang yang kamu terima (Rp)", "Money you received (Rp)") : L("Uang yang kamu bayar untuk barangnya (Rp)", "Money you paid for the goods (Rp)"), "", { contoh: L("Contoh: ", "Example: ") + j.janji });
    const kolom = PAKAI_TAWARAN ? [uang] : [datang, uang];
    const pesan = pesanDialog();
    const baris = buat("div", "tombol-baris");
    baris.append(tombol(L("Cek", "Check"), "utama", () => {
      if (kolom.map((k) => k.baca()).some((h) => !h.benar)) { pesan.textContent = PESAN_ANGKA; pesan.hidden = false; return; }
      hasilCek(j, p, PAKAI_TAWARAN ? null : datang.baca().nilai, uang.baca().nilai);
    }));
    bukaLembar(L(`Sesuai janji ${j.nama}?`, `Did ${j.nama} keep it?`), buat("p", "kecil", L(`Janjinya ${p.nama} ${angka(j.jumlah)} ${p.satuan}, ${rupiah(j.janji)}, tanggal ${tglPendek(j.tanggal)}.`, `Agreed: ${angka(j.jumlah)} ${p.satuan} of ${p.nama}, ${rupiah(j.janji)}, on ${tglPendek(j.tanggal)}.`)), ...kolom.map((k) => k.el), pesan, baris);
  }

  function hasilCek(j, p, datang, uang) {
    const rugi = PAKAI_TAWARAN ? rugiJual(j.janji, uang) : rugiBeli(j.harga, datang, uang);
    const kurangBarang = datang !== null && datang < j.jumlah;
    const tidakSesuai = rugi > 0 || kurangBarang;
    const banding = buat("ul", "kotak-hasil banding");
    const kotak = (judul, isi, ket) => { const li = buat("li"); li.append(buat("span", "", judul), buat("b", "", isi), buat("span", "", ket)); return li; };
    const ketJumlah = (n) => (n === null ? "" : `${angka(n)} ${p.satuan}`);
    banding.append(
      kotak(L("Janji", "Promise"), rupiah(j.janji), PAKAI_TAWARAN ? "" : ketJumlah(j.jumlah)),
      kotak(L("Kenyataan", "Reality"), rupiah(uang), ketJumlah(datang)),
      kotak(L("Hasil", "Result"),
        rugi > 0 ? (PAKAI_TAWARAN ? L(`Kurang ${rupiah(rugi)}`, `${rupiah(rugi)} short`) : L(`Rugi ${rupiah(rugi)}`, `${rupiah(rugi)} lost`))
          : rugi < 0 ? L(`Lebih ${rupiah(-rugi)}`, `${rupiah(-rugi)} extra`)
          : kurangBarang ? L("Barangnya kurang", "Goods are short") : L("Sesuai janji", "As agreed"),
        rugi === 0 && kurangBarang ? L("Uangnya pas dengan barang yang datang.", "The payment matches what arrived.") : "")
    );
    if (!tidakSesuai) banding.lastChild.classList.add("baik");

    const isi = [banding];
    if (tidakSesuai) {
      const bagian = [];
      if (PAKAI_TAWARAN) bagian.push(L(`Halo, untuk ${p.nama} ${angka(j.jumlah)} ${p.satuan} tanggal ${tglPendek(j.tanggal)}, kesepakatannya ${rupiah(j.janji)}, tapi yang saya terima ${rupiah(uang)}.`, `Hello, for the ${angka(j.jumlah)} ${p.satuan} of ${p.nama} on ${tglPendek(j.tanggal)} we agreed on ${rupiah(j.janji)}, but I received ${rupiah(uang)}.`));
      else {
        bagian.push(L(`Halo, pesanan ${p.nama} tanggal ${tglPendek(j.tanggal)} disepakati ${angka(j.jumlah)} ${p.satuan} seharga ${rupiah(j.janji)}.`, `Hello, on ${tglPendek(j.tanggal)} we agreed on ${angka(j.jumlah)} ${p.satuan} of ${p.nama} for ${rupiah(j.janji)}.`));
        bagian.push(L(`Yang datang ${angka(datang)} ${p.satuan} dan saya membayar ${rupiah(uang)}.`, `${angka(datang)} ${p.satuan} arrived and I paid ${rupiah(uang)}.`));
      }
      if (rugi > 0) bagian.push(L(`Ada selisih ${rupiah(rugi)}.`, `The difference is ${rupiah(rugi)}.`));
      bagian.push(L("Boleh dibantu cek lagi? Terima kasih.", "Could you please check it again? Thank you."));
      const label = buat("label", "isian-dialog", L("Draf pesan", "Draft message"));
      const area = buat("textarea");
      area.rows = 6;
      area.value = bagian.join(" ");
      label.append(area);
      const status = buat("p", "kecil", L("Belum dikirim. Periksa dulu, lalu kirim sendiri.", "Not sent. Check it, then send it yourself."));
      status.setAttribute("role", "status");
      isi.push(label, tombol(L("Salin pesan", "Copy message"), "", async () => {
        try { await navigator.clipboard.writeText(area.value); status.textContent = L("Tersalin. Tempel di chat kalau sudah benar.", "Copied. Paste it in the chat if it looks right."); }
        catch { area.select(); status.textContent = L("Tulisannya sudah ditandai. Salin manual, ya.", "The text is selected. Please copy it manually."); }
      }), status);
    }
    // Stok hanya bertambah kalau dicentang, supaya belanjaan yang sama tidak terhitung dua kali (F4).
    let centang = null;
    if (!PAKAI_TAWARAN && datang > 0 && (Number.isInteger(datang) || /^(kg|kilo|liter|litres?)$/i.test(p.satuan))) {
      const label = buat("label", "centang-stok");
      centang = buat("input");
      centang.type = "checkbox";
      centang.checked = true;
      label.append(centang, buat("span", "", L(`Tambahkan ${angka(datang)} ${p.satuan} ke stok`, `Add ${angka(datang)} ${p.satuan} to stock`)));
      isi.push(label);
    }
    const aksi = buat("div", "tombol-baris");
    let sudah = false;
    aksi.append(tombol(L("Betulkan angka", "Fix the numbers"), "netral", () => bukaCek(j)), tombol(L("Simpan hasil", "Save result"), "utama", () => {
      if (sudah) return;
      sudah = true;
      const t = data.tempat.find((x) => x.id === j.tempat);
      // Barang kurang tetap dihitung tidak sesuai walaupun uangnya pas.
      if (t) t.catatan.unshift({ id: idBaru(), tanggal: hariLokal(), rugi, barangKurang: kurangBarang });
      data.janji = data.janji.filter((x) => x.id !== j.id);
      if (centang && centang.checked) catatBarangDatang(state, [{ barang: j.produk, jumlah: datang, dibayar: uang }]);
      catatJejak(state, "cek_janji", `${j.nama}: ` + (rugi > 0 ? L(`tidak sesuai, selisih ${rupiah(rugi)}.`, `not as agreed, ${rupiah(rugi)} difference.`) : kurangBarang ? L("barangnya kurang.", "goods were short.") : L("sesuai janji.", "as agreed.")), true);
      d.close();
      gambar();
    }));
    const d = bukaLembar(tidakSesuai ? L("Tidak sesuai janji", "Not as agreed") : L("Sesuai janji", "As agreed"), ...isi, aksi);
  }

  // ---------- Catatan satu tempat, bisa dihapus kalau salah ----------
  function bukaCatatan(t) {
    const ul = buat("ul", "daftar");
    ul.append(...t.catatan.map((c) => {
      const li = buat("li", "baris");
      const kiri = buat("div", "susun-rapat");
      const hasil = c.barangKurang && c.rugi <= 0 ? L("Barangnya kurang", "Goods were short") : c.rugi > 0 ? L(`Tidak sesuai, selisih ${rupiah(c.rugi)}`, `Not as agreed, ${rupiah(c.rugi)}`) : c.rugi < 0 ? L(`Lebih ${rupiah(-c.rugi)}`, `${rupiah(-c.rugi)} extra`) : L("Sesuai janji", "As agreed");
      kiri.append(buat("div", "nama", hasil), buat("div", "kecil", tglPendek(c.tanggal)));
      const hapus = buat("button", "tautan-samar", L("Hapus", "Delete"));
      hapus.type = "button";
      hapus.setAttribute("aria-label", L(`Hapus catatan ${tglPendek(c.tanggal)}`, `Delete record of ${tglPendek(c.tanggal)}`));
      hapus.onclick = () => {
        if (hapus.dataset.yakin) {
          t.catatan = t.catatan.filter((x) => x !== c);
          gambar();
          if (t.catatan.length) bukaCatatan(t); else d.close();
        } else {
          hapus.dataset.yakin = "1";
          hapus.textContent = L("Yakin, hapus?", "Really delete?");
        }
      };
      li.append(kiri, hapus);
      return li;
    }));
    const d = bukaLembar(L(`Catatan ${t.nama}`, `Records of ${t.nama}`), buat("p", "kecil", L("Hanya kamu yang bisa melihat catatan ini.", "Only you can see these records.")), ul);
  }

  gambar();
}
