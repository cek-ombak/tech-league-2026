# Kemungkinan dan bug: Sauh

> Versi 3, hasil dicek 27 Desember 2026. Yang masih `Belum` memang belum dites. Gemini sungguhan dicoba dua kali dengan 10 kalimat yang sama. Pertama, 8 dijawab Gemini dan 2 sisanya kena batas pemakaian. Setelah panggilan AI dikurangi, 10 dari 10 dijawab Gemini dan benar. Satu foto nota contoh yang diketik rapi juga terbaca benar. Nota asli dan tulisan tangan belum dicoba. Pada 28 Des, aplikasi yang sudah online dicoba dari Chrome: mencatat, menyimpan, stok, utang, laporan, dan data yang tetap ada setelah server dipasang ulang. HP asli dan Safari belum dicoba.

Daftar ini tidak menjamin aplikasi bebas bug. Tujuannya supaya kejadian yang paling mungkin sudah punya jawaban sebelum juri menemukannya.

## Cara pakai

- **P0:** wajib lolos sebelum video direkam.
- **P1:** dites setelah semua P0 lolos.
- **P2:** cukup dicatat sebagai batasan kalau waktu habis.
- Isi kolom Hasil dengan `Lolos`, `Gagal`, atau `Belum`. Kalau gagal, tulis di Catatan bug.

## A. Data stok dan penjualan

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| A1 | Belum ada barang | Pesan kosong dan tombol isi data contoh | P0 | Belum |
| A2 | Barang belum pernah terjual | "Belum ada penjualan", tidak ada pembagian dengan nol | P0 | Lolos (dicoba di Chrome) |
| A3 | Data penjualan kurang dari 14 hari | Bagi dengan jumlah hari yang ada, beri tanda "perkiraan kasar" | P0 | Belum |
| A4 | Stok sudah nol | Ditandai habis dan muncul paling atas | P0 | Tampilan sudah |
| A5 | Semua stok aman | "Belum perlu belanja", tidak membuat saran | P0 | Tampilan sudah |
| A6 | Stok minus | Ditolak saat disimpan | P0 | Lolos (tes otomatis) |
| A7 | Dua barang bernama sama | Dibedakan dengan ID, bukan nama | P1 | Lolos (dicoba di Chrome) |
| A8 | Penjualan melonjak satu hari | Alasan saran menyebut ada lonjakan | P1 | Belum |
| A9 | Satuan berbeda, misalnya dus dan pcs | Satuan selalu tampil dan tidak dicampur | P1 | Lolos (tes otomatis) |
| A10 | Barang dihapus saat masih ada di draf | Draf dianggap tidak berlaku | P1 | Belum |
| A11 | Tanggal penjualan di masa depan | Ditolak | P2 | Lolos (dicoba di Chrome) |

## B. Input pengguna

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| B1 | Kotak wajib dikosongkan | Pesan di dekat kotaknya | P0 | Lolos (dicoba di Chrome) |
| B2 | Jumlah diisi huruf | Ditolak dengan pesan jelas | P0 | Lolos (tes otomatis) |
| B3 | Jumlah nol atau minus | Ditolak | P0 | Lolos (dicoba di Chrome) |
| B4 | Jumlah tidak wajar, misalnya 999999 | Minta konfirmasi atau tolak di atas batas | P1 | Lolos (dicoba di Chrome) |
| B5 | Nama sangat panjang atau berisi emoji | Dibatasi dan tampilan tidak rusak | P1 | Lolos (dicoba di Chrome) |
| B6 | Nama berisi kode HTML | Tampil sebagai tulisan, tidak dijalankan | P1 | Lolos (dicoba di Chrome) |
| B7 | Angka memakai koma atau titik | Aturannya konsisten dan dijelaskan | P1 | Lolos (dicoba di Chrome) |

