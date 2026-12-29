"""Utang pelanggan (F22): terbaca benar, uangnya tidak dihitung sebelum dibayar, dan sisanya tidak bisa minus."""

import copy
import json

import pytest

from backend import approval_gate, utang
from tests.conftest import HARI_INI, Warung
from tests.test_ai import gemini, panggil  # noqa: F401


def ringkas(d):
    return [(b["type"], b["product_id"], b["qty"], b["total"], b["debtor"]) for b in d["baris"]]


def ngutang(w, teks="bu ani ngutang kopi 2, mi 1"):
    r = w.setujui(w.baca(teks)["draf"])
    assert r.status_code == 200, r.text
    return r.json()["catatan"]


def laporan(w):
    return w.c.get("/api/laporan", params={**w.p, "hariIni": HARI_INI}).json()


@pytest.mark.parametrize("teks, hasil", [
    ("bu ani ngutang kopi 2", [("sale", "kopi", 2, 4000, "Bu Ani")]),
    ("Bu Ani ngutang kopi 2, mi 1", [("sale", "kopi", 2, 4000, "Bu Ani"), ("sale", "mi", 1, 3500, "Bu Ani")]),
    ("kopi laku 3, pak budi ngutang telur 5", [("sale", "kopi", 3, 6000, None), ("sale", "telur", 5, 12500, "Pak Budi")]),
    ("pak budi ngutang telur 5, kopi laku 3", [("sale", "kopi", 3, 6000, None), ("sale", "telur", 5, 12500, "Pak Budi")]),
    ("budi ngebon kopi 1", [("sale", "kopi", 1, 2000, "Budi")]),
    ("kopi 2 bu ani belum bayar", [("sale", "kopi", 2, 4000, "Bu Ani")]),
    ("bu ani ambil mi 2 bayar nanti", [("sale", "mi", 2, 7000, "Bu Ani")]),
    ("bu ani ngutang 20rb", [("sale", None, None, 20000, "Bu Ani")]),
    ("bu ani beli mi 3", [("sale", "mi", 3, 10500, None)]),
    ("bayar utang ke grosir 100rb", [("expense", None, None, 100000, None)]),
])
def test_kalimat_utang(warung, teks, hasil):
    assert ringkas(warung.baca(teks)) == hasil


def test_utang_bahasa_inggris():
    assert ringkas(Warung(bahasa="en").baca("Ani owes 2 coffees")) == [("sale", "kopi", 2, 4000, "Ani")]


def test_nama_yang_belum_disebut_ditanyakan(warung):
    d = warung.baca("ngutang kopi 2")
    assert d["baris"][0]["kurang"] == ["debtor"]
    assert warung.setujui(d["draf"]).status_code == 400
    assert warung.setujui(d["draf"], baris=[{"id": "L1", "debtor": "Bu Rina"}]).status_code == 200


def test_utang_mengurangi_stok_tapi_belum_jadi_uang(warung):
    c = ngutang(warung)
    assert warung.stok() == {"kopi": 6, "mi": 11, "telur": 15}
    assert c["masuk"] == 0 and c["baris"][0]["pihak"] == "Bu Ani"
    l = laporan(warung)
    assert (l["masuk"], l["utang"]) == (0, 7500)


def test_bayar_utang(warung):
    ngutang(warung)
    d = warung.baca("ani bayar 5rb")  # sapaannya boleh tidak ditulis
    assert ringkas(d) == [("repay", None, None, 5000, "Bu Ani")] and d["baris"][0]["utangnya"] == 7500
    assert warung.setujui(d["draf"]).status_code == 200
    l = laporan(warung)
    assert (l["masuk"], l["utang"]) == (5000, 2500) and warung.stok()["kopi"] == 6


def test_bayar_tidak_boleh_lebih_dari_utang(warung):
    ngutang(warung)
    d = warung.baca("bu ani bayar utang 10rb")
    assert d["baris"][0]["kurang"] == ["debt_over"] and warung.setujui(d["draf"]).status_code == 400
    d = warung.baca("bu ani bayar utang 5rb, bu ani bayar utang 5rb")
    assert "debt_over" in d["baris"][1]["kurang"]


def test_tombol_sudah_bayar_tetap_diperiksa(warung):
    ngutang(warung)
    d = warung.terima(warung.c.post("/api/utang/bayar", params=warung.p, json={"orang": "Bu Ani", "jumlah": 7500, "hariIni": HARI_INI}))
    assert laporan(warung)["utang"] == 7500  # belum berubah sebelum disimpan
    assert warung.setujui(d["draf"]).status_code == 200 and laporan(warung)["utang"] == 0
    assert warung.setujui(d["draf"]).status_code == 409
    assert warung.c.post("/api/utang/bayar", params=warung.p, json={"orang": "Bu Ani", "jumlah": -1, "hariIni": HARI_INI}).status_code == 422


