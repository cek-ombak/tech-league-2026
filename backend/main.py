"""Pintu masuk aplikasi. Jalankan: python jalankan.py

Alurnya: ai_parser membaca, math_engine menghitung, approval_gate menyimpan setelah pengguna setuju.
"""

import logging
import mimetypes
import os
import re
import time
from collections import defaultdict, deque
from functools import partial
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Annotated, Literal, Optional, Union

from dotenv import load_dotenv

AKAR = Path(__file__).resolve().parent.parent
load_dotenv(AKAR / ".env")  # harus sebelum modul lain, karena mereka membaca isinya

from fastapi import Body, Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend import ai_parser, approval_gate, database, laporan, tanya, utang
from backend.ai_parser import MAX_DAYS_BACK, T
from backend.approval_gate import GateError

log = logging.getLogger("cek_ombak")
COOKIE = "cek_ombak"
MAKS_FOTO = 5 * 1024 * 1024
MAKS_KIRIM = MAKS_FOTO + 200_000
MAKS_DATA = 2_000_000
JENIS_FOTO = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}

mimetypes.add_type("text/javascript", ".js")  # di sebagian Windows file .js dikirim sebagai teks biasa
mimetypes.add_type("text/css", ".css")

# Yang membedakan tiap pekerjaan bagi mesin baca. Istilah dan data contohnya ada di frontend/data-contoh.js.
USAHA = {
    "warung": {"sebutan": "pemilik warung kecil", "left_type": "sale"},
    "makanan": {"sebutan": "penjual makanan rumahan", "left_type": "used"},
    "klinik": {"sebutan": "petugas klinik yang mencatat alat dan biaya, bukan data pasien", "left_type": "used", "debts": False},
    "kantor": {"sebutan": "staf administrasi kantor", "left_type": "used", "debts": False},
    "umum": {"sebutan": "pemilik usaha kecil", "left_type": "used"},
    "petani": {"sebutan": "petani", "left_type": "used", "harvests": True},
    "nelayan": {"sebutan": "nelayan", "left_type": "used", "harvests": True},
}


@asynccontextmanager
async def mulai(_):
    approval_gate.siapkan()
    yield


app = FastAPI(title="Sauh", description="AI memahami, kode menghitung, pemilik memutuskan.", lifespan=mulai)


@app.middleware("http")
async def pengaman(request: Request, lanjut):
    ukuran = request.headers.get("content-length", "0")
    batas = MAKS_KIRIM if request.url.path == "/api/nota" else MAKS_DATA
    if not ukuran.isdigit() or int(ukuran) > batas or (request.method in ("POST", "PUT") and "content-length" not in request.headers):
        return JSONResponse({"detail": "Kiriman terlalu besar. / Too large."}, status_code=413)
    ai_parser._bahasa.set("en" if request.query_params.get("bahasa") == "en" else "id")
    jawaban = await lanjut(request)
    jawaban.headers["X-Content-Type-Options"] = "nosniff"
    jawaban.headers["Referrer-Policy"] = "same-origin"
    jawaban.headers["X-Frame-Options"] = "SAMEORIGIN"
    if request.url.path.startswith("/api/"):
        jawaban.headers["Cache-Control"] = "no-store"
    elif "cache-control" not in jawaban.headers:
        jawaban.headers["Cache-Control"] = "no-cache"
    return jawaban


@app.exception_handler(GateError)
def ditahan(_, e: GateError):
    return JSONResponse({"detail": e.pesan, "kode": e.kode}, status_code=e.status)


@app.exception_handler(RequestValidationError)
def tidak_sesuai(_, e):
    return JSONResponse({"detail": T("Ada isian yang belum sesuai. Coba cek lagi.", "Something is not filled in correctly. Please check again."), "kode": "isian"}, status_code=422)


@app.exception_handler(Exception)
def tidak_terduga(_, e):
    """Isi kesalahan hanya masuk log. Pengguna mendapat pesan biasa."""
    log.error("Kesalahan tidak terduga", exc_info=e)
    return JSONResponse({"detail": T("Ada yang tidak beres di server. Catatanmu tidak berubah, coba lagi.", "Something went wrong on the server. Your records did not change, please try again."), "kode": "server"}, status_code=500)


# ---------- Siapa yang membuka ----------

def bahasa(bahasa: Literal["id", "en"] = "id"):
    ai_parser._bahasa.set(bahasa)
    return bahasa


