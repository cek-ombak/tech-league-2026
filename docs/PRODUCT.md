# Product: Sauh

> **Draf fitur versi 3**, 26 Desember 2026. Menggabungkan ide stok, laporan modal, dan tawar harga, ditambah arah baru "cek dulu sebelum deal".
> Arah baru ini masih menunggu persetujuan Mario dan Maxi. Setiap ide fitur baru dicatat di file ini.
> Nama aplikasi: [ISI]

## Inti ide

**Masalah utama:** usaha kecil tidak punya catatan yang bisa diandalkan.

**Solusi:** sekali mencatat, AI memakainya untuk membantu keputusan hari ini dan menyiapkan laporan usaha untuk nanti.

```text
Foto nota atau ketik biasa
        |
AI membaca, pengguna memeriksa
        |
Stok dan uang tercatat
        |
AI memberi saran -> pengguna setuju, ubah, atau tolak
        |
Laporan usaha yang setiap angkanya punya bukti
```

**Kalimat singkat:** AI yang merapikan, kode yang menghitung, pemilik usaha yang memutuskan.

## Pembeda: cek dulu sebelum deal

Aplikasi catatan usaha biasanya hanya mencatat yang sudah terjadi. Sauh juga membantu **sebelum dan sesudah kesepakatan**, supaya pengguna tidak dirugikan.

```text
Pilih tempat (F30) -> bandingkan tawaran (F12) -> simpan janji (F28)
        |
Barang ditimbang atau diterima -> cek janji ditepati (F28)
        |
Hasilnya diingat untuk kesepakatan berikutnya (F29)
```

**Kalimat jualan:** Tinggal cerita, Sauh yang nyatet.

## Siapa penggunanya

**Pengguna utama untuk lomba: pemilik warung kecil.** Penilaian lomba meminta satu pelanggan utama, jadi semua fitur wajib berfokus ke warung.

Jenis usaha lain memakai mesin yang sama, tetapi istilah dan sarannya berbeda.

| Jenis usaha | Yang dicatat | Keputusan yang dibantu AI | Laporan |
| --- | --- | --- | --- |
| **Warung** | Belanja, penjualan, stok | Belanja apa dan berapa banyak | Per bulan |
| **Petani** | Bibit, pupuk, upah, hasil panen | Tawaran pembeli mana yang paling untung | Per musim tanam |
| **Nelayan** | BBM, es, umpan, hasil tangkapan | Tawaran pembeli mana yang paling untung | Per trip |
| **Makanan rumahan** | Bahan, pesanan, penjualan | Bahan apa yang perlu dibeli | Per bulan |

Keempat jenis usaha sudah bisa dipilih di prototipe tampilan. Untuk AI yang sungguhan, warung dikerjakan sampai tuntas lebih dulu, lalu petani, nelayan, dan makanan rumahan memakai mesin yang sama.

### Satu agen untuk semua pekerjaan

Pilihan di aplikasi: warung, petani, nelayan, makanan rumahan, klinik dan dokter hewan, administrasi kantor, serta pekerjaan lain yang ditulis sendiri. Semuanya memakai langkah yang sama: **catat, rapikan, periksa, setujui, simpan**.

1. Saat pertama dibuka, pengguna memilih pekerjaannya. Agen tidak menebak.
2. Pilihan itu menentukan istilah, data, dan alat yang boleh dipakai agen.
3. Petani dan nelayan memakai `bandingkan_tawaran`. Pekerjaan lain memakai `hitung_belanja`.
4. Aturan persetujuan sama untuk semua: tidak ada yang tersimpan sebelum pengguna setuju.
5. Catatan tiap pekerjaan disimpan terpisah.
6. Untuk "pekerjaan lain", agen bertanya dulu: apa yang biasa dicatat, apa satuannya, dan keputusan apa yang ingin dibantu.
7. Agen menjawab dalam bahasa yang dipilih pengguna, Indonesia atau Inggris.

