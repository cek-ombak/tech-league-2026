"""
app.py: pintu masuk aplikasi Cek Ombak dan seluruh REST API.

Alur setiap catatan:
    ai_parser membaca -> math_engine menghitung -> approval_gate.propose() menyimpan draf "pending"
    -> pemilik memeriksa di layar -> approval_gate.decide() menghitung ulang, lalu menulis transaksi dan stok.
File ini tidak pernah menulis ke database sendiri. Koneksinya hanya-baca.

Menjalankan:   python app.py          (buka http://127.0.0.1:8000)
Buka di HP:    python app.py --hp     (HP dan laptop di Wi-Fi yang sama)
"""
import mimetypes
import os
import re
import secrets
import socket
import sys
from contextlib import asynccontextmanager
from datetime import date as Date
from pathlib import Path
from typing import Annotated, Literal

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")  # harus sebelum modul lain, karena mereka membaca isinya

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field

import ai_parser
import approval_gate
import database
import math_engine
from approval_gate import GateError
from math_engine import join_text, number_text
from seed_data import BUSINESS_TYPES, PERIOD, RECEIPT_PRESETS, scan_receipt

MONTH = f"{PERIOD['year']}-{PERIOD['month']:02d}"
MAX_PHOTO = 5 * 1024 * 1024
PHOTO_TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}
COOKIE = "cek_ombak"

# Di sebagian Windows, file .js dikirim sebagai teks biasa dan ditolak browser. Dua baris ini memastikan jenisnya benar.
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/css", ".css")


@asynccontextmanager
async def lifespan(_):
    database.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    approval_gate.prepare()
    yield


app = FastAPI(title="Cek Ombak", version="1.0", lifespan=lifespan,
              description="AI memahami omongan, kode menghitung, pemilik memutuskan.")
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")
templates = Jinja2Templates(directory=BASE_DIR / "templates")


# ----------------------------------------------------------------------
# Pengaman umum
# ----------------------------------------------------------------------

CONTENT_POLICY = ("default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
                  "font-src https://fonts.gstatic.com; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'")


@app.middleware("http")
async def guard(request: Request, call_next):
    """Tolak kiriman yang terlalu besar sebelum dibaca, dan pasang header keamanan."""
    size = request.headers.get("content-length", "0")
    if not size.isdigit() or int(size) > MAX_PHOTO + 100_000:
        return JSONResponse({"detail": "Fotonya terlalu besar. Paling besar 5 MB."}, status_code=413)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    return response


@app.exception_handler(GateError)
def gate_error(_, error: GateError):
    return JSONResponse({"detail": error.message}, status_code=error.status)


@app.exception_handler(RequestValidationError)
def bad_request(_, error: RequestValidationError):
    fields = [".".join(map(str, e["loc"][1:])) for e in error.errors()]
    return JSONResponse({"detail": "Ada isian yang belum sesuai. Coba cek lagi.", "fields": fields}, status_code=422)


@app.exception_handler(Exception)
def server_error(_, __):
    return JSONResponse({"detail": "Ada yang salah di server. Coba lagi sebentar."}, status_code=500)


def current_business(request: Request) -> int:
    """
    Tiap browser punya salinan warung contoh sendiri, dikenali dari cookie acak.
    Tanpa cookie (misalnya curl) dipakai warung contoh bawaan.
    """
    visitor = request.cookies.get(COOKIE, "")
    if not re.fullmatch(r"[0-9a-f]{32}", visitor):
        return database.DEFAULT_BUSINESS
    with database.connect() as conn:
        existing = database.find_visitor(conn, visitor)
    return existing or approval_gate.add_visitor(visitor)


Business = Annotated[int, Depends(current_business)]


# ----------------------------------------------------------------------
# Bentuk data yang diterima dari layar
# ----------------------------------------------------------------------

Number = Annotated[int | float | None, Field(ge=0, le=1e13)]
Unit = Annotated[str | None, Field(max_length=20)]


class LineEdit(BaseModel):
    id: str = Field(pattern=r"^[A-Z]\d{1,4}$")
    type: Literal["sale", "purchase", "damaged", "expense"] | None = None
    product_id: str | None = Field(None, max_length=80)
    name: str = Field("", max_length=60)
    is_new: bool = False
    new_base_unit: Unit = None
    qty: Number = None
    unit: Unit = None
    unit_size: Number = None
    basis: Literal["qty", "left"] = "qty"
    left: Number = None
    price_mode: Literal["catalog", "unit", "total"] = "total"
    price: Number = None
    price_ok: bool = False
    unreadable: bool = False
    general: bool = False
    unsure_product: dict | None = None


