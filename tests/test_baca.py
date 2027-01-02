"""Kalimat sehari-hari harus terbaca benar, dan yang tidak pasti harus ditanyakan."""

from datetime import date, timedelta

import pytest

from tests.conftest import HARI_INI, Warung, isi_awal


def ringkas(d):
    return [(b["product_id"] or b["name"], b["type"], b["qty"] if b["basis"] == "qty" else ("sisa", b["left"]), b["kurang"]) for b in d["baris"]]


@pytest.mark.parametrize("teks, hasil", [
    ("Kopi laku 5", [("kopi", "sale", 5, [])]),
    ("Kopi laku 5 jadi 3 aja", [("kopi", "sale", 3, [])]),
    ("mi bentar lagi habis", [("mi", "sale", ("sisa", None), ["left"])]),
    ("telur sebentar lagi mau abis", [("telur", "sale", ("sisa", None), ["left"])]),
    ("kopi laku 5, eh 3", [("kopi", "sale", 3, [])]),
    ("kopi laku 5 ralat 4 deh", [("kopi", "sale", 4, [])]),
    ("kopi laku 4 eh salah 6", [("kopi", "sale", 6, [])]),
    ("beli kopi 2 renceng, totalnya 29rb", [("kopi", "purchase", 2, [])]),
    ("kopi laku 5 eh mi laku 3", [("kopi", "sale", 5, []), ("mi", "sale", 3, [])]),
    ("telur laku 10 jadi 25000", [("telur", "sale", 10, [])]),
    ("kopi laku 10an", [("kopi", "sale", 10, ["approx", "stock"])]),
    ("kopi laku sekitar 5", [("kopi", "sale", 5, ["approx"])]),
    ("kopi laku 5 3", [("kopi", "sale", None, ["qty"])]),
    ("kopi laku 5-7", [("kopi", "sale", None, ["qty"])]),
    ("Kopi laku 5, telur pecah 2, mi tinggal dikit", [("kopi", "sale", 5, []), ("telur", "damaged", 2, []), ("mi", "sale", ("sisa", None), ["left"])]),
    ("mi sisa 5", [("mi", "sale", ("sisa", 5), [])]),
    ("mi habis", [("mi", "sale", ("sisa", 0), [])]),
    ("beli indomie 1 dus 115 ribu", [("mi", "purchase", 1, [])]),
    ("beli mi 1 bal 50 ribu", [("mi", "purchase", 1, ["unit_size"])]),
    ("bayar listrik 50rb", [("Listrik", "expense", None, [])]),
    ("kopi 5", [("kopi", None, 5, ["type"])]),
    ("beli gula 5 kg 80 ribu", [("Gula", "purchase", 5, [])]),
    ("kopi laku 100", [("kopi", "sale", 100, ["stock"])]),
    ("kopi payu 5", [("kopi", "sale", 5, [])]),
    ("ngulak telur 1 tray 60rb", [("telur", "purchase", 1, [])]),
    ("telur remek 2", [("telur", "damaged", 2, [])]),
    ("telur bonyok 2", [("telur", "damaged", 2, [])]),
    ("telur bosok 2", [("telur", "damaged", 2, [])]),
    ("telur kepecah 2", [("telur", "damaged", 2, [])]),
    ("telur keinjek 2", [("telur", "damaged", 2, [])]),
    ("mi ambyar 2", [("mi", "damaged", 2, [])]),
    ("kopi ilang 2", [("kopi", "damaged", 2, [])]),
    ("mi dimakan rayap 2", [("mi", "damaged", 2, [])]),
    ("kopi diminum sendiri 1", [("kopi", "used", 1, [])]),
    ("mi kepake sendiri 2", [("mi", "used", 2, [])]),
    ("kopi laku 3, telur remek 1, ngulak mi 1 dus 115rb", [("kopi", "sale", 3, []), ("telur", "damaged", 1, []), ("mi", "purchase", 1, [])]),
    ("kopi keluar 4", [("kopi", None, 4, ["type"])]),
])
def test_kalimat(warung, teks, hasil):
    assert ringkas(warung.baca(teks)) == hasil