**Batas untuk klinik dan dokter:** hanya alat habis pakai, biaya, dan jadwal. Tidak menyimpan nama atau penyakit pasien, tidak memberi diagnosis, dan tidak menyarankan obat atau dosis.

**Kalimat target untuk proposal:** pelaku usaha kecil yang mencatat sendiri, dengan warung sebagai contoh utama. Pekerjaan lain ditulis sebagai bukti bahwa mesinnya bisa dipakai lebih luas, karena penilaian meminta satu pelanggan utama.

## Daftar fitur

Status: `Draf`, `Belum`, `Prototipe tampilan`, `Dikerjakan`, `Dites`, `Selesai`. `Prototipe tampilan` berarti halamannya bisa dicoba dan perubahannya tersimpan, tetapi hitungannya masih di browser. `Draf` berarti idenya sudah ditulis, tetapi belum disetujui tim.

### P0: wajib untuk lomba

| Kode | Fitur | Status | Penanggung jawab |
| --- | --- | --- | --- |
| F1 | Catat dengan bahasa biasa | Dites | Gio dan backend |
| F2 | Catat dari foto nota | Dikerjakan, menunggu kunci AI | [ISI] |
| F3 | Periksa sebelum disimpan | Dites | Gio dan backend |
| F4 | Stok berubah otomatis | Dites | Gio dan backend |
| F5 | Saran belanja sesuai uang | Dites | Gio dan backend |
| F6 | Setuju, Ubah, Tolak | Dites | Gio dan backend |
| F7 | Laporan bulanan dengan bukti | Dites | Gio dan backend |
| F8 | Penanda catatan bolong | Dites | Gio dan backend |
| F9 | Riwayat langkah AI | Dites | Gio dan backend |
| F10 | Data contoh dan reset | Dites | Gio dan backend |
| F25 | Sapaan dan nama panggilan | Prototipe tampilan | Gio |

### P1: kalau semua P0 selesai

| Kode | Fitur | Status | Penanggung jawab |
| --- | --- | --- | --- |
| F11 | Pilihan jenis usaha | Prototipe tampilan | Gio |
| F12 | Bandingkan tawaran pembeli | Prototipe tampilan | Gio |
| F13 | Laporan per panen atau per trip | Prototipe tampilan | Gio |
| F14 | Unduh laporan PDF | Dites, lewat tombol cetak | Gio |
| F15 | Batalkan atau perbaiki catatan | Dites | Gio dan backend |
| F16 | Saran cadangan tanpa AI | Dites | Gio dan backend |
| F23 | Kalender dan pengingat | Prototipe tampilan | Gio |
| F26 | Login opsional | Belum | [ISI] |
| F27 | Bahasa Indonesia dan Inggris | Prototipe tampilan | Gio |
| **F28** | **Janji vs Kenyataan** (pembeda) | Prototipe tampilan | Gio |
| **F29** | **Ingatan pembeli dan pemasok** (pembeda) | Prototipe tampilan | Gio |
| **F30** | **Peta Langganan** (pembeda) | Prototipe tampilan | Gio |
| F31 | Harga kemarin | Dites | Gio dan backend |
| F32 | Bukti deal | Draf | [ISI] |
| F33 | Latihan nawar | Draf | [ISI] |
| F35 | Yang perlu diurus hari ini | Prototipe tampilan | Gio |
| F36 | Tombol "Kenapa?" di setiap saran | Prototipe tampilan | Gio |
| F17 | Catat dengan suara | Prototipe tampilan | Gio |
| F37 | Mode gelap | Prototipe tampilan | Gio |
| F38 | Tambah barang sendiri | Prototipe tampilan | Gio |
| F22 | Catatan utang pelanggan | Dites | Gio dan backend |
| F40 | Kalender per bulan dan jadwal sendiri | Dites | Gio |
| F41 | Tanya catatanmu | Dites, menunggu kunci AI | Gio dan backend |
| F42 | Persetujuan sebelum mulai | Dites | Gio |
| F43 | Lihat cara kerjanya | Dites | Gio |

