# Design: Sauh

Versi 2, mengikuti prototipe di folder `frontend/`. Folder `desain/` berisi gambar rancangan pertama, jadi tampilannya sudah berbeda.

## Prinsip

1. **Satu layar, satu tujuan.** Pengguna selalu tahu harus menekan apa.
2. **AI menyarankan, manusia memutuskan.** Yang belum disimpan harus terlihat jelas.
3. **Bahasa sehari-hari.** Tulis "Stok hampir habis", bukan "Low inventory".
4. **Nyaman di HP.** Tombol besar, tulisan gelap di latar terang.

## Halaman

| Halaman | File | Tujuan | Tombol utama |
| --- | --- | --- | --- |
| Pembuka (F25, F11) | `mulai.html` | Menyapa, lalu memilih nama panggilan dan jenis usaha | Mulai |
| Catat | `index.html` | Menulis kejadian hari ini | Lanjut |
| Periksa | `periksa.html` | Membetulkan bacaan AI | Simpan |
| Belanja | `saran.html` | Memutuskan saran belanja | Setuju |
| Tawaran (F12) | `tawaran.html` | Membandingkan pembeli, khusus petani dan nelayan | Pilih pembeli |
| Laporan | `laporan.html` | Melihat uang masuk, keluar, dan bukti | Menjawab hari kosong |
| Kalender (F23) | `kalender.html` | Melihat 7 hari terdekat, jadwal, dan pengingat. Tampilan sebulan bisa dibuka | Setuju |
| Langganan (F28, F29, F30) | `langganan.html` | Membandingkan tempat atau pembeli, menyimpan janji, dan mengeceknya | Barangnya sudah datang |
| Riwayat (F9) | `riwayat.html` | Melihat catatan, langkah AI, dan keputusan | Tidak ada |

Foto nota (F2) berupa jendela kecil di halaman Catat. Reset data (F10) ada di halaman Riwayat supaya tidak tertekan tanpa sengaja.

**Istilah tiap usaha** ada di `frontend/data-contoh.js`. Untuk mengubah sapaan, contoh kalimat, atau angka, cukup ubah di sana.

**Halaman Langganan** dan hitungannya ada di `frontend/langganan.js`, termasuk data contohnya.

**Nama aplikasi** dan bahasa diatur di `frontend/bahasa.js`. Tulisan baru harus punya dua bahasa: `L("Simpan", "Save")` di JavaScript, atau `data-en="Save"` di HTML.

**Sapaan** mengikuti jam di HP: pagi, siang, sore, atau malam.

## Gambar

- Gambar suasana ada di `frontend/gambar/`: warung, kebun, laut, dapur, klinik, kantor, dan kota. Semuanya SVG buatan sendiri dengan bantuan Claude, bukan salinan dari desain lain.
- Langit di bagian atas dibiarkan kosong supaya sapaan tetap terbaca.
- Warna cerah sesuai pilihan Gio. Tetap untuk orang dewasa: wajah orangnya polos, tanpa konfeti atau emoji. Maskotnya satu saja, kapten camar, dengan beberapa baju.
- Referensi gaya: aplikasi dengan ilustrasi suasana dan lembar putih melengkung. Yang diambil gayanya, bukan gambarnya.
- Setelah catatan disimpan, muncul layar "Catatan sudah disimpan" supaya pengguna yakin.
- Animasi mati otomatis kalau pengguna memilih "kurangi gerakan" di HP.
- Camar bergerak pelan: napas, kedip, sayap, ekor, dan barang yang dibawa. Geraknya ada di dalam file `frontend/gambar/maskot/*.svg`, jadi halaman tidak perlu kode tambahan. Di halaman pertama ia melompat masuk, lalu balon sapaannya menyusul.

## Mudah dipakai orang tua

- Satu halaman punya satu tombol kuning, yaitu langkah berikutnya.
- Tombol memakai kata kerja yang jelas: "Simpan", "Setuju", "Lanjut".
- Ikon selalu ditemani tulisan.
- Di halaman Catat, kotak nulis harus langsung kelihatan. Urusan hari ini cukup satu baris, dan gambar suasananya lebih pendek dari halaman lain.
- Tulisan dipisah dengan koma atau titik dua, bukan titik tengah. Link diberi garis bawah, bukan panah.
- Label "Data contoh" cukup sekali di satu layar.
- Hindari istilah seperti database, browser, prototipe, dan input.
- Tindakan yang menghapus selalu ditanya lagi.

**Cara mengetes:** minta 2-3 orang tua mencatat satu penjualan, menyetujui belanja, lalu mencari catatan kemarin. Jangan dibantu. Catat di tombol mana mereka berhenti.

## Warna

Diatur di bagian atas `frontend/style.css`.

| Fungsi | Warna |
| --- | --- |
| Utama, link, menu | `#1F7A45` hijau |
| Tombol langkah berikutnya | `#FFCB3A` kuning |
| Yang perlu diurus | `#C9EBF7` biru langit |
| Uang di laporan | `#BFE9E0` tosca |
| Aplikasi bertanya | `#FFF0BF` kuning muda |
| Mendesak | `#FFE3B5` dengan tulisan `#7A4300` |
| Latar | `#E9F6E7` hijau mint |
| Kartu | `#FFFFFF` |
| Tulisan | `#1D2B20` |

