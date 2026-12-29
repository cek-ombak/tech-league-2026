"""Tidak ada catatan AI yang tersimpan tanpa persetujuan, dan hitungannya harus tetap benar."""

import copy
from concurrent.futures import ThreadPoolExecutor

from tests.conftest import HARI_INI, Warung


def test_draf_tidak_mengubah_stok(warung):
    warung.baca("kopi laku 5")
    assert warung.stok()["kopi"] == 8 and not warung.isi["catatanTersimpan"]


def test_setuju(warung):
    d = warung.baca("Kopi laku 5, telur pecah 2, mi tinggal dikit")
    assert warung.setujui(d["draf"]).status_code == 400
    r = warung.setujui(d["draf"], baris=[{"id": "L3", "left": 9}])
    assert r.status_code == 200, r.text
    assert warung.stok() == {"kopi": 3, "telur": 13, "mi": 9}
    c = warung.isi["catatanTersimpan"][0]
    assert c["masuk"] == 5 * 2000 + 3 * 3500 and c["keluar"] == 0
    assert warung.setujui(d["draf"]).status_code == 409


def test_setuju_bersamaan(warung):
    d = warung.baca("kopi laku 5")
    with ThreadPoolExecutor(6) as p:
        kode = sorted(r.status_code for r in p.map(lambda _: warung.setujui(d["draf"]), range(6)))
    assert kode == [200] + [409] * 5
    assert warung.stok()["kopi"] == 3


def test_perbaiki_dan_batal(warung):
    warung.setujui(warung.baca("kopi laku 5")["draf"])
    kunci = warung.isi["catatanTersimpan"][0]["id"]
    d = warung.terima(warung.c.post(f"/api/catatan/{kunci}/perbaiki", params=warung.p))
    assert d["baris"][0]["stok"] == 8  # stok sebelum catatan ini
    assert warung.setujui(d["draf"], baris=[{"id": "L1", "qty": 8}]).status_code == 200
    assert warung.stok()["kopi"] == 0 and len(warung.isi["catatanTersimpan"]) == 1
    isi = copy.deepcopy(warung.isi)
    isi["catatanTersimpan"], isi["perubahanStok"] = [], []
    assert warung.simpan(isi).status_code == 200
    assert warung.stok()["kopi"] == 8


def test_catatan_ai_tidak_bisa_diselundupkan(warung):
    warung.setujui(warung.baca("kopi laku 1")["draf"])
    palsu = copy.deepcopy(warung.isi)
    palsu["catatanTersimpan"].insert(0, {**palsu["catatanTersimpan"][0], "id": "palsu"})
    assert warung.simpan(palsu).status_code == 403
    diubah = copy.deepcopy(warung.isi)
    diubah["catatanTersimpan"][0]["masuk"] = 9999999
    assert warung.simpan(diubah).status_code == 403
    stok = copy.deepcopy(warung.isi)
    stok["perubahanStok"][0]["ubah"] = -7
    assert warung.simpan(stok).status_code == 403


def test_tab_lama_ditolak(warung):
    lama = warung.revisi
    assert warung.simpan(warung.isi).status_code == 200
    assert warung.simpan(warung.isi, revisi=lama).status_code == 409


def test_data_rusak_ditolak(warung):
    for ubah in ({"barang": "x"}, {"asing": 1}, {"perubahanStok": [{"catatan": "a", "barang": 9, "ubah": 1}]}, {"perubahanStok": [{"catatan": "a", "barang": 0, "ubah": -99}]}):
        assert warung.simpan({**warung.isi, **ubah}).status_code == 400


def test_rencana_tidak_boleh_lewat_uang(warung):
    rencana = {"status": "setuju", "jumlah": [0, 100, 0], "total": 1, "tanggal": HARI_INI}
    assert warung.simpan({**warung.isi, "rencana": rencana}).status_code == 400
    assert warung.simpan({**warung.isi, "rencana": {**rencana, "jumlah": [0, 10, 0]}}).status_code == 200


def test_barang_baru_dari_belanja(warung):
    assert warung.setujui(warung.baca("beli gula 5 kg 80 ribu")["draf"]).status_code == 200
    baru = warung.isi["barangBaru"][0]
    assert (baru["nama"], baru["harga"], warung.stok()[baru["id"]]) == ("Gula", 16000, 5)
    assert warung.baca("gula sisa 3")["baris"][0]["jumlah"] == 2


def test_barang_asing_yang_laku_tidak_mengarang_stok(warung):
    d = warung.baca("sabun laku 2")
    assert d["baris"][0]["kurang"] == ["price"]
    assert warung.setujui(d["draf"], baris=[{"id": "L1", "price": 4000, "price_mode": "unit"}]).status_code == 200
    assert not warung.isi["barangBaru"] and warung.isi["catatanTersimpan"][0]["masuk"] == 8000