class Swap(BaseModel):
    in_id: str
    out_id: str | None = None


class Edits(BaseModel):
    """Isian pemilik. Yang tidak dikirim berarti tidak berubah."""
    date: Date | None = None
    lines: list[LineEdit] | None = Field(None, max_length=100)
    receipt_total: Number = None
    quantities: dict[str, Number] | None = None
    swap: Swap | None = None


class NoteInput(BaseModel):
    text: str = Field(max_length=1000)
    date: Date | None = None


class PresetInput(BaseModel):
    date: Date | None = None


class BudgetInput(BaseModel):
    text: str = Field(max_length=300)
    amount: Number = None  # dipakai saat pemilik menjawab pertanyaan "200 itu berapa rupiah?"


class DecisionInput(BaseModel):
    decision: str = Field(max_length=30)
    edits: Edits | None = None


class DayInput(BaseModel):
    status: Literal["closed", "forgot_logged", "unresolved"]
    also: list[Date] = Field([], max_length=31)  # tanggal lain yang ditandai sekaligus


def day_text(value: Date | None) -> str:
    """Tanggal harus di dalam bulan data contoh dan tidak melewati "hari ini"."""
    text = value.isoformat() if value else PERIOD["today"]
    if not text.startswith(MONTH) or text > PERIOD["today"]:
        raise HTTPException(400, f"Data contoh ini cuma untuk {PERIOD['label']} {PERIOD['year']}.")
    return text


def clean_edits(edits: Edits | None) -> dict:
    if not edits:
        return {}
    data = edits.model_dump(exclude_unset=True)
    if "date" in data:
        data["date"] = day_text(edits.date)
    ids = [line["id"] for line in data.get("lines") or []]
    if len(ids) != len(set(ids)):
        raise HTTPException(400, "Ada baris yang dobel. Muat ulang halamannya, ya.")
    return data


# ----------------------------------------------------------------------
# Menyusun tampilan draf
# ----------------------------------------------------------------------

def load_context(business_id):
    """Salinan data untuk dibaca ai_parser. Tidak ada koneksi database yang ikut dikirim."""
    with database.connect() as conn:
        return {"products": database.get_products(conn, business_id), "transactions": database.get_transactions(conn, business_id), "period": PERIOD}


PRODUCT_FIELDS = ("id", "name", "short", "base_unit", "unit_conversions", "current_stock", "last_buy_price", "is_new")


def row_view(row, receipt):
    line, product = row["line"], row["product"]
    last_price, price_each = None, line["price"] if line["price_mode"] == "unit" else None
    if product and line["type"] == "purchase" and math_engine.positive(product["last_buy_price"]):
        factor = math_engine.unit_factor(product, line["unit"], line["unit_size"])
        last_price = math_engine.money(product["last_buy_price"] * factor) if factor else None
    if row["total"] and math_engine.positive(line["qty"]):
        price_each = math_engine.money(row["total"] / line["qty"])
    return {
        **{k: row[k] for k in ("id", "base_qty", "factor", "unit_price", "total", "missing", "noop", "left_calc", "shortage", "available")},
        "line": {k: v for k, v in line.items() if k not in ("raw", "pre_trace")},
        "product": product and {k: product.get(k) for k in PRODUCT_FIELDS},
        "spoken_unit": ai_parser.spoken_unit(product),
        "questions": {code: ai_parser.ask(row, code) for code in row["missing"]},
        "warnings": [{k: v for k, v in w.items() if k != "trace"} for w in row["warnings"]],
        "price_each": price_each,                                                # harga per satuan yang ditulis, misalnya per dus
        "last_price": last_price,                                                # harga beli terakhir untuk satuan itu
        "fill_gap": receipt["diff"] + (row["total"] or 0) if receipt else None,  # isian yang membuat nota pas
    }