def pengunjung(request: Request):
    kode = request.cookies.get(COOKIE, "")
    if re.fullmatch(r"[0-9a-f]{32}", kode):
        with database.connect() as conn:
            nomor = database.cari_pengunjung(conn, kode)
        if nomor:
            return nomor
    raise GateError(401, T("Muat ulang halamannya dulu.", "Please reload the page first."), "kenalan")


_terakhir_baca = defaultdict(deque)


def tidak_terlalu_sering(orang: Annotated[int, Depends(pengunjung)]):
    """Satu orang tidak bisa menghabiskan jatah AI milik semua orang."""
    batas, sekarang, catatan = int(os.getenv("BATAS_BACA_PER_MENIT") or 20), time.monotonic(), _terakhir_baca[orang]
    while catatan and sekarang - catatan[0] > 60:
        catatan.popleft()
    if len(catatan) >= batas:
        raise GateError(429, T("Terlalu sering. Tunggu sebentar, lalu coba lagi.", "Too many tries. Wait a moment, then try again."), "sering")
    catatan.append(sekarang)


Usaha = Literal["warung", "petani", "nelayan", "makanan", "klinik", "kantor", "umum"]
Orang = Annotated[int, Depends(pengunjung)]
Hari = Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")]
Angka = Annotated[Union[int, float, None], Field(ge=0, le=1e10, allow_inf_nan=False)]


def hari_benar(teks, hari_ini=None):
    """Tanggal catatan: hari ini sampai 60 hari ke belakang. Zona waktu pengguna bisa sehari lebih dulu dari server."""
    try:
        hari = date.fromisoformat(teks)
    except ValueError:
        raise HTTPException(400, T("Tanggalnya tidak benar.", "That date is not valid.")) from None
    batas = date.fromisoformat(hari_ini) if hari_ini else datetime.now(timezone.utc).date() + timedelta(days=1)
    if hari > batas or hari < batas - timedelta(days=MAX_DAYS_BACK + 1):
        raise HTTPException(400, T(f"Pilih tanggal dari hari ini sampai {MAX_DAYS_BACK} hari ke belakang.", f"Choose a date from today up to {MAX_DAYS_BACK} days back."))
    return teks


def konteks(orang, usaha, hari_ini):
    with database.connect() as conn:
        isi, _ = database.ambil_keadaan(conn, orang, usaha)
    if not isi:
        raise GateError(409, T("Datanya belum siap. Muat ulang halamannya.", "The data is not ready. Please reload the page."), "revisi")
    produk = approval_gate.daftar_barang(isi)
    # Pembaca hanya mendapat fungsi untuk bertanya, bukan jalan untuk mengubah catatan.
    pertanyaan = {"kenali": tanya.kenali, "arah": tanya.arah_uang, "jawab": partial(tanya.jawab, isi, produk, date.fromisoformat(hari_ini))}
    return {"tanya": pertanyaan, "debtors": [o["nama"] for o in utang.saldo(isi) if o["sisa"] > 0], "products": produk, "usaha": USAHA[usaha]["sebutan"], "period": {"today": hari_ini, **USAHA[usaha]}}


# ---------- Bentuk kiriman ----------

class Tulisan(BaseModel):
    teks: str = Field(max_length=1000)
    hariIni: Hari


class IsianBaris(BaseModel):
    id: str = Field(max_length=8)
    hapus: bool = False
    type: Optional[Literal["sale", "purchase", "damaged", "expense", "used", "harvest", "done", "repay"]] = None
    product_id: Optional[str] = Field(None, max_length=60)
    name: str = Field("", max_length=60)
    is_new: bool = False
    qty: Angka = None
    unit: Optional[str] = Field(None, max_length=20)
    unit_size: Angka = None
    left: Angka = None
    price: Angka = None
    price_mode: Literal["catalog", "unit", "total"] = "total"
    price_ok: bool = False
    approx: bool = False
    debtor: Optional[str] = Field(None, max_length=40)


class Isian(BaseModel):
    hari: Optional[Hari] = None
    tanpa_total: bool = False
    baris: list[IsianBaris] = Field([], max_length=100)

    def bersih(self):
        if self.hari:
            hari_benar(self.hari)
        return self.model_dump(exclude_unset=True)


# ---------- Data pengguna ----------

@app.get("/api/status")
def status(_: Annotated[str, Depends(bahasa)]):
    return {"server": "jalan", "ai": ai_parser.ai_status(), "database": "SQLite"}


