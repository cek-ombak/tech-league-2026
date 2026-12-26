"""Pintu masuk aplikasi. Jalankan: uvicorn backend.main:app --reload"""

from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"

app = FastAPI(title="Cek Ombak")


@app.get("/api/status")
def status():
    """Untuk mengecek server hidup. AI dan database belum tersambung."""
    return {"server": "jalan", "ai": "belum tersambung", "database": "belum tersambung"}


# TODO: tambahkan alamat /api/... lain di atas baris ini.
# Baris ini harus paling bawah karena menangkap semua alamat lain.
app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="frontend")