def draft_view(draft, products):
    """Isi draf yang siap digambar layar. Semua angkanya baru saja dihitung math_engine."""
    payload = draft["edited_payload"] or draft["parsed_payload"]
    edited = payload != draft["parsed_payload"]
    plan, batch = approval_gate.check(draft["type"], payload, products)
    view = {**{k: draft[k] for k in ("id", "type", "source_type", "raw_input", "receipt_preview", "status")},
            "date": payload["date"], "notices": payload.get("notices", []), "edited": edited}
    ai_reply = None if edited else payload.get("ai_reply")
    if plan:
        items = [{**i, "postpone_reason": ai_parser.postpone_reason(i, plan["left"]), "min_cost": math_engine.money(i["step"] * i["price"])}
                 for i in plan["items"]]
        return {**view, "message": ai_reply or ai_parser.explain_plan(plan, edited),
                "plan": {**{k: plan[k] for k in ("budget", "total", "left", "over", "mode")}, "items": items}}
    return {
        **view, "message": ai_reply or ai_parser.reply(batch, "receipt" if draft["source_type"] == "receipt" else "text"),
        "receipt_total": payload["receipt_total"], "rows": [row_view(r, batch["receipt"]) for r in batch["rows"]],
        **{k: batch[k] for k in ("money_in", "money_out", "receipt", "stated", "effects", "blocking")},
    }


def get_view(business_id, draft_id):
    with database.connect() as conn:
        draft = database.get_draft(conn, business_id, draft_id)
        products = database.get_products(conn, business_id)
    if not draft:
        raise HTTPException(404, "Draf tidak ditemukan.")
    return draft_view(draft, products)


def step(module, text):
    return {"module": module, "text": text}


def describe_check(check):
    """Ringkasan hitungan untuk Riwayat AI."""
    parts = []
    if check["money_in"]:
        parts.append(f"uang masuk {number_text(check['money_in'])}")
    if check["money_out"]:
        parts.append(f"uang keluar {number_text(check['money_out'])}")
    if check["receipt"]:
        diff = check["receipt"]["diff"]
        parts.append(f"selisih {number_text(diff)} dari total nota" if diff else "cocok dengan total nota")
    if check["incomplete"]:
        parts.append(f"{len(check['incomplete'])} baris belum bisa dihitung")
    return f"Hasilnya {join_text(parts)}." if parts else "Belum ada yang bisa dihitung."


def propose_note(business_id, context, read, raw_input, source_type, day, receipt_preview=None):
    """Hasil baca (kalimat atau nota) dihitung, lalu diajukan sebagai draf."""
    payload = {"date": day, "lines": read["lines"], "receipt_total": read.get("total"), "stated_total": read.get("stated_total"),
               "notices": read["notices"], "ai_reply": read["reply"]}
    check = math_engine.validate_batch(payload["lines"], context["products"], payload["receipt_total"], payload["stated_total"])
    steps = [step("ai_parser.py", " ".join(read["steps"]))]
    if read["lines"]:
        steps[0]["text"] += f" Balasannya: \"{read['reply'] or ai_parser.reply(check, source_type)}\""
    steps.append(step("math_engine.py", describe_check(check)))
    draft_id = approval_gate.propose(business_id, "transaction_batch", source_type, raw_input, payload, steps, check["trace"], receipt_preview)
    return {"draft": get_view(business_id, draft_id)}


def propose_shopping(business_id, context, read, raw_input, amount=None):
    """Uang yang disebut pemilik menjadi saran belanja, lalu diajukan sebagai draf."""
    options = (read["ambiguous"] or {}).get("options", [])
    amount = amount if amount in options else read["amount"]
    if not amount:
        if read["ambiguous"]:
            return {"ask_budget": {"text": raw_input, **read["ambiguous"]}}
        return {"message": "Uangnya berapa? Tulis nominalnya, misalnya \"uangku 200 ribu\"."}
    plan = math_engine.shopping_plan(context["products"], context["transactions"], amount, read["only"])
    plan["only_names"] = [p["short"] or p["name"] for p in context["products"] if p["id"] in read["only"]]
    is_empty = not plan["items"] or plan["mode"] == "belum_cukup"
    explanation = (None if is_empty else read["reply"]) or ai_parser.explain_plan(plan)
    only = f", khusus untuk {join_text(plan['only_names']).lower()}" if plan["only_names"] else ""
    steps = [
        step("ai_parser.py", f"{' '.join(read['steps'])} Uang yang tersedia {number_text(amount)}{only}. Alasannya: \"{explanation}\""),
        step("math_engine.py", f"Total {number_text(plan['total'])} dari uang {number_text(amount)}, sisa {number_text(plan['left'])}."
             if plan["items"] else f"Tidak ada stok yang kurang dari {math_engine.COVER_DAYS} hari."),
    ]
    trace = plan.pop("trace")
    if is_empty:
        approval_gate.log_only(business_id, raw_input, "budget_query", steps, trace)
        return {"message": explanation}
    payload = {"date": PERIOD["today"], "plan": plan, "ai_reply": read["reply"]}
    draft_id = approval_gate.propose(business_id, "shopping_plan", "budget_query", raw_input, payload, steps, trace)
    return {"draft": get_view(business_id, draft_id)}