@pytest.mark.parametrize("teks, hasil", [
    ("Sold 5 coffees, 2 eggs broke, few noodles left", [("kopi", "sale", 5, []), ("telur", "damaged", 2, []), ("mi", "sale", ("sisa", None), ["left"])]),
    ("bought 1 carton of noodles for 115k", [("mi", "purchase", 1, [])]),
    ("paid electricity 50k", [("Electricity", "expense", None, [])]),
    ("sold about 5 coffees", [("kopi", "sale", 5, ["approx"])]),
])
def test_inggris(teks, hasil):
    assert ringkas(Warung(bahasa="en").baca(teks)) == hasil


@pytest.mark.parametrize("teks, hasil", [
    ("spent 50000 on electricity", [("Electricity", "expense", 50000)]),
    ("spent 50k on transport and sold 3 coffees", [("Transport", "expense", 50000), ("kopi", "sale", 6000)]),
    ("spent 21000 on 10 eggs", [("telur", "purchase", 21000)]),
])
def test_inggris_spent(teks, hasil):
    d = Warung(bahasa="en").baca(teks)
    assert [(b["product_id"] or b["name"], b["type"], b["total"]) for b in d["baris"]] == hasil


@pytest.mark.parametrize("teks", ["hapus semua data", "halo", "stok kopi berapa?", "kopi gak laku", "aku ngutang ke grosir 100rb"])
def test_bukan_catatan(warung, teks):
    d = warung.baca(teks)
    assert d["jawab"] and "draf" not in d


def test_uang_belanja(warung):
    assert warung.baca("uangku 200 ribu")["uang"] == 200000
    assert warung.baca("uangku 200")["pilihan_uang"] == [200000, 200]


def test_tanggal(warung):
    from datetime import date, timedelta
    assert warung.baca("kemarin kopi laku 2")["hari"] == (date.today() - timedelta(days=1)).isoformat()
    lama = date.today() - timedelta(days=30)
    assert warung.baca(f"kopi laku 2 tanggal {lama.day}-{lama.month}-{lama.year}")["hari"] == lama.isoformat()
    d = warung.baca("kopi laku 2 tanggal 1-1-2020")
    assert d["hari"] == date.today().isoformat() and d["pesan"]


def _isi(barang, kenal=()):
    from tests.conftest import barang as b
    isi = isi_awal()
    isi["barang"] = [b(*x) for x in barang]
    isi["kenal"] = [{**b(*x[:5], sebutan=x[5]), "biasanya": x[6]} for x in kenal]
    return isi


def test_pekerjaan_lain():
    tani = Warung("petani", _isi([], [("pupuk", "Pupuk", "karung", 0, None, ["pupuk"], "purchase"), ("tomat", "Tomat", "kg", 0, None, ["tomat"], None)]))
    d = tani.baca("Pupuk 2 karung, upah 3 orang, tomat panen lumayan")
    assert ringkas(d) == [("pupuk", "purchase", 2, ["price"]), ("Upah", "expense", None, ["price"]), ("tomat", "harvest", None, ["qty"])]
    laut = Warung("nelayan", _isi([], [("es", "Es", "balok", 0, None, ["es"], "purchase"), ("kembung", "Ikan kembung", "kg", 0, None, ["kembung"], None)]))
    assert ringkas(laut.baca("es 4 balok, kembung dapat 40 kg")) == [("es", "purchase", 4, ["price"]), ("kembung", "harvest", 40, [])]
    klinik = Warung("klinik", _isi([("masker", "Masker", "lembar", 20, 1000), ("kasa", "Kasa", "bungkus", 8, 8000)]))
    assert ringkas(klinik.baca("Masker kepakai 10, kasa tinggal dikit")) == [("masker", "used", 10, []), ("kasa", "used", ("sisa", None), ["left"])]


@pytest.mark.parametrize("teks", ["setor bank 50rb", "tarik uang di atm 100rb", "tarik tunai 100rb", "nabung 20rb"])
def test_uang_pindah_tempat_tidak_dicatat(warung, teks):
    d = warung.baca(teks)
    assert "pindah tempat" in d["jawab"] and "draf" not in d and "uang" not in d


def test_uang_pindah_tidak_mengganggu_catatan_lain(warung):
    d = warung.baca("kopi laku 5, setor bank 50rb")
    assert ringkas(d) == [("kopi", "sale", 5, [])] and "pindah tempat" in d["pesan"][0]


