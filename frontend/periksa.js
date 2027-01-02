// Dari tulisan atau foto sampai tersimpan: kirim ke server, tanyakan yang belum jelas, lalu simpan setelah disetujui.
// Semua hitungan di halaman ini datang dari server.

const JENIS = {
  sale: L("Terjual", "Sold"), purchase: L("Dibeli", "Bought"), damaged: L("Rusak", "Damaged"), used: L("Terpakai", "Used"),
  harvest: L("Hasil", "Harvested"), done: L("Selesai", "Finished"), expense: L("Biaya", "Cost"), left: L("Dihitung ulang", "Recounted"), repay: L("Bayar utang", "Debt payment"),
};
const JENIS_DIPAKAI = PAKAI_TAWARAN ? ["purchase", "harvest", "sale", "used", "damaged", "expense"]
  : USAHA === "warung" ? ["sale", "purchase", "damaged", "used", "expense"]
  : ["used", "purchase", "damaged", "sale", "done", "expense"];

const SATUAN_EN = { dus: "cartons", box: "boxes", karung: "sacks", botol: "bottles", bungkus: "packs", pak: "packs", sachet: "sachets", lusin: "dozen", renceng: "strips", lembar: "sheets", butir: "pcs", kaleng: "cans", pasang: "pairs", porsi: "portions", balok: "blocks", liter: "litres" };
const satuanTampil = (s) => (BAHASA === "en" && SATUAN_EN[s]) || s || "";
const awalBesar = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const beriPesan = (el, teks, kelas = "") => { el.className = "pesan-inline " + kelas; el.textContent = teks; el.hidden = !teks; };

