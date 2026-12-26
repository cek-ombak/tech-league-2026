"""
database.py: koneksi SQLite, skema tabel, dan fungsi baca.

Aturan main:
- connect() memberi koneksi HANYA-BACA. Itu yang dipakai app.py dan semua layar.
- Koneksi yang boleh menulis cuma bisa diambil sekali lewat take_writer(), dan pemegangnya approval_gate.
  Jadi parser AI, endpoint, atau modul lain tidak punya jalan untuk mengubah stok dan transaksi.
- Semua query memakai parameter (?), tidak pernah menyambung teks pengguna ke dalam SQL.
"""
import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv("DATABASE_PATH") or BASE_DIR / "cek_ombak.db")
UPLOAD_DIR = Path(os.getenv("UPLOAD_PATH") or BASE_DIR / "uploads")
DEFAULT_BUSINESS = 1

SCHEMA = """
-- Satu baris satu usaha. Kolom `type` disiapkan untuk petani, nelayan, dan makanan rumahan.
CREATE TABLE IF NOT EXISTS businesses (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor     TEXT UNIQUE,                         -- kode acak dari cookie, supaya juri yang membuka link bersamaan tidak saling menimpa
    name        TEXT NOT NULL,
    type        TEXT NOT NULL DEFAULT 'warung' CHECK (type IN ('warung', 'petani', 'nelayan', 'makanan')),
    changed     INTEGER NOT NULL DEFAULT 0,          -- 1 kalau data contoh sudah diubah
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
    business_id      INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    id               TEXT NOT NULL,
    name             TEXT NOT NULL,
    short            TEXT,
    aliases          TEXT NOT NULL DEFAULT '[]',     -- JSON: sebutan lain, misalnya ["mie", "indomie"]
    descriptors      TEXT NOT NULL DEFAULT '[]',     -- JSON: kata tambahan yang wajar, misalnya ["goreng", "kuah"]
    base_unit        TEXT NOT NULL,                  -- satuan eceran
    spoken_unit      TEXT,
    unit_conversions TEXT NOT NULL DEFAULT '{}',     -- JSON: {"dus": 40}
    order_step       NUMERIC NOT NULL DEFAULT 1,
    current_stock    NUMERIC CHECK (current_stock IS NULL OR current_stock >= 0),
    avg_daily_sales  NUMERIC NOT NULL DEFAULT 0,
    last_buy_price   NUMERIC,
    sell_price       NUMERIC,
    PRIMARY KEY (business_id, id)
);

-- Semua hasil baca AI dan saran belanja masuk ke sini dulu dengan status 'pending'.
CREATE TABLE IF NOT EXISTS draft_actions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id     INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    type            TEXT NOT NULL CHECK (type IN ('transaction_batch', 'shopping_plan')),
    source_type     TEXT NOT NULL CHECK (source_type IN ('text', 'receipt', 'budget_query')),
    raw_input       TEXT NOT NULL,
    receipt_preview TEXT,                            -- JSON: isi nota contoh, atau nama file foto
    parsed_payload  TEXT NOT NULL,                   -- JSON: hasil baca AI, tidak pernah diubah
    edited_payload  TEXT,                            -- JSON: isian pemilik kalau dia mengubah sesuatu
    math_validation TEXT NOT NULL,                   -- JSON: hasil hitung terakhir
    status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'edited_approved', 'rejected')),
    created_at      TEXT NOT NULL,
    decided_at      TEXT
);

CREATE TABLE IF NOT EXISTS transactions (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id       INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    draft_action_id   INTEGER REFERENCES draft_actions(id),
    date              TEXT NOT NULL,
    type              TEXT NOT NULL CHECK (type IN ('sale', 'purchase', 'damaged', 'expense')),
    total_amount      INTEGER NOT NULL CHECK (total_amount >= 0),
    raw_evidence_text TEXT NOT NULL,                 -- kalimat asli pemilik
    receipt_preview   TEXT
);

CREATE TABLE IF NOT EXISTS transaction_items (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_id INTEGER NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    product_id     TEXT,
    name           TEXT NOT NULL,
    qty            NUMERIC,                          -- dalam satuan eceran
    unit           TEXT,
    typed_qty      NUMERIC,                          -- seperti yang ditulis pemilik, misalnya 1
    typed_unit     TEXT,                             -- misalnya "dus"
    factor         NUMERIC,
    unit_price     NUMERIC,
    total          INTEGER NOT NULL,
    from_left      TEXT                              -- JSON: kalau jumlahnya dihitung dari sisa stok
);

CREATE TABLE IF NOT EXISTS missing_day_notes (
    business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    date        TEXT NOT NULL,
    status      TEXT NOT NULL CHECK (status IN ('closed', 'forgot_logged', 'unresolved')),
    note        TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (business_id, date)
);

CREATE TABLE IF NOT EXISTS ai_audit_logs (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id             INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    timestamp               TEXT NOT NULL,
    user_input              TEXT NOT NULL,
    source_type             TEXT NOT NULL,
    steps                   TEXT NOT NULL,           -- JSON: [{"module": "ai_parser.py", "text": "..."}]
    backend_calc_trace_json TEXT NOT NULL DEFAULT '[]',
    user_decision           TEXT,                    -- NULL berarti masih menunggu keputusan
    decided_at              TEXT,
    related_draft_id        INTEGER REFERENCES draft_actions(id)
);

CREATE INDEX IF NOT EXISTS idx_transactions ON transactions (business_id, date);
CREATE INDEX IF NOT EXISTS idx_items ON transaction_items (transaction_id);
CREATE INDEX IF NOT EXISTS idx_drafts ON draft_actions (business_id, status);
CREATE INDEX IF NOT EXISTS idx_logs ON ai_audit_logs (business_id, id);
"""


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def dump(value):
    return None if value is None else json.dumps(value, ensure_ascii=False)