def test_satuan_grosir(warung):
    warung.setujui(warung.baca("beli indomie 1 dus 115 ribu")["draf"])
    assert warung.stok()["mi"] == 52


def test_rusak_mengurangi_stok_tanpa_uang(warung):
    assert warung.setujui(warung.baca("telur pecah 2")["draf"]).status_code == 200
    catatan = warung.isi["catatanTersimpan"][0]
    assert warung.stok()["telur"] == 13 and (catatan["masuk"], catatan["keluar"]) == (0, 0)


def test_habis_membuat_stok_nol(warung):
    assert warung.setujui(warung.baca("mi habis")["draf"]).status_code == 200
    assert warung.stok()["mi"] == 0
    assert warung.isi["catatanTersimpan"][0]["masuk"] == 12 * 3500  # semua sisa stok dianggap terjual


def test_dipakai_sendiri_bukan_penjualan(warung):
    assert warung.setujui(warung.baca("kopi diminum sendiri 1")["draf"]).status_code == 200
    assert warung.stok()["kopi"] == 7 and warung.isi["catatanTersimpan"][0]["masuk"] == 0


def test_sisa_lebih_banyak_dari_catatan(warung):
    d = warung.baca("kopi sisa 20")
    assert warung.setujui(d["draf"]).status_code == 200
    assert warung.stok()["kopi"] == 20 and warung.isi["catatanTersimpan"][0]["masuk"] == 0


def test_nota_buram(warung):
    d = warung.terima(warung.c.post("/api/nota-contoh/buram", params={**warung.p, "hariIni": HARI_INI}))
    assert d["nota"]["diff"] == 40000 and d["baris"][2]["unreadable"] and d["baris"][2]["pas"] == 40000
    assert warung.setujui(d["draf"], baris=[{"id": "N3", "qty": 20, "price": 30000}]).status_code == 400
    assert warung.setujui(d["draf"], baris=[{"id": "N3", "qty": 20, "price": 40000}]).status_code == 200
    assert warung.stok() == {"kopi": 28, "mi": 42, "telur": 35}


def test_foto_tanpa_ai_tidak_dikarang(warung):
    r = warung.c.post("/api/nota", params=warung.p, data={"hariIni": HARI_INI}, files={"foto": ("a.png", b"\x89PNG\r\n\x1a\n" + b"0" * 50)})
    assert r.status_code == 200 and r.json()["jawab"] and "draf" not in r.json()
    assert warung.c.post("/api/nota", params=warung.p, data={"hariIni": HARI_INI}, files={"foto": ("a.png", b"<html>")}).status_code == 415


def test_data_tiap_orang_terpisah(warung):
    d = warung.baca("kopi laku 5")
    lain = Warung()
    assert lain.setujui(d["draf"]).status_code == 404
    assert lain.stok()["kopi"] == 8


def test_laporan(warung):
    warung.setujui(warung.baca("kopi laku 5, bayar listrik 7rb")["draf"])
    l = warung.c.get("/api/laporan", params={**warung.p, "hariIni": HARI_INI}).json()
    assert (l["masuk"], l["keluar"], l["selisih"], l["tercatat"]) == (10000, 7000, 3000, 1)
    assert l["bukti"][0]["teks"].startswith("kopi laku 5") and l["laku"][0]["jumlah"] == 5


def test_hari_kosong():
    from datetime import date

    from backend.laporan import susun
    c = lambda hari: {"id": hari, "hari": hari, "tanggal": hari, "teks": "", "ringkas": "", "asal": "ketikan", "masuk": 1, "keluar": 0, "baris": [{"jenis": "done", "total": 0}]}
    l = susun({"catatanTersimpan": [c("2026-12-03"), c("2026-12-08")], "hariKosong": {"2026-12-05": "tutup"}}, date(2026, 12, 10))
    assert l["kosong"] == [["2026-12-04", "2026-12-04"], ["2026-12-06", "2026-12-07"], ["2026-12-09", "2026-12-09"]] and l["tutup"] == 1


def test_sisa_diganti_jadi_biaya(warung):
    """Dulu membuat server error."""
    d = warung.baca("mi tinggal dikit")
    for jenis in ("expense", "purchase", "done"):
        r = warung.c.post(f"/api/draf/{d['draf']}/periksa", params=warung.p, json={"baris": [{"id": "L1", "type": jenis, "price": 500}]})
        assert r.status_code == 200 and r.json()["baris"][0]["basis"] == "qty"


def nota(warung, kode="jelas"):
    return warung.terima(warung.c.post(f"/api/nota-contoh/{kode}", params={**warung.p, "hariIni": HARI_INI}))