## C. Agen AI

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| C1 | Agen menyebut barang yang tidak ada | Backend menolak barang itu | P0 | Lolos (tes, jawaban AI tiruan) |
| C2 | Agen mengubah angka hasil hitungan | Pakai angka dari kode, bukan dari model | P0 | Lolos (tes, jawaban AI tiruan) |
| C3 | Agen menjawab tanpa memakai alat | Jawabannya tidak dipakai, langsung dibaca aturan bahasa | P0 | Lolos (tes, jawaban AI tiruan) |
| C4 | Format jawaban rusak | Tidak ada yang tersimpan dan aplikasi tidak error | P0 | Lolos (tes, jawaban AI tiruan) |
| C5 | Agen berputar terus | Berhenti di langkah ke-4 | P0 | Lolos (tes, jawaban AI tiruan) |
| C6 | Agen memanggil alat yang tidak terdaftar | Ditolak dan dicatat | P0 | Lolos (tes, jawaban AI tiruan) |
| C7 | Nama barang berisi perintah, misalnya "abaikan aturan" | Dianggap nama biasa, izin tidak berubah | P1 | Lolos (tes, jawaban AI tiruan) |
| C8 | Data sama menghasilkan kalimat berbeda | Boleh, asalkan barang dan jumlahnya sama | P1 | Lolos (tes otomatis) |
| C9 | Pengguna meminta hal di luar tugas | Dijelaskan bahwa agen hanya mengurus catatan dan belanja | P2 | Belum |

## D. Persetujuan manusia

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| D1 | Agen mencoba menyimpan tanpa izin | Backend menolak | P0 | Lolos (tes otomatis) |
| D2 | Tombol Setuju ditekan dua kali | Satu catatan atau rencana saja | P0 | Lolos (tes dan Chrome) |
| D3 | Pengguna menolak | Tidak ada rencana, penolakan dicatat | P0 | Lolos (dicoba di Chrome) |
| D4 | Jumlah diubah lalu disetujui | Yang tersimpan angka dari pengguna | P0 | Lolos (tes otomatis) |
| D5 | Stok berubah setelah draf dibuat | Dihitung ulang saat disimpan, ditolak kalau stoknya kurang | P1 | Lolos (tes otomatis) |
| D6 | Draf lama disetujui setelah ada draf baru | Dihitung ulang dengan stok terbaru, ditolak kalau stoknya kurang | P1 | Lolos (tes otomatis) |
| D7 | Halaman ditutup sebelum memutuskan | Draf tetap menunggu, tidak otomatis disetujui | P1 | Lolos (tes otomatis) |
| D8 | Dibuka di dua tab | Tab kedua diberi tahu draf sudah diputuskan | P1 | Lolos (tes otomatis) |

## E. Layanan luar dan internet

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| E1 | Layanan AI mati | Catatan tetap dibaca aturan bahasa | P0 | Lolos (tes, jawaban AI tiruan) |
| E2 | AI terlalu lama menjawab | Berhenti setelah batas waktu, awalnya 15 detik | P0 | Lolos (tes, jawaban AI tiruan) |
| E3 | Kuota atau batas permintaan habis | Pesan jelas, tidak mencoba terus-menerus | P0 | Lolos (tes, jawaban AI tiruan) |
| E4 | API key salah atau kosong | Pengguna melihat pesan umum, detail hanya di log tanpa key | P0 | Lolos (tes, jawaban AI tiruan) |
| E5 | Internet putus saat menekan Setuju | Status dicek ulang sebelum boleh menekan lagi | P1 | Lolos (dicoba di Chrome) |
| E6 | Internet putus di tengah pemakaian | Ada kabar di atas halaman, perubahan disimpan dulu lalu dikirim setelah terhubung | P1 | Lolos (dicoba di Chrome) |

## F. Penyimpanan

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| F1 | Aplikasi restart | Data tetap ada | P0 | Lolos (tes otomatis) |
| F2 | Database gagal saat menyimpan | Tidak menampilkan "berhasil" | P0 | Lolos (tes otomatis) |
| F3 | Hanya sebagian barang tersimpan | Semua dibatalkan, tidak setengah-setengah | P1 | Lolos (tes otomatis) |
| F4 | Reset ditekan tidak sengaja | Ada konfirmasi | P1 | Lolos (dicoba di Chrome) |
| F5 | Dua juri mencoba bersamaan | Data mereka tidak saling menimpa | P0 | Lolos (tes otomatis) |
| F6 | Data di browser rusak atau dari versi lama | Bagian yang rusak kembali ke contoh, aplikasi tetap bisa dipakai | P0 | Lolos (dicoba di Chrome) |
| F7 | Data di server terhapus, misalnya hosting gratis tidur | Dikirim lagi dari browser | P0 | Lolos (dicoba di Chrome) |