F28, F29, dan F30 dikerjakan lebih dulu di antara fitur P1, karena inilah yang membedakan aplikasi ini.

### P2: rencana setelah lomba

| Kode | Fitur |
| --- | --- |
| F18 | Kulakan bareng beberapa warung |
| F19 | Catat lewat WhatsApp |
| F20 | Baca mutasi rekening |
| F21 | Tetap bisa mencatat tanpa internet |
| F24 | Sambungan otomatis ke Google Calendar |
| F34 | Rute sekali jalan ke beberapa tempat |
| F39 | Halaman pengelola untuk tim |

**F39. Halaman pengelola untuk tim**

Halaman terpisah untuk tim, bukan untuk pemilik usaha. Statusnya masih rancangan.

- Melihat jumlah pengguna, jenis pekerjaannya, dan kondisi aplikasi.
- Melihat kalimat atau nota yang salah dibaca, lalu menandainya beres.
- Catatan, stok, dan uang pengguna tidak bisa dibuka. Yang terlihat hanya kalimat yang dilaporkan pengguna sendiri.
- Perlu dibuat dulu: login khusus tim dan tombol "Laporkan" di aplikasi.

## Detail fitur P0

### F1. Catat dengan bahasa biasa

Pengguna mengetik: "kopi laku 5, telur pecah 2, mi tinggal dikit".

Selesai kalau:
- AI mengubahnya menjadi: kopi terjual 5, telur rusak 2.
- Untuk "mi tinggal dikit", AI bertanya "Mi tinggal berapa?" dan tidak menebak.
- Barang yang tidak dikenal ditanyakan, bukan langsung dibuat.
- "2 hari lalu", "Sabtu kemarin", dan "tgl 27" menjadi tanggal catatannya. "Minggu lalu" tidak ditebak, pengguna diminta memilih tanggalnya.

### F2. Catat dari foto nota

Selesai kalau:
- AI membaca nama barang, jumlah, harga, tanggal, dan total.
- Kode memeriksa apakah jumlah harga cocok dengan total di nota.
- Bagian yang buram ditandai "tidak terbaca".
- Foto tersimpan sebagai bukti.
- Kalau gagal, pengguna bisa mengetik manual.

### F3. Periksa sebelum disimpan

Selesai kalau:
- Hasil bacaan AI tampil di sebelah foto atau ketikan aslinya.
- Setiap angka bisa diperbaiki.
- Tidak ada yang tersimpan sebelum pengguna menekan Simpan.
- Nota yang kemungkinan sama diberi peringatan.

### F4. Stok berubah otomatis

Selesai kalau:
- Belanja menambah stok, penjualan dan barang rusak menguranginya.
- Stok tidak bisa menjadi minus.
- Setiap perubahan bisa dilihat asal catatannya.

Cara kerja di prototipe:
- Stok dihitung ulang dari stok awal ditambah semua perubahan, jadi catatan bisa dibatalkan atau diperbaiki (F15) tanpa merusak angka lain.
- Pembatalan ditolak kalau membuat stok minus di catatan yang lebih baru.
- Rencana belanja yang disetujui belum menambah stok. Stok baru bertambah setelah pengguna menekan "Barangnya sudah datang" dan memastikan jumlahnya.
- Rata-rata laku per hari masih angka contoh, belum dihitung dari catatan.

### F5. Saran belanja sesuai uang

Pengguna mengetik: "uangku 200 ribu, minggu depan ada hajatan".

Selesai kalau:
- Agen memakai alat untuk membaca stok, penjualan, dan harga terakhir.
- Kode menghitung kebutuhan dan memastikan total tidak melebihi uang.
- Barang yang tidak kebagian tetap disebutkan.
- Setiap saran punya alasan yang mudah dipahami.

```text
rata-rata harian = total terjual / jumlah hari yang tercatat (maksimal 14)
sisa hari        = stok / rata-rata harian
jumlah beli      = (rata-rata harian x 7) - stok, dibulatkan ke atas
```