**Laptop:** mulai lebar 1000 piksel, isi dibagi dua kolom dan sapaan pindah ke kiri gambar. Halaman pertama memakai gambar setinggi layar. Pintasan Langganan, Utang, dan Riwayat naik ke atas mulai lebar 760 piksel, supaya kelihatan tanpa menggulir.

**Mode gelap**

| Fungsi | Warna |
| --- | --- |
| Latar | `#10151E` |
| Kartu | `#1A212D` |
| Yang perlu diurus, uang di laporan | `#1C3A5C` biru |
| Tombol langkah berikutnya | `#FFC93C` kuning |
| Pilihan yang aktif | `#F3F6FA` putih |
| Label | `#C6EBAE` hijau muda, `#FFE08A` kuning, `#FFCB94` oranye muda, `#FFB4AB` merah muda, `#343E4E` abu |
| Tulisan | `#F3F6FA` |

Gambar suasana di atas halaman sama di dua mode: tiap pekerjaan punya pulau melayang sendiri di atas laut. Versi siangnya di `frontend/gambar/siang/` dan versi malamnya di `frontend/gambar/malam/`, bedanya hanya langit dan warnanya. Pulaunya bergerak pelan, dan diam kalau pengguna mengurangi animasi di perangkatnya. Matahari dan bulan ada di tempat yang sama. Bulannya purnama, tanpa bintang dan bukan sabit, supaya tidak terkesan tema hari raya. Gambar kecil di pilihan pekerjaan tetap memakai `frontend/gambar/`. Kulit orang di semua gambar dibuat cerah.

**Logo dan maskot:** camar bertopi kapten yang membawa nota bercentang. Logonya `frontend/gambar/logo.svg` tanpa latar (di bagian atas halaman dan tab browser), `logo-180.png` berlatar hijau muda untuk layar utama iPhone, karena iPhone tidak menerima ikon tembus pandang, dan maskotnya di `frontend/gambar/maskot/`. Ada tujuh baju, satu untuk tiap pekerjaan, dan delapan ekspresi:

| Ekspresi | Munculnya |
| --- | --- |
| Menyapa | Halaman pertama. Setelah pekerjaan dipilih, bajunya ikut pekerjaan itu |
| Membaca, naik perahu | Catatan atau nota sedang dibaca |
| Bertanya | Ada yang belum jelas di halaman Periksa |
| Mendengar | Tombol Bicara sedang aktif |
| Memotret | Jendela foto nota |
| Senang | Pertanyaan sudah terjawab dan catatan sudah disimpan |
| Aduh | Koneksi putus, AI gagal, atau nota tidak terbaca |
| Tidur | Riwayat atau laporan masih kosong |

Jangan dipakai di tempat lain. Pesan kecil cukup tulisan, dan halaman yang berisi angka dibiarkan bersih. Dua-duanya SVG buatan sendiri dengan bantuan Claude.

- Tulisan di atas kuning memakai warna gelap, karena putih kurang terbaca.
- Jangan mengandalkan warna saja. Tanda kalender juga berbeda bentuk.

**Huruf:** Poppins dari Google Fonts, lisensi SIL Open Font License.

## Ukuran

- Lima ukuran tulisan: 14, 16, 18, 22, dan 28px. Tulisan isi 18px.
- Tombol 56px, tombol tambah dan kurang 50px.
- Lebar maksimal 980px. Mulai 760px, isi halaman menjadi dua kolom dan menu pindah ke atas.

## Kondisi tampilan

| Kondisi | Yang ditampilkan |
| --- | --- |
| Memuat | "AI sedang membaca catatanmu..." |
| Kosong | "Belum ada barang. Pakai data contoh?" |
| Stok aman | "Stok aman, belum perlu belanja." |
| AI ragu | Pertanyaan singkat, misalnya "Mi tinggal berapa?" |
| Foto buram | "Bagian ini tidak terbaca. Isi manual, ya." |
| Uang kurang | "Uangnya belum cukup. Kurangi jumlahnya dulu." |
| Error AI | "AI belum bisa dihubungi. Coba lagi, ya." |
| Berhasil | "Rencana tersimpan." |
| Ditolak | "Saran ditolak. Tidak ada yang disimpan." |

## Poster

- Ukuran 1080 x 1350 piksel.
- Isi: nama aplikasi, nama tim dan anggota, masalah, fitur utama, gambar aplikasi, dan QR.
- QR harus membuka aplikasi tanpa login. Tes dari HP yang bukan milik tim.

## Cek sebelum selesai

- [ ] Terbaca di HP kecil dan di tempat terang
- [ ] Tidak ada istilah teknis untuk pengguna
- [ ] Semua kondisi tampilan sudah dicoba
- [ ] Orang di luar tim bisa menyelesaikan alur tanpa dibantu
