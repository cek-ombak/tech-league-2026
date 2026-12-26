"""Daftar alat yang boleh dipakai agen AI. Alat di luar daftar ini harus ditolak.

"butuh_izin" berarti alat baru boleh jalan setelah pengguna menekan Setuju
atau Simpan. Izin diperiksa di backend, bukan cuma lewat tombol.
"""

ALAT = {
    "baca_catatan": {"fungsi": "Mengubah ketikan menjadi draf catatan", "butuh_izin": False},
    "baca_nota": {"fungsi": "Mengubah foto menjadi draf catatan", "butuh_izin": False},
    "lihat_stok": {"fungsi": "Mengambil stok", "butuh_izin": False},
    "lihat_transaksi": {"fungsi": "Mengambil penjualan dan biaya", "butuh_izin": False},
    "hitung_belanja": {"fungsi": "Menghitung kebutuhan sesuai uang", "butuh_izin": False},
    "cari_bolong": {"fungsi": "Mencari tanggal tanpa catatan", "butuh_izin": False},
    "simpan_catatan": {"fungsi": "Menyimpan catatan", "butuh_izin": True},
    "simpan_rencana": {"fungsi": "Menyimpan rencana belanja", "butuh_izin": True},
}

MAKS_LANGKAH = 6  # agen berhenti di langkah ini supaya tidak berputar terus

# TODO: hubungkan setiap nama alat ke fungsinya.
# TODO: tolak alat yang tidak terdaftar atau belum diberi izin.
