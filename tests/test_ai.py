"""Jalur AI dicoba memakai jawaban tiruan, jadi tes ini tidak memerlukan kunci."""

import json
from datetime import date, timedelta

import httpx
import pytest

from backend import ai_parser


@pytest.fixture
def gemini(monkeypatch):
    kiriman, jawaban = [], []

    def post(url, headers, json, timeout):
        kiriman.append((url, headers, json))
        isi = jawaban.pop(0)
        return isi if isinstance(isi, httpx.Response) else httpx.Response(200, json={"candidates": [{"finishReason": "STOP", "content": {"parts": isi}}]})

    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "kunci-tiruan")
    monkeypatch.setattr(ai_parser.httpx, "post", post)
    monkeypatch.setattr(ai_parser, "RETRY_WAIT", 0)
    monkeypatch.setitem(ai_parser._live, "failure", None)
    monkeypatch.setitem(ai_parser._live, "retry_at", 0.0)
    return kiriman, jawaban


def panggil(nama, **isi):
    return [{"functionCall": {"name": nama, "args": isi}}]


def test_ai_menyusun_draf(gemini, warung):
    kiriman, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "kopi laku 5", "jenis": "laku", "id_barang": "kopi", "nama": "Kopi", "jumlah": 5}]), [{"text": "Kopi laku 5 siap dicatat."}]]
    d = warung.baca("kopi laku 5")
    assert d["pembaca"] == "Gemini" and d["baris"][0]["qty"] == 5 and not warung.isi["catatanTersimpan"]
    url, headers, _ = kiriman[0]
    assert "kunci-tiruan" not in url and headers["x-goog-api-key"] == "kunci-tiruan"


def test_angka_karangan_ai_dibuang(gemini, warung):
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "mi tinggal dikit", "jenis": "laku", "id_barang": "mi", "nama": "Mi", "jumlah": 7}]), [{"text": "Mi laku 7."}]]
    b = warung.baca("mi tinggal dikit")["baris"][0]
    assert b["qty"] is None and "qty" in b["kurang"]


@pytest.mark.parametrize("teks, sisa", [
    ("mi tinggal dikit", None), ("mi hampir habis", None), ("mi bentar lagi abis", None), ("mi tinggal beberapa", None),
    ("mi habis", 0), ("mi udah abis semua", 0), ("mi udah ga ada", 0), ("mi sisa 0", 0),
])
def test_sisa_nol_hanya_kalau_ditulis_habis(gemini, warung, teks, sisa):
    """Gemini sungguhan pernah mengisi sisa 0 untuk "mi tinggal dikit". Yang tidak pasti harus ditanyakan."""
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": teks, "jenis": "laku", "id_barang": "mi", "nama": "Mi", "sisa": 0}]), [{"text": "ok"}]]
    b = warung.baca(teks)["baris"][0]
    assert b["left"] == sisa and ("left" in b["kurang"]) == (sisa is None)


@pytest.mark.parametrize("teks, baris, jumlah", [
    ("ongkir 12rb, kopi laku 6", [("ongkir 12rb", "biaya", None, 12000)] * 2 + [("kopi laku 6", "laku", "kopi", 6)], 2),
    ("kopi laku 6", [("kopi laku 6", "laku", "kopi", 6)] * 3, 1),
    ("parkir 2000, kopi laku 2, parkir 2000", [("parkir 2000", "biaya", None, 2000), ("kopi laku 2", "laku", "kopi", 2), ("parkir 2000", "biaya", None, 2000)], 3),
    ("kopi laku 2 pagi, kopi laku 2 sore", [("kopi laku 2", "laku", "kopi", 2)] * 2, 2),
    ("kopi laku dua, mi laku 2", [("kopi laku dua", "laku", "kopi", 2), ("mi laku 2", "laku", "mi", 2)], 2),
])
def test_baris_kembar_dari_ai_dibuang(gemini, warung, teks, baris, jumlah):
    """Gemini sungguhan pernah mengirim "ongkir 12rb" dua kali. Yang memang ditulis dua kali tetap dua."""
    _, jawaban = gemini
    isi = [{"tulisan": t, "jenis": j, "nama": b or t.split()[0], **({"id_barang": b, "jumlah": n} if b else {"harga_total": n})} for t, j, b, n in baris]
    jawaban += [panggil("susun_catatan", baris=isi), [{"text": "ok"}]]
    assert len(warung.baca(teks)["baris"]) == jumlah