@app.get("/api/keadaan")
def baca_keadaan(usaha: Usaha, request: Request, response: Response, _: Annotated[str, Depends(bahasa)]):
    try:
        orang = pengunjung(request)
    except GateError:
        orang, kode = approval_gate.tambah_pengunjung()
        aman = request.headers.get("x-forwarded-proto", request.url.scheme) == "https"
        response.set_cookie(COOKIE, kode, max_age=365 * 86400, httponly=True, samesite="lax", secure=aman)
    with database.connect() as conn:
        isi, revisi = database.ambil_keadaan(conn, orang, usaha)
    return {"isi": isi, "revisi": revisi, "ai": ai_parser.ai_status()}


@app.put("/api/keadaan")
def tulis_keadaan(usaha: Usaha, orang: Orang, _: Annotated[str, Depends(bahasa)], isi: Annotated[dict, Body()], revisi: Annotated[int, Body()]):
    return {"revisi": approval_gate.simpan_keadaan(orang, usaha, isi, revisi)}


@app.delete("/api/keadaan")
def hapus_keadaan(usaha: Usaha, orang: Orang):
    approval_gate.hapus_keadaan(orang, usaha)
    return {"revisi": 0}


# ---------- AI membaca. Hasilnya selalu draf. ----------

def sisa_utang(berutang, nama):
    """Sisa utang satu orang. None kalau namanya kosong atau cocok dengan lebih dari satu orang."""
    cocok = utang.cari_orang(berutang, nama) if nama else []
    return None if not nama or len(cocok) > 1 else sum(o["sisa"] for o in cocok)


def tampilan(nomor, draf, isi):
    cek = approval_gate.hitung(draf, isi)
    berutang = utang.saldo(isi, draf.get("menggantikan"))
    baris = []
    for r in cek["rows"]:
        b, produk = r["line"], r["product"]
        baris.append({
            **{k: b[k] for k in ("id", "type", "product_id", "name", "is_new", "qty", "unit", "unit_size", "basis", "left", "price", "price_mode", "approx", "debtor", "general", "unreadable", "amount_hint", "note")},
            "tertulis": b["raw"], "satuan": approval_gate._satuan(r), "eceran": (produk or {}).get("unit_label") or (produk or {}).get("base_unit"),
            "mirip": (b.get("unsure_product") or {}).get("typed"), "jumlah": r["base_qty"], "total": r["total"], "hargaSatuan": r["unit_price"], "stok": (produk or {}).get("current_stock"),
            "kurang": r["missing"], "tersedia": r["available"], "utangnya": sisa_utang(berutang, b["debtor"]), "hargaLalu": approval_gate.harga_terakhir(r, draf, isi), "peringatan": [{k: v for k, v in w.items() if k != "trace"} for w in r["warnings"]],
            "pas": cek["receipt"]["diff"] + (r["total"] or 0) if cek["receipt"] else None,
        })
    return {"draf": nomor, "hari": draf["hari"], "teks": draf["teks"], "asal": draf["asal"], "pesan": draf["pesan"], "pembaca": draf["pembaca"], "alat": draf.get("alat") or [], "ditolak": draf.get("ditolak") or [], "baris": baris,
            "masuk": cek["money_in"], "keluar": cek["money_out"], "utang": cek["money_owed"], "nota": cek["receipt"], "ditulis": cek["stated"], "masalah": approval_gate._masalah(cek),
            "kembar": approval_gate.catatan_kembar(draf, cek, isi)}


def lewat_alat(baca):
    """Nama alat yang dijalankan model, supaya kerja agennya kelihatan di Riwayat."""
    nama = ", ".join(baca.get("tools") or [])
    return T(f" memakai alat {nama}", f" using {nama}") if nama else ""


def jadikan_draf(orang, usaha, baca, teks, asal, hari):
    pembaca = baca["pembaca"]
    draf = {"asal": asal, "teks": teks, "hari": hari, "baris": baca["lines"], "total_nota": baca.get("total"), "total_ditulis": baca.get("stated_total"),
            "pesan": baca["notices"], "pembaca": pembaca, "alat": baca.get("tools") or [], "ditolak": baca.get("refused") or []}
    pendek = teks if len(teks) <= 80 else teks[:80] + "…"
    nomor, isi, revisi = approval_gate.ajukan(orang, usaha, draf, T(f"Dibaca {pembaca}{lewat_alat(baca)}: \"{pendek}\"", f"Read by {pembaca}{lewat_alat(baca)}: \"{pendek}\"") if pembaca else pendek)
    return {**tampilan(nomor, draf, isi), "isi": isi, "revisi": revisi}


def dibaca_oleh(baca):
    nama = ai_parser.ai_status()
    return nama["label"] if nama["mode"] == "live" and baca["live"] else T("aturan bahasa", "built-in rules")


