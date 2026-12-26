# Mulai dari sini

## Lihat tampilannya dulu

Di Mac, klik dua kali `jalankan.command`. Pertama kali butuh internet dan sekitar satu menit. Kalau Mac menolak, klik kanan filenya lalu pilih Open.

Membuka `frontend/index.html` langsung hanya memperlihatkan tampilannya. Catatan tidak bisa dibaca tanpa server.

## Isi folder

| Folder atau file | Isinya |
| --- | --- |
| `frontend/` | Sembilan halaman aplikasi, gambar, dan data contoh |
| `backend/` | Server: membaca, menghitung, menyimpan, dan laporan |
| `tests/` | Tes otomatis |
| `desain/` | Gambar rancangan pertama, tampilannya sudah berbeda |
| `docs/` | Rencana, fitur, desain, dan kemungkinan bug |
| `AGENTS.md` | Aturan ngoding untuk tim dan alat AI |

**Urutan baca:** `docs/PROJECT_BRIEF.md`, `docs/PRODUCT.md`, lalu bagianmu di `docs/PLANS.md`.

## Ambil proyeknya

```bash
git clone https://github.com/cek-ombak/tech-league-2026.git
```

Buka folder `tech-league-2026` di Antigravity atau VS Code.

## Menjalankan server

```bash
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python jalankan.py
```

Buka http://127.0.0.1:8000. Berhenti dengan Ctrl+C.

## Mulai dari bagian masing-masing

- **Tampilan (Gio):** warna di bagian atas `frontend/style.css`, halaman Periksa dan Laporan di `frontend/periksa.js`.
- **Backend:** mulai baca dari `backend/main.py`. Kata yang belum dikenal ditambahkan di bagian 1 `backend/ai_parser.py`, lalu buat tesnya di `tests/test_baca.py`.
- **Produk:** wawancara pemilik warung, lalu isi bagian 2 di `docs/PROJECT_BRIEF.md`.

## Cara kerja harian

```bash
git switch main
git pull
git switch -c nama-fitur       # contoh: layar-foto
# ngoding, lalu tes
git add nama-file
git commit -m "Tambah layar foto nota"
git push -u origin nama-fitur
```

Buka GitHub, buat Pull Request, dan minta satu anggota lain mengecek sebelum digabung.

## Jangan dilakukan

- Meng-upload `.env`, API key, atau password. Repo ini publik.
- Mengubah `main` langsung setelah upload pertama.
- Menggabungkan kode yang belum pernah dijalankan.

## Kalau mentok

Coba sendiri maksimal 45 menit. Setelah itu kirim ke grup: yang mau dilakukan, pesan error lengkap, dan yang sudah dicoba.
