# Project Brief: Sauh

> Dokumen acuan tim untuk Tech League 2026, kategori Software Development.
> Bagian bertanda **[ISI]** harus dilengkapi tim.
> Versi 2, 26 Desember 2026. Ide di sini masih menunggu persetujuan Mario dan Maxi.

## 1. Ringkasan

| Hal | Isi |
| --- | --- |
| Tim | Cek Ombak |
| Anggota | Gio, Mario, Maxi |
| Ketua | Gio |
| Lomba | Tech League 2026, GDGoC IPB |
| Tema | Agentic Era: Human-AI Collaboration in the Digital Economy |
| Repo | https://github.com/cek-ombak/tech-league-2026 |
| Nama aplikasi | Sauh, artinya jangkar |
| Batas kumpul karya | 6 Januari 2027, 23.59 WIB |

**Satu kalimat ide:**
Pemilik warung cukup sekali mencatat. AI merapikannya, memberi saran belanja sesuai uang yang ada, dan menyiapkan laporan usaha, tetapi pemilik warung yang memutuskan.

**Pembagian kerja:** AI memahami, kode menghitung, pemilik memutuskan.

## 2. Masalah dan pengguna

- **Pengguna utama untuk proposal:** pemilik warung kecil, karena penilaian meminta satu pelanggan utama.
- **Bisa dipakai juga oleh:** petani, nelayan, penjual makanan rumahan, klinik dan dokter hewan, administrasi kantor, dan pekerjaan lain, dengan mesin yang sama.
- **Masalah utama (dugaan, perlu dibuktikan lewat wawancara):** catatan usaha tercecer, belanja stok dikira-kira, dan kondisi usaha sulit ditunjukkan saat butuh modal.
- **Cara mereka sekarang:** [ISI dari hasil ngobrol]
- **Kerugiannya:** [ISI, usahakan ada angka, misalnya berapa kali sebulan]
- **Siapa yang sudah ditanya:** [ISI, cukup peran dan tanggal, jangan tulis nama atau nomor HP]

Pertanyaan untuk ngobrol:

1. Kerjaan apa yang tiap hari diulang dan bikin capek?
2. Pernah rugi karena lupa atau terlambat? Ceritakan yang terakhir.
3. Sekarang mencatatnya pakai apa?
4. Kalau ada yang membantu, bagian mana yang tetap ingin diputuskan sendiri?

## 3. Alur utama

Ini satu-satunya alur yang wajib mulus dari awal sampai akhir.

1. Pemilik mengetik kejadian hari ini atau memotret nota.
2. AI mengubahnya menjadi draf dan menanyakan bagian yang tidak jelas.
3. Pemilik memeriksa, membetulkan, lalu menyimpan. Stok berubah.
4. Pemilik menyebut uang yang tersedia untuk belanja.
5. Agen membaca stok dan penjualan, lalu kode menghitung kebutuhan.
6. Pemilik memilih **Setuju**, **Ubah**, atau **Tolak**.
7. Catatan masuk ke laporan bulanan, lengkap dengan buktinya.
8. Langkah agen dan keputusan pemilik tersimpan di riwayat.

## 4. Agen AI

Lomba mewajibkan agen yang bertindak, bukan chatbot tanya-jawab.

Agen mengenal 6 alat. Dua di antaranya, `simpan_catatan` dan `simpan_rencana`, butuh persetujuan. Daftar lengkap ada di `PRODUCT.md` dan `backend/alat.py`.

**Aturan agen:**

- Hitungan dikerjakan kode biasa, bukan ditebak model AI.
- Aksi yang mengubah data penting harus menunggu persetujuan manusia.
- Persetujuan diperiksa di backend, bukan cuma lewat tombol di tampilan.
- Agen selalu menampilkan alasan sarannya.
- Kalau datanya kurang, agen bilang kurang dan tidak mengarang.

## 5. Daftar fitur

Total 38 fitur. Jangan mulai P1 sebelum semua P0 selesai.

- **P0, wajib:** F1 sampai F10, ditambah F25 sapaan.
- **P1, kalau P0 selesai:** F11 sampai F16, ditambah F23 kalender dan pengingat, F26 login opsional, F27 dua bahasa, F17 catat dengan suara, F28 sampai F33, F35 urusan hari ini, F36 tombol "Kenapa?", F37 mode gelap, dan F38 tambah barang sendiri. Yang didahulukan F28 Janji vs Kenyataan, F29 Ingatan pembeli, dan F30 Peta Langganan.
- **P2, setelah lomba:** F18 sampai F21, ditambah F24 sambungan otomatis ke Google Calendar, F34 rute sekali jalan, dan F39 halaman pengelola untuk tim.

