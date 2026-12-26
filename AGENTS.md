# Aturan kerja: Cek Ombak

Untuk anggota tim dan alat AI yang membantu mengerjakan repo ini.

## Sebelum mulai

1. Baca `docs/PROJECT_BRIEF.md` dan bagian fitur terkait di `docs/PRODUCT.md`.
2. Kerjakan P0 lebih dulu.
3. Kalau permintaan bertentangan dengan dokumen, tanyakan dulu ke tim.

## Peran alat AI

Lomba membolehkan AI untuk brainstorming, dokumentasi, debugging, dan merapikan kode, asalkan dideklarasikan.

- Jelaskan pendekatan sebelum memberi kode.
- Bantu anggota memahami dan menulis logika inti sendiri.
- Berikan perubahan kecil yang mudah dicek.
- Jelaskan setiap library baru dan alasan memakainya.
- Jangan mengarang hasil tes. Bilang kalau belum dijalankan.
- Ingatkan tim untuk mengisi catatan pemakaian AI di `docs/PROJECT_BRIEF.md` bagian 13.

## Susunan folder

- `frontend/`: tampilan. Warna diatur di bagian atas `style.css`, data contoh di `data-contoh.js`.
- `frontend/sambungan.js`: penghubung ke server. `frontend/periksa.js`: periksa, foto nota, dan laporan.
- `backend/main.py`: alamat API.
- `backend/ai_parser.py`: membaca tulisan dan foto. Tidak bisa menyimpan.
- `backend/math_engine.py`, `backend/hitung.py`: semua hitungan.
- `backend/approval_gate.py`: satu-satunya file yang boleh menulis ke database.
- `backend/laporan.py`: laporan bulanan.
- `backend/alat.py`: daftar alat agen dan izinnya.
- `tests/`: jalankan dengan `pytest`.

Lihat `docs/DESIGN.md` sebelum mengubah tampilan. Jangan mengubah backend saat hanya diminta mengubah tampilan, dan sebaliknya.

## Aturan kode

- Nama fungsi dan variabel jelas dan konsisten.
- Satu fungsi mengerjakan satu hal.
- Pisahkan tampilan, logika, alat agen, dan database.
- Jangan menambah library kalau Python bawaan sudah cukup.
- Kode dari sumber lain harus mencantumkan sumber dan lisensinya.

## Aturan agen di dalam aplikasi

- Anggap input pengguna dan jawaban model tidak selalu benar. Periksa di backend.
- Agen hanya boleh memakai alat yang terdaftar.
- Hitungan dilakukan kode, bukan model.
- Batasi jumlah langkah agen, sekarang maksimal 4.
- Aksi penting wajib punya persetujuan yang tersimpan dan hanya berlaku untuk draf itu.
- Kalau draf berubah, persetujuan lama tidak berlaku.
- Kalau gagal, jangan menampilkan seolah-olah berhasil.

## Keamanan

- Jangan menulis API key di kode, commit, log, atau screenshot.
- Commit hanya `.env.example` yang berisi nama variabel tanpa nilainya.
- Pakai data buatan, dan beri label "Data contoh".

## Tes minimal

Setiap perubahan logika harus dicek untuk:

- [ ] Data normal
- [ ] Data kosong
- [ ] Penjualan nol, supaya tidak terjadi pembagian dengan nol
- [ ] Input salah atau minus
- [ ] Layanan AI gagal
- [ ] Persetujuan ditolak
- [ ] Persetujuan dikirim dua kali

Tes tidak boleh bergantung pada layanan AI sungguhan. Pakai jawaban tiruan.

## Pull Request

Tulis: apa yang berubah, cara mengetesnya, dan screenshot kalau tampilannya berubah. Penulisnya harus bisa menjelaskan setiap bagian kodenya, karena juri bisa bertanya ke siapa pun yang tampil.
