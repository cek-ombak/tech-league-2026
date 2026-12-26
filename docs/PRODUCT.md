# Product: Cek Ombak

> **Draf fitur versi 2**, 26 Desember 2026. Menggabungkan ide stok, laporan modal, dan tawar harga.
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

Status: `Belum`, `Prototipe tampilan`, `Dikerjakan`, `Dites`, `Selesai`. `Prototipe tampilan` berarti halamannya bisa dicoba, tetapi AI dan database belum tersambung.

### P0: wajib untuk lomba

| Kode | Fitur | Status | Penanggung jawab |
| --- | --- | --- | --- |
| F1 | Catat dengan bahasa biasa | Belum | [ISI] |
| F2 | Catat dari foto nota | Belum | [ISI] |
| F3 | Periksa sebelum disimpan | Belum | [ISI] |
| F4 | Stok berubah otomatis | Belum | [ISI] |
| F5 | Saran belanja sesuai uang | Belum | [ISI] |
| F6 | Setuju, Ubah, Tolak | Belum | [ISI] |
| F7 | Laporan bulanan dengan bukti | Belum | [ISI] |
| F8 | Penanda catatan bolong | Belum | [ISI] |
| F9 | Riwayat langkah AI | Belum | [ISI] |
| F10 | Data contoh dan reset | Belum | [ISI] |
| F25 | Sapaan dan nama panggilan | Prototipe tampilan | Gio |

### P1: kalau semua P0 selesai

| Kode | Fitur | Status | Penanggung jawab |
| --- | --- | --- | --- |
| F11 | Pilihan jenis usaha | Prototipe tampilan | Gio |
| F12 | Bandingkan tawaran pembeli | Prototipe tampilan | Gio |
| F13 | Laporan per panen atau per trip | Prototipe tampilan | Gio |
| F14 | Unduh laporan PDF | Belum | [ISI] |
| F15 | Batalkan atau perbaiki catatan | Belum | [ISI] |
| F16 | Saran cadangan tanpa AI | Belum | [ISI] |
| F23 | Kalender dan pengingat | Prototipe tampilan | Gio |
| F26 | Login opsional | Belum | [ISI] |
| F27 | Bahasa Indonesia dan Inggris | Prototipe tampilan | Gio |

### P2: rencana setelah lomba

| Kode | Fitur |
| --- | --- |
| F17 | Catat dengan suara |
| F18 | Kulakan bareng beberapa warung |
| F19 | Catat lewat WhatsApp |
| F20 | Baca mutasi rekening |
| F21 | Tetap bisa mencatat tanpa internet |
| F22 | Catatan utang pelanggan |
| F24 | Sambungan otomatis ke Google Calendar |

## Detail fitur P0

### F1. Catat dengan bahasa biasa

Pengguna mengetik: "kopi laku 5, telur pecah 2, mi tinggal dikit".

Selesai kalau:
- AI mengubahnya menjadi: kopi terjual 5, telur rusak 2.
- Untuk "mi tinggal dikit", AI bertanya "Mi tinggal berapa?" dan tidak menebak.
- Barang yang tidak dikenal ditanyakan, bukan langsung dibuat.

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

**Batas versi lomba:** aplikasi tidak membaca isi Google Calendar pengguna. Kalau pengingat diubah di Cek Ombak, yang sudah disimpan di Google Calendar tidak ikut berubah. Sambungan otomatis adalah F24, setelah lomba.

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