# ----------------------------------------------------------------------
# Halaman
# ----------------------------------------------------------------------

@app.get("/", response_class=HTMLResponse, include_in_schema=False)
def index(request: Request):
    version = int(max(f.stat().st_mtime for f in (BASE_DIR / "static").iterdir()))
    response = templates.TemplateResponse(request, "index.html", {"version": version, "month": MONTH})
    response.headers["Content-Security-Policy"] = CONTENT_POLICY
    if not re.fullmatch(r"[0-9a-f]{32}", request.cookies.get(COOKIE, "")):
        response.set_cookie(COOKIE, secrets.token_hex(16), max_age=approval_gate.VISITOR_DAYS * 86400, httponly=True, samesite="lax")
    return response


@app.get("/uploads/{name}", include_in_schema=False)
def photo(name: str):
    """Kirim foto nota. Nama filenya acak dan hanya pola itu yang diterima, jadi file lain di server tidak bisa diminta."""
    match = re.fullmatch(r"[0-9a-f]{32}\.(jpg|png|webp)", name)
    path = database.UPLOAD_DIR / name
    if not match or not path.is_file():
        raise HTTPException(404, "Foto tidak ditemukan.")
    return FileResponse(path, media_type=PHOTO_TYPES[match[1]], headers={"Cache-Control": "private, max-age=86400"})


# ----------------------------------------------------------------------
# F1, F2, F5: AI membaca. Hasilnya selalu draf "pending".
# ----------------------------------------------------------------------

@app.get("/api/status", tags=["Umum"])
def status(business_id: Business):
    with database.connect() as conn:
        business = database.get_business(conn, business_id)
    return {"ai": ai_parser.ai_status(), "period": PERIOD, "changed": bool(business["changed"]), "units": ai_parser.ALL_UNITS,
            "business": {"name": business["name"], **BUSINESS_TYPES[business["type"]]}, "receipt_presets": RECEIPT_PRESETS}


@app.post("/api/notes/parse", tags=["Catat"])
def parse_note(body: NoteInput, business_id: Business):
    """F1: kalimat bebas atau rekap akhir hari menjadi draf."""
    text, day = body.text.strip(), day_text(body.date)
    if not text:
        raise HTTPException(400, "Tulis dulu catatannya, misalnya \"kopi laku 5\".")
    context = load_context(business_id)
    read = ai_parser.read_note(text, context)
    if read["kind"] == "note":
        return propose_note(business_id, context, read, text, "text", read["date"] or day)
    if read["kind"] == "budget":
        return propose_shopping(business_id, context, {**read["budget"], "steps": read["steps"], "reply": read["reply"]}, text)
    message = " ".join(read["notices"]) or "Belum ketemu barang atau angkanya. Coba tulis seperti \"kopi laku 5\" atau \"bayar listrik 50rb\"."
    approval_gate.log_only(business_id, text, "text", [step("ai_parser.py", f"{' '.join(read['steps'])} Balasannya: \"{message}\"")])
    return {"message": message}


@app.post("/api/receipt/preset/{preset_id}", tags=["Catat"])
def parse_preset(preset_id: str, body: PresetInput, business_id: Business):
    """F2: salah satu dari tiga nota contoh."""
    preset = next((p for p in RECEIPT_PRESETS if p["id"] == preset_id), None)
    if not preset:
        raise HTTPException(404, "Contoh nota itu tidak ada.")
    context = load_context(business_id)
    read = ai_parser.read_receipt_rows(scan_receipt(preset["receipt"]), context)
    return propose_note(business_id, context, read, f"{preset['label']} (contoh)", "receipt", day_text(body.date), preset["receipt"])