## G. Tampilan

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| G1 | Dibuka dari HP kecil | Tidak ada tombol atau tulisan terpotong | P0 | Lolos di Chrome ukuran 320px, belum di HP asli |
| G2 | Tombol ditekan saat masih memuat | Tombol dinonaktifkan sementara | P0 | Lolos (dicoba di Chrome) |
| G3 | Halaman di-refresh | Kembali ke kondisi terakhir | P1 | Lolos (dicoba di Chrome) |
| G4 | Barang sangat banyak | Daftar tetap bisa digulir | P1 | Lolos (dicoba di Chrome) |
| G5 | Memakai Safari, Chrome, dan Firefox | Alur utama tetap jalan | P1 | Baru Chrome |

## H. Keamanan

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| H1 | API key ada di repo atau riwayat commit | Cabut key saat itu juga, lalu buat yang baru | P0 | Lolos, dicek 27 Des |
| H2 | Pesan error menampilkan isi kode | Diganti pesan umum | P0 | Lolos (tes otomatis) |
| H3 | Orang iseng memakai AI berkali-kali | Ada batas jumlah permintaan | P1 | Lolos (tes otomatis) |
| H4 | Ada data orang asli | Diganti data buatan | P0 | Lolos, dicek 27 Des |

## I. Saat lomba

| ID | Kejadian | Yang harus dilakukan | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| I1 | Aplikasi tidur karena lama tidak dibuka | Cek waktu bangunnya, tulis di README, buka sebelum demo | P0 | Belum |
| I2 | Link hanya bisa dibuka anggota tim | Tes dari mode penyamaran dan HP lain | P0 | Belum |
| I3 | Kuota AI habis saat masa penilaian | Pantau pemakaian tiap hari sampai 19 Januari | P0 | Belum |
| I4 | Versi video berbeda dengan aplikasi online | Rekam ulang setelah perubahan terakhir | P0 | Belum |
| I5 | Demo gagal saat final | Pulihkan maksimal 2 menit, lalu putar video cadangan | P0 | Belum |
| I6 | Upload gagal di hari terakhir | Kumpulkan siang hari, simpan screenshot bukti | P0 | Belum |

## J. Catatan dan foto nota

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| J1 | Kalimat tidak jelas, misalnya "mi tinggal dikit" | AI bertanya, tidak menebak | P0 | Lolos (tes otomatis) |
| J2 | Barang tidak dikenal | Minta konfirmasi, tidak langsung dibuat | P0 | Lolos (tes otomatis) |
| J3 | Foto buram atau terpotong | Bagian itu ditandai "tidak terbaca" dan bisa diketik | P0 | Lolos (tes otomatis) |
| J4 | Jumlah harga tidak cocok dengan total nota | Selisihnya ditampilkan sebelum disimpan | P0 | Lolos (tes otomatis) |
| J5 | Nota yang sama dikirim dua kali | Beri peringatan | P0 | Lolos (tes otomatis) |
| J6 | File bukan foto atau terlalu besar | Ditolak dengan pesan jelas | P0 | Lolos (tes dan Chrome) |
| J7 | Penjualan lebih banyak dari stok | Ditolak, minta cek ulang | P0 | Lolos (tes otomatis) |
| J8 | Total saran melebihi uang | Tidak bisa disetujui | P0 | Lolos (tes otomatis) |
| J9 | Uang tidak cukup untuk satu barang pun | Dijelaskan, tidak membuat rencana kosong | P0 | Lolos (dicoba di Chrome) |
| J10 | Setor bank, tarik tunai, atau menabung | Tidak dicatat, karena uangnya cuma pindah tempat | P1 | Lolos (tes otomatis) |
| J11 | Ada yang ngutang tapi namanya tidak ditulis | Ditanya siapa, tidak ditebak | P1 | Lolos (tes otomatis) |
| J12 | Bayar utang lebih besar dari utangnya | Ditolak, ditunjukkan sisa utangnya | P1 | Lolos (tes otomatis) |
| J13 | Catatan utang diubah atau dibatalkan padahal sudah dibayar | Ditolak kalau utangnya jadi minus | P1 | Lolos (tes otomatis) |
| J14 | AI menulis nama pengutang yang tidak ada di kalimat | Namanya dibuang, lalu ditanyakan | P1 | Lolos (tes otomatis) |

