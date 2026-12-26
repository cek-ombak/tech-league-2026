"""Rumus belanja di backend/hitung.py."""

import pytest

from backend.hitung import jumlah_beli, rata_rata_harian, sisa_hari


def test_rata_rata():
    assert rata_rata_harian(56, 14) == 4


def test_belum_ada_catatan():
    assert rata_rata_harian(0, 0) == 0


def test_sisa_hari():
    assert sisa_hari(8, 4) == 2


def test_barang_belum_pernah_laku():
    assert sisa_hari(8, 0) is None


@pytest.mark.parametrize("stok, rata, hasil", [(8, 4, 20), (12, 6, 30), (15, 5, 20), (100, 4, 0), (0, 1.5, 11)])
def test_jumlah_beli(stok, rata, hasil):
    assert jumlah_beli(stok, rata) == hasil