def photo_type(data: bytes):
    """Jenis foto dilihat dari isi filenya, bukan dari nama atau keterangan pengirim."""
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


@app.post("/api/receipt/parse", tags=["Catat"])
def parse_photo(business_id: Business, file: Annotated[UploadFile, File()], date: Annotated[Date | None, Form()] = None):
    """F2: foto nota asli. Dibaca Vision kalau API key ada. Kalau tidak, pemilik mengetik sendiri sambil melihat fotonya."""
    day = day_text(date)
    data = file.file.read(MAX_PHOTO + 1)
    if len(data) > MAX_PHOTO:
        raise HTTPException(413, "Fotonya terlalu besar. Paling besar 5 MB.")
    kind = photo_type(data)
    if not kind:
        raise HTTPException(415, "File itu bukan foto JPG, PNG, atau WEBP.")
    name = f"{secrets.token_hex(16)}.{kind}"
    (database.UPLOAD_DIR / name).write_bytes(data)
    context = load_context(business_id)
    read = ai_parser.read_receipt_photo(data, PHOTO_TYPES[kind], context)
    preview = {"kind": "upload", "file": name, "read": read["read"]}
    return propose_note(business_id, context, read, "Foto nota unggahan", "receipt", day, preview)


@app.post("/api/shopping/suggest", tags=["Belanja"])
def suggest(body: BudgetInput, business_id: Business):
    """F5: saran belanja yang tidak pernah melewati uang pemilik."""
    text = body.text.strip()
    if not text:
        return {"message": "Uangnya berapa? Tulis nominalnya, misalnya \"uangku 200 ribu\"."}
    context = load_context(business_id)
    return propose_shopping(business_id, context, ai_parser.read_budget(text, context), text, body.amount)


# ----------------------------------------------------------------------
# F3, F6: pemilik memeriksa dan memutuskan
# ----------------------------------------------------------------------

@app.get("/api/drafts", tags=["Persetujuan"])
def drafts(business_id: Business, status: Literal["pending", "approved", "edited_approved", "rejected"] | None = "pending"):
    with database.connect() as conn:
        rows = database.get_drafts(conn, business_id, status)
    return [{k: d[k] for k in ("id", "type", "source_type", "raw_input", "status", "created_at", "decided_at")} for d in rows]


@app.get("/api/drafts/{draft_id}", tags=["Persetujuan"])
def draft_detail(draft_id: int, business_id: Business):
    return get_view(business_id, draft_id)


@app.post("/api/drafts/{draft_id}/validate", tags=["Persetujuan"])
def validate_draft(draft_id: int, edits: Edits, business_id: Business):
    """Hitung ulang setiap kali pemilik mengubah isian. Isiannya disimpan di draf, statusnya tetap "pending"."""
    draft = approval_gate.edit(business_id, draft_id, clean_edits(edits))
    with database.connect() as conn:
        return draft_view(draft, database.get_products(conn, business_id))


@app.post("/api/drafts/{draft_id}/decide", tags=["Persetujuan"])
def decide_draft(draft_id: int, body: DecisionInput, business_id: Business):
    """F6: satu-satunya jalan dari draf ke transaksi dan stok. Ditolak dengan HTTP 400 kalau belum lengkap atau melebihi uang."""
    result = approval_gate.decide(business_id, draft_id, body.decision, clean_edits(body.edits))
    if result["status"] == "rejected":
        return {**result, "message": "Ditolak. Stok dan laporan tidak berubah."}
    parts = [f"uang masuk {number_text(result['money_in'])}" if result["money_in"] else "",
             f"uang keluar {number_text(result['money_out'])}" if result["money_out"] else "",
             f"{result['stock_changes']} stok diperbarui" if result["stock_changes"] else ""]
    return {**result, "message": f"Tersimpan untuk {ai_parser.short_date(result['date'])}: {join_text(filter(None, parts))}."}


# ----------------------------------------------------------------------
# F4, F7, F8, F9: stok, laporan, hari kosong, riwayat
# ----------------------------------------------------------------------