Detail, status, dan syarat selesai tiap fitur hanya ditulis di `PRODUCT.md`, supaya tidak ada dua daftar yang berbeda.

## 6. Kemungkinan yang bisa terjadi

Daftar lengkap dan catatan bug ada di `EDGE_CASES.md`. Semua yang bertanda P0 harus lolos sebelum video demo direkam.

Lima yang paling penting:

1. Catatan dan rencana belanja tidak pernah tersimpan tanpa persetujuan.
2. Tombol Setuju yang ditekan dua kali tetap menghasilkan satu rencana.
3. Angka berasal dari hitungan kode, bukan tebakan model.
4. Kalau AI mati, pengguna mendapat pesan jelas.
5. Dua juri yang mencoba bersamaan tidak saling mengubah data.

## 7. Teknologi (usulan)

| Bagian | Pilihan awal | Catatan |
| --- | --- | --- |
| Tampilan | HTML, CSS, dan JavaScript biasa | Prototipe 9 halaman sudah ada, tidak perlu Node.js |
| Backend | Python dengan FastAPI | Sudah ada kerangkanya |
| Database | SQLite | Pastikan datanya tidak hilang setelah aplikasi restart |
| Model AI | Gemini atau Claude, menunggu kunci | Cek kuota gratis dan dukungan tool calling |
| Hosting | Railway, masa percobaan 30 hari sejak 28 Des 2026 | Harus tetap aktif sampai minimal 19 Januari 2027 |

**Keamanan:**

- API key disimpan di `.env` atau pengaturan rahasia hosting, tidak pernah di repo.
- Pakai data buatan, bukan data pelanggan asli.
- Kalau API key terlanjur ter-upload, segera cabut dan buat yang baru. Menghapus file saja tidak cukup.

## 8. Kerja tim

Semua anggota harus paham seluruh kode, karena juri akan bertanya di final.

## 9. Jadwal

| Tanggal | Target |
| --- | --- |
| 26 Des | Bahas ide bertiga, bagi peran, ngobrol dengan 2-3 pemilik warung |
| 27 Des | Kunci ide, isi brief ini, upload kerangka proyek |
| 28 Des | Kerangka aplikasi jalan dan sudah online |
| 29-31 Des | Kerjakan semua P0 |
| 1 Jan | Sambungkan semua bagian, alur utama selesai |
| 2 Jan | Tes semua P0 di `EDGE_CASES.md` |
| 3 Jan | Perbaiki bug, P1 kalau sempat, lalu **stop tambah fitur** |
| 4 Jan | Proposal dan poster selesai. Pendaftaran ditutup 23.59 WIB |
| 5 Jan | Rekam video, lengkapi README dan surat orisinalitas |
| 6 Jan | Kumpulkan sebelum siang, jangan menunggu 23.59 WIB |

**Kalau lolos final:**

| Tanggal | Kegiatan |
| --- | --- |
| 11 Jan | Pengumuman finalis dan konfirmasi hadir |
| 12 Jan | Technical meeting |
| 16 Jan | Batas pitch deck, 23.59 WIB |
| 17 Jan | Final di Zoom: presentasi 10 menit, tanya jawab 10 menit |
| 20 Jan | Pengumuman pemenang |
| 30 Jan | Awarding luring |

## 10. Checklist pendaftaran

| Syarat | Gio | Mario | Maxi |
| --- | --- | --- | --- |
| Login dan lengkapi profil | [ ] | [ ] | [ ] |
| KTM atau surat keterangan aktif | [ ] | [ ] | [ ] |
| Screenshot follow @gdgoc.ipb | [ ] | [ ] | [ ] |
| Screenshot twibbon di Instagram | [ ] | [ ] | [ ] |

- [x] Tim didaftarkan di kategori Software Development
- [ ] Pastikan pembayaran dan syarat semua anggota sudah diterima di dashboard

## 11. Checklist pengumpulan

