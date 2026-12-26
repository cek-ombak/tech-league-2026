// Semua angka di file ini buatan. Nanti diganti dengan data dari backend.
// Satu mesin dipakai semua pekerjaan. Yang berbeda hanya istilah, data, dan sarannya.
// Menambah pekerjaan baru: salin satu blok, ganti isinya, lalu buat gambar/<kode>.svg.
// Setiap tulisan ditulis dua bahasa: L("Indonesia", "English").

const DATA_USAHA = {
  // ---------- Warung: contoh utama untuk lomba ----------
  warung: {
    pilihan: { nama: L("Warung", "Shop"), ket: L("Stok, penjualan, dan belanja", "Stock, sales and purchases") },
    sapaan: [L("Hari ini ada apa di warung?", "What happened at the shop today?"), L("Apa yang laku hari ini?", "What sold today?"), L("Ada barang yang mulai habis?", "Is anything running low?")],
    contohCatatan: L("Kopi laku 5, telur pecah 2, mi tinggal dikit", "Sold 5 coffees, 2 eggs broke, few noodles left"),
    periksa: {
      baca: [
        { kode: "kopi", nama: L("Kopi sachet", "Coffee sachets"), jenis: L("Terjual", "Sold"), jumlah: 5 },
        { kode: "telur", nama: L("Telur", "Eggs"), jenis: L("Rusak", "Broken"), jumlah: 2 },
      ],
      tanya: { nama: L("Mi instan", "Instant noodles"), soal: L("Mi instan tinggal berapa bungkus?", "How many packs of noodles are left?"), alasan: L("AI tidak menebak arti \"tinggal dikit\". Isi jumlah aslinya dulu.", "AI does not guess what \"few\" means. Enter the actual number."), contoh: 12, satuan: L("bungkus", "packs"), hasil: L("sisa", "left") },
    },
    uang: 200000,
    kataPakai: L("laku", "sells"),
    judulStok: L("Stok hampir habis", "Running low"),
    barang: [
      { nama: L("Kopi sachet", "Coffee sachets"), satuan: L("sachet", "sachets"), stok: 8, lakuPerHari: 4, harga: 1500, saran: 20 },
      { nama: L("Mi instan", "Instant noodles"), satuan: L("bungkus", "packs"), stok: 12, lakuPerHari: 6, harga: 3000, saran: 30 },
      { nama: L("Telur", "Eggs"), satuan: L("butir", "pcs"), stok: 15, lakuPerHari: 5, harga: 2000, saran: 20 },
    ],
    laporan: {
      judul: L("Laporan November", "November report"),
      ket: L("27 dari 30 hari tercatat", "27 of 30 days recorded"),
      masuk: 4850000,
      keluar: 3920000,
      kosong: { judul: L("12–14 November masih kosong", "12–14 November is empty"), soal: L("Warung tutup atau lupa mencatat?", "Was the shop closed, or did you forget?"), libur: L("Tutup", "Closed"), hasilLibur: L("Dicatat sebagai warung tutup.", "Recorded as closed.") },
      bukti: [
        { nama: L("Belanja stok", "Stock purchase"), tanggal: L("28 November", "28 November"), jumlah: 240000, asal: "foto" },
        { nama: L("Penjualan", "Sales"), tanggal: L("28 November", "28 November"), jumlah: 175000, asal: "ketikan" },
      ],
    },
    kalender: {
      hariIni: "2026-12-26",
      labelRencana: L("Belanja", "Purchases"),
      tanda: { "2026-12-07": "rencana", "2026-12-09": "kosong", "2026-12-14": "rencana", "2026-12-21": "rencana", "2026-12-30": "jatuh-tempo" },
      usulan: { soal: L("Ingatkan belanja Senin, 07.00?", "Remind you to restock Monday, 07:00?"), alasan: L("Kopi dan mi diperkirakan habis 2 hari lagi.", "Coffee and noodles may run out in 2 days."), ikon: "belanja", judul: L("Belanja stok warung", "Restock the shop"), isi: L("Kopi, mi instan, telur", "Coffee, instant noodles, eggs"), tanggal: "2026-12-28", mulai: "07:00", selesai: "08:00" },
      tagihan: { nama: L("Bayar pemasok beras", "Pay the rice supplier"), tanggal: L("Rabu, 30 Des", "Wednesday, 30 Dec"), jumlah: 150000 },
    },
  },

  // ---------- Petani ----------
  petani: {
    pilihan: { nama: L("Petani", "Farmer"), ket: L("Biaya tanam, panen, dan tawaran", "Growing costs, harvests and offers") },
    sapaan: [L("Hari ini ada apa di kebun?", "What happened on the farm today?"), L("Ada biaya atau panen yang mau dicatat?", "Any costs or harvest to record?"), L("Sudah ada pembeli yang menawar?", "Has a buyer made an offer?")],
    contohCatatan: L("Pupuk 2 karung, upah 3 orang, tomat panen lumayan", "2 sacks of fertiliser, paid 3 workers, decent tomato harvest"),
    periksa: {
      baca: [
        { kode: "pupuk", nama: L("Pupuk", "Fertiliser"), jenis: L("Dibeli, karung", "Bought, sacks"), jumlah: 2 },
        { kode: "upah", nama: L("Upah kerja", "Wages"), jenis: L("Dibayar, orang", "Paid, workers"), jumlah: 3 },
      ],
      tanya: { nama: L("Tomat", "Tomatoes"), soal: L("Tomat panen berapa kg?", "How many kg of tomatoes did you harvest?"), alasan: L("AI tidak menebak arti \"lumayan\". Isi hasil timbangannya dulu.", "AI does not guess what \"decent\" means. Enter the weight."), contoh: 100, satuan: L("kg", "kg"), hasil: L("panen", "harvested") },
    },
    judulBiaya: L("Biaya musim ini", "Costs this season"),
    biaya: [
      { nama: L("Upah kerja", "Wages"), ket: L("Tanam, rawat, dan panen", "Planting, care and harvest"), jumlah: 1200000 },
      { nama: L("Pupuk", "Fertiliser"), ket: L("6 karung", "6 sacks"), jumlah: 900000 },
      { nama: L("Bibit", "Seedlings"), ket: L("Tomat", "Tomatoes"), jumlah: 350000 },
    ],
    tawaran: {
      hasil: L("tomat", "tomatoes"),
      berat: 100,
      daftar: [
        { nama: L("Pembeli A", "Buyer A"), harga: 12000, potongan: 10, ongkos: 50000 },
        { nama: L("Pembeli B", "Buyer B"), harga: 11000, potongan: 2, ongkos: 0 },
      ],
    },
    laporan: {
      judul: L("Laporan musim tanam", "Season report"),
      ket: L("September–Desember, 114 dari 117 hari tercatat", "September–December, 114 of 117 days recorded"),
      masuk: 3850000,
      keluar: 2450000,
      kosong: { judul: L("3–5 Desember masih kosong", "3–5 December is empty"), soal: L("Tidak ke kebun atau lupa mencatat?", "Away from the farm, or did you forget?"), libur: L("Tidak ke kebun", "Away"), hasilLibur: L("Dicatat sebagai hari tidak ke kebun.", "Recorded as days away from the farm.") },
      bukti: [
        { nama: L("Beli pupuk", "Buy fertiliser"), tanggal: L("10 Desember", "10 December"), jumlah: 300000, asal: "foto" },
        { nama: L("Jual tomat", "Tomato sale"), tanggal: L("18 Desember", "18 December"), jumlah: 1078000, asal: "ketikan" },
      ],
    },
    kalender: {
      hariIni: "2026-12-26",
      labelRencana: L("Kerja kebun", "Farm work"),
      tanda: { "2026-12-03": "kosong", "2026-12-04": "kosong", "2026-12-05": "kosong", "2026-12-10": "rencana", "2026-12-18": "rencana", "2026-12-31": "jatuh-tempo" },
      usulan: { soal: L("Ingatkan beli pupuk Senin, 07.00?", "Remind you to buy fertiliser Monday, 07:00?"), alasan: L("Dari catatanmu, pupuk tinggal 1 karung.", "Your records show 1 sack left."), ikon: "belanja", judul: L("Beli pupuk", "Buy fertiliser"), isi: L("Cek sisa pupuk dulu", "Check what is left first"), tanggal: "2026-12-28", mulai: "07:00", selesai: "08:00" },
      tagihan: { nama: L("Bayar upah panen", "Pay harvest wages"), tanggal: L("Kamis, 31 Des", "Thursday, 31 Dec"), jumlah: 300000 },
    },
  },

  // ---------- Nelayan ----------
  nelayan: {
    pilihan: { nama: L("Nelayan", "Fisher"), ket: L("Biaya melaut, tangkapan, dan tawaran", "Trip costs, catches and offers") },
    sapaan: [L("Hari ini ada apa di perahu?", "What happened on the boat today?"), L("Dapat apa hari ini?", "What did you catch today?"), L("Ada biaya melaut yang mau dicatat?", "Any trip costs to record?")],
    contohCatatan: L("Es 4 balok, umpan 2 bungkus, kembung dapat banyak", "4 blocks of ice, 2 packs of bait, lots of mackerel"),
    periksa: {
      baca: [
        { kode: "es", nama: L("Es", "Ice"), jenis: L("Dibeli, balok", "Bought, blocks"), jumlah: 4 },
        { kode: "umpan", nama: L("Umpan", "Bait"), jenis: L("Dibeli, bungkus", "Bought, packs"), jumlah: 2 },
      ],
      tanya: { nama: L("Ikan kembung", "Mackerel"), soal: L("Ikan kembung dapat berapa kg?", "How many kg of mackerel did you catch?"), alasan: L("AI tidak menebak arti \"banyak\". Isi hasil timbangannya dulu.", "AI does not guess what \"lots\" means. Enter the weight."), contoh: 40, satuan: L("kg", "kg"), hasil: L("dapat", "caught") },
    },
    judulBiaya: L("Biaya trip terakhir", "Costs of the last trip"),
    biaya: [
      { nama: L("BBM", "Fuel"), ket: L("Satu kali melaut", "One trip"), jumlah: 450000 },
      { nama: L("Es", "Ice"), ket: L("4 balok", "4 blocks"), jumlah: 120000 },
      { nama: L("Umpan", "Bait"), ket: L("2 bungkus", "2 packs"), jumlah: 80000 },
    ],
    tawaran: {
      hasil: L("ikan kembung", "mackerel"),
      berat: 40,
      daftar: [
        { nama: L("Pembeli A", "Buyer A"), harga: 32000, potongan: 8, ongkos: 60000 },
        { nama: L("Pembeli B", "Buyer B"), harga: 30000, potongan: 3, ongkos: 0 },
      ],
    },
    laporan: {
      judul: L("Laporan trip 20 Desember", "Trip report, 20 December"),
      ket: L("Satu kali melaut", "One trip"),
      masuk: 1520000,
      keluar: 650000,
      kosong: { judul: L("22 Desember masih kosong", "22 December is empty"), soal: L("Tidak melaut atau lupa mencatat?", "No trip that day, or did you forget?"), libur: L("Tidak melaut", "No trip"), hasilLibur: L("Dicatat sebagai hari tidak melaut.", "Recorded as a day without a trip.") },
      bukti: [
        { nama: L("Beli BBM", "Fuel purchase"), tanggal: L("20 Desember", "20 December"), jumlah: 450000, asal: "foto" },
        { nama: L("Jual ikan", "Fish sale"), tanggal: L("20 Desember", "20 December"), jumlah: 1520000, asal: "ketikan" },
      ],
    },
    kalender: {
      hariIni: "2026-12-26",
      labelRencana: L("Trip dan perawatan", "Trips and upkeep"),
      tanda: { "2026-12-06": "rencana", "2026-12-13": "rencana", "2026-12-20": "rencana", "2026-12-22": "kosong", "2026-12-30": "jatuh-tempo" },
      usulan: { soal: L("Ingatkan servis mesin Senin, 09.00?", "Remind you to service the engine Monday, 09:00?"), alasan: L("Servis terakhir tercatat 28 November.", "Last service recorded on 28 November."), ikon: "perawatan", judul: L("Servis mesin perahu", "Service the boat engine"), isi: L("Cek oli dan mesin", "Check oil and engine"), tanggal: "2026-12-28", mulai: "09:00", selesai: "10:00" },
      tagihan: { nama: L("Bayar utang es", "Pay the ice bill"), tanggal: L("Rabu, 30 Des", "Wednesday, 30 Dec"), jumlah: 120000 },
    },
  },

  // ---------- Makanan rumahan ----------
  makanan: {
    pilihan: { nama: L("Makanan rumahan", "Home kitchen"), ket: L("Bahan, pesanan, dan penjualan", "Ingredients, orders and sales") },
    sapaan: [L("Hari ini masak apa di dapur?", "What are you cooking today?"), L("Berapa porsi yang laku hari ini?", "How many portions sold today?"), L("Ada pesanan yang masuk?", "Any new orders?")],
    contohCatatan: L("Nasi kuning laku 25, beras kepakai 3 kg, ayam tinggal dikit", "Sold 25 yellow rice, used 3 kg of rice, little chicken left"),
    periksa: {
      baca: [
        { kode: "nasi", nama: L("Nasi kuning", "Yellow rice"), jenis: L("Terjual, porsi", "Sold, portions"), jumlah: 25 },
        { kode: "beras", nama: L("Beras", "Rice"), jenis: L("Terpakai, kg", "Used, kg"), jumlah: 3 },
      ],
      tanya: { nama: L("Ayam", "Chicken"), soal: L("Ayam tinggal berapa kg?", "How many kg of chicken are left?"), alasan: L("AI tidak menebak arti \"tinggal dikit\". Isi beratnya dulu.", "AI does not guess what \"little\" means. Enter the weight."), contoh: 4, satuan: L("kg", "kg"), hasil: L("sisa", "left") },
    },
    uang: 700000,
    kataPakai: L("terpakai", "uses"),
    judulStok: L("Bahan hampir habis", "Ingredients running low"),
    barang: [
      { nama: L("Beras", "Rice"), satuan: L("kg", "kg"), stok: 6, lakuPerHari: 3, harga: 15000, saran: 15 },
      { nama: L("Ayam", "Chicken"), satuan: L("kg", "kg"), stok: 4, lakuPerHari: 2, harga: 38000, saran: 10 },
      { nama: L("Minyak", "Oil"), satuan: L("liter", "litres"), stok: 3, lakuPerHari: 1, harga: 18000, saran: 4 },
    ],
    laporan: {
      judul: L("Laporan November", "November report"),
      ket: L("28 dari 30 hari tercatat", "28 of 30 days recorded"),
      masuk: 6200000,
      keluar: 4350000,
      kosong: { judul: L("8–9 November masih kosong", "8–9 November is empty"), soal: L("Tidak jualan atau lupa mencatat?", "Not selling, or did you forget?"), libur: L("Tidak jualan", "Not selling"), hasilLibur: L("Dicatat sebagai hari tidak jualan.", "Recorded as days without sales.") },
      bukti: [
        { nama: L("Belanja bahan", "Buy ingredients"), tanggal: L("27 November", "27 November"), jumlah: 520000, asal: "foto" },
        { nama: L("Penjualan", "Sales"), tanggal: L("27 November", "27 November"), jumlah: 375000, asal: "ketikan" },
      ],
    },
    kalender: {
      hariIni: "2026-12-26",
      labelRencana: L("Belanja", "Purchases"),
      tanda: { "2026-12-05": "rencana", "2026-12-11": "kosong", "2026-12-12": "rencana", "2026-12-19": "rencana", "2026-12-30": "jatuh-tempo" },
      usulan: { soal: L("Ingatkan belanja bahan Senin, 06.00?", "Remind you to buy ingredients Monday, 06:00?"), alasan: L("Beras dan ayam diperkirakan habis 2 hari lagi.", "Rice and chicken may run out in 2 days."), ikon: "belanja", judul: L("Belanja bahan", "Buy ingredients"), isi: L("Beras, ayam, minyak", "Rice, chicken, oil"), tanggal: "2026-12-28", mulai: "06:00", selesai: "07:00" },
      tagihan: { nama: L("Bayar pemasok ayam", "Pay the chicken supplier"), tanggal: L("Rabu, 30 Des", "Wednesday, 30 Dec"), jumlah: 250000 },
    },
  },

  // ---------- Klinik dan dokter hewan ----------
  klinik: {
    pilihan: { nama: L("Klinik dan dokter hewan", "Clinic and vet"), ket: L("Alat habis pakai, biaya, dan jadwal", "Supplies, costs and schedule") },
    peringatan: L("Jangan tulis nama atau penyakit pasien. Aplikasi ini hanya untuk alat, biaya, dan jadwal, bukan untuk diagnosis.", "Do not write patient names or conditions. This app is for supplies, costs and schedules, not diagnosis."),
    sapaan: [L("Ada yang perlu dicatat di klinik?", "Anything to record at the clinic?"), L("Alat apa yang mulai habis?", "Which supplies are running low?"), L("Ada jadwal yang perlu diingat?", "Any schedule to remember?")],
    contohCatatan: L("Masker kepakai 10, sarung tangan rusak 2, kasa tinggal dikit", "Used 10 masks, 2 gloves damaged, little gauze left"),
    periksa: {
      baca: [
        { kode: "masker", nama: L("Masker", "Masks"), jenis: L("Terpakai", "Used"), jumlah: 10 },
        { kode: "sarung", nama: L("Sarung tangan", "Gloves"), jenis: L("Rusak", "Broken"), jumlah: 2 },
      ],
      tanya: { nama: L("Kasa", "Gauze"), soal: L("Kasa tinggal berapa bungkus?", "How many packs of gauze are left?"), alasan: L("AI tidak menebak arti \"tinggal dikit\". Isi jumlah aslinya dulu.", "AI does not guess what \"few\" means. Enter the actual number."), contoh: 8, satuan: L("bungkus", "packs"), hasil: L("sisa", "left") },
    },
    uang: 500000,
    kataPakai: L("terpakai", "uses"),
    judulStok: L("Alat hampir habis", "Supplies running low"),
    barang: [
      { nama: L("Masker", "Masks"), satuan: L("lembar", "pcs"), stok: 20, lakuPerHari: 10, harga: 1000, saran: 50 },
      { nama: L("Kasa", "Gauze"), satuan: L("bungkus", "packs"), stok: 8, lakuPerHari: 4, harga: 8000, saran: 20 },
      { nama: L("Sarung tangan", "Gloves"), satuan: L("pasang", "pairs"), stok: 30, lakuPerHari: 10, harga: 2500, saran: 40 },
    ],
    laporan: {
      judul: L("Laporan November", "November report"),
      ket: L("26 dari 30 hari tercatat", "26 of 30 days recorded"),
      masuk: 18500000,
      keluar: 11200000,
      kosong: { judul: L("7–10 November masih kosong", "7–10 November is empty"), soal: L("Klinik tutup atau lupa mencatat?", "Was the clinic closed, or did you forget?"), libur: L("Tutup", "Closed"), hasilLibur: L("Dicatat sebagai klinik tutup.", "Recorded as closed.") },
      bukti: [
        { nama: L("Belanja alat", "Buy supplies"), tanggal: L("26 November", "26 November"), jumlah: 430000, asal: "foto" },
        { nama: L("Pemasukan layanan", "Service income"), tanggal: L("26 November", "26 November"), jumlah: 850000, asal: "ketikan" },
      ],
    },
    kalender: {
      hariIni: "2026-12-26",
      labelRencana: L("Belanja", "Purchases"),
      tanda: { "2026-12-05": "rencana", "2026-12-15": "kosong", "2026-12-19": "rencana", "2026-12-30": "jatuh-tempo" },
      usulan: { soal: L("Ingatkan belanja alat Senin, 08.00?", "Remind you to buy supplies Monday, 08:00?"), alasan: L("Masker dan kasa diperkirakan habis 2 hari lagi.", "Masks and gauze may run out in 2 days."), ikon: "belanja", judul: L("Belanja alat", "Buy supplies"), isi: L("Masker, sarung tangan, kasa", "Masks, gloves, gauze"), tanggal: "2026-12-28", mulai: "08:00", selesai: "09:00" },
      tagihan: { nama: L("Bayar servis alat", "Pay for equipment service"), tanggal: L("Rabu, 30 Des", "Wednesday, 30 Dec"), jumlah: 350000 },
    },
  },

  // ---------- Administrasi kantor ----------
  kantor: {
    pilihan: { nama: L("Administrasi kantor", "Office admin"), ket: L("Perlengkapan, tagihan, dan jadwal", "Supplies, bills and schedule") },
    sapaan: [L("Ada urusan kantor yang perlu dicatat?", "Any office tasks to record?"), L("Perlengkapan apa yang mulai habis?", "Which supplies are running low?"), L("Ada tagihan yang masuk?", "Any new bills?")],
    contohCatatan: L("Kertas kepakai 2 rim, map rusak 3, tinta tinggal dikit", "Used 2 reams of paper, 3 folders damaged, little ink left"),
    periksa: {
      baca: [
        { kode: "kertas", nama: L("Kertas", "Paper"), jenis: L("Terpakai, rim", "Used, reams"), jumlah: 2 },
        { kode: "map", nama: L("Map", "Folders"), jenis: L("Rusak", "Broken"), jumlah: 3 },
      ],
      tanya: { nama: L("Tinta", "Ink"), soal: L("Tinta tinggal berapa botol?", "How many bottles of ink are left?"), alasan: L("AI tidak menebak arti \"tinggal dikit\". Isi jumlah aslinya dulu.", "AI does not guess what \"few\" means. Enter the actual number."), contoh: 2, satuan: L("botol", "bottles"), hasil: L("sisa", "left") },
    },
    uang: 900000,
    kataPakai: L("terpakai", "uses"),
    judulStok: L("Perlengkapan hampir habis", "Supplies running low"),
    barang: [
      { nama: L("Kertas", "Paper"), satuan: L("rim", "reams"), stok: 4, lakuPerHari: 2, harga: 55000, saran: 10 },
      { nama: L("Tinta", "Ink"), satuan: L("botol", "bottles"), stok: 2, lakuPerHari: 1, harga: 45000, saran: 5 },
      { nama: L("Map", "Folders"), satuan: L("buah", "pcs"), stok: 15, lakuPerHari: 5, harga: 2000, saran: 20 },
    ],
    laporan: {
      judul: L("Laporan November", "November report"),
      ket: L("19 dari 21 hari kerja tercatat", "19 of 21 working days recorded"),
      masuk: 3000000,
      keluar: 2140000,
      kosong: { judul: L("12–13 November masih kosong", "12–13 November is empty"), soal: L("Kantor libur atau lupa mencatat?", "Was it a day off, or did you forget?"), libur: L("Libur", "Day off"), hasilLibur: L("Dicatat sebagai hari libur.", "Recorded as days off.") },
      bukti: [
        { nama: L("Belanja kantor", "Office purchase"), tanggal: L("25 November", "25 November"), jumlah: 610000, asal: "foto" },
        { nama: L("Dana kas kantor", "Petty cash received"), tanggal: L("2 November", "2 November"), jumlah: 3000000, asal: "ketikan" },
      ],
    },
    kalender: {
      hariIni: "2026-12-26",
      labelRencana: L("Belanja", "Purchases"),
      tanda: { "2026-12-07": "rencana", "2026-12-16": "kosong", "2026-12-21": "rencana", "2026-12-30": "jatuh-tempo" },
      usulan: { soal: L("Ingatkan pesan kertas Senin, 09.00?", "Remind you to order paper Monday, 09:00?"), alasan: L("Kertas dan tinta diperkirakan habis 2 hari lagi.", "Paper and ink may run out in 2 days."), ikon: "belanja", judul: L("Pesan perlengkapan kantor", "Order office supplies"), isi: L("Kertas, map, tinta", "Paper, folders, ink"), tanggal: "2026-12-28", mulai: "09:00", selesai: "10:00" },
      tagihan: { nama: L("Bayar internet kantor", "Pay the office internet bill"), tanggal: L("Rabu, 30 Des", "Wednesday, 30 Dec"), jumlah: 450000 },
    },
  },

  // ---------- Pekerjaan lain ----------
  umum: {
    pilihan: { nama: L("Pekerjaan lain", "Something else"), ket: L("Tulis sendiri pekerjaanmu", "Tell us your own job") },
    sapaan: [L("Ada yang perlu dicatat hari ini?", "Anything to record today?"), L("Apa yang selesai hari ini?", "What did you finish today?"), L("Ada pengeluaran hari ini?", "Any spending today?")],
    contohCatatan: L("Pesanan selesai 4, kemasan rusak 1, nota tinggal dikit", "Finished 4 orders, 1 package damaged, few receipts left"),
    periksa: {
      baca: [
        { kode: "pesanan", nama: L("Pesanan", "Orders"), jenis: L("Selesai", "Finished"), jumlah: 4 },
        { kode: "kemasan", nama: L("Kemasan", "Packages"), jenis: L("Rusak", "Broken"), jumlah: 1 },
      ],
      tanya: { nama: L("Buku nota", "Receipt books"), soal: L("Buku nota tinggal berapa?", "How many receipt books are left?"), alasan: L("AI tidak menebak arti \"tinggal dikit\". Isi jumlah aslinya dulu.", "AI does not guess what \"few\" means. Enter the actual number."), contoh: 2, satuan: L("buah", "pcs"), hasil: L("sisa", "left") },
    },
    uang: 200000,
    kataPakai: L("terpakai", "uses"),
    judulStok: L("Kebutuhan hampir habis", "Running low"),
    barang: [
      { nama: L("Kemasan", "Packages"), satuan: L("buah", "pcs"), stok: 10, lakuPerHari: 5, harga: 2000, saran: 25 },
      { nama: L("Buku nota", "Receipt books"), satuan: L("buah", "pcs"), stok: 2, lakuPerHari: 1, harga: 8000, saran: 5 },
      { nama: L("Pulsa", "Phone credit"), satuan: L("paket", "plans"), stok: 3, lakuPerHari: 1, harga: 15000, saran: 4 },
    ],
    laporan: {
      judul: L("Laporan November", "November report"),
      ket: L("28 dari 30 hari tercatat", "28 of 30 days recorded"),
      masuk: 5200000,
      keluar: 2900000,
      kosong: { judul: L("8–9 November masih kosong", "8–9 November is empty"), soal: L("Tidak bekerja atau lupa mencatat?", "Were you off, or did you forget?"), libur: L("Libur", "Day off"), hasilLibur: L("Dicatat sebagai hari tidak bekerja.", "Recorded as days off.") },
      bukti: [
        { nama: L("Belanja kebutuhan", "Buy supplies"), tanggal: L("27 November", "27 November"), jumlah: 150000, asal: "foto" },
        { nama: L("Pemasukan", "Income"), tanggal: L("27 November", "27 November"), jumlah: 400000, asal: "ketikan" },
      ],
    },
    kalender: {
      hariIni: "2026-12-26",
      labelRencana: L("Belanja", "Purchases"),
      tanda: { "2026-12-05": "rencana", "2026-12-11": "kosong", "2026-12-19": "rencana", "2026-12-30": "jatuh-tempo" },
      usulan: { soal: L("Ingatkan belanja kebutuhan Senin, 08.00?", "Remind you to buy supplies Monday, 08:00?"), alasan: L("Kemasan dan buku nota diperkirakan habis 2 hari lagi.", "Packages and receipt books may run out in 2 days."), ikon: "belanja", judul: L("Belanja kebutuhan", "Buy supplies"), isi: L("Kemasan, buku nota, pulsa", "Packages, receipt books, phone credit"), tanggal: "2026-12-28", mulai: "08:00", selesai: "09:00" },
      tagihan: { nama: L("Bayar sewa tempat", "Pay the rent"), tanggal: L("Rabu, 30 Des", "Wednesday, 30 Dec"), jumlah: 500000 },
    },
  },
};