def test_angka_barang_lain_tidak_dipinjam(gemini, warung):
    _, jawaban = gemini
    baris = [{"tulisan": "kopi laku 5", "jenis": "laku", "id_barang": "kopi", "nama": "Kopi", "jumlah": 5},
             {"tulisan": "mi tinggal dikit", "jenis": "laku", "id_barang": "mi", "nama": "Mi", "sisa": 5}]
    jawaban += [panggil("susun_catatan", baris=baris), panggil("susun_catatan", baris=baris), [{"text": "ok"}]]
    d = warung.baca("kopi laku 5, mi tinggal dikit")["baris"]
    assert d[0]["qty"] == 5 and d[1]["left"] is None and "left" in d[1]["kurang"]


def test_ai_tidak_bisa_menyimpan_sendiri(gemini, warung):
    kiriman, jawaban = gemini
    jawaban += [panggil("simpan_catatan", baris=[]), [{"text": "ok"}]]
    warung.baca("kopi laku 5")
    assert "Alat itu tidak ada" in json.dumps(kiriman[1][2])
    assert not warung.isi["catatanTersimpan"]


def test_ai_gagal_pindah_ke_aturan(gemini, warung):
    _, jawaban = gemini
    jawaban += [httpx.Response(429, json={})]
    d = warung.baca("kopi laku 5")
    assert d["pembaca"] == "aturan bahasa" and d["baris"][0]["qty"] == 5


def test_nota_dari_foto(gemini, warung):
    from tests.conftest import HARI_INI
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "Kopi 10 x 1.500", "jenis": "beli", "id_barang": "kopi", "nama": "Kopi", "jumlah": 10, "harga_satuan": 1500}], total=15000), [{"text": "ok"}]]
    r = warung.c.post("/api/nota", params=warung.p, data={"hariIni": HARI_INI}, files={"foto": ("a.jpg", b"\xff\xd8\xff" + b"0" * 50)}).json()
    assert r["asal"] == "foto" and r["nota"]["diff"] == 0 and r["baris"][0]["total"] == 15000


def test_ai_dipanggil_sekali_kalau_sudah_lengkap(gemini, warung):
    """Jatah gratis Gemini dihitung per permintaan, jadi kalimat penutup yang tidak ditampilkan tidak diminta."""
    kiriman, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "kopi laku 5", "jenis": "laku", "id_barang": "kopi", "nama": "Kopi", "jumlah": 5}])]
    assert warung.baca("kopi laku 5")["pembaca"] == "Gemini" and len(kiriman) == 1
    jawaban += [panggil("susun_belanja", uang=100000)]
    assert warung.baca("uangku 100 ribu buat belanja")["uang"] == 100000 and len(kiriman) == 2
    jawaban += [panggil("cari_catatan", soal="habis")]
    assert warung.baca("barang apa yang bentar lagi abis")["jawaban"]["pembaca"] == "Gemini" and len(kiriman) == 3


def test_ai_diberi_kesempatan_memperbaiki(gemini, warung):
    kiriman, jawaban = gemini
    baris = {"tulisan": "kopi laku 5", "jenis": "laku", "id_barang": "kopi", "nama": "Kopi"}
    jawaban += [panggil("susun_catatan", baris=[{**baris, "jumlah": 7}]), panggil("susun_catatan", baris=[{**baris, "jumlah": 5}])]
    assert warung.baca("kopi laku 5")["baris"][0]["qty"] == 5 and len(kiriman) == 2


def test_tanya_sambil_mencatat_tidak_hilang(gemini, warung):
    kiriman, jawaban = gemini
    jawaban += [panggil("cari_catatan", soal="utang"), panggil("susun_catatan", baris=[{"tulisan": "kopi laku 5", "jenis": "laku", "id_barang": "kopi", "nama": "Kopi", "jumlah": 5}])]
    assert warung.baca("siapa yang ngutang, terus kopi laku 5")["baris"][0]["qty"] == 5 and len(kiriman) == 2