def test_nota_yang_sama_diperingatkan(warung):
    d = nota(warung)
    assert d["kembar"] is None
    warung.setujui(d["draf"])
    d = nota(warung)
    assert d["kembar"]["id"] == warung.isi["catatanTersimpan"][0]["id"]
    assert nota(warung, "grosir")["kembar"] is None
    assert warung.setujui(d["draf"]).status_code == 200  # hanya peringatan, tetap boleh disimpan


def test_ketikan_yang_sama_diperingatkan(warung):
    warung.setujui(warung.baca("kopi laku 2")["draf"])
    assert warung.baca("tadi kopi laku 2")["kembar"] and not warung.baca("kopi laku 3")["kembar"] and not warung.baca("kemarin kopi laku 2")["kembar"]
    kunci = warung.isi["catatanTersimpan"][0]["id"]
    assert not warung.terima(warung.c.post(f"/api/catatan/{kunci}/perbaiki", params=warung.p))["kembar"]


def test_harga_terakhir(warung):
    assert warung.baca("beli telur 10 20rb")["baris"][0]["hargaLalu"] is None
    warung.setujui(warung.baca("kemarin beli telur 10 20rb")["draf"])
    b = warung.baca("beli telur 10 21rb")["baris"][0]
    assert b["hargaLalu"]["harga"] == 2000 and b["hargaSatuan"] == 2100
    assert warung.baca("telur laku 1")["baris"][0]["hargaLalu"] is None


def test_terlalu_sering_ditahan(warung, monkeypatch):
    monkeypatch.setenv("BATAS_BACA_PER_MENIT", "3")
    kode = [warung.c.post("/api/baca", params=warung.p, json={"teks": "kopi laku 1", "hariIni": HARI_INI}).status_code for _ in range(5)]
    assert kode == [200, 200, 200, 429, 429]
    assert Warung().baca("kopi laku 1")["draf"]  # orang lain tidak ikut tertahan


def test_kesalahan_server_tidak_membocorkan_kode(warung, monkeypatch):
    from fastapi.testclient import TestClient
    from backend import laporan, main
    def rusak(*_):
        raise RuntimeError("rahasia")
    monkeypatch.setattr(laporan, "susun", rusak)
    c = TestClient(main.app, raise_server_exceptions=False, cookies=dict(warung.c.cookies))
    r = c.get("/api/laporan", params={**warung.p, "hariIni": HARI_INI})
    assert r.status_code == 500 and "rahasia" not in r.text and r.json()["detail"]


def test_barang_yang_pernah_laku_masuk_stok_saat_dibeli(warung):
    """Rokok yang baru pernah laku belum punya stok. Setelah dibeli, stoknya mulai dihitung."""
    isi = copy.deepcopy(warung.isi)
    isi["kenal"] = [{"id": "k:rokok", "nama": "Rokok", "satuan": "bungkus", "harga": None, "jual": 30000, "sebutan": [], "keterangan": [], "isi": {}}]
    assert warung.simpan(isi).status_code == 200
    assert warung.setujui(warung.baca("beli rokok 10 bungkus 250rb")["draf"]).status_code == 200
    baru = warung.isi["barang"][-1]
    assert (baru["nama"], baru["jual"], warung.stok()[baru["id"]]) == ("Rokok", 30000, 10)
    assert warung.isi["catatanTersimpan"][0]["baris"][0]["barang"] == baru["id"]


def test_catatan_rusak_ditolak(warung):
    warung.setujui(warung.baca("kopi laku 1")["draf"])
    for rusak in ({"id": 1, "baris": [1]}, {"id": "x", "baris": [{"nama": "a"}]}, {"id": "x", "asal": "belanja", "baris": [], "hari": "kapan"}):
        isi = copy.deepcopy(warung.isi)
        isi["catatanTersimpan"].append(rusak)
        assert warung.simpan(isi).status_code == 400
    isi = copy.deepcopy(warung.isi)
    isi["rencana"] = [1]
    assert warung.simpan(isi).status_code == 400


def test_belanja_lama_diperkecil_padahal_sudah_laku(warung):
    """Sebelumnya server error. Sekarang ditolak dengan pesan yang jelas."""
    beli = warung.setujui(warung.baca("beli kopi 10 15rb")["draf"]).json()["catatan"]
    warung.setujui(warung.baca("kopi laku 16")["draf"])
    d = warung.terima(warung.c.post(f"/api/catatan/{beli['id']}/perbaiki", params=warung.p, json={}))
    r = warung.setujui(d["draf"], baris=[{"id": "L1", "qty": 2}])
    assert r.status_code == 400 and "minus" in r.json()["detail"] and warung.stok()["kopi"] == 2
