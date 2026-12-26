"""
seed_data.py: data contoh satu warung selama November 2026.

Yang disimpan di sini cuma catatan mentah (kalimat dan nota), stok awal bulan, dan harga.
Total uang masuk, uang keluar, stok akhir, dan kecepatan laku TIDAK ditulis di mana pun:
semuanya dibaca ai_parser lalu dihitung math_engine setiap kali data contoh dibuat atau di-reset.
Tanggal 12, 13, 14 sengaja kosong untuk menunjukkan penanda catatan bolong (F8).
"""
import re

from ai_parser import parse_note, parse_receipt
from math_engine import apply_to_products, build_transactions, sales_velocity, validate_batch

PERIOD = {"year": 2026, "month": 11, "label": "November", "days": 30, "today": "2026-11-30"}

# Jenis usaha. Versi ini baru memakai "warung". Tiga lainnya disiapkan untuk tahap berikutnya:
# mesin catat, hitung, dan persetujuannya sama, yang beda cuma cara laporannya dikelompokkan.
BUSINESS_TYPES = {
    "warung": {"label": "Warung", "report_by": "bulan", "active": True},
    "petani": {"label": "Petani", "report_by": "musim tanam", "active": False},
    "nelayan": {"label": "Nelayan", "report_by": "trip", "active": False},
    "makanan": {"label": "Makanan rumahan", "report_by": "bulan", "active": False},
}


# ----------------------------------------------------------------------
# Barang dan kamus satuan
# ----------------------------------------------------------------------

def _product(id, name, short, aliases, descriptors, base_unit, conversions, step, stock, buy, sell, spoken=None):
    return {
        "id": id, "name": name, "short": short, "aliases": aliases.split(", "), "descriptors": descriptors.split(),
        "base_unit": base_unit, "spoken_unit": spoken, "unit_conversions": conversions, "order_step": step,
        "current_stock": stock, "avg_daily_sales": 0, "last_buy_price": buy, "sell_price": sell,
    }


PRODUCTS = [
    _product("kopi", "Kopi sachet", "Kopi", "kopi sachet, kopi saset, kopi, kupi", "sachet saset hitam item susu bubuk instan",
             "pcs", {"renceng": 10, "dus": 120}, 10, 51, 1500, 2000, spoken="sachet"),
    _product("mi", "Mi instan", "Mi",
             "mi instan, mie instan, mi instant, mie instant, mi goreng, mie goreng, mi, mie, indomie, indomi, supermi, sarimi",
             "instan instant goreng kuah rebus soto kari bawang", "pcs", {"dus": 40}, 10, 32, 3000, 3500, spoken="bungkus"),
    _product("telur", "Telur", "Telur", "telur ayam, telor ayam, telur, telor, tlur, endog", "ayam negeri ras",
             "butir", {"tray": 30}, 10, 36, 2000, 2500),
    _product("beras", "Beras", "Beras", "beras", "putih pulen premium medium ramos", "kg", {"karung": 25}, 5, 21, 13500, 15000),
    _product("minyak", "Minyak goreng", "Minyak", "minyak goreng, minyak, migor", "goreng curah kemasan sayur",
             "liter", {"botol": 1, "dus": 12}, 6, 11, 17500, 19500),
    _product("gula", "Gula", "Gula", "gula pasir, gula", "pasir putih", "kg", {"karung": 50}, 5, 24, 17000, 18500),
    _product("air", "Air mineral", "Air mineral", "air mineral, air minum, air botol, aqua, akua, air", "mineral botol putih dingin",
             "botol", {"dus": 24}, 24, 54, 2000, 3000),
    # Sengaja belum punya isi "bal", supaya pertanyaan satuan baru bisa dicoba
    _product("kerupuk", "Kerupuk", "Kerupuk", "kerupuk, krupuk", "udang putih bawang", "bungkus", {}, 10, 49, 800, 1000),
]

# ----------------------------------------------------------------------
# Catatan harian: (tanggal, kalimat asli pemilik warung)
# ----------------------------------------------------------------------

