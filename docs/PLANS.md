# Plans: Cek Ombak

Rencana kerja 26 Desember 2026 sampai 6 Januari 2027. Perbarui statusnya setiap malam.

Pembagian: **Gio** tampilan, **Mario** mesin baca, AI, dan proposal, **Maxi** hitungan, penyimpanan, hosting, dan poster. Rinciannya di `PROJECT_BRIEF.md` bagian 8.

Huruf di daftar tugas: **A** agen dan backend (Mario dan Maxi), **B** tampilan (Gio) dan deploy (Maxi), **C** produk dan dokumen (Mario proposal, Maxi poster, sisanya bertiga).

## Tahap 1: tentukan ide (26-27 Des)

- [ ] Semua: ngobrol dengan minimal satu calon pengguna
- [ ] C: rangkum 3 masalah
- [ ] Semua: setujui atau ubah ide di `PROJECT_BRIEF.md`
- [ ] C: perbarui `PROJECT_BRIEF.md` dan `PRODUCT.md`
- [ ] Semua: bagi peran
- [ ] Kapten: cek status pendaftaran semua anggota di dashboard

**Lanjut kalau:** ide bisa ditulis dalam satu kalimat dan semua anggota setuju.

## Tahap 2: kerangka (28 Des)

- [ ] A: tes satu panggilan model AI yang memakai satu alat
- [ ] A: tentukan bentuk data barang, catatan, dan rencana belanja
- [ ] B: kerangka di folder `frontend/` sudah online
- [ ] C: buat data contoh

**Lanjut kalau:** link aplikasi bisa dibuka dari HP.

## Tahap 3: fitur P0 (29 Des - 1 Jan)

- [x] A: isi `backend/hitung.py` sampai semua tesnya lolos
- [x] A: simpan stok dan catatan (F3, F4, F10)
- [ ] A: agen membaca ketikan dan menyusun saran (F1, F5)
- [x] A: persetujuan diperiksa di backend (F6)
- [ ] A: baca foto nota (F2), pindah ke P1 kalau 30 Des belum jalan
- [x] B: sambungkan Catat, Periksa, dan Belanja ke backend
- [ ] B: laporan, catatan bolong, dan riwayat AI (F7, F8, F9)
- [ ] C: kerangka proposal, latar belakang, dan solusi
- [ ] Semua: sambungkan alur utama pada 1 Januari

**Lanjut kalau:** alur utama jalan di link online, bukan cuma di laptop.

## Tahap 4: tes dan perbaiki (2-3 Jan)

- [ ] Semua: tes semua P0 di `EDGE_CASES.md`
- [ ] C: minta satu orang luar mencoba
- [ ] A dan B: perbaiki bug
- [ ] P1 hanya kalau semua P0 sudah selesai
- [ ] 3 Januari malam: berhenti menambah fitur

## Tahap 5: dokumen dan kumpul (4-6 Jan)

- [ ] C: proposal dan poster selesai pada 4 Januari
- [ ] A: README lengkap dan diagram arsitektur
- [ ] B: rekam video demo dan cadangannya
- [ ] Semua: baca proposal dan saling menjelaskan kode
- [ ] Ketua: tanda tangan surat orisinalitas
- [ ] Kapten: kumpulkan sebelum siang 6 Januari
- [ ] Buka semua link dari mode penyamaran

## Risiko

| Risiko | Tanda awal | Yang dilakukan |
| --- | --- | --- |
| Ide tidak kunjung disepakati | 27 Des malam belum sepakat | Kerjakan bagian warung dulu, tunda petani dan nelayan |
| Anggota sibuk atau hilang | Tidak ada kabar 24 jam | Bagi ulang tugas, buang P1 dan P2 |
| Model AI sulit dipakai | 28 Des belum jalan | Ganti model, tetap pakai alat yang sama |
| Kuota API habis | Banyak permintaan gagal | Batasi percobaan, siapkan key cadangan milik tim |
| Deploy gagal | 28 Des belum online | Ganti hosting hari itu juga |
| Data hilang setelah restart | Data kembali kosong | Pindah ke database online |
| Bentrok dengan lomba lain | Ada tenggat 4-11 Jan | Selesaikan P0 paling lambat 1 Januari |
| Web lomba ramai di hari terakhir | Upload lambat | Kumpulkan sebelum siang |

## Urutan yang dibuang kalau waktu kurang

1. Semua P2
2. Semua P1
3. Hiasan tampilan

Jangan pernah membuang: agen yang memakai alat, persetujuan manusia, dan link online.

## Catatan harian

| Tanggal | Selesai | Terhambat | Besok |
| --- | --- | --- | --- |
| 26 Des | | | |
| 27 Des | | | |
| 28 Des | | | |

## Keputusan

| Tanggal | Keputusan | Alasan |
| --- | --- | --- |
| 25 Des | Repo di organisasi `cek-ombak` | Memakai nama tim |
| 26 Des | Bentuknya website yang nyaman di HP | Juri tinggal membuka link |
| 26 Des | Gio memegang tampilan | Pilihan Gio |
| 26 Des | Kalender masuk F23, sambungan otomatis F24 | Menunggu fitur wajib selesai |
| 26 Des | F28 sampai F34 masuk draf, menunggu Mario dan Maxi | Supaya berbeda dari aplikasi stok biasa |
| 27 Des | Mario pegang mesin baca dan AI, Maxi pegang hitungan, penyimpanan, dan hosting | Mario dan Maxi tidak keberatan pegang yang mana saja |
| 27 Des | Tampilan Gio digabung dengan mesin baca buatan anggota tim | Tampilannya lebih lengkap, mesinnya sudah jalan |
| 26 Des | Tampilan F17, F28, F29, F30, F35, F36 dibuat lebih dulu | Supaya Mario dan Maxi bisa mencoba sebelum memutuskan |