@pytest.mark.parametrize("isi", [{}, {"jumlah": 50000}, {"harga_total": 50000}, {"harga_satuan": 50000}])
def test_nominal_biaya_tidak_hilang(gemini, warung, isi):
    """Di web online, Gemini tidak menaruh "50rb" di kolom harga, lalu pemilik ditanya lagi padahal sudah menulisnya."""
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "bayar listrik 50rb", "jenis": "biaya", "nama": "listrik", **isi}])]
    b = warung.baca("bayar listrik 50rb")["baris"][0]
    assert b["price"] == 50000 and not b["kurang"]


@pytest.mark.parametrize("tulisan,isi", [("bayar parkir", {}), ("listrik 50rb sama air 20rb", {}), ("listrik 50", {"jumlah": 50})])
def test_nominal_biaya_tidak_ditebak(gemini, warung, tulisan, isi):
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": tulisan, "jenis": "biaya", "nama": "biaya", **isi}])]
    b = warung.baca(tulisan)["baris"][0]
    assert b["price"] is None and b["kurang"]


def test_nama_pengutang_dari_ai_dirapikan(gemini, warung):
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "bu ani ambil kopi 2", "jenis": "laku", "id_barang": "kopi", "nama": "kopi", "jumlah": 2, "pengutang": "bu ani"}])]
    assert warung.baca("bu ani ambil kopi 2 bayarnya besok")["baris"][0]["debtor"] == "Bu Ani"


def test_ai_sibuk_sebentar_dicoba_sekali_lagi(gemini, warung):
    """Di web online, Gemini sempat membalas 503. Sebelumnya langsung pindah ke aturan bahasa selama semenit."""
    kiriman, jawaban = gemini
    jawaban += [httpx.Response(503, text="overloaded"), panggil("susun_catatan", baris=[{"tulisan": "kopi laku 5", "jenis": "laku", "id_barang": "kopi", "nama": "Kopi", "jumlah": 5}])]
    assert warung.baca("kopi laku 5")["pembaca"] == "Gemini" and len(kiriman) == 2


def test_ai_tetap_sibuk_pindah_ke_aturan_bahasa(gemini, warung):
    kiriman, jawaban = gemini
    jawaban += [httpx.Response(503, text="overloaded")] * 2
    d = warung.baca("kopi laku 5")
    assert d["pembaca"] != "Gemini" and d["baris"][0]["qty"] == 5 and len(kiriman) == 2
    assert ai_parser._live["retry_at"] - ai_parser.time.monotonic() <= ai_parser.PAUSE_IF_BUSY


def test_batas_pemakaian_tidak_dicoba_ulang(gemini, warung):
    kiriman, jawaban = gemini
    jawaban += [httpx.Response(429, text="quota")]
    assert warung.baca("kopi laku 5")["pembaca"] != "Gemini" and len(kiriman) == 1


@pytest.mark.parametrize("tulisan,jumlah", [
    ("Bu Sari ambil telur 5 bayarnya besok", 5), ("telur laku 3 butir", 3),  # tertulis, jadi tidak ditanya lagi
    ("telur laku beberapa", None), ("telur laku 10-12", None),  # tidak pasti, jadi tetap ditanya
])
def test_jumlah_yang_lupa_diisi_ai(gemini, warung, tulisan, jumlah):
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": tulisan, "jenis": "laku", "id_barang": "telur", "nama": "Telur"}])]
    b = warung.baca(tulisan)["baris"][0]
    assert b["qty"] == jumlah and b["kurang"] == ([] if jumlah else ["qty"])


@pytest.mark.parametrize("satuan,jumlah", [("selusin", 12), ("lusin", 12), ("butir", 1), ("sebutir", 1), ("setray", 30)])
def test_satuan_berawalan_se_dari_ai(gemini, warung, satuan, jumlah):
    """Dari uji 20 kalimat di web online: Gemini menulis satuannya "selusin", jadi isinya ikut ditanyakan."""
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": f"telur laku {satuan}", "jenis": "rusak", "id_barang": "telur", "nama": "Telur", "jumlah": 1, "satuan": satuan}])]
    b = warung.baca(f"telur pecah {satuan if satuan.startswith('se') else '1 ' + satuan}")["baris"][0]
    assert b["jumlah"] == jumlah and "unit_size" not in b["kurang"]