- Kalau rata-rata harian 0, jangan dibagi dan tidak ada saran beli.
- Hari yang catatannya kosong tidak boleh dianggap "tidak laku".
- Kalau ada acara khusus, AI bertanya perkiraan tambahannya. AI tidak mengarang angka.

### F6. Setuju, Ubah, Tolak

Selesai kalau:
- Saran belum menjadi rencana belanja sebelum disetujui.
- Backend menolak penyimpanan tanpa persetujuan.
- Dua kali menekan Setuju tetap menghasilkan satu rencana.
- Rencana belanja tidak menambah stok. Stok bertambah setelah barang datang dan notanya dicatat.

### F7. Laporan bulanan dengan bukti

Selesai kalau:
- Menampilkan total uang masuk, uang keluar, dan selisihnya.
- Setiap angka bisa dibuka sampai ke catatan atau fotonya.
- Angka dari ketikan dibedakan dari angka yang punya foto nota.
- Tertulis bahwa selisih uang bukan laba bersih.
- Tidak ada kalimat yang menjanjikan pinjaman disetujui.

### F8. Penanda catatan bolong

Selesai kalau:
- Tanggal tanpa catatan terlihat di laporan.
- AI bertanya: "Tanggal 12-14 kosong. Tutup atau lupa mencatat?"
- Jawaban pengguna disimpan. AI tidak mengisi angkanya sendiri.

### F9. Riwayat langkah AI

Selesai kalau:
- Alat yang dipakai, hasil ringkas, dan keputusan pengguna tampil berurutan.
- Riwayat tersimpan di database dan tetap ada setelah aplikasi ditutup.
- Catatan pengguna, langkah AI, dan keputusan pengguna bisa dibedakan.
- Tidak menampilkan API key atau isi teknis.

Prototipe saat ini menyimpan riwayat di browser, maksimal 300 langkah per jenis usaha. Riwayatnya hilang kalau data browser dihapus dan tidak muncul di HP lain.

### F10. Data contoh dan reset

Selesai kalau:
- Ada satu warung buatan dengan catatan satu bulan dan beberapa hari bolong.
- Ada tiga contoh foto nota buatan tim.
- Tertulis jelas "Data contoh".
- Kotak catatan awalnya kosong. Kalimat contoh baru terisi kalau tombol "Pakai contoh" ditekan, jadi contoh tidak bisa ikut tersimpan tanpa sengaja.
- Setiap juri mendapat data terpisah.

## Detail fitur P1 untuk petani dan nelayan

### F12. Bandingkan tawaran pembeli

Tawaran tertinggi belum tentu paling menguntungkan.

```text
uang bersih = (harga per kg x berat x (1 - potongan)) - ongkos
```

Contoh untuk 100 kg:

| Tawaran | Harga per kg | Potongan | Ongkos | Uang bersih |
| --- | --- | --- | --- | --- |
| A | Rp12.000 | 10% | Rp50.000 | Rp1.030.000 |
| B | Rp11.000 | 2% | Rp0 | **Rp1.078.000** |

AI menjelaskan perbedaannya dan menyiapkan draf balasan. Pengguna yang memilih, memeriksa, dan mengirim sendiri.

### F13. Laporan per panen atau per trip

- Petani melihat biaya dan pemasukan satu musim tanam.
- Nelayan melihat biaya dan pemasukan satu kali melaut.

**Batas keselamatan:** aplikasi tidak pernah menyatakan laut aman atau menyuruh nelayan berangkat. Untuk cuaca, arahkan ke informasi resmi BMKG.

## Detail fitur pembeda

### F28. Janji vs Kenyataan

Pembeli berjanji potongan 2%, tetapi saat ditimbang menjadi 10%. Aplikasi menyimpan janji awal, lalu membandingkannya dengan yang benar-benar terjadi.

```text
selisih = uang bersih sesuai janji - uang yang diterima
```

Contoh untuk 100 kg dengan harga Rp11.000 per kg:

| | Potongan | Uang |
| --- | --- | --- |
| Janji | 2% | Rp1.078.000 |
| Kenyataan | 10% | Rp990.000 |
| **Selisih** | | **Kurang Rp88.000** |

Warung memakainya untuk pemasok, misalnya pesan 40 bungkus tetapi yang datang 36.

Selesai kalau:
- Janji tersimpan setelah pengguna menekan Setuju, lengkap dengan tanggalnya.
- Selisih dihitung oleh kode, bukan model AI.
- Kalau ada selisih, AI menyiapkan pesan yang sopan. Pengguna yang memeriksa dan mengirim sendiri.
- Kalau janjinya ditepati, itu juga dicatat.

### F29. Ingatan pembeli dan pemasok

Contoh: "3 kali terakhir, potongannya selalu lebih besar dari janji."

Selesai kalau:
- Peringatan selalu menyebut jumlah kejadian dan tanggalnya, bukan hanya "tidak bisa dipercaya".
- Kalau catatannya kurang dari 3, tertulis "datanya masih sedikit".
- Catatan hanya terlihat oleh pemiliknya dan tidak menjadi penilaian umum.
- Pengguna bisa memperbaiki atau menghapus catatan.
- Keputusan tetap di tangan pengguna.

**Sifat AI (usulan, masih bisa diganti):** tegas. Prototipe memakai pilihan ini. Kalau pembeli sering ingkar, AI menyarankan kesepakatan tertulis.

### F30. Peta Langganan

Daftar tempat yang biasa didatangi: toko grosir, pasar, pemasok, atau pengepul. Setiap tempat menyimpan lokasi, harga terakhir, dan catatan janjinya.

```text
total belanja = (harga x jumlah) + ongkos ke sana
```

Contoh membeli 40 mi:

| Tempat | Harga | Ongkos | Total |
| --- | --- | --- | --- |
| Grosir A | Rp2.800 | Rp15.000 | Rp127.000 |
| Toko B | Rp3.000 | Rp3.000 | **Rp123.000** |

Selesai kalau:
- Pengguna bisa menambah tempat sendiri dan mengurutkannya dari total termurah.
- Setiap harga menampilkan tanggal dan asalnya.
- Lokasi hanya dipakai setelah diizinkan, dan tidak dilacak terus-menerus.
- Ada tombol "Buka di Maps". Peta di dalam aplikasi menyusul.

### F35. Yang perlu diurus hari ini

Begitu aplikasi dibuka, urusan yang paling mendesak langsung muncul satu per satu: stok hampir habis atau tawaran terbaik, janji yang belum dicek, tagihan dekat, lalu hari yang kosong.

Selesai kalau:
- Ditampilkan satu urusan dulu dalam satu baris, di atas kotak catatan. Setelah ditekan, muncul alasannya, tombol "Nanti" untuk menundanya sampai besok, dan tombol ke halamannya.
- Kotak catatan dan tombol Lanjut tetap kelihatan tanpa menggulir di HP 390 x 844 dan laptop 1280 x 800.
- Setiap urusan punya alasan yang bisa dibuka lewat "Kenapa?".
- Aplikasi tidak menjalankan apa pun sendiri. Tombolnya hanya membuka halaman yang sesuai.

Saat ini urutannya masih aturan tetap di kode. Nanti AI yang memilih alat mana yang dicek.

### F36. Tombol "Kenapa?"

Menampilkan hitungan di balik saran belanja dan tawaran, misalnya sisa 8, laku 4 per hari, butuh 28 untuk 7 hari, jadi beli 20. Angkanya selalu dari kode.

### F17. Catat dengan suara

Memakai pengubah suara bawaan browser, jadi suara bisa diproses layanan milik pembuat browser. Perlu izin mikrofon, dan tidak semua browser mendukung. Hasilnya tetap teks yang diperiksa pengguna sebelum disimpan.

### F37. Mode gelap

