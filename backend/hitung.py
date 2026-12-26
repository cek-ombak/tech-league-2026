"""Hitungan belanja. Angka selalu dihitung di sini, bukan oleh model AI.

Rumus dan aturannya ada di docs/PRODUCT.md, fitur F5.
Isi fungsi di bawah ditulis tim. Tesnya sudah ada di tests/test_hitung.py.
"""


def rata_rata_harian(total_terjual, jumlah_hari_tercatat):
    """Rata-rata barang terjual per hari. Hasilnya 0 kalau belum ada hari tercatat."""
    raise NotImplementedError("TODO F5")


def sisa_hari(stok, rata_rata):
    """Perkiraan hari sampai habis. Hasilnya None kalau barang belum pernah laku."""
    raise NotImplementedError("TODO F5")


def jumlah_beli(stok, rata_rata, hari=7):
    """Jumlah yang perlu dibeli, dibulatkan ke atas dan tidak pernah minus."""
    raise NotImplementedError("TODO F5")
