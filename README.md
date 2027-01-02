# Sauh

Sauh artinya jangkar. Membantu usaha kecil dan pekerjaan sehari-hari mencatat dengan bahasa sehari-hari, lalu memakai catatannya untuk keputusan harian dan laporan usaha.

**Tim Cek Ombak:** Gio, Mario, Maxi
**Lomba:** Tech League 2026, Software Development
**Aplikasi:** https://tech-league-2026-production.up.railway.app
**Video demo:** [LINK]

> **Status:** bagian utamanya sudah jalan dari tulisan sampai laporan. Data awalnya contoh, lalu berubah sesuai catatan pengguna. Jalur AI sudah dicoba dengan Gemini sungguhan, dan tes otomatisnya memakai jawaban tiruan. Hasil tes ada di `docs/EDGE_CASES.md`.

## Key Features

- Tulis catatan dengan bahasa sehari-hari. Kalimat seperti "kopi laku 5 jadi 3 aja" dan "laku 10an" dipahami, dan yang belum pasti ditanyakan
- Foto nota dibaca AI, lalu dicocokkan dengan totalnya
- Tidak ada catatan dari AI yang tersimpan sebelum pengguna menekan Simpan. Aturan ini diperiksa di server
- Stok, uang, dan satuan seperti dus dan renceng dihitung kode, bukan AI
- Utang pelanggan: "Bu Ani ngutang kopi 2" mengurangi stok, tetapi baru dihitung uang masuk setelah dibayar
- Peringatan kalau catatan atau nota yang sama tersimpan dua kali, dan perbandingan dengan harga beli terakhir
- Tanya catatanmu: "minggu ini yang paling laku apa?" dijawab dari catatan sendiri, lengkap dengan buktinya
- Kalender per bulan dengan jadwal dan tagihan sendiri
- Laporan per bulan dari catatan sendiri, lengkap dengan bukti kalimat aslinya, dan bisa dicetak atau disimpan sebagai PDF
- Hari yang kosong ditanyakan, tidak diisi sendiri
- Saran belanja sesuai uang yang ada
- Langganan, Janji vs Kenyataan, dan peringatan kalau pemasok atau pembeli sering tidak menepati janji
- Tujuh pilihan pekerjaan, bahasa Indonesia dan Inggris, mode gelap, dan catat dengan suara
- Tetap bisa membaca catatan tanpa AI, memakai aturan bahasa buatan sendiri

## Cara kerjanya

```
Tulisan atau foto
  -> backend/ai_parser.py      membaca (Gemini, Claude, atau aturan bahasa)
  -> backend/math_engine.py    menghitung dan menandai yang kurang
  -> backend/approval_gate.py  menyimpan draf, menunggu pengguna
  -> pengguna menekan Simpan   semuanya dihitung ulang, baru stok dan laporan berubah
```

Model AI hanya bisa memanggil empat alat: melihat stok, mencari jawaban di catatan, menyusun catatan, dan menyusun belanja. Tidak ada alat untuk menyimpan (`backend/alat.py`). Angka dari AI yang tidak ada di tulisan aslinya dibuang.

## Tech Stack

| Bagian | Teknologi |
| --- | --- |
| Tampilan | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Model AI | Gemini atau Claude, dipilih lewat `.env` |
| Database | SQLite |
| Hosting | Railway. Cadangannya Render, pengaturannya di `render.yaml` |

## Prerequisites

- Python 3.9 atau lebih baru
- Git
- Kunci API Gemini atau Claude kalau mau memakai AI. Tanpa kunci pun aplikasinya jalan

## Environment Variables

Salin `.env.example` menjadi `.env`, lalu isi salah satu kunci. Jangan di-commit.

| Nama | Fungsi | Wajib |
| --- | --- | --- |
| `GEMINI_API_KEY` | Kunci Gemini | Tidak |
| `ANTHROPIC_API_KEY` | Kunci Claude | Tidak |
| `GEMINI_MODEL`, `ANTHROPIC_MODEL` | Mengganti model | Tidak |
| `AI_DAILY_LIMIT` | Batas catatan yang dibaca AI per hari | Tidak |
| `BATAS_BACA_PER_MENIT` | Batas satu orang membaca catatan per menit, awalnya 20 | Tidak |
| `DATABASE_PATH` | Letak file database | Tidak |

## Getting Started

Di Mac, klik dua kali `jalankan.command`. Cara lain:

```bash
git clone https://github.com/cek-ombak/tech-league-2026.git
cd tech-league-2026
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python jalankan.py
```

Buka http://127.0.0.1:8000. Tambahkan `--hp` untuk membuka dari HP di Wi-Fi yang sama. Di Windows, aktifkan dengan `.venv\Scripts\activate`.

Menjalankan tes:

```bash
pip install -r requirements-tes.txt
pytest
```

## Membuat online

Aplikasinya ada di https://tech-league-2026-production.up.railway.app

1. Masuk ke https://railway.com dengan akun GitHub, lalu buat proyek baru dari repo ini.
2. Di **Settings**, isi **Custom Start Command** dengan `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`.
3. Di **Variables**, isi `GEMINI_API_KEY`.
4. Di **Settings**, bagian **Networking**, tekan **Generate Domain**.
5. Pasang aplikasi Railway di organisasi GitHub, lalu nyalakan **Auto deploy** di **Settings**, bagian **Source**.

Setiap perubahan di `main` dipasang otomatis. Database di server kosong lagi saat itu. Catatan pengguna dikirim ulang dari browsernya, tetapi hilang kalau data browsernya juga dihapus.

Bisa juga memakai Render lewat `render.yaml`, tetapi Render bisa meminta kartu untuk verifikasi.

## Usage Example

1. Pilih **Warung**, lalu tekan **Mulai**. Di halaman Catat, tekan **Pakai contoh**, lalu **Lanjut**.
2. Isi jumlah mi yang ditanyakan, lalu tekan **Simpan**.
3. Buka saran belanja, ubah jumlahnya kalau perlu, lalu tekan **Setuju**.

Contoh lain: tulis "Bu Ani ngutang kopi 2" lalu simpan, dan buka halaman **Utang**.

![Halaman Catat, Periksa, Utang, dan Laporan](docs/tampilan.png)

## Demo Credentials

Tidak perlu login.

## License dan Acknowledgments

**Lisensi:** [MIT](LICENSE)

**Library dan aset:**

| Nama | Lisensi |
| --- | --- |
| FastAPI | MIT |
| Uvicorn | BSD-3-Clause |
| python-multipart | Apache-2.0 |
| python-dotenv | BSD-3-Clause |
| pytest | MIT |
| HTTPX | BSD-3-Clause |
| Poppins | SIL Open Font License 1.1 |

**Pemakaian AI:** Claude dipakai untuk usulan ide, draf dokumen, desain dan kode prototipe tampilan, serta kerangka backend dan tes. Mesin baca dan hitung awalnya dibuat anggota tim dengan bantuan Claude, lalu digabung, diperbaiki, dan dites ulang dengan bantuan Claude. Antigravity dipakai untuk perbaikan tampilan. Claude juga dipakai untuk ilustrasi dan video. Gemini menjadi model AI di dalam aplikasi.