- [ ] **Proposal:** PDF maks. 10 MB, isi maks. 10 halaman, A4, Times New Roman 12, spasi 1,5, margin kiri 4 cm dan sisi lain 3 cm
- [ ] **Poster:** JPG atau PNG maks. 5 MB, rasio 4:5, 1080 x 1350 piksel, ada QR ke aplikasi
- [ ] **Surat orisinalitas:** PDF maks. 2 MB, ditandatangani ketua
- [ ] **Repo:** publik, README memuat 9 bagian
- [ ] **Aplikasi:** online, bisa dibuka juri, aktif sampai 19 Januari 2027, 23.59 WIB
- [ ] **Video:** 90 detik sampai 3 menit, minimal 720p, satu rekaman tanpa potongan

Nama file: `SoftDev_CekOmbak_NamaKetua_Proposal`, `_Poster`, dan `_Orisinalitas`.

**9 bagian README:** project header, key features, tech stack, prerequisites, environment variables, getting started, usage example, demo credentials, serta license dan acknowledgments.

**Video wajib menunjukkan:** alur dari awal sampai selesai, agen memakai alat, dan momen manusia memberi persetujuan.

## 12. Yang dinilai

| Aspek babak awal | Bobot | Bukti dari kita |
| --- | --- | --- |
| Agen AI dan kolaborasi manusia | 25% | Alat agen, riwayat langkah, tombol persetujuan |
| Fungsi dan kualitas teknis | 20% | Alur utama mulus, repo rapi |
| Masalah dan nilai solusi | 20% | Hasil wawancara |
| Arsitektur | 15% | Diagram di proposal |
| UI/UX dan poster | 10% | Tampilan sederhana dan jelas |
| Dampak dan keberlanjutan | 10% | Manfaat terukur dan rencana lanjutan |

## 13. Aturan pemakaian AI

- AI boleh dipakai untuk brainstorming, dokumentasi, debugging, dan merapikan kode.
- Semua pemakaian AI dicatat dan dideklarasikan di surat orisinalitas.
- Guidebook tidak menjelaskan secara khusus batas AI menulis kode. Tanyakan ke panitia sebelum memakai AI untuk menulis kode dalam jumlah besar, lalu simpan jawabannya.
- Kerangka boleh dipakai asalkan diubah secara nyata dan dicatat. Jangan kumpulkan prototipe ini apa adanya.
- Jangan masukkan kode yang tidak dipahami tim.
- Jangan menyalin kode orang lain tanpa mencantumkan sumber dan lisensinya.

**Catatan pemakaian AI:**

