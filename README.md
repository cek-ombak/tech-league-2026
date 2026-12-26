# Cek Ombak

**Satu catatan kecil, manfaat besar.** Asisten AI yang mengubah nota dan catatan usaha menjadi keputusan hari ini dan laporan untuk nanti.

- **Tim:** Cek Ombak (Gio, Mario, Maxi)
- **Lomba:** Tech League 2026, cabang Software Development, tema Human-AI Collaboration
- **Link aplikasi:** _isi setelah aplikasi online_

Menurut OJK, baru **3,51%** UMKM di Indonesia yang punya laporan keuangan ([detikFinance, 11 Agustus 2026](https://finance.detik.com/berita-ekonomi-bisnis/d-8613498/ojk-ungkap-cuma-3-51-umkm-punya-laporan-keuangan-bikin-susah-dapat-kredit/amp)). Mencatat terasa ribet, jadi pemilik warung sulit menentukan belanja saat uang terbatas dan sulit menunjukkan kondisi usahanya. Di Cek Ombak, pemilik cukup mengetik seperti mengirim chat.

## Cara kerjanya

```mermaid
flowchart LR
    A[Kalimat atau foto nota] --> B[ai_parser.py<br>memahami]
    B --> C[math_engine.py<br>menghitung]
    C --> D[(draft_actions<br>pending)]
    D --> E{Pemilik memutuskan}
    E -- Setuju atau Ubah --> F[approval_gate.py<br>hitung ulang, lalu simpan]
    E -- Tolak --> G[Tidak ada yang berubah]
    F --> H[(transactions<br>dan products)]
```

1. **AI memahami omongan.** `ai_parser.py` memecah kalimat, membaca foto nota, dan menandai bagian yang belum jelas. Kalau ragu, AI bertanya, bukan menebak.
2. **Kode menghitung.** Semua total, selisih, konversi satuan, stok, dan prioritas belanja dihitung `math_engine.py`, bukan oleh AI.
3. **Pemilik memutuskan.** Tidak ada stok atau transaksi yang berubah sebelum pemilik menekan Setuju. Izin menulis ke database hanya dipegang `approval_gate.py`, sedangkan modul lain memakai koneksi hanya-baca.

Di mode **Live API**, AI bekerja sebagai agen: model memilih alat (`susun_catatan`, `susun_belanja`, `lihat_stok`), kode Python menjalankannya, lalu hasilnya dikirim balik ke model. Alatnya cuma bisa membaca stok dan menyusun draf. Angka dari model yang tidak ada di kalimat pemilik ditolak, lalu ditanyakan. Untuk foto nota, angkanya harus cocok dengan salinan tulisan di baris itu, dan baris yang buram dikosongkan.

## Fitur utama

| Kode | Fitur |
| --- | --- |
| F1 | Catat dengan bahasa sehari-hari, termasuk rekap akhir hari dalam satu kalimat |
| F2 | Catat dari nota: tiga nota contoh, dan foto asli kalau API key diisi |
| F3 | Cek hasil bacaan sebelum disimpan, lengkap dengan selisih dari total nota |
| F4 | Stok otomatis dan konversi satuan, misalnya 1 dus = 40 pcs |
| F5 | Saran belanja yang tidak pernah melewati uang yang ada |
| F6 | Setuju, Ubah, atau Tolak, dijaga di server |
| F7 | Laporan bulanan dengan "Lihat bukti" sampai ke catatan aslinya, dan ringkasan 1 halaman siap cetak |
| F8 | Penanda tanggal yang belum tercatat |
| F9 | Riwayat AI: siapa membaca, siapa menghitung, siapa memutuskan |
| F10 | Data contoh November dan tombol Reset Data Contoh |

## Tech stack

- **Backend:** Python, FastAPI, Uvicorn, Pydantic
- **Frontend:** HTML, Tailwind CSS (CDN), JavaScript biasa tanpa framework
- **Database:** SQLite (modul bawaan `sqlite3`)
- **AI:** Claude atau Gemini lewat API dengan tool calling, plus parser bahasa Indonesia buatan sendiri sebagai cadangan

## Kebutuhan sistem

- Python 3.11 atau lebih baru
- Browser: Chrome, Edge, Safari, atau Firefox versi terbaru
- Internet untuk memasang paket, memuat font, dan memakai Live API

Node.js dan npm tidak dibutuhkan.

## Environment variables

Semuanya opsional. Tanpa pengaturan apa pun, aplikasi memakai **Parser Cadangan Lokal**. Mode yang aktif selalu terlihat di bar atas.

| Nama | Isi | Bawaan |
| --- | --- | --- |
| `AI_PROVIDER` | `auto`, `anthropic`, `gemini`, atau `local` | `auto` |
| `ANTHROPIC_API_KEY` | API key Claude dari [platform.claude.com](https://platform.claude.com) | kosong |
| `GEMINI_API_KEY` | API key Gemini dari [aistudio.google.com](https://aistudio.google.com) | kosong |
| `ANTHROPIC_MODEL` | Model Claude | `claude-haiku-5-5` |
| `GEMINI_MODEL` | Model Gemini | `gemini-3.8-flash` |
| `AI_TIMEOUT_SECONDS` | Batas tunggu API sebelum pindah ke parser lokal | `15` |
| `AI_DAILY_LIMIT` | Batas jumlah permintaan ke API per hari, supaya kuota tidak jebol | `300` |
| `PORT` | Nomor port | `8000` |

Cara mengisi: salin `.env.example` menjadi `.env`, lalu isi salah satu API key. File `.env` sudah masuk `.gitignore`. Jangan pernah mengunggahnya ke GitHub.

## Cara menjalankan

### Windows

1. Pasang Python dari [python.org/downloads](https://www.python.org/downloads/). Saat memasang, centang **Add python.exe to PATH**.
2. Buka folder `cek-ombak`, klik kolom alamat di atas, ketik `cmd`, lalu tekan Enter.
3. Jalankan tiga perintah ini satu per satu:

```bat
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python app.py
```

4. Buka <http://127.0.0.1:8000> di browser.

### Mac dan Linux

1. Pastikan Python 3.11 atau lebih baru sudah terpasang: `python3 --version`.
2. Buka Terminal di folder `cek-ombak`, lalu jalankan:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

3. Buka <http://127.0.0.1:8000> di browser.

Lain kali cukup jalankan perintah terakhir. Untuk berhenti, tekan `Ctrl+C`.

### Buka di HP

HP dan laptop harus memakai Wi-Fi yang sama. Tambahkan `--hp` di perintah terakhir:

```bat
.venv\Scripts\python app.py --hp
```

Alamat untuk HP muncul di layar, misalnya `http://192.168.1.5:8000`. Kalau Windows bertanya soal firewall, pilih **Allow access**.

### Menaruh di internet

Di layanan hosting Python, pakai pengaturan ini:

- Build: `pip install -r requirements.txt`
- Start: `uvicorn app:app --host 0.0.0.0 --port $PORT`
- API key diisi di menu environment variables milik hosting, bukan lewat file `.env`.

Di hosting gratis, penyimpanannya biasanya sementara. Kalau server dimulai ulang, data kembali ke data contoh.

### Kalau ada masalah

| Gejala | Coba ini |
| --- | --- |
| `python` tidak dikenali di Windows | Pasang ulang Python dan centang **Add python.exe to PATH**, atau ganti `python` dengan `py` |
| Port 8000 sudah dipakai | Tulis `PORT=8001` di file `.env`, lalu buka alamat dengan 8001 |
| HP tidak bisa membuka | Cek Wi-Fi yang sama, lalu izinkan Python di firewall |
| Bar atas tetap "Parser Cadangan Lokal" padahal key sudah diisi | Simpan `.env`, jalankan ulang aplikasi, lalu ketuk "Tim Cek Ombak" di bar atas untuk melihat alasannya |
| Data berantakan | Tekan **Reset Data Contoh** |

## Contoh pemakaian

Setelah aplikasi terbuka, coba urutan ini. Tekan **Reset Data Contoh** dulu supaya angkanya sama.

1. **Kalimat yang belum jelas.** Tulis `Kopi laku 5, mi tinggal dikit.` AI menjawab: "Kopi laku 5 sudah siap dicatat. Untuk mi instan, sekarang sisanya tinggal berapa bungkus?"
2. **Rekap akhir hari.** Tulis `Hari ini kopi laku 15, mi 12, telur pecah 2, tadi bayar listrik 50rb.` Hasilnya 4 baris: uang masuk 72.000, uang keluar 50.000.
3. **Nota buram.** Pilih "Nota buram". Muncul "Selisih 40.000 dari total nota. Coba cek bagian telur." Isi telurnya 20 dengan harga 40.000, selisihnya jadi 0.
4. **Uang terbatas.** Di tab Stok & Belanja, pilih "Modal hari ini cuma 100 ribu". Kopi dan mi didahulukan, telur ditunda, totalnya 90.000.
5. **Laporan.** Di tab Laporan, tandai tanggal 12–14, buka "Lihat bukti", lalu cetak ringkasannya.

Selain mencatat, coba juga bertanya: `stok kopi berapa` atau `harga telur berapa`.

Dokumentasi API otomatis ada di `/docs`, misalnya <http://127.0.0.1:8000/docs>.

## Akun demo

Tidak perlu login. Setiap browser otomatis mendapat salinan warung contoh sendiri, jadi beberapa orang bisa mencoba bersamaan tanpa saling mengganggu. "Hari ini" di data contoh adalah 30 November 2026.

## Struktur folder

```text
cek-ombak/
├── app.py              # FastAPI dan semua endpoint
├── ai_parser.py        # Memahami kalimat dan nota: Live API + parser cadangan lokal
├── math_engine.py      # Semua hitungan, fungsi murni
├── approval_gate.py    # Satu-satunya modul yang boleh menulis ke database
├── database.py         # Skema SQLite dan fungsi baca
├── seed_data.py        # Data contoh November dan 3 nota contoh
├── templates/index.html
├── static/
│   ├── app.js          # Tampilan dan interaksi
│   ├── styles.css      # Gaya tambahan dan layout cetak 1 halaman
│   └── tailwind-cadangan.js   # Salinan Tailwind, dipakai kalau CDN tidak bisa dibuka
├── uploads/            # Foto nota yang diunggah
├── requirements.txt
├── .env.example
└── README.md
```

## Batasan versi ini

- Fokusnya baru warung. Kolom jenis usaha di database sudah disiapkan untuk petani, nelayan, dan makanan rumahan.
- Belum ada login dan belum ada catatan utang pelanggan.
- Selisih uang di laporan bukan laba bersih.
- Laporan membantu merapikan catatan usaha. Pinjaman tidak dijanjikan pasti cair, karena itu keputusan bank atau lembaga keuangan.

## Lisensi dan ucapan terima kasih

Kode ini memakai [lisensi MIT](LICENSE).

- [FastAPI](https://fastapi.tiangolo.com), [Tailwind CSS](https://tailwindcss.com) (MIT), ikon [Lucide](https://lucide.dev) (ISC), dan font [Poppins](https://fonts.google.com/specimen/Poppins) (OFL)
- Data literasi laporan keuangan UMKM: OJK, dikutip dari detikFinance
- Kode dan dokumentasi dibuat dengan bantuan AI (Claude dari Anthropic) berdasarkan ide, draf tampilan, dan spesifikasi tim
