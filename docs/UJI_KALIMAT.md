# Uji 20 kalimat warung

Diuji 29 Desember 2026 di aplikasi online, dibaca Gemini 3.5 Flash-Lite, dengan data contoh warung (kopi 8, mi 12, telur 15).

Kalimat dan jawabannya ditulis sebelum diuji. Setiap kalimat dicoba satu kali dan tidak ada yang disimpan. Kalimatnya buatan sendiri, jadi ini bukan hasil uji pengguna.

| Pembaca | Kalimat benar | Kejadian benar |
|---|---|---|
| Gemini, di aplikasi online | 18 dari 20 (90%) | 24 dari 26 (92%) |
| Aturan bahasa, tanpa AI | 17 dari 20 (85%) | tidak dihitung |

Kalimat dihitung benar kalau barang, jumlah, jenis kejadian, uang, dan nama pengutangnya sesuai. Kalau jumlahnya memang tidak jelas, jawaban yang benar adalah bertanya.

| # | Kalimat | Jawaban yang benar | Gemini | Tanpa AI |
|---|---|---|---|---|
| 1 | tadi pagi kopi laku 4 sama telur 6 | Kopi terjual 4, Telur terjual 6 | Benar | Benar |
| 2 | jual indomie 3 bungkus | Mi terjual 3 | Benar | Benar |
| 3 | telor pecah 1 pas nata rak | Telur rusak 1 | Benar | Benar |
| 4 | Pak Budi ambil kopi 2 bayar nanti sore | Kopi terjual 2 (utang Pak Budi) | Benar | Benar |
| 5 | bu rina ngutang mie 4 sama telur 5 | Mi terjual 4 (utang Bu Rina), Telur terjual 5 (utang Bu Rina) | Benar | Benar |
| 6 | kulakan telur 1 tray 58 ribu | Telur dibeli 30 (Rp58.000) | Benar | Benar |
| 7 | beli kopi 2 renceng, totalnya 29rb | Kopi dibeli 20 (Rp29.000) | Benar | Meleset |
| 8 | bayar listrik 75 ribu | Listrik biaya (Rp75.000) | Benar | Benar |
| 9 | kopi sisa 3 | Kopi terjual 5 (sisa 3) | Benar | Benar |
| 10 | telur tinggal dikit | Telur terjual (tanya sisa) | Benar | Benar |
| 11 | mi laku lima | Mi terjual 5 | Benar | Benar |
| 12 | telur laku selusin | Telur terjual 12 | Meleset: ditanya 1 selusin isinya berapa | Benar |
| 13 | hari ini jualan mi 2 kopi 3 telur 4 | Mi terjual 2, Kopi terjual 3, Telur terjual 4 | Benar | Benar |
| 14 | kopi laku 4 eh salah 6 | Kopi terjual 6 | Benar | Meleset |
| 15 | mi digigit tikus 2 bungkus | Mi rusak 2 | Benar | Benar |
| 16 | beli plastik 10 ribu | Plastik uang keluar (Rp10.000) | Meleset: ditanya berapa pcs | Benar |
| 17 | ongkos ojek ke pasar 15rb, telur laku 3 | Ongkos ojek biaya (Rp15.000), Telur terjual 3 | Benar | Benar |
| 18 | kopi laku banyak banget | Kopi terjual (tanya jumlah) | Benar | Benar |
| 19 | jual telur 4 biji harganya 3000 sebiji | Telur terjual 4 (Rp12.000) | Benar | Benar |
| 20 | Mas Andi ambil kopi 1 indomie 2, katanya bayar minggu depan | Kopi terjual 1 (utang Mas Andi), Mi terjual 2 (utang Mas Andi) | Benar | Meleset |

## Setelah diperbaiki

Lima bacaan yang meleset sudah dibetulkan dan punya tes otomatis. Tanpa AI, sekarang 20 dari 20 benar. Angka ini tidak dipakai sebagai nilai ketepatan, karena perbaikannya dibuat setelah melihat kalimatnya. Untuk mengukur lagi, pakai 20 kalimat baru.

Nomor 12 dan 16 sudah dicoba ulang dengan Gemini di aplikasi online pada 29 Desember 2026, dan hasilnya benar.
