import pytest
from fastapi.testclient import TestClient

from backend.alat import ALAT
from backend.main import app

client = TestClient(app)


def test_server_jalan():
    assert client.get("/api/status").json()["server"] == "jalan"


@pytest.mark.parametrize("alamat", ["/", "/mulai.html", "/tawaran.html", "/riwayat.html", "/periksa.html", "/saran.html", "/laporan.html", "/kalender.html", "/langganan.html", "/langganan.js", "/app.js", "/bahasa.js", "/dasar.js", "/sambungan.js", "/utang.html", "/utang.js", "/periksa.js", "/persetujuan.js", "/style.css"])
def test_halaman_bisa_dibuka(alamat):
    assert client.get(alamat).status_code == 200


def test_alat_yang_menyimpan_butuh_izin():
    butuh = {nama for nama, alat in ALAT.items() if alat["butuh_izin"]}
    assert butuh == {"simpan_catatan", "simpan_rencana"}
