"""Rumus dasar belanja. Angka selalu dihitung di sini, bukan oleh model AI (docs/PRODUCT.md, fitur F5)."""

import math


def rata_rata_harian(total_terjual, jumlah_hari_tercatat):
    """Rata-rata barang terjual per hari. Hasilnya 0 kalau belum ada hari tercatat."""
    return total_terjual / jumlah_hari_tercatat if jumlah_hari_tercatat > 0 else 0


def sisa_hari(stok, rata_rata):
    """Perkiraan hari sampai habis. Hasilnya None kalau barang belum pernah laku."""
    return max(0, stok) / rata_rata if rata_rata > 0 else None


def jumlah_beli(stok, rata_rata, hari=7):
    """Jumlah yang perlu dibeli, dibulatkan ke atas dan tidak pernah minus."""
    return max(0, math.ceil(round(rata_rata * hari - stok, 6)))