// ---------- 2. Periksa ----------
async function halamanPeriksa(state) {
  const cari = new URLSearchParams(location.search);
  const pesan = ambil("pesan");
  let hasil = null;
  let ubahan = {}; // yang diubah pengguna, dikumpulkan per baris
  let hari = null;
  let tanpaTotal = false;
  let nomorHitung = 0;
  let tersimpan = false;

  function balas(teks, versi, ...aksi) {
    ambil("maskot-balasan").src = `gambar/maskot/${versi}.svg`;
    tampilkan("tunggu", false);
    tampilkan("isi-periksa", false);
    ambil("isi-balasan").textContent = teks;
    const tulis = buat("a", "tombol" + (aksi.length ? " netral" : " utama"), L("Tulis catatan lain", "Write another record"));
    tulis.href = "index.html" + location.search.replace(/[?&](draf|ubah)=[^&]*/g, "").replace(/^&/, "?");
    ambil("aksi-balasan").replaceChildren(...aksi, tulis);
    tampilkan("balasan", true);
  }

  // Jawaban pertanyaan (F41). Angkanya dihitung server, dan catatan yang menjadi buktinya bisa dibuka.
  function tampilkanJawaban(j) {
    const pertanyaan = tulisanTitipan() ?? state.drafCatatan;
    ambil("yang-ditanya").textContent = pertanyaan;
    tampilkan("yang-ditanya", !!pertanyaan);
    const isi = [];
    if (j.rincian.length) {
      const dl = buat("dl", "bidang rincian-jawaban");
      j.rincian.forEach(([label, nilai]) => {
        const baris = buat("div");
        baris.append(buat("dt", "", /^\d{4}-\d{2}-\d{2}$/.test(label) ? tglPendek(label) : label), buat("dd", "tabular", nilai));
        dl.append(baris);
      });
      isi.push(dl);
    }
    if (j.bukti.length) {
      const bukti = kotakKenapa(j.bukti.map((b) => [tglPendek(b.hari), b.ringkas]), j.teks, L(`Dari ${j.jumlahBukti} catatan`, `From ${j.jumlahBukti} record${j.jumlahBukti > 1 ? "s" : ""}`));
      bukti.classList.add("bukti-jawaban");
      isi.push(bukti);
    }
    isi.push(buat("p", "samar", L(`Pertanyaannya dibaca ${j.pembaca}, angkanya dihitung dari catatanmu.`, `Question read by ${j.pembaca}, numbers counted from your records.`)));
    ambil("jawaban").replaceChildren(...isi);
    tampilkan("jawaban", true);
    const TUJUAN = { laporan: ["laporan.html", L("Buka laporan", "Open report")], utang: ["utang.html", L("Buka utang", "Open debts")], saran: ["saran.html", L("Lihat saran belanja", "See what to buy")] };
    const tujuan = TUJUAN[j.halaman];
    const aksi = [];
    if (tujuan && !(j.halaman === "saran" && PAKAI_TAWARAN) && !(j.halaman === "utang" && !PAKAI_UTANG)) {
      const a = buat("a", "tombol utama", tujuan[1]);
      a.href = denganPilihan(tujuan[0]);
      aksi.push(a);
    }
    balas(j.teks, USAHA, ...aksi);
    state.drafCatatan = null;
    titipTulisan(null);
    simpanState(state);
    history.replaceState(null, "", denganPilihan("index.html")); // memuat ulang tidak membaca catatan contoh
  }

  const simpanUang = async (n) => {
    state.uang = Math.floor(n);
    state.rencana = null;
    state.drafCatatan = null;
    titipTulisan(null);
    simpanState(state);
    await hubungan.antrean;
    location.replace(denganPilihan(PAKAI_TAWARAN ? "tawaran.html" : "saran.html"));
  };

  try {
    if (!(await sambung(state, 60000))) throw { pesan: PESAN_PUTUS, kode: "putus" };
    await hubungan.antrean;
    // Dibuka tanpa tulisan, misalnya lewat tombol kembali setelah menyimpan: tidak ada yang perlu dibaca.
    const tulisannya = (tulisanTitipan() ?? state.drafCatatan ?? "").trim();
    if (!tulisannya && !cari.get("ubah") && !cari.get("draf")) { location.replace(denganPilihan("index.html")); return; }
    if (cari.get("ubah")) hasil = await api("POST", `catatan/${encodeURIComponent(cari.get("ubah"))}/perbaiki`, {});
    else if (cari.get("draf")) hasil = await api("POST", `draf/${Number(cari.get("draf"))}/periksa`, {});
    else hasil = await api("POST", "baca", { teks: tulisannya, hariIni: hariLokal() }, { batas: 45000 });
    if (hasil.isi) terimaDariServer(state, hasil.isi, hasil.revisi);
  } catch (e) {
    const ulang = tombol(L("Coba lagi", "Try again"), "utama", () => location.reload());
    balas(e.pesan || L("Belum bisa dibaca. Coba lagi.", "Could not read this. Please try again."), "aduh", ...(e.kode === "sudah" || e.kode === "hilang" ? [] : [ulang]));
    return;
  }

  if (hasil.jawaban) { tampilkanJawaban(hasil.jawaban); return; }
  if (hasil.jawab) { balas(hasil.jawab, "bingung"); return; }
  if (hasil.uang) {
    if (PAKAI_TAWARAN) { balas(L("Saran belanja ada untuk pekerjaan yang punya daftar stok.", "Shopping suggestions are for jobs with a stock list."), USAHA); return; }
    await simpanUang(hasil.uang);
    return;
  }
  if (hasil.pilihan_uang) {
    balas(L("Uangmu yang mana?", "How much do you have?"), "bingung", ...hasil.pilihan_uang.map((n) => tombol(rupiah(n), "", () => simpanUang(n))));
    return;
  }

  // Alamatnya diganti supaya memuat ulang halaman tidak membuat draf baru.
  const alamat = new URLSearchParams(location.search);
  alamat.delete("ubah");
  alamat.set("draf", hasil.draf);
  history.replaceState(null, "", "periksa.html?" + alamat);

  const kirimIsian = () => ({ ...(hari && { hari }), ...(tanpaTotal && { tanpa_total: true }), baris: Object.entries(ubahan).map(([id, x]) => ({ id, ...x })) });

  // Siapa mengerjakan apa: AI membaca lewat alat yang diizinkan, kode menghitung, pengguna yang memutuskan.
  function caraKerja() {
    const alat = hasil.alat.join(", ");
    return kotakKenapa([
      [L("Membaca", "Reading"), alat ? L(`${hasil.pembaca}, memakai alat ${alat}`, `${hasil.pembaca}, using ${alat}`) : hasil.pembaca],
      ...(hasil.ditolak.length ? [[L("Ditolak", "Rejected"), L(`${hasil.ditolak.join(", ")}, karena tidak ada di tulisanmu`, `${hasil.ditolak.join(", ")}, not in your text`)]] : []),
      [L("Menghitung", "Counting"), L("Kode Python, bukan AI", "Python code, not AI")],
      [L("Menyimpan", "Saving"), L("Setelah kamu tekan Simpan", "After you press Save")],
    ], L("Cara kerja pembacaan ini", "How this was read"), L("Lihat cara kerjanya", "See how it works"));
  }

  async function hitungUlang() {
    const nomor = ++nomorHitung;
    try {
      const baru = await api("POST", `draf/${hasil.draf}/periksa`, kirimIsian());
      if (nomor !== nomorHitung || tersimpan) return;
      hasil = baru;
      gambar();
    } catch (e) {
      if (nomor === nomorHitung) beriPesan(pesan, e.pesan, "error");
    }
  }
  let jeda;
  function ubah(id, nilai, langsung = true) {
    ubahan[id] = { ...ubahan[id], ...nilai };
    clearTimeout(jeda);
    if (langsung) hitungUlang(); else jeda = setTimeout(hitungUlang, 450);
  }

  // ---------- Pertanyaan ----------
  // Kartunya tidak hilang setelah dijawab, supaya jawabannya masih bisa dilihat dan diganti.
  const kartu = new Map();

  function kotakTanya(b, kode, soal, alasan, isi) {
    const el = buat("div", "bidang tanya susun");
    const judul = buat("div", "nama", soal);
    judul.id = `soal-${b.id}-${kode}`;
    el.append(judul);
    if (alasan) el.append(buat("p", "kecil", alasan));
    isi.forEach((x) => {
      if (x.tagName === "INPUT") x.setAttribute("aria-labelledby", judul.id);
      else { x.setAttribute("role", "group"); x.setAttribute("aria-labelledby", judul.id); }
    });
    el.append(...isi);
    return el;
  }
  function kotakAngka(nilai, contoh, simpan) {
    const input = buat("input");
    jadikanKotakAngka(input).value = tulisAngka(nilai);
    input.placeholder = contoh || "";
    input.oninput = () => {
      const n = bacaAngka(input.value);
      const benar = n === null || (Number.isFinite(n) && n >= 0 && n <= 1e9);
      input.setAttribute("aria-invalid", String(!benar));
      if (benar) simpan(n);
    };
    return input;
  }
  function pilihanTombol(daftar) {
    const el = buat("div", "saringan");
    daftar.forEach(([tulisan, aksi]) => {
      const t = buat("button", "", tulisan);
      t.type = "button";
      t.setAttribute("aria-pressed", "false");
      t.onclick = () => { [...el.children].forEach((x) => x.setAttribute("aria-pressed", String(x === t))); aksi(); };
      el.append(t);
    });
    return el;
  }

  // Hal yang disebut di sebuah pertanyaan. Kalau berubah, kartunya dibuat ulang. Yang diubah kartu itu sendiri tidak ikut.
  function tentangSoal(b, kode) {
    if (["product", "name", "product_unsure"].includes(kode)) return "";
    if (kode === "type") return b.name;
    return JSON.stringify([b.name, b.type, b.satuan, b.basis, b.type === "repay" && kode !== "debtor" ? b.debtor : ""]);
  }

  const yangNgutang = () => daftarUtang(state.catatanTersimpan).filter((o) => o.sisa > 0).slice(0, 4);

  function buatPertanyaan(b, kode) {
    const nm = (b.name || L("barang ini", "this item")).toLowerCase();
    const satuan = satuanTampil(b.satuan);
    const isiAngka = (nilai) => ubah(b.id, nilai, false);
    if (kode === "left") return kotakTanya(b, kode, L(`${awalBesar(nm)} tinggal berapa ${b.eceran}?`, `How many ${b.eceran} of ${nm} are left?`),
      L("Jumlah yang belum pasti tidak ditebak. Isi jumlah aslinya dulu.", "Unclear amounts are never guessed. Enter the actual number."), [kotakAngka(b.left, L("Contoh: 12", "Example: 12"), (n) => isiAngka({ left: n }))]);
    if (kode === "approx") {
      const input = kotakAngka(b.qty, "", (n) => isiAngka({ qty: n, approx: n === null }));
      return kotakTanya(b, kode, L(`${awalBesar(nm)} pastinya berapa ${satuan}?`, `Exactly how many ${satuan} of ${nm}?`), L("Kamu menulisnya kira-kira.", "You wrote a rough number."),
        [input, pilihanTombol([[L(`Ya, pas ${angka(b.qty)}`, `Yes, exactly ${angka(b.qty)}`), () => { input.value = tulisAngka(b.qty); ubah(b.id, { qty: b.qty, approx: false }); }]])]);
    }
    if (kode === "qty" || kode === "qty_whole" || kode === "stock") {
      const soal = kode === "stock" ? L(`Stok ${nm} cuma ${angka(b.tersedia)} ${b.eceran}`, `Only ${angka(b.tersedia)} ${b.eceran} of ${nm} in stock`)
        : { purchase: L(`Beli ${nm} berapa ${satuan}?`, `How many ${satuan} of ${nm} did you buy?`), harvest: L(`${awalBesar(nm)} dapat berapa ${satuan}?`, `How many ${satuan} of ${nm} did you get?`), damaged: L(`${awalBesar(nm)} yang rusak berapa ${satuan}?`, `How many ${satuan} of ${nm} were damaged?`) }[b.type] || L(`${awalBesar(nm)} berapa ${satuan}?`, `How many ${satuan} of ${nm}?`);
      const alasan = kode === "stock" ? L(`Betulkan jumlahnya. Kalau stoknya yang salah, tulis dulu catatan "${nm} sisa ..." dengan jumlah aslinya.`, `Correct the number. If the stock is wrong, first write a record like "${nm} left ..." with the real amount.`)
        : kode === "qty_whole" ? L("Jumlahnya harus angka bulat.", "This must be a whole number.") : L("Jumlah yang belum pasti tidak ditebak.", "Unclear amounts are never guessed.");
      return kotakTanya(b, kode, soal, alasan, [kotakAngka(b.qty, L("Contoh: 10", "Example: 10"), (n) => isiAngka({ qty: n, approx: false }))]);
    }
    if (kode === "debtor") {
      const input = buat("input");
      input.type = "text"; input.maxLength = 40; input.placeholder = L("Contoh: Bu Ani", "Example: Ani");
      input.onchange = () => ubah(b.id, { debtor: input.value.trim() });
      const dikenal = yangNgutang();
      return kotakTanya(b, kode, b.type === "repay" ? L("Siapa yang bayar utang?", "Who paid their debt?") : L("Siapa yang ngutang?", "Who owes this?"), "",
        [input, ...(dikenal.length ? [pilihanTombol(dikenal.map((o) => [o.nama, () => { input.value = o.nama; ubah(b.id, { debtor: o.nama }); }]))] : [])]);
    }
    if (kode === "debt_over" || (kode === "price" && b.type === "repay")) {
      const input = kotakAngka(b.price, L("Contoh: 20000", "Example: 20000"), (n) => isiAngka({ price: n, price_mode: "total" }));
      const cepat = [];
      const tawarkan = (n, tulisan) => cepat.push([tulisan, () => { input.value = tulisAngka(n); ubah(b.id, { price: n, price_mode: "total" }); }]);
      if (b.amount_hint >= 1 && b.amount_hint < 1000) tawarkan(b.amount_hint * 1000, rupiah(b.amount_hint * 1000));
      if (b.utangnya > 0) tawarkan(b.utangnya, L(`Lunas ${rupiah(b.utangnya)}`, `In full, ${rupiah(b.utangnya)}`));
      if (kode === "debt_over" && !(b.utangnya > 0)) return kotakTanya(b, kode, L(`${b.debtor} belum tercatat ngutang`, `No debt recorded for ${b.debtor}`), L("Pilih orangnya, catat dulu utangnya, atau hapus baris ini.", "Choose the person, record the debt first, or remove this line."),
        [pilihanTombol([...yangNgutang().map((o) => [o.nama, () => ubah(b.id, { debtor: o.nama })]), [L("Hapus dari catatan ini", "Remove from this record"), () => ubah(b.id, { hapus: true })]])]);
      return kotakTanya(b, kode, L(`${b.debtor || L("Pelanggan", "Customer")} bayar berapa?`, `How much did ${b.debtor || "they"} pay?`),
        kode === "debt_over" ? L(`Utangnya tinggal ${rupiah(b.utangnya)}, jadi tidak bisa lebih dari itu.`, `Only ${rupiah(b.utangnya)} is owed, so it cannot be more than that.`) : "", [input, ...(cepat.length ? [pilihanTombol(cepat)] : [])]);
    }
    if (kode === "price") {
      const satuanJual = b.type === "sale" && !b.general;
      const soal = b.general ? (b.debtor === null ? L("Uang masuknya berapa?", "How much money came in?") : L("Utangnya berapa?", "How much is owed?"))
        : satuanJual ? L(`${awalBesar(nm)} dijual berapa per ${satuan}?`, `What is the price per ${satuan} of ${nm}?`)
        : b.type === "expense" ? L(`${awalBesar(nm)} totalnya berapa rupiah?`, `How much was ${nm} in total?`)
        : L(`Beli ${nm}${b.qty ? ` ${angka(b.qty)} ${satuan}` : ""}, totalnya berapa rupiah?`, `How much did ${b.qty ? `${angka(b.qty)} ${satuan} of ` : ""}${nm} cost in total?`);
      const input = kotakAngka(b.price, L("Contoh: 50000", "Example: 50000"), (n) => isiAngka({ price: n, price_mode: satuanJual ? "unit" : "total" }));
      const cepat = [];
      const tawarkan = (n, tulisan) => cepat.push([tulisan, () => { input.value = tulisAngka(n); ubah(b.id, { price: n, price_mode: satuanJual ? "unit" : "total" }); }]);
      if (b.amount_hint >= 10 && b.amount_hint < 1000) tawarkan(b.amount_hint * 1000, rupiah(b.amount_hint * 1000));
      if (b.basis === "left" && b.type === "sale") cepat.push([L("Bukan terjual, cuma terpakai", "Not sold, just used"), () => ubah(b.id, { type: "used" })]);
      if (b.unreadable && b.pas > 0) tawarkan(b.pas, L(`${rupiah(b.pas)}, supaya pas dengan total nota`, `${rupiah(b.pas)}, to match the receipt total`));
      return kotakTanya(b, kode, soal, b.unreadable ? L("Bagian ini tidak terbaca di nota.", "This part of the receipt could not be read.") : "", [input, ...(cepat.length ? [pilihanTombol(cepat)] : [])]);
    }
    if (kode === "unit_size") return kotakTanya(b, kode, L(`1 ${b.unit} ${nm} isinya berapa ${b.eceran}?`, `How many ${b.eceran} are in 1 ${satuanTampil(b.unit)} of ${nm}?`), "", [kotakAngka(b.unit_size, L("Contoh: 40", "Example: 40"), (n) => isiAngka({ unit_size: n }))]);
    if (kode === "type") return kotakTanya(b, kode, L(`${awalBesar(nm)}${b.qty ? " " + angka(b.qty) : ""} ini kenapa?`, `What happened with ${b.qty ? angka(b.qty) + " " : ""}${nm}?`), "",
      [pilihanTombol(JENIS_DIPAKAI.filter((j) => j !== "expense" || !b.product_id).map((j) => [JENIS[j], () => ubah(b.id, { type: j })]))]);
    if (kode === "product_unsure") return kotakTanya(b, kode, L(`"${b.mirip}" itu ${nm}?`, `Is "${b.mirip}" the same as ${nm}?`), "",
      [pilihanTombol([[L("Ya, sama", "Yes, the same"), () => ubah(b.id, { product_id: b.product_id })], [L("Barang lain", "Something else"), () => ubah(b.id, { product_id: null, is_new: true, name: b.mirip })]])]);
    if (kode === "product" || kode === "name") {
      const input = buat("input");
      input.type = "text"; input.maxLength = 40;
      input.placeholder = kode === "name" ? L("Contoh: listrik", "Example: electricity") : L("Contoh: gula", "Example: sugar");
      input.onchange = () => {
        const n = input.value.trim();
        const ada = [...(DATA.barang || []), ...DATA.kenal].find((x) => x.nama.toLowerCase() === n.toLowerCase());
        ubah(b.id, kode === "name" ? { name: n } : ada ? { product_id: ada.id } : { product_id: null, is_new: !!n, name: n });
      };
      return kotakTanya(b, kode, kode === "name" ? L("Bayar untuk apa?", "What was this payment for?") : L(`"${b.tertulis}" itu barang apa?`, `Which item is "${b.tertulis}"?`), "", [input]);
    }
    if (kode === "no_stock") return kotakTanya(b, kode, L(`Stok ${nm} belum pernah dicatat`, `${awalBesar(nm)} has no stock yet`), L("Tambahkan dulu lewat Tambah barang di halaman Catat.", "Add it first with Add an item on the Record page."), [pilihanTombol([[L("Hapus dari catatan ini", "Remove from this record"), () => ubah(b.id, { hapus: true })]])]);
    return null;
  }

  function buatPeringatan(b, w) {
    if (w.code !== "price_odd") return null;
    const tombolnya = [[L("Harganya sudah benar", "The price is right"), () => ubah(b.id, { price_ok: true })]];
    if (w.maybe_per_unit) tombolnya.push([L(`Itu harga per ${b.unit}, total ${rupiah(w.maybe_per_unit)}`, `That is per ${satuanTampil(b.unit)}, ${rupiah(w.maybe_per_unit)} in total`), () => ubah(b.id, { price: b.price, price_mode: "unit" })]);
    return kotakTanya(b, w.code, L(`Harga ${b.name.toLowerCase()} beda jauh dari biasanya`, `The price of ${b.name.toLowerCase()} is far from usual`),
      L(`Kali ini ${rupiah(w.unit_price)} per ${b.eceran}, biasanya ${rupiah(w.usual)}.`, `${rupiah(w.unit_price)} per ${b.eceran} this time, usually ${rupiah(w.usual)}.`), [pilihanTombol(tombolnya)]);
  }

  // ---------- Isi layar ----------
  function keterangan(b) {
    if (b.type === "repay") {
      if (!b.total) return b.debtor || "";
      return `${b.debtor || "?"}: ${rupiah(b.total)}` + (b.debtor && b.utangnya >= b.total ? L(`, sisa utangnya ${rupiah(b.utangnya - b.total)}`, `, ${rupiah(b.utangnya - b.total)} still owed`) : "");
    }
    if (b.general) return b.total ? rupiah(b.total) : "";
    if (b.type === "expense") return b.total ? `${JENIS.expense}: ${rupiah(b.total)}` : JENIS.expense;
    if (b.basis === "left") {
      if (b.left === null || b.jumlah === null) return L("Sisa stok", "Stock left");
      if (b.peringatan.some((w) => w.code === "left_more")) return L(`Stok jadi ${angka(b.left)}. Lebih banyak dari catatan, jadi tidak dihitung ${JENIS[b.type].toLowerCase()}.`, `Stock becomes ${angka(b.left)}. That is more than recorded, so nothing counts as ${JENIS[b.type].toLowerCase()}.`);
      return L(`Stok ${angka(b.stok)}, sisa ${angka(b.left)}. Jadi ${JENIS[b.type].toLowerCase()} ${angka(b.jumlah)}`, `${angka(b.stok)} in stock, ${angka(b.left)} left. So ${angka(b.jumlah)} ${JENIS[b.type].toLowerCase()}`) + (b.total ? ` = ${rupiah(b.total)}` : "");
    }
    const jenis = b.type ? JENIS[b.type] : L("Belum jelas", "Not clear yet");
    const satuan = satuanTampil(b.satuan);
    if (b.total && b.jumlah && b.hargaSatuan) return `${jenis}: ${angka(b.jumlah)} ${b.eceran} × ${rupiah(b.hargaSatuan)} = ${rupiah(b.total)}`;
    return `${jenis}, ${b.jumlah && b.jumlah !== b.qty ? `${satuan} = ${angka(b.jumlah)} ${b.eceran}` : satuan}`;
  }

  // Harga kemarin (F31). Harga lamanya dari catatan yang sudah disimpan, bukan perkiraan.
  function bandingHarga(b) {
    const beda = Math.round(b.hargaSatuan - b.hargaLalu.harga);
    const lama = L(`${tglPendek(b.hargaLalu.hari)} beli ${rupiah(b.hargaLalu.harga)} per ${b.eceran}`, `${tglPendek(b.hargaLalu.hari)}: ${rupiah(b.hargaLalu.harga)} per ${b.eceran}`);
    return lama + (beda > 0 ? L(`, sekarang naik ${rupiah(beda)}`, `, now up ${rupiah(beda)}`) : beda < 0 ? L(`, sekarang turun ${rupiah(-beda)}`, `, now down ${rupiah(-beda)}`) : L(", harganya masih sama", ", same price now"));
  }

  function bukaUbahBaris(b) {
    const jenis = buat("select");
    const boleh = b.basis === "left" ? JENIS_DIPAKAI.filter((j) => ["sale", "used", "damaged"].includes(j)) : JENIS_DIPAKAI;
    jenis.append(...[...new Set([...(b.type ? [b.type] : []), ...boleh])].map((j) => { const o = buat("option", "", JENIS[j]); o.value = j; o.selected = j === b.type; return o; }));
    const kotakJenis = buat("label", "isian-dialog", L("Kenapa", "What happened"));
    kotakJenis.append(jenis);
    const nama = isian(L("Nama", "Name"), b.name, { teks: true });
    nama.input.maxLength = 40;
    const jumlah = isian(b.basis === "left" ? L(`Sisa (${b.eceran})`, `Left (${b.eceran})`) : L(`Jumlah (${satuanTampil(b.satuan)})`, `Amount (${satuanTampil(b.satuan)})`), b.basis === "left" ? b.left : b.qty, { maks: 1000000, wajib: false });
    const harga = isian(L("Total uangnya (Rp). Kosongkan kalau mengikuti harga biasa", "Total money (Rp). Leave empty to use the usual price"), b.total || "", { maks: 1000000000, wajib: false });
    const pengutang = isian(b.type === "repay" ? L("Siapa yang bayar", "Who paid") : L("Yang ngutang. Kosongkan kalau sudah dibayar", "Who owes it. Leave empty if already paid"), b.debtor || "", { teks: true, wajib: b.type === "repay", contoh: L("Contoh: Bu Ani", "Example: Ani") });
    pengutang.input.maxLength = 40;
    const hapus = buat("button", "tautan-samar", L("Hapus dari catatan ini", "Remove from this record"));
    hapus.type = "button";
    hapus.onclick = () => { ambil("dialog-yakin").close(); ubah(b.id, { hapus: true }); };
    const tampilHarga = () => {
      harga.el.hidden = !["sale", "purchase", "expense", "repay"].includes(jenis.value) || b.basis === "left";
      jumlah.el.hidden = ["expense", "repay"].includes(jenis.value) || b.general;
      nama.el.hidden = b.type === "repay" || b.general;
      kotakJenis.hidden = b.type === "repay" || b.general;
      pengutang.el.hidden = !PAKAI_UTANG || !["sale", "repay"].includes(jenis.value);
    };
    jenis.onchange = tampilHarga;
    tampilHarga();
    bukaDialogYakin(L("Ubah", "Edit"), [nama.el, kotakJenis, jumlah.el, harga.el, pengutang.el, hapus], L("Selesai", "Done"), () => {
      if ([nama, jumlah, harga, pengutang].map((k) => k.baca()).some((h) => !h.benar)) return PESAN_ANGKA;
      const n = nama.input.value.trim();
      const baru = { type: jenis.value };
      const siapa = pengutang.input.value.trim();
      if (!pengutang.el.hidden && siapa !== (b.debtor || "")) baru.debtor = siapa || null;
      if (!nama.el.hidden && n !== b.name) {
        const ada = [...(DATA.barang || []), ...DATA.kenal].find((x) => x.nama.toLowerCase() === n.toLowerCase());
        Object.assign(baru, jenis.value === "expense" ? { name: n } : ada ? { product_id: ada.id } : { product_id: null, is_new: true, name: n });
      }
      if (jenis.value === "expense") baru.name = n;
      else if (b.type === "expense" && !("product_id" in baru)) {
        const ada = [...(DATA.barang || []), ...DATA.kenal].find((x) => x.nama.toLowerCase() === n.toLowerCase());
        Object.assign(baru, ada ? { product_id: ada.id } : { product_id: null, is_new: true, name: n });
      }
      const nilai = jumlah.baca().nilai;
      if (!jumlah.el.hidden && nilai !== (b.basis === "left" ? b.left : b.qty)) Object.assign(baru, b.basis === "left" ? { left: nilai } : { qty: nilai, approx: false });
      const uang = harga.baca().nilai;
      if (!harga.el.hidden && (uang || null) !== (b.total || null)) Object.assign(baru, { price: uang || null, price_mode: "total" });
      ubah(b.id, baru);
    });
  }

  function gambar() {
    ambil("judul-asli").textContent = hasil.asal === "foto" ? L("Dari nota", "From the receipt") : L("Yang kamu tulis", "What you wrote");
    ambil("teks-asli").textContent = hasil.teks;
    if (hasil.pembaca && !ambil("cara-kerja").firstChild) ambil("cara-kerja").append(caraKerja()); // sekali saja, supaya yang sudah dibuka tidak menutup sendiri
    ambil("pembaca").textContent = hasil.pembaca ? L(`Dibaca ${hasil.pembaca}`, `Read by ${hasil.pembaca}`) : "";
    ambil("pesan-baca").replaceChildren(...hasil.pesan.map((t) => buat("li", "pesan-inline", t)));
    if (document.activeElement !== ambil("hari")) ambil("hari").value = hasil.hari;

    // Pertanyaan, urut sesuai barisnya
    const masih = new Set(hasil.baris.map((b) => b.id));
    kartu.forEach((el, kunci) => { if (!masih.has(kunci.split(":")[0])) { el.remove(); kartu.delete(kunci); } });
    hasil.baris.forEach((b) => {
      const kode = b.kurang[0]; // satu hal dulu per barang, supaya tidak menumpuk
      kartu.forEach((el, kunci) => { // barang atau orangnya diganti lewat Ubah, jadi pertanyaan lamanya tidak berlaku
        const [id, soal] = kunci.split(":");
        if (id === b.id && el.dataset.tentang !== tentangSoal(b, soal)) { el.remove(); kartu.delete(kunci); }
      });
      const pasang = (kunci, el) => { if (!el) return; el.dataset.tentang = tentangSoal(b, kunci.split(":")[1]); kartu.set(kunci, el); const sesudah = [...kartu].filter(([k]) => hasil.baris.findIndex((x) => x.id === k.split(":")[0]) > hasil.baris.indexOf(b))[0]; if (sesudah) sesudah[1].before(el); else ambil("pertanyaan").append(el); };
      if (kode && !kartu.has(`${b.id}:${kode}`)) pasang(`${b.id}:${kode}`, buatPertanyaan(b, kode));
      b.peringatan.forEach((w) => { if (!kartu.has(`${b.id}:${w.code}`)) pasang(`${b.id}:${w.code}`, buatPeringatan(b, w)); });
      kartu.forEach((el, kunci) => { if (kunci.startsWith(b.id + ":")) el.classList.toggle("terjawab", !b.kurang.includes(kunci.split(":")[1]) && !b.peringatan.some((w) => kunci.endsWith(":" + w.code))); });
    });

    // Kapten ikut bertanya selama ada yang belum jelas, lalu berterima kasih. Tidak dihilangkan supaya kartunya tidak bergeser waktu mengetik.
    const belumJelas = [...kartu.values()].some((el) => !el.classList.contains("terjawab"));
    tampilkan("kapten-tanya", kartu.size > 0);
    ambil("maskot-tanya").src = `gambar/maskot/${belumJelas ? "bingung" : "senang"}.svg`;
    ambil("isi-kapten-tanya").textContent = belumJelas
      ? L("Kapten, ada yang belum jelas. Bantu jawab, ya.", "Captain, something is not clear yet. Please help me out.")
      : L("Makasih, Kapten! Sekarang sudah jelas.", "Thanks, Captain! It is clear now.");

    const fokus = document.activeElement && document.activeElement.dataset.fokus;
    ambil("dibaca").replaceChildren(...hasil.baris.map((b) => {
      const li = buat("li", "baris bungkus");
      const kiri = buat("div", "susun-rapat");
      const nama = b.name || L("Belum jelas", "Not clear yet");
      const aksi = buat("button", "tautan-samar", L("Ubah", "Edit"));
      aksi.type = "button";
      aksi.setAttribute("aria-label", L("Ubah ", "Edit ") + nama);
      aksi.onclick = () => bukaUbahBaris(b);
      kiri.append(buat("div", "nama", nama), buat("div", "kecil", keterangan(b)));
      if (b.type === "sale" && b.debtor) kiri.append(buat("span", "status kuning label-utang", L(`${b.debtor} ngutang`, `${b.debtor} owes this`)));
      if (b.hargaLalu && b.hargaSatuan) kiri.append(buat("div", "samar", bandingHarga(b)));
      kiri.append(aksi);
      li.append(kiri);
      if (b.type !== "expense" && b.type !== "repay" && !b.general && b.basis === "qty" && b.qty !== null) {
        const geser = (n) => () => ubah(b.id, { qty: Math.max(0, Math.round((b.qty + n) * 1000) / 1000), approx: false });
        const kurang = tombolBulat("−", L("Kurangi ", "Decrease ") + nama, geser(-1));
        const tambah = tombolBulat("+", L("Tambah ", "Increase ") + nama, geser(1));
        kurang.dataset.fokus = b.id + "-"; tambah.dataset.fokus = b.id + "+";
        const pengatur = buat("div", "pengatur");
        pengatur.append(kurang, buat("b", "", angka(b.qty)), tambah);
        li.append(pengatur);
      }
      return li;
    }));
    if (fokus) document.querySelector(`[data-fokus="${fokus}"]`)?.focus();

    const kotak = ambil("kotak-nota");
    kotak.hidden = !hasil.nota && !(hasil.ditulis && hasil.ditulis.diff);
    if (hasil.nota) {
      const { total, subtotal, diff } = hasil.nota;
      const garis = (k, v) => { const d = buat("div", "baris"); d.append(buat("span", "", k), buat("b", "tabular", v)); return d; };
      kotak.replaceChildren(garis(L("Total di nota", "Receipt total"), rupiah(total)), garis(L("Jumlah yang terbaca", "Items add up to"), rupiah(subtotal)));
      if (diff) {
        kotak.append(garis(L("Bedanya", "Difference"), rupiah(diff)));
        kotak.append(tombol(L("Abaikan total nota", "Ignore the receipt total"), "", () => { tanpaTotal = true; hitungUlang(); }));
      } else kotak.append(buat("p", "kecil", L("Sudah cocok.", "They match.")));
    } else if (!kotak.hidden) {
      kotak.replaceChildren(buat("p", "", L(`Kamu menulis total ${rupiah(hasil.ditulis.total)}, hitungannya ${rupiah(hasil.ditulis.counted)}. Cek lagi harganya kalau ada yang beda.`, `You wrote ${rupiah(hasil.ditulis.total)} in total, but it adds up to ${rupiah(hasil.ditulis.counted)}. Check the prices.`)));
    }

    // Catatan yang sama persis hanya diperingatkan. Pengguna yang tahu apakah memang terjadi dua kali.
    tampilkan("kembar", !!hasil.kembar);
    if (hasil.kembar) {
      ambil("judul-kembar").textContent = hasil.asal === "foto" ? L("Nota ini sepertinya sudah dicatat", "This receipt looks already recorded") : L("Ini sepertinya sudah dicatat", "This looks already recorded");
      ambil("isi-kembar").textContent = L(`Kamu menyimpan yang sama ${waktuCatatan(hasil.kembar.tanggal)}. Kalau memang dua kali, simpan saja.`, `You saved the same thing on ${waktuCatatan(hasil.kembar.tanggal)}. If it really happened twice, go ahead and save.`);
    }

    beriPesan(pesan, hasil.kembar ? "" : hasil.masalah || L("Sudah lengkap. Tekan Simpan kalau semuanya benar.", "All filled in. Press Save if everything is right."), hasil.masalah ? "" : "sukses");
  }

  const kotakHari = ambil("hari");
  kotakHari.max = hariLokal();
  kotakHari.min = mundur(60);
  kotakHari.onchange = () => {
    if (!kotakHari.value || !kotakHari.validity.valid) { kotakHari.value = hasil.hari; beriPesan(pesan, L("Pilih tanggal hari ini sampai 60 hari ke belakang.", "Choose today or up to 60 days back."), "error"); return; }
    hari = kotakHari.value;
    hitungUlang();
  };

  ambil("simpan").onclick = async () => {
    if (tersimpan) return;
    clearTimeout(jeda);
    nomorHitung++;
    const tombolSimpan = ambil("simpan");
    tombolSimpan.disabled = true;
    try {
      const j = await api("POST", `draf/${hasil.draf}/setujui`, kirimIsian());
      tersimpan = true;
      if (hasil.teks === tulisanTitipan()) titipTulisan(null); // memperbaiki catatan lama tidak menghapus tulisan baru
      terimaDariServer(state, j.isi, j.revisi);
      tampilkanSelamat(j);
    } catch (e) {
      if (e.kode === "sudah") { // simpanan sebelumnya ternyata sampai, hanya kabarnya yang tidak kembali
        if (hasil.teks === tulisanTitipan()) titipTulisan(null);
        try { sessionStorage.setItem(KUNCI_PESAN, L("Catatan ini sudah tersimpan.", "This record is already saved.")); } catch {}
        location.href = denganPilihan("index.html");
        return;
      }
      tombolSimpan.disabled = false;
      await hitungUlang();
      beriPesan(pesan, e.pesan, "error");
      ambil("pertanyaan").querySelector(".bidang:not(.terjawab) input, .bidang:not(.terjawab) button")?.focus();
    }
  };

  function tampilkanSelamat({ catatan, stok }) {
    document.querySelectorAll("#isi-periksa button, #isi-periksa input").forEach((el) => { el.disabled = true; });
    ambil("judul-selamat").textContent = L("Ay ay, Kapten! Sudah disimpan.", "Aye aye, Captain! Saved.");
    ambil("hasil-catatan").replaceChildren(...catatan.baris.map((b) => {
      const li = buat("li");
      const uang = b.jenis === "expense" || b.jenis === "repay" || b.asli.general;
      if (b.asli.basis === "left" && !b.jumlah) { // sisanya sama atau lebih banyak dari catatan, jadi tidak ada yang terpakai
        li.append(buat("b", "", `${angka(b.asli.left)} ${satuanTampil(b.satuan)}`), buat("span", "", L(`${b.nama}, sisa yang dihitung`, `${b.nama} counted`)));
        return li;
      }
      li.append(buat("b", "", uang ? rupiah(b.total) : `${angka(b.jumlah)} ${satuanTampil(b.satuan)}`), buat("span", "", b.jenis === "repay" ? L(`${b.pihak} bayar utang`, `${b.pihak} paid`) : (uang ? b.nama : `${b.nama} ${JENIS[b.jenis].toLowerCase()}`) + (b.pihak ? L(`, ${b.pihak} ngutang`, `, ${b.pihak} owes`) : "")));
      return li;
    }));
    tampilkan("stok-berubah", stok.length > 0);
    ambil("isi-stok-berubah").replaceChildren(...stok.map((s) => {
      const li = buat("li", "baris");
      li.append(buat("span", "kecil", s.name), buat("b", "tabular", L(`${angka(s.before)} jadi ${angka(s.after)}`, `${angka(s.before)} to ${angka(s.after)}`)));
      return li;
    }));
    ambil("lanjut").href = PAKAI_TAWARAN ? "tawaran.html" : "saran.html";
    ambil("lanjut").textContent = PAKAI_TAWARAN ? L("Bandingkan tawaran", "Compare offers") : L("Lihat saran belanja", "See what to buy");
    ambil("selamat").showModal();
    ambil("selamat").scrollTop = 0; // di layar kecil judulnya tetap terlihat dulu
  }

  tampilkan("tunggu", false);
  tampilkan("isi-periksa", true);
  gambar();
}