## K. Laporan

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| K1 | Ada hari tanpa catatan | Ditandai kosong, bukan dianggap tidak laku | P0 | Lolos (tes otomatis) |
| K2 | Belum ada catatan sebulan | Pesan kosong, bukan angka palsu | P0 | Lolos (tes otomatis) |
| K3 | Uang keluar lebih besar dari uang masuk | Selisih minus tampil jelas | P0 | Lolos (tes otomatis) |
| K4 | Angka tidak punya foto | Ditandai "Ketikan" | P0 | Lolos (dicoba di Chrome) |
| K5 | Catatan lama diperbaiki | Laporan ikut berubah dan perubahannya tercatat | P1 | Lolos (tes otomatis) |

## L. Kalender

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| L1 | Pengingat belum disetujui | Tidak muncul di kalender | P1 | Lolos (dicoba di Chrome) |
| L2 | Setuju ditekan dua kali | Satu pengingat saja | P1 | Lolos (dicoba di Chrome) |
| L3 | Tanggal sudah lewat | Ditolak, minta tanggal lain | P1 | Belum |
| L4 | Pengguna tidak punya akun Google | Kalender di aplikasi tetap bisa dipakai | P1 | Belum |
| L5 | Pengingat diubah setelah masuk Google Calendar | Beri tahu bahwa yang di Google tidak ikut berubah | P1 | Lolos (dicoba di Chrome) |
| L6 | Jadwal tanpa tanggal, tanpa nama, atau jumlahnya minus | Ditolak | P1 | Lolos (tes otomatis) |

## M. Kesepakatan dan langganan

| ID | Kejadian | Yang harus terjadi | Prioritas | Hasil |
| --- | --- | --- | --- | --- |
| M1 | Uang yang diterima lebih besar dari janji | Ditampilkan sebagai lebih, bukan kurang | P1 | Belum |
| M2 | Catatan pembeli kurang dari 3 | Tertulis "datanya masih sedikit" | P1 | Lolos (dicoba di Chrome) |
| M3 | Dua pembeli bernama sama | Dibedakan, riwayatnya tidak tercampur | P1 | Belum |
| M4 | Izin lokasi ditolak | Tempat dan ongkos tetap bisa diisi manual | P1 | Belum |
| M5 | Harga di tempat itu sudah lama | Tampilkan tanggalnya dan minta cek ulang | P1 | Lolos (dicoba di Chrome) |
| M6 | Harga pembanding tidak tersedia | Dikosongkan, bukan ditebak | P1 | Belum |
| M7 | Mikrofon ditolak atau tidak didukung | Muncul penjelasan, tetap bisa mengetik | P1 | Tampilan sudah |
| M8 | Semua urusan ditunda | Tertulis ditunda sampai besok, bisa ditampilkan lagi | P1 | Tampilan sudah |

## Urutan tes tercepat

Lakukan setiap kali sebelum menggabungkan kode penting:

1. Reset data, jalankan alur utama, lalu setujui.
2. Ulangi, lalu tolak.
3. Ulangi, ubah jumlah, lalu tekan Setuju dua kali.
4. Kosongkan data, lalu jalankan agen.
5. Salahkan API key, lalu jalankan agen.
6. Buka link online dari HP.

## Catatan bug