Awalnya ikut pengaturan HP atau laptop. Tombol bulan atau matahari di kanan atas setiap halaman langsung mengganti modenya. Kalau mau kembali ikut perangkat, pilihannya ada di bagian bawah halaman Profil. Pilihan disimpan di browser itu saja. Semua warna diatur di bagian atas `style.css`, jadi warna baru jangan ditulis langsung di tempat lain.

### F38. Tambah barang sendiri

Selesai kalau:
- Pengguna mengisi nama, satuan, sisa, perkiraan laku per hari, dan harga beli.
- Nama yang sama ditolak, sisa harus angka bulat, dan harga tidak boleh kosong.
- Kalau laku per hari dikosongkan, aplikasi tidak menebak jumlah beli.
- Barang yang ditambah sendiri bisa diubah atau dihapus. Barang contoh belum bisa.
- Catatan harian belum bisa menyebut barang baru sampai AI tersambung.

### F22. Utang pelanggan

Tidak ada di klinik dan kantor, karena nama pasien tidak boleh dicatat.

- "Bu Ani ngutang kopi 2" mengurangi stok, tetapi belum dihitung uang masuk.
- "Bu Ani bayar 5rb" dihitung uang masuk dan mengurangi utangnya. Yang dibayar tidak bisa lebih dari utangnya.
- Nama yang belum disebut ditanyakan, tidak ditebak. "Bu Ani" dan "Ani" dianggap orang yang sama, tetapi "Bu Joko" dan "Pak Joko" dua orang. Kalau hanya ditulis "Joko" padahal dua-duanya ada, Sauh bertanya.
- "belum dibayar", "nanti dibayar", dan "dibayar besok" juga dibaca sebagai utang.
- Sisa utang selalu dijumlahkan ulang dari catatan yang sudah disetujui.
- Pesan tagihan hanya draf. Pengguna yang mengirim sendiri.
- Utang milik pengguna sendiri belum bisa dicatat. Yang bisa hanya pembayarannya, misalnya "bayar utang ke grosir 100rb".

### F40. Kalender per bulan dan jadwal sendiri

- Bisa pindah ke bulan sebelum dan sesudahnya, lalu kembali ke hari ini.
- Pengguna bisa menambah catatan atau tagihan di tanggal mana saja, mengubahnya, dan menghapusnya.
- Tanggal yang dipilih juga menampilkan catatan yang sudah disimpan di hari itu.
- Jadwal hari ini dan tagihan yang sudah dekat muncul di "Yang perlu kamu urus hari ini".
- Laporan juga bisa dibuka per bulan, sampai bulan catatan pertama.

### F41. Tanya catatanmu

Pelengkap, bukan fitur utama. Agen utamanya tetap menyusun catatan dan belanja, karena lomba meminta agen yang bertindak.

- Ditulis di kotak Catat yang sama, misalnya "minggu ini yang paling laku apa" atau "siapa yang masih ngutang".
- AI hanya memilih soal dan rentang waktunya lewat alat `cari_catatan`. Kode yang menghitung jawabannya (`backend/tanya.py`).
- Jawaban menampilkan catatan yang menjadi buktinya. Kalau tidak ada catatannya, dijawab belum ada.
- Pertanyaan umum tetap dijawab tanpa AI, memakai aturan bahasa.

### F42. Persetujuan sebelum mulai

Muncul sekali sebelum pengguna mulai, dan juga untuk pengguna lama yang belum pernah ditanya. Kodenya di `frontend/persetujuan.js`.