| Tanggal | Alat | Dipakai untuk | Dicek oleh |
| --- | --- | --- | --- |
| 25-26 Des 2026 | Claude | Usulan ide dan fitur, draf dokumen proyek, draf pitch deck | [ISI] |
| 26 Des 2026 | Claude | Desain 5 layar dan kode prototipe tampilan di `frontend/` | [ISI] |
| 26 Des 2026 | Antigravity | Perbaikan tampilan di `frontend/` | [ISI] |
| 26 Des 2026 | Claude | Halaman sapaan, pilihan usaha, tawaran, dan riwayat | [ISI] |
| 26 Des 2026 | Claude | Ilustrasi SVG di `frontend/gambar/` dan tampilan bergambar | [ISI] |
| 26 Des 2026 | Claude | Usulan dan draf fitur F28 sampai F34 | [ISI] |
| 26 Des 2026 | Claude | Tampilan F17, F35, dan F36 | [ISI] |
| 26 Des 2026 | Claude | F37 mode gelap dan F38 tambah barang | [ISI] |
| 26 Des 2026 | Claude | Hitungan F4 dan F5 di browser, serta F15 | [ISI] |
| 26 Des 2026 | Claude | Halaman Langganan: janji, ingatan, dan perbandingan tempat | [ISI] |
| 26 Des 2026 | Claude | Kerangka `backend/`, tes, dan file pengaturan. Hitungan dan agen AI belum dibuat | [ISI] |
| 26 Des 2026 | Claude | Mesin baca, hitung, dan persetujuan versi pertama, dipakai anggota tim | [ISI] |
| 27 Des 2026 | Claude | Penggabungan tampilan dan mesin, server, database, laporan, dan 80 tes | [ISI] |
| 27 Des 2026 | Claude | Warna baru mode terang dan gelap, gambar suasana malam, tampilan laptop, dan tanggal kalender ikut hari asli | [ISI] |
| 27 Des 2026 | Claude | Tambahan kata sehari-hari di mesin baca, 17 tes baru, dan pengaturan hosting | [ISI] |
| 27 Des 2026 | Claude | Mencari dan membetulkan bug, peringatan catatan dobel, F31 harga kemarin, kabar koneksi putus, mode gelap ikut perangkat, cara membaca angka di kotak isian, dan 15 tes baru | [ISI] |
| 27 Des 2026 | Claude | F22 utang pelanggan, F40 kalender per bulan dan jadwal sendiri, laporan bulan lalu, tanda data contoh, dan 23 tes baru | [ISI] |
| 27 Des 2026 | Claude | 34 tes untuk AI mati, jawaban rusak, database gagal, dan isian salah, serta melengkapi README | [ISI] |
| 27 Des 2026 | Claude | F41 tanya catatanmu dan 29 tes baru | [ISI] |
| 27 Des 2026 | Claude | Mencoba Gemini sungguhan, mengurangi panggilan AI, dan 6 tes baru | [ISI] |
| 28 Des 2026 | Claude | Panduan memasang di Railway, mencoba web online, 6 perbaikan, dan 20 tes baru | [ISI] |
| 28 Des 2026 | Claude | Draf poster dan lembar uji coba pengguna | [ISI] |
| 28 Des 2026 | Claude | Tombol mode gelap dan terang, serta gambar suasana malam yang baru | [ISI] |
| 28 Des 2026 | Claude | Gambar pulau melayang di mode gelap | [ISI] |
| 29 Des 2026 | Claude | Gambar logo dan maskot camar, serta memasangnya di tampilan | [ISI] |
| 29 Des 2026 | Claude | Gambar pulau versi siang supaya mode terang dan gelap sama | [ISI] |
| 29 Des 2026 | Claude | Gambar maskot dengan baju tiap pekerjaan dan delapan ekspresi, serta bulan di mode gelap | [ISI] |
| 29 Des 2026 | Claude | Mencari bug, dan membetulkan tulisan yang tertimpa saat aplikasi dibuka di dua tab | [ISI] |
| 29 Des 2026 | Claude | Layar persetujuan data sebelum mulai (ide Gio) | [ISI] |
| 29 Des 2026 | Claude | Uji 20 kalimat di aplikasi online, 5 perbaikan bacaan, dan 10 tes baru | [ISI] |
| 29 Des 2026 | Claude | Pilihan nama aplikasi (Sauh, dipilih Gio), logo jangkar, dan kalimat sapaan "Kapten" (ide Gio) | [ISI] |
| 29 Des 2026 | Claude | Mencari bug di 15 ukuran layar, semua pekerjaan, dan tanggal Januari 2027, 8 perbaikan, dan 5 tes baru | [ISI] |
| 29 Des 2026 | Claude | Gerak pada maskot camar (ide Gio) | [ISI] |
| 29 Des 2026 | Claude | Mengganti nama aplikasi menjadi Sauh di dokumen, dan gambar baru untuk README | [ISI] |
| 29 Des 2026 | Claude | Membaca ulang semua kode, uji acak ke server, 16 perbaikan, dan 37 tes baru | [ISI] |
| 2 Jan 2027 | Claude | Merapikan halaman Catat, mencari dan membetulkan 7 bug (catatan contoh ikut terbaca, jawaban uang keluar, tombol contoh, biaya bahasa Inggris, AI mengisi sisa 0 untuk "tinggal dikit"), dan 21 tes baru | [ISI] |
| 2 Jan 2027 | Claude | F43 lihat cara kerjanya, perbaikan halaman Kalender di laptop, 2 tes baru, serta video promo dan alat perekam video demo | [ISI] |
| 2 Jan 2027 | Claude | Uji 30 kalimat baru di aplikasi online, simulasi serangan, membetulkan 5 bug bacaan (baris dobel, janji bayar yang tidak menjadi utang, tanggal janji, salah ketik, kata ralat), 31 tes baru, lisensi, dan proposal versi kedua | [ISI] |

## 14. Yang belum diputuskan

- [ ] Persetujuan ide dari semua anggota
- [ ] Persetujuan arah "cek dulu sebelum deal" (F28 sampai F34)
- [ ] Nama aplikasi
- [ ] Ketua tim
- [ ] Model AI, database, dan hosting

---

Aturan lomba bisa berubah. Kalau ada perbedaan, ikuti guidebook resmi:
https://league.gdgocipb.com/league/guidebook/software-development.pdf