NOTES = [
    (1, "Hari ini kopi laku 15, mi 13, telur 17, beras 3 kg, minyak 1 liter, gula 1 kg, air mineral 6, kerupuk 9"),
    (2, "Kopi laku 8, mi 12, telur 11, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 7, bayar parkir pasar 2 ribu"),
    (3, "Laku hari ini: kopi 11, mi 11, telur 14, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 7. Bayar token listrik 100 ribu"),
    (4, "Rekap: kopi laku 11, mi 15, telur 10, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 6, kerupuk 7"),
    (4, "Beli air mineral 1 dus 48 ribu, kerupuk 60 bungkus 48 ribu"),
    (5, "Kopi laku 8, mi 14, telur 14, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 3, kerupuk 6, iuran sampah 20 ribu"),
    (6, "Hari ini kopi laku 9, mi 9, telur 12, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 5, kerupuk 5, telur pecah 2"),
    (7, "Rekap: kopi laku 13, mi 12, telur 15, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 8, bayar parkir pasar 2 ribu"),
    (8, "Kopi laku 13, mi 11, telur 14, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 5, kerupuk 7, beli plastik 15 ribu"),
    (9, "Hari ini kopi laku 7, mi 11, telur 10, beras 1 kg, minyak 1 liter, gula 1 kg, air mineral 3, kerupuk 5"),
    (10, "Kopi laku 8, mi 9, telur 11, beras 1 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 7"),
    (11, "Rekap: kopi laku 9, mi 10, telur 10, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 6, bayar parkir pasar 2 ribu"),
    # 12, 13, 14: tidak ada catatan
    (15, "Hari ini kopi laku 12, mi 11, telur 11, beras 2 kg, minyak 1 liter, gula 2 kg, air mineral 6, kerupuk 5"),
    (16, "Kopi laku 10, mi 10, telur 14, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 6"),
    (16, "Beli kerupuk 60 bungkus 48 ribu"),
    (17, "Hari ini kopi laku 9, mi 10, telur 12, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 5, mi rusak 2 bungkus"),
    (18, "Kopi laku 9, mi 8, telur 11, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 4, bayar parkir pasar 2 ribu"),
    (19, "Laku hari ini: kopi 10, mi 14, telur 11, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 3, kerupuk 6. Bayar token listrik 100 ribu"),
    (20, "Kopi laku 8, mi 8, telur 12, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 7, bayar parkir pasar 2 ribu"),
    (21, "Rekap: kopi laku 11, mi 17, telur 11, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 6, kerupuk 9, telur pecah 3"),
    (22, "Hari ini kopi laku 11, mi 16, telur 10, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 6, kerupuk 5, beli plastik 15 ribu"),
    (23, "Kopi laku 11, mi 8, telur 13, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 5, kerupuk 4"),
    (23, "Beli telur 1 tray 60 ribu, kopi 4 renceng 60 ribu"),
    (24, "Kopi laku 10, mi 14, telur 11, beras 2 kg, gula 1 kg, air mineral 3, kerupuk 6, kerupuk melempem 3"),
    (25, "Hari ini kopi laku 8, mi 14, telur 9, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 4, bayar parkir pasar 2 ribu"),
    (26, "Kopi laku 9, mi 13, telur 13, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 5, kerupuk 8"),
    (27, "Rekap: kopi laku 10, mi 14, telur 10, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 3, kerupuk 5"),
    (28, "Kopi laku 10, mi 14, telur 11, beras 3 kg, minyak 1 liter, gula 1 kg, air mineral 4, kerupuk 7"),
    (29, "Hari ini kopi laku 11, mi 11, telur 15, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 5, kerupuk 8"),
    (30, "Kopi laku 9, mi 15, telur 12, beras 2 kg, minyak 1 liter, gula 1 kg, air mineral 6, kerupuk 8"),
]


# ----------------------------------------------------------------------
# Nota belanja: di data contoh, dan tiga preset siap klik (F2)
# ----------------------------------------------------------------------

def _receipt(rows, total, blurred=()):
    return {"kind": "preset", "total": total,
            "rows": [{"name": name, "detail": detail, "blur": name in blurred} for name, detail in rows]}