@app.post("/api/baca", dependencies=[Depends(tidak_terlalu_sering)])
def baca(body: Tulisan, usaha: Usaha, orang: Orang, _: Annotated[str, Depends(bahasa)]):
    teks, hari_ini = body.teks.strip(), hari_benar(body.hariIni)
    if not teks:
        raise HTTPException(400, T("Tulis dulu catatannya.", "Write something first."))
    hasil = ai_parser.read_note(teks, konteks(orang, usaha, hari_ini))
    hasil["pembaca"] = dibaca_oleh(hasil)
    if hasil["kind"] == "note":
        return jadikan_draf(orang, usaha, hasil, teks, "ketikan", hasil["date"] or hari_ini)
    if hasil["kind"] == "budget":
        uang = hasil["budget"]
        isi, revisi = approval_gate.catat_langkah(orang, usaha, T(f"Uang belanja dibaca {hasil['pembaca']}: \"{teks[:80]}\"", f"Budget read by {hasil['pembaca']}: \"{teks[:80]}\""))
        return {"uang": uang["amount"], "pilihan_uang": (uang["ambiguous"] or {}).get("options"), "isi": isi, "revisi": revisi}
    if hasil["kind"] == "answer":
        j = hasil["answer"]
        isi, revisi = approval_gate.catat_langkah(orang, usaha, T(f"\"{teks[:80]}\" dijawab {hasil['pembaca']}{lewat_alat(hasil)}: {j['teks']}", f"\"{teks[:80]}\" answered by {hasil['pembaca']}{lewat_alat(hasil)}: {j['teks']}"))
        return {"jawaban": {**j, "pembaca": hasil["pembaca"]}, "isi": isi, "revisi": revisi}
    jawab = " ".join(hasil["notices"]) or T("Belum ketemu barang atau angkanya. Coba tulis seperti \"kopi laku 5\" atau \"bayar listrik 50rb\".",
                                            "No item or number was found. Try something like \"sold 5 coffee\" or \"paid electricity 50k\".")
    isi, revisi = approval_gate.catat_langkah(orang, usaha, T(f"\"{teks[:80]}\" dijawab: {jawab}", f"\"{teks[:80]}\" answered: {jawab}"))
    return {"jawab": jawab, "isi": isi, "revisi": revisi}


def jenis_foto(data):
    """Dilihat dari isi filenya, bukan dari nama atau keterangan pengirim."""
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


@app.post("/api/nota", dependencies=[Depends(tidak_terlalu_sering)])
def baca_nota(usaha: Usaha, orang: Orang, _: Annotated[str, Depends(bahasa)], hariIni: Annotated[str, Form()], foto: Annotated[UploadFile, File()]):
    """Foto dibaca lalu dibuang. Tidak ada foto yang disimpan di server."""
    hari = hari_benar(hariIni)
    data = foto.file.read(MAKS_FOTO + 1)
    if len(data) > MAKS_FOTO:
        raise HTTPException(413, T("Fotonya terlalu besar. Paling besar 5 MB.", "The photo is too large. 5 MB at most."))
    jenis = jenis_foto(data)
    if not jenis:
        raise HTTPException(415, T("File itu bukan foto JPG, PNG, atau WebP.", "That file is not a JPG, PNG or WebP photo."))
    hasil = ai_parser.read_receipt_photo(data, JENIS_FOTO[jenis], konteks(orang, usaha, hari))
    if not hasil["lines"]:
        return {"jawab": " ".join(hasil["notices"])}
    return jadikan_draf(orang, usaha, {**hasil, "pembaca": ai_parser.ai_status()["label"]}, T("Foto nota", "Receipt photo"), "foto", hari)


CONTOH_NOTA = {
    "jelas": (["Kopi sachet 20 x 1.500", "Telur 30 x 2.000"], 90000),
    "buram": (["Kopi sachet 20 x 1.500", "Mi instan 30 x 3.000", "Telur ▒▒ x ▒▒▒▒▒"], 160000),
    "grosir": (["Mi instan 1 dus 115.000", "Kopi sachet 3 renceng x 15.000", "Gula pasir 5 kg x 16.000"], 240000),
}


