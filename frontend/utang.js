// Utang pelanggan (F22). Sisa utang dijumlahkan dari catatan yang sudah disetujui, sama seperti di backend/utang.py.

const PAKAI_UTANG = !["klinik", "kantor"].includes(USAHA); // klinik tidak boleh mencatat nama pasien
const HARI_INGATKAN_UTANG = 7;
const SAPAAN_ORANG = new Set("bu ibu pak bapak mas mbak mba mbok kak kakak bang abang om tante dek adek bude pakde teh aa uni uda koh ci cik mr mrs ms".split(" "));

function kunciOrang(nama) {
  const kata = String(nama || "").toLowerCase().split(/\s+/).filter(Boolean);
  const inti = kata.filter((k) => !SAPAAN_ORANG.has(k));
  return (inti.length ? inti : kata).join(" ");
}

// [{ nama, sisa, sejak, rincian }], yang paling besar lebih dulu.
function daftarUtang(catatan) {
  const orang = new Map();
  [...catatan].sort((a, b) => String(a.hari).localeCompare(b.hari) || String(a.tanggal).localeCompare(b.tanggal)).forEach((c) => (c.baris || []).forEach((b) => {
    if (!b.pihak) return;
    const kunci = kunciOrang(b.pihak);
    if (!orang.has(kunci)) orang.set(kunci, { nama: b.pihak, sisa: 0, sejak: null, rincian: [] });
    const o = orang.get(kunci);
    const bayar = b.jenis === "repay";
    if (o.sisa <= 0) { o.sejak = c.hari; o.rincian = []; } // utang lama sudah lunas, mulai hitungan baru
    o.sisa += bayar ? -b.total : b.total;
    o.rincian.push({ hari: c.hari, bayar, total: b.total, tulisan: bayar ? L("Bayar", "Paid") : b.asli && b.asli.general ? L("Utang uang", "Money owed") : `${b.nama} ${angka(b.jumlah)} ${satuanTampil(b.satuan)}` });
  }));
  return [...orang.values()].sort((a, b) => b.sisa - a.sisa);
}

// Nama orang yang utangnya menjadi minus kalau sebuah catatan dibatalkan.
const daftarUtangMinus = (catatan) => {
  const jumlah = new Map();
  catatan.forEach((c) => (c.baris || []).forEach((b) => {
    if (b.pihak) jumlah.set(kunciOrang(b.pihak), { nama: b.pihak, sisa: ((jumlah.get(kunciOrang(b.pihak)) || {}).sisa || 0) + (b.jenis === "repay" ? -b.total : b.total) });
  }));
  return ([...jumlah.values()].find((o) => o.sisa < 0) || {}).nama || null;
};

function pesanTagihan(o) {
  const barang = o.rincian.filter((r) => !r.bayar).map((r) => `${r.tulisan} (${tglPendek(r.hari)})`).join(", ");
  const dibayar = o.rincian.filter((r) => r.bayar).reduce((t, r) => t + r.total, 0);
  return L(`Halo ${o.nama}, ini catatan yang belum dibayar: ${barang}.${dibayar ? ` Sudah dibayar ${rupiah(dibayar)}.` : ""} Sisanya ${rupiah(o.sisa)}. Boleh dibayar kalau sudah sempat, ya. Terima kasih.`,
    `Hello ${o.nama}, here is what is still unpaid: ${barang}.${dibayar ? ` ${rupiah(dibayar)} has been paid.` : ""} The balance is ${rupiah(o.sisa)}. Please pay when you can. Thank you.`);
}