// ---------- Foto nota ----------
async function kecilkanFoto(file) {
  const gambar = await createImageBitmap(file, { imageOrientation: "from-image" });
  const skala = Math.min(1, SISI_FOTO / Math.max(gambar.width, gambar.height));
  const k = buat("canvas");
  k.width = Math.round(gambar.width * skala);
  k.height = Math.round(gambar.height * skala);
  const c = k.getContext("2d");
  c.fillStyle = "#FFFFFF";
  c.fillRect(0, 0, k.width, k.height);
  c.drawImage(gambar, 0, 0, k.width, k.height);
  return new Promise((ya, tidak) => k.toBlob((b) => (b ? ya(b) : tidak()), "image/jpeg", 0.88));
}

function pasangFoto(state) {
  const input = ambil("input-foto");
  const status = ambil("status-foto");
  const baca = ambil("baca-foto");
  let foto = null;
  let alamatFoto = null;
  const kapten = (versi) => { ambil("maskot-foto").src = `gambar/maskot/${versi}.svg`; };
  ambil("dialog-foto").addEventListener("close", () => { beriPesan(status, ""); kapten("foto"); }); // pesan gagal tidak menempel waktu dibuka lagi

  const bukaHasil = (hasil) => {
    if (hasil.isi) terimaDariServer(state, hasil.isi, hasil.revisi);
    if (hasil.jawab) { beriPesan(status, hasil.jawab); kapten("bingung"); return; }
    const alamat = new URLSearchParams(location.search);
    alamat.set("draf", hasil.draf);
    location.href = "periksa.html?" + alamat;
  };
  const jalankan = async (tombolnya, kirim) => {
    const semua = ambil("dialog-foto").querySelectorAll("button:not([data-tutup])");
    semua.forEach((t) => { t.disabled = true; });
    beriPesan(status, L("Sedang membaca nota...", "Reading the receipt..."));
    kapten("membaca");
    try {
      if (!(await sambung(state, 60000))) throw { pesan: PESAN_PUTUS };
      await hubungan.antrean;
      bukaHasil(await kirim());
    } catch (e) {
      beriPesan(status, e.pesan || L("Belum berhasil. Coba lagi.", "That did not work. Please try again."), "error");
      kapten("aduh");
    }
    semua.forEach((t) => { t.disabled = false; });
  };

  input.onchange = async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    foto = null;
    baca.hidden = true;
    try { foto = await kecilkanFoto(file); } catch {
      beriPesan(status, L("File itu tidak bisa dibuka sebagai foto. Coba JPG, PNG, atau WebP.", "That file could not be opened as a photo. Try JPG, PNG or WebP."), "error");
      kapten("aduh");
      input.value = "";
      return;
    }
    if (alamatFoto) URL.revokeObjectURL(alamatFoto);
    alamatFoto = URL.createObjectURL(foto);
    ambil("pratinjau-foto").src = alamatFoto;
    tampilkan("pratinjau-foto", true);
    beriPesan(status, "");
    kapten("foto");
    baca.hidden = false;
  };
  baca.onclick = () => jalankan(baca, () => {
    const isi = new FormData();
    isi.append("foto", foto, "nota.jpg");
    isi.append("hariIni", hariLokal());
    return api("POST", "nota", isi, { batas: 60000 });
  });
  tampilkan("contoh-nota", USAHA === "warung");
  document.querySelectorAll("[data-nota]").forEach((t) => {
    t.onclick = () => jalankan(t, () => api("POST", `nota-contoh/${t.dataset.nota}`, {}, { cari: { hariIni: hariLokal() } }));
  });
}