def load(text):
    return None if text is None else json.loads(text)


def _unpack(row, json_columns=(), without=("business_id",)):
    """Baris tabel menjadi dict, dan kolom yang isinya JSON langsung dibuka."""
    data = {key: value for key, value in dict(row).items() if key not in without}
    return data | {key: load(data[key]) for key in json_columns}


# ----------------------------------------------------------------------
# Koneksi
# ----------------------------------------------------------------------

@contextmanager
def connect():
    """Koneksi hanya-baca. Perintah INSERT, UPDATE, atau DELETE lewat sini ditolak SQLite."""
    conn = sqlite3.connect(f"{DB_PATH.resolve().as_uri()}?mode=ro", uri=True, timeout=10)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


@contextmanager
def _write():
    """Satu transaksi tulis: semuanya tersimpan, atau tidak sama sekali kalau ada yang gagal."""
    conn = sqlite3.connect(DB_PATH, timeout=10, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        conn.execute("BEGIN IMMEDIATE")  # antre kalau ada yang sedang menulis, jadi satu draf tidak bisa diputuskan dua kali
        yield conn
        conn.execute("COMMIT")
    except BaseException:
        if conn.in_transaction:
            conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()


_writer_taken = False


def take_writer():
    """Izin menulis. Dipanggil sekali oleh approval_gate saat aplikasi mulai. Panggilan kedua ditolak."""
    global _writer_taken
    if _writer_taken:
        raise PermissionError("Izin tulis sudah dipegang approval_gate.")
    _writer_taken = True
    return _write


def create_tables():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    try:
        conn.executescript(SCHEMA)
    finally:
        conn.close()


# ----------------------------------------------------------------------
# Baca data
# ----------------------------------------------------------------------

def get_business(conn, business_id):
    row = conn.execute("SELECT * FROM businesses WHERE id = ?", (business_id,)).fetchone()
    return dict(row) if row else None


def find_visitor(conn, visitor):
    row = conn.execute("SELECT id FROM businesses WHERE visitor = ?", (visitor,)).fetchone()
    return row["id"] if row else None


def get_products(conn, business_id):
    rows = conn.execute("SELECT * FROM products WHERE business_id = ? ORDER BY rowid", (business_id,))
    return [_unpack(r, ("aliases", "descriptors", "unit_conversions")) for r in rows]


def get_transactions(conn, business_id, month=None):
    """Transaksi beserta rinciannya, urut tanggal. `month` berbentuk "2026-11"."""
    params = (business_id, f"{month or ''}%")
    rows = conn.execute("SELECT t.*, d.type AS draft_type FROM transactions t LEFT JOIN draft_actions d ON d.id = t.draft_action_id "
                        "WHERE t.business_id = ? AND t.date LIKE ? ORDER BY t.date, t.id", params).fetchall()
    items = {}
    for r in conn.execute("SELECT * FROM transaction_items WHERE transaction_id IN "
                          "(SELECT id FROM transactions WHERE business_id = ? AND date LIKE ?) ORDER BY id", params):
        items.setdefault(r["transaction_id"], []).append(_unpack(r, ("from_left",), without=("id", "transaction_id")))
    return [{**_unpack(r, ("receipt_preview",)), "items": items.get(r["id"], [])} for r in rows]


def get_missing_days(conn, business_id):
    return [dict(r) for r in conn.execute("SELECT date, status, note FROM missing_day_notes WHERE business_id = ?", (business_id,))]


_DRAFT_JSON = ("receipt_preview", "parsed_payload", "edited_payload", "math_validation")


def get_draft(conn, business_id, draft_id):
    row = conn.execute("SELECT * FROM draft_actions WHERE business_id = ? AND id = ?", (business_id, draft_id)).fetchone()
    return _unpack(row, _DRAFT_JSON) if row else None


def get_drafts(conn, business_id, status=None):
    rows = conn.execute("SELECT * FROM draft_actions WHERE business_id = ? AND (? IS NULL OR status = ?) ORDER BY id DESC",
                        (business_id, status, status))
    return [_unpack(r, _DRAFT_JSON) for r in rows]


def get_audit_logs(conn, business_id, limit=100):
    rows = conn.execute("SELECT * FROM ai_audit_logs WHERE business_id = ? ORDER BY id DESC LIMIT ?", (business_id, limit))
    return [_unpack(r, ("steps", "backend_calc_trace_json")) for r in rows]