- Isinya empat hal: privasi dijaga (catatan terpisah, tidak dijual, foto tidak disimpan), tulisan dan foto dibaca Gemini, pengguna yang memutuskan, dan catatan bisa dihapus. Rinciannya ada di "Baca selengkapnya".
- Tombolnya baru bisa ditekan setelah kotak dicentang. Kalau ditutup, aplikasi kembali ke halaman pertama dan tidak ada yang dikirim ke server.
- Bisa dibaca lagi lewat "Privasi dan aturan pakai" di halaman Profil.
- Batas usia 18 tahun mengikuti [syarat Gemini API](https://ai.google.dev/gemini-api/terms).
- Persetujuan disimpan di browser. Kalau isinya berubah, naikkan `VERSI_SETUJU` supaya semua orang ditanya lagi.
- Kalau cara menyimpan data atau versi Gemini berubah, isinya harus ikut dibetulkan.

### F43. Lihat cara kerjanya

Ada di halaman Periksa, di bawah daftar yang terbaca. Tertutup dulu supaya tidak mengganggu pengguna biasa.

- Menampilkan siapa yang membaca dan alat apa yang dipakainya, misalnya "Gemini, memakai alat susun_catatan".
- Angka dari AI yang ditolak ikut ditulis, beserta alasannya.
- Menjelaskan bahwa hitungan dikerjakan kode, dan catatan baru disimpan setelah tombol Simpan ditekan.
- Nama alatnya juga masuk Riwayat. Kalau AI tidak dipakai, tidak ada alat yang ditulis.

### F31 sampai F34

- **F31 Harga kemarin (sudah jadi):** di halaman Periksa, harga beli dibandingkan dengan catatan sebelumnya, misalnya "26 Des beli Rp2.000 per butir, sekarang naik Rp100". Kalau belum pernah dibeli, tidak ada yang ditampilkan.
- **F32 Bukti deal:** kesepakatan menjadi satu gambar yang bisa dikirim ke WhatsApp oleh pengguna.
- **F33 Latihan nawar:** AI berperan sebagai pembeli yang menawar rendah. Kode menghitung harga terendah supaya tidak rugi.
- **F34 Rute sekali jalan:** urutan tempat yang sebaiknya didatangi lebih dulu. Setelah lomba.

### Sumber data

| Data | Sumber | Catatan |
| --- | --- | --- |
| Harga tiap toko atau pembeli | Catatan dan nota pengguna | Awalnya kosong, makin lengkap kalau sering dipakai |
| Harga pembanding bahan pokok | [PIHPS Bank Indonesia](https://www.bi.go.id/hargapangan) | Rata-rata daerah, bukan harga per toko |
| Harga produsen dan konsumen | Panel Harga Badan Pangan Nasional | Cocok juga untuk petani |
| Harga ikan | Data pelabuhan perikanan KKP | Halaman yang mudah diambil datanya belum ditemukan |
| Lokasi | Ditandai pengguna, bisa dibantu OpenStreetMap | Wajib mencantumkan OpenStreetMap. Warung kecil mungkin belum ada |

- API resmi untuk harga pangan belum ditemukan. Untuk lomba, salin beberapa harga secara manual dan tulis sumber serta tanggalnya.
- Untuk demo: 5 tempat dan sekitar 10 catatan buatan, dengan label "Data contoh".

**Alat tambahan kalau F28-F30 dikerjakan:** `simpan_kesepakatan` butuh persetujuan. `cek_janji`, `lihat_riwayat_pihak`, dan `cari_langganan` tidak, karena hanya membaca dan menghitung.

## Detail fitur F26: login opsional

Login hanya untuk membuka catatan yang sama dari HP lain.

Selesai kalau:
- Aplikasi tetap bisa dicoba penuh tanpa login, karena juri harus bisa langsung masuk.
- Memakai layanan login yang sudah jadi. Tim tidak membuat penyimpanan password sendiri.
- Pengguna hanya bisa melihat datanya sendiri, dan ini diperiksa di backend.
- Catatan yang dibuat sebelum login bisa dipindahkan ke akunnya.

## Detail fitur F23: kalender dan pengingat

Satu tempat untuk melihat jadwal belanja, jatuh tempo ke pemasok, dan hari yang belum dicatat.

Contoh: AI berkata "Kopi habis 2 hari lagi. Mau diingatkan belanja Senin jam 07.00?" Pengingat baru dibuat setelah pengguna menekan Setuju.

Selesai kalau:
- Jadwal belanja, jatuh tempo, dan hari kosong punya tanda yang berbeda, bukan hanya beda warna.
- Pengingat dari AI tidak tersimpan sebelum disetujui.
- Pengguna bisa mengubah tanggal dan jam, atau menghapus pengingat.
- Menekan Setuju dua kali tetap menghasilkan satu pengingat.
- Tombol "Simpan ke Google Calendar" membuka Google Calendar dengan judul dan tanggal yang sudah terisi. Pengguna yang menyimpan sendiri.
- Aplikasi tetap bisa dipakai tanpa login Google.

**Batas versi lomba:** aplikasi tidak membaca isi Google Calendar pengguna. Kalau pengingat diubah di Sauh, yang sudah disimpan di Google Calendar tidak ikut berubah. Sambungan otomatis adalah F24, setelah lomba.

**Alat tambahan kalau F23 dikerjakan:** `simpan_pengingat`, butuh persetujuan pengguna. Untuk F12: `bandingkan_tawaran`, tidak butuh persetujuan karena hanya menghitung.

## Alat agen

| Alat | Fungsi | Butuh persetujuan? |
| --- | --- | --- |
| `baca_catatan` | Mengubah ketikan menjadi draf catatan | Tidak |
| `baca_nota` | Mengubah foto menjadi draf catatan | Tidak |
| `lihat_stok` | Mengambil stok | Tidak |
| `lihat_transaksi` | Mengambil penjualan dan biaya | Tidak |
| `hitung_belanja` | Menghitung kebutuhan sesuai uang | Tidak |
| `cari_bolong` | Mencari tanggal tanpa catatan | Tidak |
| `simpan_catatan` | Menyimpan catatan | **Ya** |
| `simpan_rencana` | Menyimpan rencana belanja | **Ya** |

## Urutan pengerjaan

Mulai dari yang paling mungkin selesai, dengan versi paling sederhana.

| Tahap | Fitur | Versi pertama yang cukup |
| --- | --- | --- |
| Mulai dulu | F10 Data contoh | Satu warung dengan catatan satu bulan |
| Mulai dulu | F4 Stok otomatis | Tambah saat belanja, kurang saat terjual |
| Mulai dulu | F1 Bahasa biasa | Penjualan, barang rusak, dan tanya balik |
| Mulai dulu | F3 Periksa dulu | Tabel yang bisa diubah sebelum disimpan |
| Inti AI | F5 Saran belanja | Stok, penjualan, dan batas uang |
| Inti AI | F6 Setuju, Ubah, Tolak | Diperiksa di backend |
| Inti AI | F9 Riwayat AI | Daftar langkah dan keputusan |
| Pelengkap | F7 Laporan | Uang masuk, keluar, selisih, dan bukti |
| Pelengkap | F8 Catatan bolong | Tandai tanggal dan tanya alasannya |
| Paling sulit | F2 Foto nota | Tiga contoh nota yang jelas |

## Kalau waktu kurang

Kurangi dengan urutan ini:

1. Semua P2 dan P1.
2. F8 cukup menandai tanggal, tanpa bertanya.
3. F7 cukup total uang masuk, uang keluar, dan daftar buktinya.
4. F2 dipindah ke P1 kalau sampai 30 Desember belum bisa membaca tiga nota contoh.

Yang tidak boleh dibuang: F1, F3, F5, F6, dan F9.

## Yang tidak dikerjakan

- Mengajukan pinjaman ke bank atau menilai kelayakan kredit
- Memproses pembayaran
- Meramalkan cuaca atau harga pasar
- Menghitung pajak

## Yang perlu dipastikan lewat wawancara

- [ ] Apakah mereka mau memfoto nota atau mengetik setiap hari?
- [ ] Nota yang mereka terima bentuknya seperti apa?
- [ ] Keputusan belanja paling sering salah di bagian mana?
- [ ] Pernah butuh catatan usaha untuk pinjaman?
- [ ] Apa yang membuat mereka berhenti mencatat?
