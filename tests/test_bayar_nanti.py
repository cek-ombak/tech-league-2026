"""Janji bayar harus menjadi utang, dan tanggal janjinya tidak boleh menjadi tanggal catatan."""

import pytest

from backend.ai_parser import take_dates


@pytest.mark.parametrize("janji", [
    "bayarnya sekalian gajian", "bayar besok pagi", "bayarnya nanti sore", "bayar pas gajian", "bayarnya akhir bulan", "bayarnya senin",
    "bayarnya tanggal 5", "bayar kalau ada uang", "bayarnya habis panen", "janji bayar tanggal 5", "bayarnya kapan-kapan",
])
def test_janji_bayar_menjadi_utang(warung, janji):
    b = warung.baca(f"Bu Ani ambil kopi 2, {janji}")["baris"]
    assert [(x["product_id"], x["jumlah"], x["debtor"]) for x in b] == [("kopi", 2, "Bu Ani")]


@pytest.mark.parametrize("teks", ["kopi laku 2, bayar listrik 50rb", "kopi laku 5 hari senin", "kopi laku 2 bayar parkir 2000", "minggu ini kopi laku 3"])
def test_yang_bukan_janji_bayar(warung, teks):
    assert not any(b["debtor"] for b in warung.baca(teks)["baris"])


@pytest.mark.parametrize("teks, hari", [
    ("ambil kopi 2, bayarnya tanggal 5", None), ("kopi 2 kemarin, bayarnya tanggal 5", "2027-01-19"), ("ambil kopi 2, bayar tanggal 25", None),
    ("bayar listrik tanggal 5 50rb", "2027-01-05"), ("kopi laku 2 tanggal 5", "2027-01-05"), ("Bu Ani bayar tanggal 1 20rb", "2027-01-01"),
])
def test_tanggal_janji_bukan_tanggal_catatan(teks, hari):
    assert take_dates(teks, {"today": "2027-01-20"})["date"] == hari
