"""Tes memakai database sementara dan tidak pernah memanggil AI sungguhan."""

import os
import tempfile

os.environ["DATABASE_PATH"] = os.path.join(tempfile.mkdtemp(), "tes.db")
os.environ["AI_PROVIDER"] = "local"
os.environ["BATAS_BACA_PER_MENIT"] = "100000"

import pytest
from fastapi.testclient import TestClient

from backend.main import app

HARI_INI = __import__("datetime").date.today().isoformat()


def barang(id, nama, satuan, stok, harga, jual=None, sebutan=(), isi=None, laku=1):
    return {"id": id, "nama": nama, "satuan": satuan, "stokAwal": stok, "lakuPerHari": laku, "harga": harga, "jual": jual, "sebutan": list(sebutan), "keterangan": [], "isi": isi or {}, "biasanya": None}


def isi_awal():
    kosong = {"drafCatatan": None, "uang": 200000, "catatanTersimpan": [], "barangBaru": [], "perubahanStok": [], "rencana": None, "tawaran": None, "jawabanKosong": None,
              "hariKosong": {}, "statusKalender": "tawar", "ditunda": None, "langganan": None, "riwayat": [], "kenal": []}
    return {**kosong, "barang": [
        barang("kopi", "Kopi sachet", "sachet", 8, 1500, 2000, ["kopi", "coffee", "coffees"], {"renceng": 10}, 4),
        barang("mi", "Mi instan", "bungkus", 12, 3000, 3500, ["mi", "mie", "indomie", "noodles"], {"dus": 40}, 6),
        barang("telur", "Telur", "butir", 15, 2000, 2500, ["telur", "telor", "eggs"], {"tray": 30}, 5),
    ]}


class Warung:
    """Satu browser yang membuka halaman warung."""

    def __init__(self, usaha="warung", isi=None, bahasa="id"):
        self.c, self.p = TestClient(app), {"usaha": usaha, "bahasa": bahasa}
        self.c.__enter__()
        self.isi, self.revisi = isi or isi_awal(), 0
        self.c.get("/api/keadaan", params=self.p)
        self.simpan(self.isi)

    def simpan(self, isi, revisi=None):
        r = self.c.put("/api/keadaan", params=self.p, json={"isi": isi, "revisi": self.revisi if revisi is None else revisi})
        if r.status_code == 200:
            self.isi, self.revisi = isi, r.json()["revisi"]
        return r

    def terima(self, r):
        d = r.json()
        if d.get("isi"):
            self.isi, self.revisi = d["isi"], d["revisi"]
        return d

    def baca(self, teks):
        r = self.c.post("/api/baca", params=self.p, json={"teks": teks, "hariIni": HARI_INI})
        assert r.status_code == 200, r.text
        return self.terima(r)

    def periksa(self, draf, **isian):
        return self.c.post(f"/api/draf/{draf}/periksa", params=self.p, json=isian).json()

    def setujui(self, draf, **isian):
        r = self.c.post(f"/api/draf/{draf}/setujui", params=self.p, json=isian)
        self.terima(r)
        return r

    def stok(self):
        from backend.approval_gate import hitung_stok
        return dict(zip([b["id"] for b in self.isi["barang"]], hitung_stok(self.isi["barang"], self.isi["perubahanStok"])[0]))


@pytest.fixture
def warung():
    return Warung()