def test_catatan_utang_diperbaiki(warung):
    kunci = ngutang(warung)["id"]
    warung.setujui(warung.baca("bu ani bayar utang 7500")["draf"])
    d = warung.terima(warung.c.post(f"/api/catatan/{kunci}/perbaiki", params=warung.p))
    r = warung.setujui(d["draf"], baris=[{"id": "L1", "qty": 1}])
    assert r.status_code == 400 and "minus" in r.json()["detail"]
    assert warung.setujui(d["draf"], baris=[{"id": "L1", "qty": 3}]).status_code == 200 and laporan(warung)["utang"] == 2000


def test_jadi_tunai_kalau_nama_dihapus(warung):
    d = warung.baca("bu ani ngutang kopi 2")
    assert warung.setujui(d["draf"], baris=[{"id": "L1", "debtor": None}]).status_code == 200
    assert laporan(warung)["masuk"] == 4000


def test_nama_karangan_ai_tidak_dipakai(gemini, warung):  # noqa: F811
    _, jawaban = gemini
    baris = {"tulisan": "bu ani ngutang kopi 2", "jenis": "laku", "id_barang": "kopi", "nama": "Kopi", "jumlah": 2}
    jawaban += [panggil("susun_catatan", baris=[{**baris, "pengutang": "Bu Ani"}, {**baris, "pengutang": "Pak Joko"}]), [{"text": "ok"}]]
    assert [b["debtor"] for b in warung.baca("bu ani ngutang kopi 2")["baris"]] == ["Bu Ani", ""]


def test_jadwal_sendiri(warung):
    j = {"id": "a", "jenis": "catatan", "nama": "Arisan", "tanggal": "2027-03-04", "jam": "", "jumlah": None}
    assert warung.simpan({**warung.isi, "jadwal": [j]}).status_code == 200
    for rusak in ({"tanggal": "besok"}, {"nama": ""}, {"nama": "x" * 81}, {"jumlah": -5}):
        isi = copy.deepcopy(warung.isi)
        isi["jadwal"] = [{**j, **rusak}]
        assert warung.simpan(isi).status_code == 400, json.dumps(rusak)


def test_laporan_bulan_lalu(warung):
    from datetime import date, timedelta
    akhir = date.today().replace(day=1) - timedelta(days=1)
    warung.setujui(warung.baca("kopi laku 2")["draf"], hari=akhir.isoformat())
    assert laporan(warung)["masuk"] == 0
    l = warung.c.get("/api/laporan", params={**warung.p, "hariIni": akhir.isoformat(), "bulanLalu": True}).json()
    assert l["masuk"] == 4000 and l["bulanPertama"] == akhir.isoformat()[:7]


@pytest.mark.parametrize("tulisan,orang", [
    ("bu ani ambil kopi 2 bayarnya besok katanya", "Bu Ani"),
    ("kopi 2 bu ani bayar minggu depan", "Bu Ani"),
    ("pak budi beli kopi 2 bayarnya belakangan aja", "Pak Budi"),
    ("kopi laku 2 bayarnya besok", ""),
])
def test_bayar_nanti_tidak_dihitung_uang_masuk(warung, tulisan, orang):
    b = warung.baca(tulisan)["baris"][0]
    assert (b["type"], b["product_id"], b["qty"], b["debtor"]) == ("sale", "kopi", 2, orang)


@pytest.mark.parametrize("tulisan,isi", [
    ("Bu Sari ambil telur 5, bayarnya besok", [("telur", 5, "Bu Sari")]),
    ("Mas Andi ambil kopi 1 indomie 2, katanya bayar minggu depan", [("kopi", 1, "Mas Andi"), ("mi", 2, "Mas Andi")]),
    ("bu ani beli kopi 2. bayarnya nanti ya", [("kopi", 2, "Bu Ani")]),
    ("bu sari ambil kopi 2, telur 5, bayarnya besok", [("kopi", 2, "Bu Sari"), ("telur", 5, "Bu Sari")]),
    ("kopi laku 3, bu sari ambil telur 5, bayarnya lusa", [("kopi", 3, ""), ("telur", 5, "Bu Sari")]),
    ("kopi laku 2, bayarnya besok", [("kopi", 2, "")]),
])
def test_bayar_nanti_setelah_koma_ikut_pembelinya(warung, tulisan, isi):
    j = warung.baca(tulisan)
    assert [(b["product_id"], b["qty"], b["debtor"] or "") for b in j["baris"]] == isi


def test_beberapa_barang_tanpa_nama_tidak_ditebak_siapa_yang_utang(warung):
    j = warung.baca("kopi laku 2, telur laku 3, bayarnya besok")
    assert [b["debtor"] or "" for b in j["baris"][:2]] == ["", ""] and len(j["baris"]) == 3  # utangnya jadi baris sendiri yang ditanyakan