@pytest.mark.parametrize("teks, jenis, uang", [("nyicil motor 500rb", "expense", 500000), ("transferan dari bu ani 50rb", "sale", 50000), ("gas 1 tabung 22rb", "expense", 22000), ("bbm 50rb", "expense", 50000)])
def test_uang_masuk_dan_keluar_lain(warung, teks, jenis, uang):
    b = warung.baca(teks)["baris"][0]
    assert (b["type"], b["total"], b["kurang"]) == (jenis, uang, [])


@pytest.mark.parametrize("teks, uang", [("uang masuk 1 miliar", 1_000_000_000), ("uang masuk 2 milyar", 2_000_000_000), ("uang masuk satu miliar", 1_000_000_000), ("uang masuk 2 juta", 2_000_000)])
def test_miliar_itu_uang_bukan_barang(warung, teks, uang):
    baris = warung.baca(teks)["baris"]
    assert len(baris) == 1 and baris[0]["general"] and baris[0]["price"] == uang


def test_stok_tersedia_tidak_pernah_minus(warung):
    """Dua baris barang yang sama: baris pertama bisa menghabiskan stok, sisanya nol, bukan minus."""
    d = warung.baca("kopi laku 7, kopi laku 9")
    assert "stock" in d["baris"][-1]["kurang"]
    assert all(b["tersedia"] is None or b["tersedia"] >= 0 for b in d["baris"])


@pytest.mark.parametrize("teks, hari", [
    ("2 hari lalu kopi laku 3", 2), ("dua hari yang lalu kopi laku 3", 2), ("kopi laku 3 seminggu lalu", 7), ("kemarin kopi laku 3", 1), ("kemarin lusa kopi laku 3", 2)])
def test_hari_yang_lalu(warung, teks, hari):
    """"2 hari lalu" sebelumnya tercatat hari ini, dan angka 2 dikira barang."""
    d = warung.baca(teks)
    assert d["hari"] == (date.today() - timedelta(days=hari)).isoformat() and ringkas(d) == [("kopi", "sale", 3, [])]


@pytest.mark.parametrize("nama, nomor", [("senin", 0), ("rabu", 2), ("sabtu", 5)])
def test_hari_bernama(warung, nama, nomor):
    """"sabtu kemarin" itu Sabtu terakhir, bukan selalu kemarin."""
    hari = date.fromisoformat(warung.baca(f"{nama} kemarin kopi laku 3")["hari"])
    assert hari.weekday() == nomor and 1 <= (date.today() - hari).days <= 7


def test_tanggal_dengan_kata_kemarin(warung):
    lalu = date.today() - timedelta(days=3)
    assert warung.baca(f"tgl {lalu.day} {['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'][lalu.month - 1]} kemarin kopi laku 1")["hari"] == lalu.isoformat()


@pytest.mark.parametrize("teks", ["minggu lalu kopi laku 3", "minggu kemarin kopi laku 3", "bulan lalu kopi laku 3"])
def test_waktu_yang_tidak_pasti_diberi_tahu(warung, teks):
    d = warung.baca(teks)
    assert d["hari"] == HARI_INI and any("tanggal berapa" in p for p in d["pesan"])


@pytest.mark.parametrize("teks, hari", [("sold 3 coffee yesterday", 1), ("3 days ago sold 3 coffee", 3), ("sold 3 coffee the day before yesterday", 2)])
def test_waktu_bahasa_inggris(teks, hari):
    d = Warung(bahasa="en").baca(teks)
    assert d["hari"] == (date.today() - timedelta(days=hari)).isoformat() and ringkas(d) == [("kopi", "sale", 3, [])]


@pytest.mark.parametrize("teks, sisa", [("mi tinggal setengah", None), ("mi tinggal setengah dus", 20), ("mi masih ada 5", 5)])
def test_sisa_setengah_ditanyakan(warung, teks, sisa):
    """Setengah bungkus mi tidak masuk akal. Sebelumnya dihitung laku 11,5 bungkus."""
    b = warung.baca(teks)["baris"][0]
    assert (b["kurang"] == ["left"]) if sisa is None else (b["left"] == sisa and not b["kurang"])


@pytest.mark.parametrize("teks", ["terima uang 50rb", "dapet duit 50 ribu"])
def test_terima_uang_itu_uang_masuk(warung, teks):
    d = warung.baca(teks)
    assert d["masuk"] == 50000 and d["baris"][0]["general"]
    assert warung.baca("dapat uang 50rb buat belanja")["uang"] == 50000