// ---------- 4. Laporan ----------
async function halamanLaporan(state) {
  const pesan = ambil("pesan-laporan");
  const tab = document.querySelectorAll("[data-laporan]");
  let mundurBulan = 0; // 0 berarti bulan ini, 1 bulan lalu, dan seterusnya
  const hariLaporan = () => { const d = new Date(); return mundurBulan ? new Date(d.getFullYear(), d.getMonth() - mundurBulan + 1, 0) : d; };
  const rentangTulisan = ([a, b]) => (a === b ? tglPendek(a) : `${tglPendek(a)} – ${tglPendek(b)}`);

  async function asli() {
    let l;
    try {
      await hubungan.antrean;
      l = await api("GET", "laporan", null, { cari: { hariIni: hariLokal(hariLaporan()), bulanLalu: mundurBulan > 0 } });
    } catch (e) { beriPesan(pesan, e.pesan, "error"); return false; }
    pesan.hidden = true;
    const bulan = hariLaporan().toLocaleDateString(LOKAL, { month: "long", year: "numeric" });
    tampilkan("pindah-bulan", true);
    ambil("bulan-laporan").textContent = bulan;
    ambil("bulan-depan").disabled = !mundurBulan;
    ambil("bulan-lalu").disabled = hariLokal(hariLaporan()).slice(0, 7) <= l.bulanPertama;
    tampilkan("belum-dibayar", l.utang > 0 && !mundurBulan);
    ambil("belum-dibayar").textContent = L(`Belum dibayar pelanggan ${rupiah(l.utang)}`, `Customers still owe ${rupiah(l.utang)}`);
    ambil("judul-laporan").textContent = L("Laporan ", "Report, ") + bulan;
    ambil("ket-laporan").textContent = l.tercatat ? L(`${l.tercatat} hari tercatat${l.tutup ? `, ${l.tutup} hari tutup` : ""}`, `${l.tercatat} day${l.tercatat > 1 ? "s" : ""} recorded${l.tutup ? `, ${l.tutup} closed` : ""}`) : L("Belum ada catatan di bulan ini", "No records in this month");
    const terbesar = Math.max(l.masuk, l.keluar, 1);
    ambil("selisih").textContent = rupiah(l.selisih);
    ambil("selisih").classList.toggle("minus", l.selisih < 0);
    ["masuk", "keluar"].forEach((k) => { ambil(k).textContent = rupiah(l[k]); ambil("batang-" + k).style.width = (l[k] / terbesar) * 100 + "%"; });
    tampilkan("saring-bukti", false);

    tampilkan("bagian-laku", l.laku.length > 0);
    ambil("paling-laku").replaceChildren(...l.laku.map((x) => {
      const li = buat("li", "baris");
      const kiri = buat("div", "susun-rapat");
      kiri.append(buat("div", "nama", x.nama), buat("div", "kecil", `${angka(x.jumlah)} ${satuanTampil(x.satuan)}`));
      li.append(kiri, buat("b", "tabular", rupiah(x.total)));
      return li;
    }));

    ambil("bukti").replaceChildren(...(l.bukti.length ? l.bukti.map((b) => {
      const li = buat("li", "baris");
      const kiri = buat("div", "susun-rapat");
      const uang = [b.masuk && `+${rupiah(b.masuk)}`, b.keluar && `−${rupiah(b.keluar)}`].filter(Boolean).join(", ");
      kiri.append(buat("div", "nama", b.ringkas), buat("div", "kecil tabular", [tglPendek(b.hari), uang].filter(Boolean).join(", ")), buat("div", "samar", `"${b.teks}"`));
      li.append(kiri, buat("span", "status " + (b.asal === "ketikan" ? "kuning" : ""), NAMA_ASAL[b.asal]));
      return li;
    }) : [pesanKosong("li", L("Belum ada catatan. Tulis satu dulu di halaman Catat.", "No records yet. Write one on the Record page."), "tidur")]));

    // Hari yang kosong ditanyakan satu rentang dulu. Angkanya tidak pernah diisi sendiri.
    const kosong = l.kosong[0];
    tampilkan("kotak-kosong", !!kosong);
    if (kosong) {
      ambil("judul-kosong").textContent = L(`${rentangTulisan(kosong)} masih kosong`, `${rentangTulisan(kosong)} is empty`);
      ambil("tanya").textContent = DATA.laporan.kosong.soal;
      ambil("tutup").textContent = DATA.laporan.kosong.libur;
      tampilkan("pilihan", true);
      tampilkan("ganti", false);
      const tandai = (jenis, detail) => async () => {
        for (let d = new Date(kosong[0] + "T00:00:00"); hariLokal(d) <= kosong[1]; d.setDate(d.getDate() + 1)) state.hariKosong[hariLokal(d)] = jenis;
        catatJejak(state, "jawab_kosong", `${rentangTulisan(kosong)}: ${detail}`, true);
        await hubungan.antrean;
        asli();
      };
      ambil("tutup").onclick = tandai("tutup", DATA.laporan.kosong.libur);
      ambil("lupa").onclick = tandai("lupa", L("Lupa mencatat", "Forgot to record"));
    }
    return true;
  }

  async function pilih(kode) {
    tab.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.laporan === kode)));
    pesan.hidden = true;
    if (kode === "contoh" || !(await asli())) {
      tab.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.laporan === "contoh")));
      tampilkan("pindah-bulan", false);
      tampilkan("belum-dibayar", false);
      laporanContoh(state);
    }
  }
  const pindah = (n) => () => { mundurBulan = Math.max(0, mundurBulan + n); asli(); };
  ambil("bulan-lalu").onclick = pindah(1);
  ambil("bulan-depan").onclick = pindah(-1);
  tab.forEach((t) => { t.onclick = () => pilih(t.dataset.laporan); });
  ambil("cetak").onclick = () => window.print();
  await pilih(state.catatanTersimpan.some((c) => c.baris) ? "asli" : "contoh");
}