@app.get("/api/products", tags=["Stok"])
def products(business_id: Business):
    """F4: sisa stok, kecepatan laku, dan perkiraan habis."""
    context = load_context(business_id)
    rows = math_engine.stock_list(context["products"], context["transactions"])
    return {"cover_days": math_engine.COVER_DAYS, "low": sum(r["status"] in ("Menipis", "Habis") for r in rows),
            "products": [{k: v for k, v in r.items() if k not in ("aliases", "descriptors")} for r in rows]}


def load_report(business_id, month):
    if month != MONTH:
        raise HTTPException(404, f"Data contoh ini cuma untuk {PERIOD['label']} {PERIOD['year']}.")
    with database.connect() as conn:
        transactions = database.get_transactions(conn, business_id, month)
        report = math_engine.monthly_report(transactions, database.get_missing_days(conn, business_id), PERIOD)
        return report, transactions, bool(database.get_business(conn, business_id)["changed"])


@app.get("/api/reports/{month}", tags=["Laporan"])
def report(month: str, business_id: Business):
    """F7 dan F8: ringkasan bulanan, dijumlahkan langsung dari transaksi di SQLite."""
    result, _, changed = load_report(business_id, month)
    top, rest = result["top"][:8], result["top"][8:]
    if rest:  # supaya ringkasannya tetap muat 1 halaman
        top.append({"name": f"{len(rest)} barang lain", "unit": None, "qty": None, "total": sum(r["total"] for r in rest)})
    return {
        **result, "changed": changed, "period": PERIOD, "top": top,
        "expense_list": result["expense_list"][:9],
        "ranges": {k: math_engine.day_ranges(result[k]) for k in ("closed", "forgot", "unresolved", "empty")},
    }


@app.get("/api/reports/{month}/evidence", tags=["Laporan"])
def evidence(month: str, business_id: Business, kind: Literal["cash_in", "cash_out", "difference", "day"], date: Date | None = None):
    """F7 "Lihat bukti": dari angka laporan sampai ke kalimat asli atau notanya."""
    result, transactions, _ = load_report(business_id, month)
    if kind == "day":
        transactions = [t for t in transactions if t["date"] == day_text(date)]
    else:
        types = {"cash_in": ("sale",), "cash_out": ("purchase", "expense"), "difference": ()}[kind]
        transactions = [t for t in reversed(transactions) if t["type"] in types]
    return {"kind": kind, "transactions": transactions, "total": sum(t["total_amount"] for t in transactions),
            **{k: result[k] for k in ("cash_in", "cash_out", "diff", "purchases", "expenses", "trace")}}


@app.post("/api/missing-days/{date}", tags=["Laporan"])
def mark_missing_day(date: Date, body: DayInput, business_id: Business):
    """F8: tandai hari kosong. Transaksinya tidak pernah diisi otomatis."""
    approval_gate.mark_days(business_id, sorted({day_text(d) for d in (date, *body.also)}), body.status)
    return {"message": f"Ditandai: {approval_gate.DAY_LABEL[body.status].lower()}. Tidak ada transaksi yang dibuat."}


@app.delete("/api/missing-days/{date}", tags=["Laporan"])
def unmark_missing_day(date: Date, business_id: Business):
    approval_gate.mark_days(business_id, [day_text(date)], None)
    return {"message": "Tandanya dibatalkan."}


@app.get("/api/audit-logs", tags=["Riwayat AI"])
def audit_logs(business_id: Business):
    """F9: siapa membaca, siapa menghitung, siapa memutuskan."""
    with database.connect() as conn:
        return database.get_audit_logs(conn, business_id)


@app.post("/api/reset", tags=["Umum"])
def reset(business_id: Business):
    """F10: kembalikan SQLite ke data contoh awal."""
    approval_gate.reset(business_id)
    return {"message": "Data contoh kembali seperti awal."}


# ----------------------------------------------------------------------
# Menjalankan langsung: python app.py
# ----------------------------------------------------------------------

def local_ip():
    """Alamat laptop di Wi-Fi, supaya HP bisa membuka aplikasinya."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT") or 8000)
    for_phone = "--hp" in sys.argv
    print(f"\n  Buka di laptop ini : http://127.0.0.1:{port}")
    if for_phone:
        print(f"  Buka di HP         : http://{local_ip()}:{port}   (Wi-Fi yang sama)")
    print("  Berhenti           : tekan Ctrl+C\n")
    uvicorn.run(app, host="0.0.0.0" if for_phone else "127.0.0.1", port=port, log_level="warning")
