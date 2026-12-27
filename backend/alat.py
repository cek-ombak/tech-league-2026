"""Daftar alat agen AI. Alat di luar daftar ini ditolak.

"butuh_izin" berarti model AI tidak bisa menjalankannya sendiri. Alat itu hanya jalan
lewat approval_gate, setelah pengguna menekan Setuju atau Simpan.
"""

ALAT = {
    "lihat_stok": {"fungsi": "Melihat stok dan harga", "butuh_izin": False},
    "cari_catatan": {"fungsi": "Menjawab pertanyaan dari catatan yang sudah disimpan", "butuh_izin": False},
    "susun_catatan": {"fungsi": "Mengubah tulisan atau foto menjadi draf", "butuh_izin": False},
    "susun_belanja": {"fungsi": "Menghitung saran belanja sesuai uang", "butuh_izin": False},
    "simpan_catatan": {"fungsi": "Menyimpan catatan dan mengubah stok", "butuh_izin": True},
    "simpan_rencana": {"fungsi": "Menyimpan rencana belanja", "butuh_izin": True},
}


def boleh_dipakai_ai(nama):
    return nama in ALAT and not ALAT[nama]["butuh_izin"]
