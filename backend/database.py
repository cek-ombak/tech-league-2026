"""Koneksi SQLite dan bentuk tabel.

connect() hanya bisa membaca. Izin menulis cuma satu dan dipegang approval_gate,
jadi pembaca AI tidak punya jalan untuk mengubah stok atau catatan.
"""

import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

DB_PATH = Path(os.getenv("DATABASE_PATH") or Path(__file__).resolve().parent.parent / "cek_ombak.db")

SCHEMA = """
-- Satu baris satu browser. Kodenya acak dan disimpan di cookie, jadi data tiap orang terpisah.
CREATE TABLE IF NOT EXISTS pengunjung (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    kode    TEXT NOT NULL UNIQUE,
    dibuat  TEXT NOT NULL
);
-- Data satu pekerjaan: barang, stok, catatan yang sudah disetujui, dan riwayat.
CREATE TABLE IF NOT EXISTS keadaan (
    pengunjung INTEGER NOT NULL REFERENCES pengunjung(id) ON DELETE CASCADE,
    usaha      TEXT NOT NULL,
    isi        TEXT NOT NULL,              -- JSON
    revisi     INTEGER NOT NULL,           -- naik setiap ada perubahan, supaya dua tab tidak saling menimpa
    diubah     TEXT NOT NULL,
    PRIMARY KEY (pengunjung, usaha)
);
-- Semua hasil bacaan AI masuk ke sini dulu dengan status 'menunggu'.
CREATE TABLE IF NOT EXISTS draf (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    pengunjung   INTEGER NOT NULL REFERENCES pengunjung(id) ON DELETE CASCADE,
    usaha        TEXT NOT NULL,
    isi          TEXT NOT NULL,            -- JSON: hasil bacaan, tidak pernah diubah
    status       TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'diubah')),
    hasil        TEXT,                     -- JSON: yang akhirnya disetujui
    dibuat       TEXT NOT NULL,
    diputuskan   TEXT
);
CREATE INDEX IF NOT EXISTS idx_draf ON draf (pengunjung, usaha);
"""


def sekarang():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def dump(nilai):
    return json.dumps(nilai, ensure_ascii=False)


@contextmanager
def connect():
    """Koneksi hanya-baca. Perintah yang mengubah data lewat sini ditolak SQLite."""
    conn = sqlite3.connect(f"{DB_PATH.resolve().as_uri()}?mode=ro", uri=True, timeout=10)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


@contextmanager
def _tulis():
    """Semuanya tersimpan, atau tidak sama sekali kalau ada yang gagal."""
    conn = sqlite3.connect(DB_PATH, timeout=10, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        conn.execute("BEGIN IMMEDIATE")  # antre, jadi satu draf tidak bisa disetujui dua kali
        yield conn
        conn.execute("COMMIT")
    except BaseException:
        if conn.in_transaction:
            conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()


_sudah_diambil = False


def ambil_izin_tulis():
    global _sudah_diambil
    if _sudah_diambil:
        raise PermissionError("Izin tulis sudah dipegang approval_gate.")
    _sudah_diambil = True
    return _tulis


def buat_tabel():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    try:
        conn.executescript(SCHEMA)
    finally:
        conn.close()


def cari_pengunjung(conn, kode):
    baris = conn.execute("SELECT id FROM pengunjung WHERE kode = ?", (kode,)).fetchone()
    return baris["id"] if baris else None


def ambil_keadaan(conn, pengunjung, usaha):
    baris = conn.execute("SELECT isi, revisi FROM keadaan WHERE pengunjung = ? AND usaha = ?", (pengunjung, usaha)).fetchone()
    return (json.loads(baris["isi"]), baris["revisi"]) if baris else (None, 0)


def ambil_draf(conn, pengunjung, usaha, nomor):
    baris = conn.execute("SELECT * FROM draf WHERE id = ? AND pengunjung = ? AND usaha = ?", (nomor, pengunjung, usaha)).fetchone()
    return {**dict(baris), "isi": json.loads(baris["isi"])} if baris else None