@app.post("/api/nota-contoh/{kode}")
def baca_nota_contoh(kode: Literal["jelas", "buram", "grosir"], usaha: Usaha, orang: Orang, hariIni: Hari, _: Annotated[str, Depends(bahasa)]):
    """Tiga nota buatan untuk mencoba tanpa kunci AI. Tulisannya sudah tersedia, jadi tidak ada foto yang dibaca."""
    if usaha != "warung":
        raise HTTPException(404, T("Contoh nota hanya untuk warung.", "Sample receipts are for the shop only."))
    tulisan, total = CONTOH_NOTA[kode]
    hari = hari_benar(hariIni)
    hasil = ai_parser.read_receipt_rows([*tulisan, f"Total {total}"], konteks(orang, usaha, hari))
    return jadikan_draf(orang, usaha, {**hasil, "pembaca": T("aturan bahasa", "built-in rules")}, T("Contoh nota", "Sample receipt") + ": " + ", ".join(tulisan), "foto", hari)


class BayarUtang(BaseModel):
    orang: str = Field(min_length=1, max_length=40)
    jumlah: float = Field(gt=0, le=1e10, allow_inf_nan=False)
    hariIni: Hari


@app.post("/api/utang/bayar")
def bayar_utang(body: BayarUtang, usaha: Usaha, orang: Orang, _: Annotated[str, Depends(bahasa)]):
    """Tombol "Dibayar" di halaman Utang. Tetap menjadi draf yang harus diperiksa dan disimpan."""
    baris = ai_parser.new_line(id="L1", type="repay", debtor=body.orang.strip(), price=ai_parser.tidy(body.jumlah), name=T("Bayar utang", "Debt payment"))
    teks = T(f"{body.orang.strip()} bayar utang {ai_parser.rupiah(body.jumlah)}", f"{body.orang.strip()} paid {ai_parser.rupiah(body.jumlah)} of debt")
    return jadikan_draf(orang, usaha, {"lines": [baris], "notices": [], "pembaca": ""}, teks, "ketikan", hari_benar(body.hariIni))


# ---------- Pengguna memeriksa dan memutuskan ----------

@app.post("/api/draf/{nomor}/periksa")
def periksa(nomor: int, body: Isian, usaha: Usaha, orang: Orang, _: Annotated[str, Depends(bahasa)]):
    """Hitung ulang setiap kali pengguna mengubah isian. Tidak ada yang disimpan."""
    with database.connect() as conn:
        draf = database.ambil_draf(conn, orang, usaha, nomor)
        isi, _r = database.ambil_keadaan(conn, orang, usaha)
    if not draf or not isi:
        raise GateError(404, T("Drafnya tidak ditemukan. Tulis ulang catatannya.", "The draft was not found. Please write the record again."), "hilang")
    if draf["status"] != "menunggu":
        raise GateError(409, T("Catatan ini sudah disimpan sebelumnya.", "This record was already saved."), "sudah")
    return tampilan(nomor, approval_gate.gabung(draf["isi"], body.bersih(), isi), isi)


@app.post("/api/draf/{nomor}/setujui")
def setujui(nomor: int, body: Isian, usaha: Usaha, orang: Orang, _: Annotated[str, Depends(bahasa)]):
    return approval_gate.setujui(orang, usaha, nomor, body.bersih())


@app.post("/api/catatan/{kunci}/perbaiki")
def perbaiki(kunci: str, usaha: Usaha, orang: Orang, _: Annotated[str, Depends(bahasa)]):
    with database.connect() as conn:
        isi, _r = database.ambil_keadaan(conn, orang, usaha)
    draf = approval_gate.draf_dari_catatan(approval_gate._ada(isi), kunci)
    nomor, isi, revisi = approval_gate.ajukan(orang, usaha, draf)
    return {**tampilan(nomor, draf, isi), "isi": isi, "revisi": revisi}


@app.get("/api/laporan")
def baca_laporan(usaha: Usaha, orang: Orang, hariIni: Hari, _: Annotated[str, Depends(bahasa)], bulanLalu: bool = False):
    with database.connect() as conn:
        isi, _r = database.ambil_keadaan(conn, orang, usaha)
    try:
        hari = date.fromisoformat(hariIni)
    except ValueError:
        raise HTTPException(400, T("Tanggalnya tidak benar.", "That date is not valid.")) from None
    return laporan.susun(isi, hari, bulan_selesai=bulanLalu)


@app.api_route("/api/{sisa:path}", methods=["GET", "POST", "PUT", "DELETE"], include_in_schema=False)
def tidak_ada(sisa: str):
    raise HTTPException(404, "Alamat ini tidak ada.")


# Baris ini harus paling bawah karena menangkap semua alamat lain.
app.mount("/", StaticFiles(directory=AKAR / "frontend", html=True), name="frontend")
