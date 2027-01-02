"""Tanya catatanmu (F41): soalnya dikenali, jawabannya dihitung dari catatan, dan tidak ada yang berubah."""

from datetime import date, timedelta

import pytest

from backend import ai_parser
from tests.conftest import HARI_INI, Warung
from tests.test_ai import gemini, panggil  # noqa: F401


@pytest.fixture
def berisi(warung):
    lama = (date.today().replace(day=1) - timedelta(days=1)).isoformat()
    for teks, hari in [("kopi laku 5, telur laku 2", None), ("bu ani ngutang mi 2", None), ("pak budi ngutang 10rb", None), ("bayar listrik 50rb", None), ("kopi laku 1, beli telur 10 21rb", lama)]:
        r = warung.setujui(warung.baca(teks)["draf"], **({"hari": hari} if hari else {}))
        assert r.status_code == 200, r.text
    return warung


@pytest.mark.parametrize("soal, jawaban", [
    ("hari ini yang paling laku apa", "Kopi sachet, 5 sachet"),
    ("kopi laku berapa hari ini?", "laku 5 sachet, Rp10.000"),
    ("kopi laku berapa bulan lalu", "laku 1 sachet"),
    ("rokok laku berapa", "belum ada rokok"),
    ("siapa yang masih ngutang", "2 orang masih ngutang, totalnya Rp17.000"),
    ("utang bu ani berapa", "Bu Ani masih ngutang Rp7.000"),
    ("bu rina utangnya berapa", "Bu Rina tidak punya utang"),
    ("bulan ini untung berapa", "uang keluar lebih besar Rp35.000"),
    ("uang keluar bulan ini berapa?", "total uang keluar Rp50.000"),
    ("pengeluaran bulan ini berapa", "total uang keluar Rp50.000"),
    ("uang masuk bulan ini berapa", "total uang masuk Rp15.000"),
    ("uang masuk dan uang keluar bulan ini berapa", "uang keluar lebih besar Rp35.000"),
    ("untung bulan ini setelah biaya berapa", "uang keluar lebih besar Rp35.000"),
    ("uang keluar bulan lalu berapa", "total uang keluar Rp21.000"),
    ("harga telur terakhir berapa", "Rp2.100"),
    ("apa yang mau habis", "paling cepat habis"),
    ("barang apa nih yang bentar lagi abis", "paling cepat habis"),
    ("yang sebentar lagi mau habis apa aja", "paling cepat habis"),
])
def test_pertanyaan(berisi, soal, jawaban):
    sebelum = berisi.isi["catatanTersimpan"]
    j = berisi.baca(soal)["jawaban"]
    assert jawaban in j["teks"]
    assert berisi.isi["catatanTersimpan"] == sebelum


def test_ada_buktinya(berisi):
    j = berisi.baca("siapa yang masih ngutang")["jawaban"]
    assert j["jumlahBukti"] == 2 and {b["id"] for b in j["bukti"]} <= {c["id"] for c in berisi.isi["catatanTersimpan"]}


@pytest.mark.parametrize("teks", ["kopi laku 5", "kopi laku berapa ya lupa", "bu ani ngutang kopi 2", "telur habis", "mi hampir habis", "mi bentar lagi abis", "uang masuk 150rb", "bu ani bayar utang", "kopi paling laku 5"])
def test_catatan_tidak_dikira_pertanyaan(warung, teks):
    assert warung.baca(teks).get("draf")


@pytest.mark.parametrize("soal", ["minggu ini yang paling laku apa", "bulan ini untung berapa", "siapa yang ngutang", "kopi laku berapa kemarin"])
def test_belum_ada_catatan(warung, soal):
    j = warung.baca(soal)["jawaban"]
    assert ("belum ada" in j["teks"] or "Tidak ada" in j["teks"]) and not j["rincian"] and not j["bukti"]


def test_bahasa_inggris():
    w = Warung(bahasa="en")
    w.setujui(w.baca("sold 3 coffees")["draf"])
    assert "best seller is Kopi sachet, 3" in w.baca("what sold the most this week?")["jawaban"]["teks"]
    w.setujui(w.baca("spent 50000 on electricity")["draf"])
    assert w.baca("How much money out this month?")["jawaban"]["teks"] == "Total money out this month: Rp50,000."


def nyalakan_ai_lagi():
    """Menyiapkan catatan tadi membuat AI tiruan kehabisan jawaban, jadi jeda setelah gagal dihapus."""
    ai_parser._live.update(failure=None, retry_at=0.0)


def test_ai_soal_uang_menjawab_arahnya(gemini, berisi):  # noqa: F811
    nyalakan_ai_lagi()
    kiriman, jawaban = gemini
    jawaban += [panggil("cari_catatan", soal="uang", rentang="bulan_ini"), [{"text": "Rp999"}]]
    j = berisi.baca("bulan ini duit keluar habis ke mana aja")["jawaban"]
    assert "total uang keluar Rp50.000" in j["teks"]


def test_ai_memilih_soal_kode_menghitung(gemini, berisi):  # noqa: F811
    nyalakan_ai_lagi()
    kiriman, jawaban = gemini
    jawaban += [panggil("cari_catatan", soal="laku", rentang="hari_ini"), [{"text": "Kopi laku 999, hebat!"}]]
    j = berisi.baca("jualan hari ini gimana, mana yang jagoan")["jawaban"]
    assert "5 sachet" in j["teks"] and "999" not in j["teks"] and j["pembaca"] == "Gemini"


@pytest.mark.parametrize("isi", [{"soal": "hapus_semua"}, {}, {"soal": "utang", "orang": "Pak Karangan"}, {"soal": "laku", "rentang": "abad_ini", "id_barang": "emas"}])
def test_pilihan_ai_yang_aneh(gemini, berisi, isi):  # noqa: F811
    nyalakan_ai_lagi()
    gemini[1][:] = [panggil("cari_catatan", **isi), [{"text": "ok"}]]
    r = berisi.c.post("/api/baca", params=berisi.p, json={"teks": "siapa yang masih ngutang", "hariIni": HARI_INI})
    assert r.status_code == 200 and "Karangan" not in r.text.split('"isi"')[0]
    assert gemini[0] and berisi.stok()["kopi"] == 2