def test_keperluan_warung_dari_ai_jadi_biaya(gemini, warung):
    """"beli plastik 10 ribu" sebelumnya ditanya berapa pcs."""
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "beli plastik 10 ribu", "jenis": "beli", "nama": "plastik", "harga_total": 10000}])]
    d = warung.baca("beli plastik 10 ribu")
    assert d["baris"][0]["type"] == "expense" and d["keluar"] == 10000 and not d["baris"][0]["kurang"]


def test_barang_yang_dibeli_tanpa_jumlah_tetap_ditanya(gemini, warung):
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "beli gula 80 ribu", "jenis": "beli", "nama": "gula", "harga_total": 80000}])]
    assert "qty" in warung.baca("beli gula 80 ribu")["baris"][0]["kurang"]


def test_pertanyaan_dikirim_ke_ai_lengkap_dengan_waktunya(gemini, warung):
    """Sebelumnya kata "kemarin" dibuang dulu, jadi AI menjawab untuk bulan ini."""
    kiriman, jawaban = gemini
    jawaban += [panggil("cari_catatan", soal="laku", rentang="kemarin")]
    warung.baca("kemarin yang paling laku apa?")
    assert "kemarin yang paling laku apa?" in json.dumps(kiriman[0][2])


def test_tanggal_catatan_dari_ai_dihitung_kode(gemini, warung):
    kiriman, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "kopi laku 3", "jenis": "laku", "id_barang": "kopi", "nama": "Kopi", "jumlah": 3}])]
    d = warung.baca("2 hari lalu kopi laku 3")
    assert d["hari"] == (date.today() - timedelta(days=2)).isoformat() and "hari lalu" not in json.dumps(kiriman[0][2]["contents"])


def test_alat_yang_dipakai_ai_kelihatan(gemini, warung):
    """Pengguna dan juri bisa melihat alat mana yang dijalankan AI, di halaman Periksa dan di Riwayat."""
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": "kopi laku 5", "jenis": "laku", "id_barang": "kopi", "nama": "Kopi", "jumlah": 5}])]
    d = warung.baca("kopi laku 5")
    assert d["alat"] == ["susun_catatan"] and d["ditolak"] == []
    assert "Gemini memakai alat susun_catatan" in warung.isi["riwayat"][0]["detail"]


def test_tanpa_ai_tidak_mengaku_memakai_alat(warung):
    d = warung.baca("kopi laku 5")
    assert d["alat"] == [] and "alat" not in warung.isi["riwayat"][0]["detail"]


@pytest.mark.parametrize("teks, isi, hasil", [
    ("indomi laku 6", {"nama": "indomi", "jumlah": 6}, ("mi", 6, None)),
    ("kopi ludes", {"nama": "Kopi", "id_barang": "kopi"}, ("kopi", None, 0)),
    ("mi goreng laku 6", {"nama": "mi goreng", "jumlah": 6}, (None, 6, None)),  # bisa jadi barang lain, jadi tidak disamakan
    ("kopi hampir habis", {"nama": "Kopi", "id_barang": "kopi"}, ("kopi", None, None)),
])
def test_barang_salah_ketik_dan_habis(gemini, warung, teks, isi, hasil):
    _, jawaban = gemini
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": teks, "jenis": "laku", **isi}]), [{"text": "ok"}]]
    b = warung.baca(teks)["baris"][0]
    assert (b["product_id"], b["qty"], b["left"]) == hasil


def test_uang_masuk_tanpa_barang_diambil_dari_tulisan(gemini, warung):
    _, jawaban = gemini
    teks = "uang masuk hari ini 85 ribu"
    jawaban += [panggil("susun_catatan", baris=[{"tulisan": teks, "jenis": "laku", "nama": "uang masuk", "tanpa_barang": True}]), [{"text": "ok"}]]
    assert warung.baca(teks)["baris"][0]["total"] == 85000