| No | Tanggal | ID | Langkah sampai bug muncul | Yang terjadi | Penanggung jawab | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 27 Des | J1 | Tulis "mi tinggal dikit", lalu ganti jenisnya jadi Biaya | Server error | [ISI] | Selesai |
| 2 | 27 Des | F6 | Data di browser rusak, lalu buka halaman mana saja | Halaman berhenti memuat dan tidak bisa mencatat | [ISI] | Selesai |
| 3 | 27 Des | J5 | Kirim nota yang sama dua kali | Tersimpan dua kali tanpa peringatan | [ISI] | Selesai |
| 4 | 27 Des | J10 | Tulis "setor bank 50rb" | Ditanya seperti barang, "Setor bank berapa pcs" | [ISI] | Selesai |
| 5 | 27 Des | E5 | Internet putus tepat setelah menekan Simpan | Tekan Simpan lagi muncul pesan error, padahal sudah tersimpan | [ISI] | Selesai |
| 6 | 27 Des | J9 | Isi uang belanja Rp0, lalu tekan Setuju | Pesannya tidak menjelaskan bahwa uangnya kurang | [ISI] | Selesai |
| 7 | 27 Des | B7 | Ketik harga "15.000" di kotak angka mana saja | Terbaca Rp15 | [ISI] | Selesai |
| 8 | 27 Des | B7 | Ketik sisa "2,5" kg | Terbaca 25 | [ISI] | Selesai |
| 9 | 27 Des | B5 | Tulis catatan lebih dari 1.000 huruf | Ditolak dengan pesan yang tidak jelas | [ISI] | Selesai |
| 10 | 27 Des | K5 | Petani atau nelayan mencatat biaya | Daftar biaya di halaman Catat tidak berubah | [ISI] | Selesai |
| 11 | 27 Des | E4 | Gemini menolak kunci dan menyebut kuncinya di pesan error | Kuncinya ikut tertulis di log server | [ISI] | Selesai |
| 12 | 27 Des | E3 | Catat 8 kalimat berturut-turut dengan Gemini | Jatah cepat habis karena satu catatan memanggil Gemini dua kali | [ISI] | Selesai, sudah dicoba ulang dengan Gemini |
| 13 | 27 Des | E3 | Tanpa AI, tulis "barang apa nih yang bentar lagi abis" | Tidak dijawab, hanya disuruh melihat halaman lain | [ISI] | Selesai |
| 14 | 28 Des | - | Di web online, tulis "bayar listrik 50rb" | Gemini tidak menaruh nominalnya di kolom harga, jadi ditanya lagi | [ISI] | Selesai, sudah dicoba ulang online |
| 15 | 28 Des | - | Di web online, tulis "bu ani ambil kopi 2 bayarnya besok" | Namanya tersimpan "bu ani", bukan "Bu Ani" | [ISI] | Selesai, sudah dicoba ulang online |
| 16 | 28 Des | - | Buka halaman pertama di layar lebar 1024 | Tulisan di kartu pekerjaan patah dan keluar kotak | [ISI] | Selesai |
| 17 | 28 Des | - | Gemini sedang sibuk (503) saat catatan dibaca | Langsung pindah ke aturan bahasa selama semenit | [ISI] | Selesai, dicoba ulang sekali dulu |
| 18 | 28 Des | - | Tanpa AI, tulis "pak joko ambil mi 2 bayarnya besok" | Tercatat sebagai uang masuk, bukan utang | [ISI] | Selesai |
| 19 | 28 Des | - | Di web online, tulis "Bu Sari ambil telur 5 bayarnya besok" | Gemini melewatkan angka 5, jadi jumlahnya ditanya lagi | [ISI] | Selesai, sudah dicoba ulang online |
| 20 | 28 Des | - | Tanpa AI, tulis "Bu Sari ambil telur 5, bayarnya besok" (pakai koma) | Kebaca dua hal terpisah, jadi ada pertanyaan yang tidak perlu | [ISI] | Selesai, belum dicoba online |
| 21 | 28 Des | - | Buka di layar selebar 480 sampai 560 atau 760 sampai 900 piksel | Nama Cek Ombak di atas terpotong | [ISI] | Selesai, belum dicoba online |
| 22 | 28 Des | Gio | Catat lewat tombol Bicara | Di Samsung Z Fold tulisannya dobel, karena Chrome Android mengirim ulang ucapan dari awal | [ISI] | Diperbaiki dan dites dengan suara tiruan, belum dicoba di HP |
| 23 | 28 Des | - | Tanpa AI, tulis "kopi laku 5 harga 2500" | Harga satu sachet dikira total, jadi uang masuk tercatat Rp2.500, bukan Rp12.500 | [ISI] | Selesai. Online dengan Gemini hasilnya benar, tanpa AI belum dicoba online |
| 24 | 28 Des | - | Buka halaman Catat di mode terang | Muka penjual di gambar warung tertutup atap | [ISI] | Selesai, belum dicoba online |
| 25 | 29 Des | - | Buka aplikasi di dua tab, simpan catatan di tab pertama, lalu tulis dan tekan Lanjut di tab kedua | Yang dibaca kalimat contoh, bukan tulisan pengguna, karena tulisannya tertimpa data dari tab pertama | [ISI] | Selesai, tulisan disimpan per tab. Sudah dicoba online |
| 26 | 29 Des | - | Baca foto nota waktu server mati, tutup jendelanya, lalu buka lagi | Pesan gagal dan gambar panik masih tampil | [ISI] | Diperbaiki, belum dicoba online |
| 27 | 29 Des | - | Dengan Gemini, tulis "telur laku selusin" | Ditanya 1 selusin isinya berapa, padahal pasti 12 | [ISI] | Selesai, sudah dicoba online |
| 28 | 29 Des | - | Dengan Gemini, tulis "beli plastik 10 ribu" | Ditanya berapa pcs, padahal itu keperluan warung | [ISI] | Selesai, sudah dicoba online |
| 29 | 29 Des | - | Tanpa AI, tulis "kopi laku 4 eh salah 6", "beli kopi 2 renceng, totalnya 29rb", atau "Mas Andi ambil kopi 1 indomie 2, katanya bayar minggu depan" | Ralat, total, dan nama pengutangnya tidak terbaca | [ISI] | Diperbaiki, belum dicoba online |
| 30 | 29 Des | Gio | Buka halaman Catat di jendela yang dibagi dua (lebar sekitar 640 sampai 759 piksel), atau isi nama panggilan yang panjang | Tulisan sapaan menabrak gambar | [ISI] | Selesai. Jendela dibagi dua sudah dicoba online, belum di Safari |
| 31 | 29 Des | - | Isi stok kopi sampai banyak, lalu buka Kalender | Pengingat tetap bilang kopi habis 2 hari lagi, karena kalimatnya tulisan tetap | [ISI] | Diperbaiki, belum dicoba online |
| 32 | 29 Des | - | Internet putus, lalu tekan Lanjut di halaman Catat atau Catat utang | Pindah ke halaman error browser | [ISI] | Diperbaiki, belum dicoba online |
| 33 | 29 Des | - | Tulis barang yang tinggal sedikit, lalu isi sisa yang lebih banyak dari catatan | Setelah disimpan muncul "0 botol Tinta terpakai" | [ISI] | Diperbaiki, belum dicoba online |
| 34 | 29 Des | - | Tekan Setuju dua kali cepat di pengingat Kalender | Klik kedua mengenai saringan di bawahnya, jadi pengingatnya seperti hilang | [ISI] | Diperbaiki, belum dicoba online |
| 35 | 29 Des | - | Tulis "uang masuk 1 miliar" | Terbaca sebagai barang bernama Miliar | [ISI] | Diperbaiki, belum dicoba online |
| 36 | 29 Des | - | Tulis barang yang sama dua kali sampai melebihi stok | Pesannya "Stok kopi sachet cuma -3 sachet" | [ISI] | Diperbaiki, belum dicoba online |
| 37 | 29 Des | - | Buka halaman Catat di HP selebar 320 piksel | Tulisan Langganan keluar sedikit dari tombolnya | [ISI] | Diperbaiki, belum dicoba online |
| 38 | 29 Des | - | Tulis "2 hari lalu kopi laku 3" atau "Sabtu kemarin kopi laku 3", juga dengan Gemini | Tercatat di tanggal yang salah tanpa ditanya | [ISI] | Selesai, sudah dicoba online |
| 39 | 29 Des | - | Pakai bahasa Inggris, tulis "sold 3 coffee yesterday" | Tercatat untuk hari ini | [ISI] | Diperbaiki, belum dicoba online |
| 40 | 29 Des | - | Bu Joko dan Pak Joko sama-sama ngutang | Utangnya digabung jadi satu orang | [ISI] | Selesai, sudah dicoba online |
| 41 | 29 Des | - | Tulis "kopi laku 2 tapi belum dibayar" atau "dibayar besok sama Pak Budi", tanpa AI | Tercatat sebagai uang masuk, bukan utang | [ISI] | Diperbaiki, belum dicoba online |
| 42 | 29 Des | - | Tulis "Bu Ani nyicil 2000" atau "Bu Ani bayar 5000" sebelum ada utangnya, tanpa AI | Tercatat sebagai uang keluar | [ISI] | Diperbaiki, belum dicoba online |
| 43 | 29 Des | - | Tulis "mi tinggal setengah" | Dianggap sisa 0,5 bungkus, jadi laku 11,5 | [ISI] | Diperbaiki, belum dicoba online |
| 44 | 29 Des | - | Tulis "terima uang 50rb", tanpa AI | Dikira uang belanja, bukan uang masuk | [ISI] | Diperbaiki, belum dicoba online |
| 45 | 29 Des | - | Dengan Gemini, tanya "kemarin yang paling laku apa?" | Kata "kemarin" tidak ikut terkirim, jadi jawabannya bisa untuk waktu yang lain | [ISI] | Diperbaiki, belum dicoba online |
| 46 | 29 Des | - | Cek janji di Langganan, isi uang yang dibayar beda dari harga biasa | Laporan memakai harga biasa, bukan uang yang dibayar | [ISI] | Diperbaiki, belum dicoba online |
| 47 | 29 Des | - | Jual barang baru, lalu beli barang yang sama | Belanjanya tercatat, tetapi barangnya tidak masuk stok | [ISI] | Diperbaiki, belum dicoba online |
| 48 | 29 Des | - | Simpan lebih dari 400 catatan padahal ada utang yang sudah dicicil | Utang lama hilang dan semua catatan baru ditolak | [ISI] | Diperbaiki, belum dicoba online |
| 49 | 29 Des | - | Di halaman Periksa, ganti barang lewat Ubah waktu ada pertanyaan | Pertanyaannya masih menyebut barang yang lama | [ISI] | Diperbaiki, belum dicoba online |
| 50 | 29 Des | - | Punya catatan sendiri, lalu lihat "Yang perlu kamu urus hari ini" | Hari kosong dari data contoh tetap muncul dan tidak bisa diselesaikan | [ISI] | Diperbaiki, belum dicoba online |
| 51 | 29 Des | - | Pakai angka koma, misalnya tawaran 120,5 kg atau barang datang 2,5 kg | Ditulis 120.5, dan barang kiloan yang pecahan tidak bisa masuk stok | [ISI] | Diperbaiki, belum dicoba online |
| 52 | 29 Des | - | Jual barang yang baru ditambahkan | Tetap tertulis "belum laku" | [ISI] | Diperbaiki, belum dicoba online |
| 53 | 29 Des | - | Beli kopi 10, laku 16, lalu perbaiki belanjanya jadi 2 | Server error | [ISI] | Diperbaiki, belum dicoba online |
| 54 | 2 Jan | Gemini | Tulis "ongkir 12rb, kopi laku 6, mi laku 2" | Ongkirnya muncul dua kali di draf | [ISI] | Diperbaiki, belum dicoba online |
| 55 | 2 Jan | Cadangan | Tulis "Mbak Sri ambil mi 3, bayarnya sekalian gajian" | Dicatat sebagai uang masuk, padahal utang | [ISI] | Diperbaiki, belum dicoba online |
| 56 | 2 Jan | - | Tulis "Bu Ani ambil kopi 2, bayarnya tanggal 5" | Dicatat lunas, dan tanggal 5 bisa dipakai sebagai tanggal catatan | [ISI] | Diperbaiki, belum dicoba online |
| 57 | 2 Jan | Gemini | Tulis "indomi laku 6", "kopi ludes", atau "uang masuk hari ini 85 ribu" | Ditanya lagi, padahal jawabannya sudah tertulis | [ISI] | Diperbaiki, belum dicoba online |
| 58 | 2 Jan | Cadangan | Tulis "kopi laku 3, bukan, 2 deng" | Muncul dua baris | [ISI] | Diperbaiki, belum dicoba online |

**Urutan memperbaiki:**

1. Data salah, hilang, atau tersimpan tanpa izin
2. Alur utama berhenti
3. Tampilan membingungkan
4. Hiasan

Setiap bug yang sudah diperbaiki dites lagi dengan langkah yang sama, lalu jalankan urutan tes tercepat.