def test_bayar_tagihan_besok_bukan_utang(warung):
    b = warung.baca("bayar listrik besok 50rb")["baris"][0]
    assert b["type"] == "expense" and b["price"] == 50000 and not b["debtor"]


def sisa(w):
    return {o["nama"]: o["sisa"] for o in utang.saldo(w.isi)}


def test_bu_joko_dan_pak_joko_dua_orang(warung):
    """Sebelumnya utang keduanya digabung, jadi yang satu bisa melunasi utang yang lain."""
    ngutang(warung, "Bu Joko ngutang kopi 2")
    ngutang(warung, "Pak Joko ngutang telur 2")
    assert sisa(warung) == {"Bu Joko": 4000, "Pak Joko": 5000}
    d = warung.baca("Pak Joko bayar 5000")
    assert d["baris"][0]["debtor"] == "Pak Joko" and warung.setujui(d["draf"]).status_code == 200
    assert sisa(warung) == {"Bu Joko": 4000, "Pak Joko": 0}


def test_nama_yang_cocok_dengan_dua_orang_ditanyakan(warung):
    ngutang(warung, "Bu Joko ngutang kopi 2")
    ngutang(warung, "Pak Joko ngutang telur 2")
    d = warung.baca("joko bayar utang 2000")
    assert d["baris"][0]["kurang"] == ["debtor"] and d["baris"][0]["utangnya"] is None
    assert warung.setujui(d["draf"], baris=[{"id": "L1", "debtor": "Bu Joko"}]).status_code == 200
    assert sisa(warung) == {"Bu Joko": 2000, "Pak Joko": 5000}


def test_ani_dan_bu_ani_tetap_satu_orang(warung):
    ngutang(warung, "ani ngutang kopi 2")
    ngutang(warung, "Bu Ani ngutang mi 1")
    assert sisa(warung) == {"Bu Ani": 7500}


@pytest.mark.parametrize("teks, siapa", [
    ("kopi laku 2 tapi belum dibayar", ""), ("kopi laku 2, dibayar besok sama Pak Budi", "Pak Budi"), ("Pak Budi ambil kopi 2 nanti dibayar", "Pak Budi")])
def test_laku_yang_belum_dibayar_itu_utang(warung, teks, siapa):
    """Sebelumnya tercatat sebagai uang masuk."""
    d = warung.baca(teks)
    assert d["masuk"] == 0 and d["utang"] == 4000 and d["baris"][0]["debtor"] == siapa


@pytest.mark.parametrize("teks", ["Bu Ani nyicil 2000", "Bu Ani bayar 2000", "Bu Ani nyaur 2000"])
def test_orang_yang_membayar_bukan_biaya(warung, teks):
    """Belum ada utangnya pun tidak boleh diam-diam menjadi uang keluar."""
    d = warung.baca(teks)
    assert d["keluar"] == 0 and d["baris"][0]["type"] == "repay" and d["baris"][0]["kurang"] == ["debt_over"]
    ngutang(warung)
    assert not warung.baca(teks)["baris"][0]["kurang"]


def test_belanja_yang_belum_dibayar_diberi_tahu(warung):
    d = warung.baca("beli kopi 10 15rb bayarnya besok")
    assert d["baris"][0]["type"] == "purchase" and d["baris"][0]["debtor"] is None and any("belum bisa dicatat" in p for p in d["pesan"])
    assert "jawab" in warung.baca("listrik belum dibayar 50rb")


def test_utang_yang_sudah_dibayar_tidak_bisa_dihapus(warung):
    catatan = ngutang(warung)
    warung.setujui(warung.baca("bu ani bayar utang 5000")["draf"])
    isi = copy.deepcopy(warung.isi)
    isi["catatanTersimpan"] = [c for c in isi["catatanTersimpan"] if c["id"] != catatan["id"]]
    isi["perubahanStok"] = [p for p in isi["perubahanStok"] if p["catatan"] != catatan["id"]]
    assert warung.simpan(isi).status_code == 400


def test_catatan_utang_lama_tidak_ikut_dibuang(warung, monkeypatch):
    """Sebelumnya, setelah 400 catatan, utang lama hilang dan semua catatan baru ditolak."""
    monkeypatch.setattr(approval_gate, "BATAS_CATATAN", 3)
    ngutang(warung, "bu ani ngutang telur 2")
    warung.setujui(warung.baca("bu ani bayar utang 2000")["draf"])
    for n in range(1, 7):
        assert warung.setujui(warung.baca(f"bayar listrik {n}000")["draf"]).status_code == 200
    assert sisa(warung) == {"Bu Ani": 3000} and len(warung.isi["catatanTersimpan"]) == 5