function halamanUtang(state) {
  const semua = daftarUtang(state.catatanTersimpan);
  const berutang = semua.filter((o) => o.sisa > 0);
  const lunas = semua.length - berutang.length;
  ambil("total-utang").textContent = rupiah(berutang.reduce((t, o) => t + o.sisa, 0));
  ambil("jumlah-orang").textContent = berutang.length ? L(`${berutang.length} orang belum bayar`, `${berutang.length} ${berutang.length > 1 ? "people have" : "person has"} not paid`) : L("Tidak ada yang berutang", "Nobody owes you");
  ambil("sudah-lunas").textContent = lunas ? L(`${lunas} orang sudah lunas.`, `${lunas} fully paid.`) : "";

  if (!berutang.length) ambil("daftar-utang").replaceChildren(pesanKosong("p", L("Belum ada utang. Kalau ada yang ambil dulu bayar nanti, tekan Catat utang.", "No debts yet. If someone takes now and pays later, press Record a debt.")));
  else ambil("daftar-utang").replaceChildren(...berutang.map((o) => {
    const el = buat("section", "bidang susun");
    const kepala = buat("div", "baris bungkus");
    kepala.append(buat("h2", "nama besar", o.nama), buat("span", "angka", rupiah(o.sisa)));
    const lama = umurHari(o.sejak);
    el.append(kepala, buat("p", "kecil", lama > 0 ? L(`Sejak ${tglPendek(o.sejak)}, ${lama} hari`, `Since ${tglPendek(o.sejak)}, ${lama} day${lama > 1 ? "s" : ""}`) : L("Hari ini", "Today")));
    el.append(kotakKenapa([...o.rincian.map((r) => [`${tglPendek(r.hari)} · ${r.tulisan}`, `${r.bayar ? "−" : ""}${rupiah(r.total)}`]), [L("Sisa", "Balance"), rupiah(o.sisa)]], o.nama, L("Lihat rincian", "See details")));
    const aksi = buat("div", "tombol-baris");
    aksi.append(tombol(L("Buat pesan", "Write message"), "", () => bukaPesan(o)), tombol(L("Dibayar", "Paid"), "utama", () => bukaBayar(o)));
    el.append(aksi);
    return el;
  }));

  const kePeriksa = (cari = "") => { location.href = denganPilihan("periksa.html" + cari); };

  function bukaBayar(o) {
    const jumlah = isian(L("Dibayar berapa (Rp)", "Amount paid (Rp)"), o.sisa);
    const pesan = pesanDialog();
    const lanjut = tombol(L("Lanjut", "Continue"), "utama", async () => {
      const h = jumlah.baca();
      const gagal = (teks) => { pesan.textContent = teks; pesan.hidden = false; lanjut.disabled = false; };
      if (!h.benar || h.nilai < 1) return gagal(PESAN_ANGKA);
      if (h.nilai > o.sisa) return gagal(L(`Utangnya tinggal ${rupiah(o.sisa)}.`, `Only ${rupiah(o.sisa)} is owed.`));
      lanjut.disabled = true;
      try {
        if (!(await sambung(state, 60000))) return gagal(PESAN_PUTUS);
        await hubungan.antrean;
        const d = await api("POST", "utang/bayar", { orang: o.nama, jumlah: h.nilai, hariIni: hariLokal() });
        terimaDariServer(state, d.isi, d.revisi);
        kePeriksa(`?draf=${d.draf}`);
      } catch (e) { gagal(e.pesan || PESAN_PUTUS); }
    });
    const baris = buat("div", "tombol-baris");
    baris.append(lanjut);
    bukaLembar(L(`${o.nama} bayar utang`, `${o.nama} pays`), buat("p", "kecil", L("Boleh sebagian. Hasilnya kamu periksa dulu sebelum disimpan.", "It can be part of it. You check the result before it is saved.")), jumlah.el, pesan, baris);
  }

  function bukaPesan(o) {
    const label = buat("label", "isian-dialog", L("Draf pesan", "Draft message"));
    const area = buat("textarea");
    area.rows = 7;
    area.value = pesanTagihan(o);
    label.append(area);
    const status = buat("p", "kecil", L("Belum dikirim. Periksa dulu, lalu kirim sendiri.", "Not sent. Check it, then send it yourself."));
    status.setAttribute("role", "status");
    const baris = buat("div", "tombol-baris");
    baris.append(tombol(L("Salin pesan", "Copy message"), "utama", async () => {
      try { await navigator.clipboard.writeText(area.value); status.textContent = L("Tersalin. Tempel di chat kalau sudah benar.", "Copied. Paste it in the chat if it looks right."); }
      catch { area.select(); status.textContent = L("Tulisannya sudah ditandai. Salin manual, ya.", "The text is selected. Please copy it manually."); }
    }));
    bukaLembar(L(`Pesan untuk ${o.nama}`, `Message for ${o.nama}`), label, status, baris);
  }

  ambil("catat-utang").onclick = () => {
    const siapa = isian(L("Siapa", "Who"), "", { teks: true, contoh: L("Contoh: Bu Ani", "Example: Ani") });
    const apa = isian(L("Ambil apa, atau berapa uangnya", "What they took, or how much money"), "", { teks: true, contoh: L("Contoh: kopi 2, mi 1", "Example: 2 coffees") });
    siapa.input.maxLength = 40;
    const pesan = pesanDialog();
    const baris = buat("div", "tombol-baris");
    baris.append(tombol(L("Lanjut", "Continue"), "utama", async () => {
      if ([siapa, apa].map((k) => k.baca()).some((h) => !h.benar)) { pesan.textContent = L("Isi dua-duanya dulu, ya.", "Please fill in both."); pesan.hidden = false; return; }
      state.drafCatatan = `${siapa.input.value.trim()} ${L("ngutang", "owes")} ${apa.input.value.trim()}`;
      titipTulisan(state.drafCatatan);
      simpanState(state);
      if (!(await serverTerjangkau())) { pesan.textContent = PESAN_PUTUS; pesan.hidden = false; return; }
      await hubungan.antrean;
      kePeriksa();
    }));
    bukaLembar(L("Catat utang", "Record a debt"), siapa.el, apa.el, pesan, baris);
  };
}
