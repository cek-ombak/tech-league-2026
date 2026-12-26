# [NAMA APLIKASI]

Membantu usaha kecil dan pekerjaan sehari-hari mencatat dengan bahasa sehari-hari, lalu memakai catatannya untuk keputusan harian dan laporan usaha.

**Tim Cek Ombak:** Gio, Mario, Maxi
**Lomba:** Tech League 2026, Software Development
**Aplikasi:** [LINK]
**Video demo:** [LINK]

> **Status: prototipe tampilan.** Agen AI dan database belum tersambung, dan semua angka adalah data contoh. Bagian [ISI] dilengkapi sebelum dikumpulkan.

## Key Features

Yang sudah bisa dicoba sebagai prototipe:

- Tujuh pilihan pekerjaan, termasuk menulis pekerjaan sendiri
- Bahasa Indonesia dan Inggris
- Catat, Periksa, Laporan, Kalender, dan Riwayat untuk semua pekerjaan
- Perbandingan tawaran pembeli untuk petani dan nelayan
- Saran belanja contoh yang bisa disetujui, diubah, atau ditolak
- Batas belanja sesuai uang yang tersedia
- Tombol untuk membuka Google Calendar dengan jadwal yang sudah terisi

Yang akan dibuat: [ISI setelah benar-benar jalan. Rencananya ada di `docs/PRODUCT.md`]

## Tech Stack

| Bagian | Teknologi |
| --- | --- |
| Tampilan | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Model AI | [ISI] |
| Database | [ISI] |
| Hosting | [ISI] |

## Prerequisites

- Python 3.10 atau lebih baru
- Git
- API key [ISI layanan], setelah AI disambungkan

## Environment Variables

Kerangka saat ini jalan tanpa file `.env`. Setelah AI dan database disambungkan, salin `.env.example` menjadi `.env`. Jangan di-commit.

| Nama | Fungsi | Wajib |
| --- | --- | --- |
| `AI_API_KEY` | Kunci layanan AI | Belum dipakai |
| `DATABASE_URL` | Alamat database | Belum dipakai |

## Getting Started

```bash
git clone https://github.com/cek-ombak/tech-league-2026.git
cd tech-league-2026
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

Buka http://127.0.0.1:8000. Di Windows, aktifkan dengan `.venv\Scripts\activate`.

Menjalankan tes:

```bash
pytest
```

Tes hitungan masih berstatus `xfail` karena `backend/hitung.py` belum diisi.

## Usage Example

1. Pilih **Warung**, lalu tekan **Mulai**. Di halaman Catat, tekan **Lanjut**.
2. Isi jumlah mi yang ditanyakan, lalu tekan **Simpan**.
3. Buka saran belanja, ubah jumlahnya kalau perlu, lalu tekan **Setuju**.

[ISI screenshot tampilan terbaru]

## Demo Credentials

Tidak perlu login.

## License dan Acknowledgments

**Lisensi:** [ISI]

**Library dan aset:**

| Nama | Lisensi |
| --- | --- |
| FastAPI | MIT |
| Uvicorn | BSD-3-Clause |
| pytest | MIT |
| HTTPX | BSD-3-Clause |
| Poppins | SIL Open Font License 1.1 |

**Pemakaian AI:** Claude dipakai untuk usulan ide, draf dokumen, desain dan kode prototipe tampilan, serta kerangka backend dan tes. Antigravity dipakai untuk perbaikan tampilan. [ISI alat lain, samakan dengan surat orisinalitas]