# (tanggal, nota)
RECEIPTS = [
    (2, _receipt([("Mi instan", "2 dus x 120.000"), ("Telur", "2 tray x 60.000"), ("Kopi sachet", "4 renceng x 15.000")], "420.000")),
    (7, _receipt([("Beras", "1 karung 337.500"), ("Minyak goreng", "1 dus 210.000"), ("Telur", "2 tray x 60.000"),
                  ("Kopi sachet", "4 renceng x 15.000")], "727.500")),
    (9, _receipt([("Mi instan", "2 dus x 120.000"), ("Gula", "10 kg x 17.000")], "410.000")),
    (11, _receipt([("Telur", "2 tray x 60.000"), ("Kopi sachet", "4 renceng x 15.000"), ("Air mineral", "1 dus 48.000")], "228.000")),
    (18, _receipt([("Mi instan", "2 dus x 120.000"), ("Telur", "2 tray x 60.000"), ("Kopi sachet", "4 renceng x 15.000")], "420.000")),
    (20, _receipt([("Beras", "1 karung 337.500"), ("Minyak goreng", "1 dus 210.000"), ("Gula", "5 kg x 17.000"),
                   ("Air mineral", "1 dus 48.000")], "680.500")),
    (25, _receipt([("Mi instan", "2 dus x 120.000"), ("Telur", "1 tray 60.000"), ("Kerupuk", "50 bungkus x 800")], "340.000")),
    (28, _receipt([("Telur", "1 tray 60.000"), ("Kopi sachet", "4 renceng x 15.000"), ("Air mineral", "1 dus 48.000")], "168.000")),
]

RECEIPT_PRESETS = [
    {"id": "buram", "label": "Nota buram", "hint": "Satu baris tidak terbaca",
     "receipt": _receipt([("Kopi sachet", "20 x 1.500"), ("Mi instan", "30 x 3.000"), ("Telur", "20 x 2.000")], "160.000", blurred=["Telur"])},
    {"id": "jelas", "label": "Nota jelas", "hint": "Semua baris terbaca",
     "receipt": _receipt([("Gula", "5 kg x 17.000"), ("Minyak goreng", "6 x 17.500"), ("Air mineral", "24 x 2.000")], "238.000")},
    {"id": "grosir", "label": "Nota grosir", "hint": "Pakai dus, renceng, tray",
     "receipt": _receipt([("Mi instan", "1 dus 115.000"), ("Kopi sachet", "3 renceng x 15.000"), ("Telur", "2 tray x 57.000")], "274.000")},
]


def scan_receipt(receipt):
    """
    Simulasi pemindai untuk nota contoh: gambar nota menjadi teks per baris.
    Bagian buram keluar sebagai "▒", jadi ai_parser memang tidak pernah menerima angkanya.
    Foto asli tidak lewat sini, tapi lewat ai_parser.read_receipt_photo().
    """
    def scan(row):
        detail = re.sub(r"[\d.]+", lambda m: "▒" * len(m[0]), row["detail"]) if row["blur"] else row["detail"]
        return f"{row['name']} {detail}"
    return [*map(scan, receipt["rows"]), f"Total {receipt['total']}"]


# ----------------------------------------------------------------------
# Menyusun keadaan awal
# ----------------------------------------------------------------------

def build_seed():
    """Baca semua catatan mentah, hitung, lalu kembalikan daftar barang dan transaksi siap simpan."""
    products = [dict(p) for p in PRODUCTS]
    transactions = []
    entries = sorted([(day, None, receipt) for day, receipt in RECEIPTS] + [(day, text, None) for day, text in NOTES], key=lambda e: e[0])
    for day, text, receipt in entries:
        if text:
            read, total = parse_note(text, products, PERIOD), None
        else:
            read = parse_receipt(scan_receipt(receipt), products, PERIOD)
            total = read["total"]
        check = validate_batch(read["lines"], products, receipt_total=total)
        products, ids = apply_to_products(products, check)
        for transaction in build_transactions(check, ids):
            transactions.append({
                "draft_action_id": None, "date": f"{PERIOD['year']}-{PERIOD['month']:02d}-{day:02d}",
                "raw_evidence_text": text or "Nota belanja", "receipt_preview": receipt, **transaction,
            })
    speed = sales_velocity(products, transactions)
    for p in products:
        p["avg_daily_sales"] = speed[p["id"]]["avg"]
    return products, transactions
