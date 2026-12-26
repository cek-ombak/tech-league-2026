"""
math_engine.py: SEMUA hitungan Cek Ombak.

Aturan main modul ini:
- Fungsi murni. Masuk data, keluar hasil. Tidak menyentuh database dan tidak memanggil AI.
- Hasil penting selalu membawa `trace`, yaitu jejak hitungan yang tampil di tab Riwayat AI.
- Kalau datanya kurang, fungsi menandai apa yang kurang (`missing`). Tidak pernah mengisi sendiri.
"""
import math
import re

# Target stok: cukup untuk sekian hari ke depan. Barang di bawah target disarankan untuk dibeli.
COVER_DAYS = 4

# Harga yang bergeser lebih dari 40% dari harga tersimpan akan dipertanyakan.
PRICE_TOLERANCE = 0.4

# Batas wajar untuk satu baris. Angka di atasnya hampir pasti salah ketik, jadi ditanyakan lagi.
MAX_QTY = 1_000_000
MAX_MONEY = 1_000_000_000


# ----------------------------------------------------------------------
# Pembulatan
# ----------------------------------------------------------------------

def tidy(n):
    """40.0 menjadi 40, 2.5 tetap 2.5."""
    return int(n) if isinstance(n, float) and n.is_integer() else n


def _round(n):
    """Pembulatan yang diajarkan di sekolah: 2,5 menjadi 3. (round() bawaan Python menghasilkan 2.)"""
    return math.floor(n + 0.5)


def r3(n):
    return tidy(_round((n + 1e-12) * 1000) / 1000)


def r2(n):
    return tidy(_round((n + 1e-12) * 100) / 100)


def money(n):
    """Uang selalu dibulatkan ke rupiah utuh."""
    return int(_round(n))


def positive(n, limit=None):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and n > 0 and (limit is None or n <= limit)


# ----------------------------------------------------------------------
# Menulis angka
# ----------------------------------------------------------------------

def number_text(n):
    """1234567 menjadi "1.234.567", 2.5 menjadi "2,5"."""
    if n is None:
        return "-"
    whole, _, fraction = f"{r2(abs(n)):.2f}".partition(".")
    text = f"{int(whole):,}".replace(",", ".")
    fraction = fraction.rstrip("0")
    return ("−" if n < 0 else "") + text + (f",{fraction}" if fraction else "")


def rupiah(n):
    """50000 menjadi "Rp50.000"."""
    return "-" if n is None else ("−Rp" if n < 0 else "Rp") + number_text(money(abs(n)))


def join_text(parts):
    """["a", "b", "c"] menjadi "a, b, dan c"."""
    parts = list(parts)
    if len(parts) <= 2:
        return " dan ".join(parts)
    return f"{', '.join(parts[:-1])}, dan {parts[-1]}"


# ----------------------------------------------------------------------
# Konversi satuan
# ----------------------------------------------------------------------

PIECE_UNITS = ["pcs", "bungkus", "sachet", "butir", "botol", "kaleng", "gelas", "lembar", "potong"]
_PIECE = set(PIECE_UNITS)
_WEIGHT = {"kg": 1, "ons": 0.1, "gram": 0.001}
_VOLUME = {"liter": 1, "ml": 0.001}
_UNIVERSAL = {"lusin": 12, "kodi": 20}


def unit_factor(product, unit=None, unit_size=None):
    """Isi satu satuan dalam satuan eceran. None berarti belum diketahui dan harus ditanyakan."""
    base = product["base_unit"]
    source = unit or base
    if source == base:
        return 1
    if positive(unit_size):
        return unit_size
    known = (product.get("unit_conversions") or {}).get(source)
    if positive(known):
        return known
    if source in _WEIGHT and base in _WEIGHT:
        return tidy(_WEIGHT[source] / _WEIGHT[base])
    if source in _VOLUME and base in _VOLUME:
        return tidy(_VOLUME[source] / _VOLUME[base])
    if source in _PIECE and base in _PIECE:
        return 1
    if source in _UNIVERSAL and base in _PIECE:
        return _UNIVERSAL[source]
    return None


def convert_unit(product, qty, unit=None, unit_size=None):
    """1 dus mi instan menjadi 40 pcs."""
    base = product["base_unit"]
    source = unit or base
    factor = unit_factor(product, unit, unit_size)
    if factor is None:
        return {"ok": False, "factor": None, "base_qty": None,
                "trace": [f"unit_conv: 1 {source} = ? {base} (isinya belum diketahui)"]}
    base_qty = r3(qty * factor)
    same = source == base or factor == 1
    trace = [] if same else [f"unit_conv: {tidy(qty)} {source} * {r3(factor)} = {base_qty} {base}"]
    return {"ok": True, "factor": factor, "base_qty": base_qty, "trace": trace}


def merge_qty(product, a, b):
    """
    Dua jumlah untuk satu barang. `a` dan `b` berbentuk (jumlah, satuan).
    "2 dus 5 pcs" dijumlahkan, "1 dus 40 pcs" dianggap keterangan isi,
    dan "1 bal 50 bungkus" memberi tahu isi satuan yang belum dikenal.
    """
    base = product["base_unit"]
    (qty_a, unit_a), (qty_b, unit_b) = a, b
    factor_a = unit_factor(product, unit_a)
    factor_b = unit_factor(product, unit_b)
    if factor_b is None:
        factor_b = 1
    if factor_a is None:
        size = r3((qty_b * factor_b) / qty_a)
        return {"qty": qty_a, "unit": unit_a, "unit_size": size,
                "trace": [f"unit_size: {tidy(qty_b)} / {tidy(qty_a)} {unit_a} = {size} {base}"]}
    if r3(qty_a * factor_a) == r3(qty_b * factor_b):
        return {"qty": qty_a, "unit": unit_a, "unit_size": None, "trace": []}
    qty = r3(qty_a * factor_a + qty_b * factor_b)
    return {"qty": qty, "unit": base, "unit_size": None,
            "trace": [f"qty_sum: {tidy(qty_a)} * {r3(factor_a)} + {tidy(qty_b)} * {r3(factor_b)} = {qty} {base}"]}


def total_from_unit_price(product, price, price_unit, qty, unit, unit_size=None):
    """"2 dus, 3.000 per bungkus": ubah harga per satuan lain menjadi harga total."""
    factor = unit_factor(product, unit, unit_size)
    price_factor = unit_factor(product, price_unit)
    if factor is None or price_factor is None:
        return None
    count = (qty * factor) / price_factor
    total = money(price * count)
    return {"total": total, "trace": [f"price_total: {tidy(price)} * {r3(count)} {price_unit} = {total}"]}


# ----------------------------------------------------------------------
# Satu baris catatan
# ----------------------------------------------------------------------

# Bentuk satu baris catatan. Dipakai parser, layar "Cek hasil bacaan", approval_gate, dan hitungan di bawah.
EMPTY_LINE = {
    "id": "", "type": None, "product_id": None, "name": "", "is_new": False, "new_base_unit": None,
    "qty": None, "unit": None, "unit_size": None,       # jumlah persis seperti yang ditulis, misalnya 1 dus
    "basis": "qty", "left": None,                       # basis "left": yang disebut sisa stok, bukan jumlah laku
    "price_mode": "total", "price": None, "sell_price": None, "price_ok": False,
    "unsure_product": None, "unreadable": False, "general": False, "amount_hint": None,
    "raw": "", "note": "", "pre_trace": [],
}


def new_line(**values):
    return {**EMPTY_LINE, "pre_trace": [], **values}


def product_of(line, products):
    """Barang untuk satu baris: dari daftar, atau barang baru yang belum tersimpan."""
    if line.get("product_id"):
        return next((p for p in products if p["id"] == line["product_id"]), None)
    if line.get("is_new") and line.get("name"):
        name = line["name"].lower()
        same = next((p for p in products if p["name"].lower() == name), None)
        if same:  # namanya diketik sebagai barang baru, padahal sudah ada di daftar
            return same
        return {
            "id": f"baru:{name}", "name": line["name"], "short": line["name"],
            "base_unit": line.get("new_base_unit") or "pcs", "spoken_unit": None, "unit_conversions": {},
            "current_stock": None, "last_buy_price": None, "sell_price": None, "is_new": True,
        }
    return None


def _price_line(line, product, base_qty):
    """
    Hitung harga satu baris setelah jumlah eceran (base_qty) diketahui.
    price_mode: "catalog" = harga jual tersimpan, "unit" = harga per satuan yang ditulis, "total" = harga semuanya.
    """
    if line["price_mode"] == "catalog":
        if not positive(product.get("sell_price")):
            return None
        total = money(base_qty * product["sell_price"])
        return {"unit_price": product["sell_price"], "total": total,
                "trace": [f"line_total: {base_qty} * {product['sell_price']} = {total} (harga jual tersimpan)"]}
    price = tidy(line["price"])
    if not positive(price, MAX_MONEY):
        return None
    if line["price_mode"] == "unit":
        qty = base_qty if line["basis"] == "left" else tidy(line["qty"])
        total = money(qty * price)
        unit_price = r2(total / base_qty)
        trace = [f"line_total: {qty} * {price} = {total}"]
        if base_qty != qty:
            trace.append(f"unit_price: {total} / {base_qty} = {unit_price}")
        return {"unit_price": unit_price, "total": total, "trace": trace}
    total = money(price)
    unit_price = r2(total / base_qty)
    return {"unit_price": unit_price, "total": total, "trace": [f"unit_price: {total} / {base_qty} = {unit_price}"]}


def _check_price(line, product, unit_price, factor):
    """Bandingkan harga eceran dengan harga yang tersimpan."""
    usual = product.get("last_buy_price") if line["type"] == "purchase" else product.get("sell_price")
    if not positive(usual) or not positive(unit_price) or line.get("price_ok") or line["price_mode"] == "catalog":
        return None
    shift = unit_price / usual - 1
    if abs(shift) <= PRICE_TOLERANCE:
        return None
    sign = "+" if shift > 0 else ""
    warning = {"code": "price_odd", "unit_price": unit_price, "usual": usual, "maybe_per_unit": None,
               "trace": f"price_check: {unit_price} vs {usual} ({sign}{_round(shift * 100)}%)"}
    # "beli 2 dus 115 ribu": mungkin maksudnya harga per dus
    if line["price_mode"] == "total" and positive(line.get("qty")) and line["qty"] > 1:
        per_unit = line["price"] / factor
        if abs(per_unit / usual - 1) <= PRICE_TOLERANCE:
            warning["maybe_per_unit"] = money(line["qty"] * line["price"])
    return warning


# ----------------------------------------------------------------------
# Periksa satu draf catatan
# ----------------------------------------------------------------------

def validate_batch(lines, products, receipt_total=None, stated_total=None):
    """
    Hitung dan periksa semua baris sekaligus.
    Dipanggil dua kali: saat pemilik memeriksa (F3), lalu dihitung ulang oleh approval_gate sebelum menyimpan.
    """
    trace = []
    rows = [{
        "id": line["id"], "line": line, "product": product_of(line, products),
        "base_qty": None, "factor": 1, "unit_price": None, "total": None,
        "missing": [], "warnings": [], "noop": False, "left_calc": None, "shortage": None, "available": None,
    } for line in lines]

    # 1. Lengkap atau tidak, lalu ubah jumlah ke satuan eceran
    for row in rows:
        line, product = row["line"], row["product"]
        if line["type"] == "expense" or line.get("general"):  # biaya, atau "uang masuk 150 ribu" tanpa menyebut barang
            if line["type"] == "expense" and not line["name"]:
                row["missing"].append("name")
            if positive(line["price"], MAX_MONEY):
                row["total"] = money(line["price"])
            else:
                row["missing"].append("price")
            continue
        if not product:
            row["missing"].append("product")
        if not line["type"]:
            row["missing"].append("type")
        if not product:
            continue
        if line.get("unsure_product"):
            row["missing"].append("product_unsure")

        trace.extend(line.get("pre_trace") or [])
        if line["basis"] == "left":
            if line["left"] is None or not 0 <= line["left"] <= MAX_QTY:
                row["missing"].append("left")
            continue
        known = positive(line["qty"], MAX_QTY)
        if not known:
            row["missing"].append("qty")
        conv = convert_unit(product, line["qty"] if known else 1, line["unit"], line["unit_size"])
        if not conv["ok"]:
            row["missing"].append("unit_size")
            trace.extend(conv["trace"])
            continue
        row["factor"] = conv["factor"]
        if known and conv["base_qty"] > MAX_QTY:
            row["missing"].append("qty")
        elif known:
            row["base_qty"] = conv["base_qty"]
            trace.extend(conv["trace"])
            if product["base_unit"] in _PIECE and not isinstance(conv["base_qty"], int):
                row["missing"].append("qty_whole")

    # 2. Baris "sisa": yang laku = stok tercatat + belanja - keluar lain - sisa
    for row in rows:
        line, product = row["line"], row["product"]
        if line["basis"] != "left" or not product or "left" in row["missing"]:
            continue
        if product["current_stock"] is None:
            row["missing"].append("qty")
            continue
        others = sum(r["base_qty"] if r["line"]["type"] == "purchase" else -r["base_qty"]
                     for r in rows if r is not row and r["product"] and r["product"]["id"] == product["id"] and positive(r["base_qty"]))
        expected = r3(product["current_stock"] + others)
        left = tidy(line["left"])
        gone = r3(expected - left)
        row["left_calc"] = {"expected": expected, "left": left, "gone": gone}
        trace.append(f"stock_left({product['name']}): {expected} - {left} = {gone}")
        if gone < 0:
            row["missing"].append("left_gt_stock")
        else:
            row["base_qty"] = gone
            row["noop"] = gone == 0

    # 3. Uang per baris
    for row in rows:
        line, product = row["line"], row["product"]
        if not product or line["type"] in ("expense", None) or line.get("general"):
            continue
        if line["type"] == "damaged":
            if row["base_qty"] is not None:
                row["total"] = 0
            continue
        if row["base_qty"] is None:
            catalog_ok = line["price_mode"] == "catalog" and positive(product["sell_price"])
            if not catalog_ok and not positive(line["price"], MAX_MONEY):
                row["missing"].append("price")
            continue
        if row["noop"]:
            row["total"] = 0
            continue
        priced = _price_line(line, product, row["base_qty"])
        if not priced:
            row["missing"].append("price")
            continue
        row["unit_price"], row["total"] = priced["unit_price"], priced["total"]
        trace.extend(priced["trace"])
        odd = _check_price(line, product, priced["unit_price"], row["factor"])
        if odd:
            row["warnings"].append(odd)
            trace.append(odd["trace"])

    # 4. Stok tidak boleh minus
    effects, seen = [], set()
    for row in rows:
        product = row["product"]
        if not product or product["id"] in seen or row["line"]["type"] == "expense" or row["line"].get("general"):
            continue
        seen.add(product["id"])
        same = [r for r in rows if r["product"] and r["product"]["id"] == product["id"] and positive(r["base_qty"]) and r["line"]["type"]]
        if not same:
            continue
        plus = r3(sum(r["base_qty"] for r in same if r["line"]["type"] == "purchase"))
        minus = r3(sum(r["base_qty"] for r in same if r["line"]["type"] != "purchase"))
        effect = {"product_id": product["id"], "name": product["name"], "unit": product["base_unit"], "before": None, "after": None}
        effects.append(effect)
        if product["current_stock"] is None and not plus:
            continue
        before = product["current_stock"] or 0
        after = r3(before + plus - minus)
        trace.append(f"stock({product['name']}): {before}" + (f" + {plus}" if plus else "") + (f" - {minus}" if minus else "") + f" = {after}")
        if after < 0:
            worst = next(r for r in reversed(same) if r["line"]["type"] != "purchase")
            worst["missing"].append("stock")
            worst["shortage"] = r3(-after)
            worst["available"] = r3(before + plus - (minus - worst["base_qty"]))
        effect["before"], effect["after"] = before, after

    # 5. Total uang
    ins = [r["total"] for r in rows if r["line"]["type"] == "sale" and positive(r["total"])]
    outs = [r["total"] for r in rows if r["line"]["type"] in ("purchase", "expense") and positive(r["total"])]
    money_in, money_out = sum(ins), sum(outs)
    if ins:
        trace.append(f"cash_in: {' + '.join(map(str, ins))} = {money_in}")
    if outs:
        trace.append(f"cash_out: {' + '.join(map(str, outs))} = {money_out}")

    # 6. Cocokkan dengan total di nota
    receipt = None
    if positive(receipt_total, MAX_MONEY):
        found = receipt_diff(outs, money(receipt_total))
        receipt = {"total": money(receipt_total), "subtotal": found["subtotal"], "diff": found["diff"]}
        trace.extend(found["trace"])

    # 7. Cocokkan dengan total yang ditulis pemilik: "..., totalnya 27 ribu"
    stated = None
    if positive(stated_total, MAX_MONEY):
        total, counted = money(stated_total), money_in if money_in > 0 else money_out
        stated = {"total": total, "counted": counted, "diff": total - counted}
        trace.append(f"stated_total: {total} - {counted} = {total - counted}")

    incomplete = [r["id"] for r in rows if r["missing"]]
    useful = [r for r in rows if not r["missing"] and not r["noop"]]
    return {
        "rows": rows, "effects": effects, "money_in": money_in, "money_out": money_out,
        "receipt": receipt, "stated": stated, "trace": trace,
        "incomplete": incomplete, "blocking": bool(incomplete) or not useful,
    }


def receipt_diff(totals, receipt_total):
    """Total nota dikurangi jumlah baris yang terbaca."""
    subtotal = sum(totals)
    diff = receipt_total - subtotal
    return {"subtotal": subtotal, "diff": diff, "trace": [
        f"subtotal: {' + '.join(map(str, totals)) if totals else 0} = {subtotal}",
        f"calc_diff: {receipt_total} - {subtotal} = {diff}",
    ]}


# ----------------------------------------------------------------------
# Dari draf yang sudah disetujui menjadi transaksi dan stok
# ----------------------------------------------------------------------

TYPE_ORDER = ["sale", "purchase", "damaged", "expense"]


def apply_to_products(products, check):
    """
    Stok, harga beli terakhir, dan kamus satuan setelah catatan disetujui.
    Mengembalikan daftar barang yang baru dan `ids`, yaitu id barang untuk tiap baris (penting untuk barang baru).
    Fungsi ini hanya menghitung. Yang menulis ke database adalah approval_gate.
    """
    after = [{**p, "unit_conversions": dict(p.get("unit_conversions") or {})} for p in products]
    ids = {}
    # Belanja dihitung dulu, sama seperti di validate_batch. Barang yang stoknya belum tercatat mulai dihitung dari belanjanya.
    for row in sorted(check["rows"], key=lambda r: r["line"]["type"] != "purchase"):
        line, product, base_qty = row["line"], row["product"], row["base_qty"]
        if not product or row["missing"] or line["type"] == "expense" or line.get("general"):
            continue
        name = product["name"].lower()
        target = next((p for p in after if p["id"] == product["id"] or p["name"].lower() == name), None)
        if not target:
            target = {
                "id": re.sub(r"[^a-z0-9]+", "-", name).strip("-") or f"barang-{len(after) + 1}",
                "name": product["name"], "short": product["name"], "aliases": [name], "descriptors": [],
                "base_unit": product["base_unit"], "spoken_unit": None, "unit_conversions": {}, "order_step": 1,
                "current_stock": None, "avg_daily_sales": 0, "last_buy_price": None, "sell_price": None,
            }
            while any(p["id"] == target["id"] for p in after):
                target["id"] += "-2"
            after.append(target)
        ids[row["id"]] = target["id"]
        if line["type"] == "purchase":
            target["current_stock"] = r3((target["current_stock"] or 0) + base_qty)
            if positive(row["unit_price"]):
                target["last_buy_price"] = row["unit_price"]
        elif target["current_stock"] is not None:
            target["current_stock"] = r3(target["current_stock"] - base_qty)
        if positive(line.get("sell_price")):
            target["sell_price"] = line["sell_price"]
        elif line["type"] == "sale" and not positive(target["sell_price"]) and positive(row["unit_price"]):
            target["sell_price"] = row["unit_price"]
        # Satuan baru masuk kamus setelah disetujui. Satuan lama tidak ditimpa diam-diam.
        unit = line["unit"]
        if positive(line["unit_size"]) and unit and unit != target["base_unit"] and unit not in target["unit_conversions"]:
            target["unit_conversions"][unit] = line["unit_size"]
    return after, ids


def build_transactions(check, ids):
    """Kelompokkan baris yang sudah lengkap menjadi transaksi per jenis."""
    result = []
    for kind in TYPE_ORDER:
        rows = [r for r in check["rows"] if r["line"]["type"] == kind and not r["noop"] and not r["missing"]]
        if not rows:
            continue
        result.append({
            "type": kind,
            "total_amount": sum(r["total"] for r in rows),
            "items": [{
                "product_id": ids.get(r["id"]),
                "name": r["product"]["name"] if r["id"] in ids else r["line"]["name"],
                "qty": r["base_qty"], "unit": r["product"]["base_unit"] if r["product"] else None,
                "typed_qty": r["line"]["qty"], "typed_unit": r["line"]["unit"], "factor": r["factor"],
                "unit_price": r["unit_price"], "total": r["total"], "from_left": r["left_calc"],
            } for r in rows],
        })
    return result


# ----------------------------------------------------------------------
# Kecepatan laku dan umur stok
# ----------------------------------------------------------------------

def sales_velocity(products, transactions):
    """Rata-rata terjual per hari = jumlah terjual / jumlah hari yang tercatat sejak barang itu pertama muncul."""
    days = sorted({t["date"] for t in transactions})
    result = {}
    for p in products:
        sold, first = 0, None
        for t in transactions:
            for item in t["items"]:
                if item["product_id"] != p["id"]:
                    continue
                if first is None or t["date"] < first:
                    first = t["date"]
                if t["type"] == "sale":
                    sold += item["qty"]
        recorded = 0 if first is None else sum(d >= first for d in days)
        avg = sold / recorded if recorded else 0
        result[p["id"]] = {"sold": r3(sold), "days": recorded, "avg": avg,
                           "trace": f"avg_sales({p['name']}): {r3(sold)} / {recorded} hari = {r3(avg)}"}
    return result


def days_left(stock, avg):
    """Perkiraan stok habis dalam berapa hari. None berarti belum bisa dihitung."""
    if stock is None or not avg > 0:
        return None
    return max(0, stock) / avg


def stock_status(stock, avg):
    if stock is None:
        return "Belum dihitung"
    if stock <= 0:
        return "Habis"
    left = days_left(stock, avg)
    return "Menipis" if left is not None and left < COVER_DAYS else "Aman"


def stock_list(products, transactions):
    """Daftar stok untuk layar F4, yang paling cepat habis di atas."""
    speed = sales_velocity(products, transactions)
    rows = []
    for p in products:
        s = speed[p["id"]]
        rows.append({**p, "avg_daily_sales": s["avg"], "sold": s["sold"], "sold_days": s["days"],
                     "days_left": days_left(p["current_stock"], s["avg"]), "status": stock_status(p["current_stock"], s["avg"])})
    return sorted(rows, key=lambda r: 999 if r["days_left"] is None else r["days_left"])


# ----------------------------------------------------------------------
# Saran belanja
# ----------------------------------------------------------------------

def fit_qty(item, cash):
    """Jumlah terbanyak (kelipatan step) yang muat di uang yang ada."""
    pack_price = item["price"] * item["step"]
    if not pack_price > 0 or not cash > 0:
        return 0
    return r3(min(item["want"], math.floor(cash / pack_price + 1e-9) * item["step"]))


def shopping_plan(products, transactions, budget, only=()):
    """
    Susun saran belanja.
    Urutan prioritas: (1) paling cepat habis, (2) paling laku, (3) paling murah.
    Total tidak mungkin melewati `budget`, karena tiap barang hanya mengambil sisa uang.
    """
    budget = money(budget)
    speed = sales_velocity(products, transactions)
    trace, items, skipped = [], [], []
    for p in products:
        if only and p["id"] not in only:
            continue
        avg, stock = speed[p["id"]]["avg"], p["current_stock"]
        left = days_left(stock, avg)
        need = 0 if left is None else r3(avg * COVER_DAYS - max(0, stock))
        if need <= 0 or not positive(p["last_buy_price"]):
            skipped.append({"product_id": p["id"], "name": p["name"], "days_left": left})
            continue
        step = p.get("order_step") or 1
        want = r3(math.ceil(r3(need / step)) * step)
        trace += [
            speed[p["id"]]["trace"],
            f"days_left({p['name']}): {stock} / {r3(avg)} = {r3(left)}",
            f"need({p['name']}): {r3(avg)} * {COVER_DAYS} - {stock} = {need}, dibulatkan ke {want}",
        ]
        items.append({"product_id": p["id"], "name": p["name"], "short": p.get("short"), "unit": p["base_unit"], "stock": stock,
                      "avg": avg, "days_left": left, "step": step, "want": want, "price": p["last_buy_price"], "qty": 0})
    items.sort(key=lambda i: (i["days_left"], -i["avg"], i["price"]))
    if items:
        trace.append(f"priority: {' > '.join(i['name'] for i in items)}")

    cash = budget
    for item in items:
        item["qty"] = fit_qty(item, cash)
        cash -= money(item["qty"] * item["price"])
    plan = recalc_plan({"budget": budget, "items": items, "skipped": skipped, "cover_days": COVER_DAYS})
    return {**plan, "trace": trace + plan["trace"]}


def recalc_plan(plan):
    """Hitung ulang total, misalnya setelah pemilik mengubah jumlah atau menukar barang."""
    budget = plan["budget"]
    items = [{**i, "cost": money(i["qty"] * i["price"])} for i in plan["items"]]
    chosen = [i for i in items if i["qty"] > 0]
    total = sum(i["cost"] for i in chosen)
    left = budget - total
    postponed = len(items) - len(chosen)
    full_cost = sum(money(i["want"] * i["price"]) for i in items)  # biaya kalau semua kebutuhan dibeli
    if not items:
        mode = "aman"
    elif full_cost <= budget:
        mode = "cukup"
    else:
        mode = "terbatas" if chosen else "belum_cukup"
    trace = [f"line_total({i['name']}): {i['qty']} * {i['price']} = {i['cost']}" for i in chosen]
    if items:
        trace.append(f"budget_check: {total} {'<=' if total <= budget else '>'} {budget} ({postponed} item ditunda)")
        trace.append(f"money_left: {budget} - {total} = {left}")
    return {**plan, "items": items, "total": total, "left": left, "full_cost": full_cost,
            "over": max(0, -left), "mode": mode, "trace": trace}


def set_plan_qty(plan, quantities):
    """Ubah jumlah barang di rencana belanja. `quantities` berbentuk {id barang: jumlah}."""
    return recalc_plan({**plan, "items": [
        {**i, "qty": max(0, r3(quantities[i["product_id"]] or 0))} if i["product_id"] in quantities else i for i in plan["items"]]})


def swap_plan_item(plan, in_id, out_id=None):
    """Masukkan barang yang ditunda. Kalau `out_id` diisi, barang itu dikeluarkan dulu."""
    kept = set_plan_qty(plan, {out_id: 0}) if out_id else recalc_plan(plan)
    incoming = next(i for i in kept["items"] if i["product_id"] == in_id)
    qty = fit_qty(incoming, kept["left"])
    if not qty:
        return {"ok": False, "need": money(incoming["step"] * incoming["price"]), "left": kept["left"], "plan": plan}
    return {"ok": True, "plan": set_plan_qty(kept, {in_id: qty})}


def plan_to_lines(plan):
    """Rencana belanja yang disetujui dibaca sebagai baris belanja biasa."""
    chosen = [i for i in plan["items"] if i["qty"] > 0]
    return [new_line(id=f"B{n}", type="purchase", product_id=i["product_id"], name=i["name"], qty=i["qty"], unit=i["unit"],
                     price_mode="unit", price=i["price"]) for n, i in enumerate(chosen, 1)]


# ----------------------------------------------------------------------
# Laporan bulanan
# ----------------------------------------------------------------------

def day_ranges(days):
    """[12, 13, 14, 20] menjadi "12–14, 20"."""
    ordered, parts, i = sorted(days), [], 0
    while i < len(ordered):
        start = ordered[i]
        while i + 1 < len(ordered) and ordered[i + 1] == ordered[i] + 1:
            i += 1
        parts.append(str(start) if start == ordered[i] else f"{start}–{ordered[i]}")
        i += 1
    return ", ".join(parts)


def monthly_report(transactions, notes, period):
    """Jumlahkan transaksi satu bulan, lalu periksa hari mana yang belum punya catatan."""
    prefix = f"{period['year']}-{period['month']:02d}-"
    listed = [t for t in transactions if t["date"].startswith(prefix)]

    def of(kind):
        return [t for t in listed if t["type"] == kind]

    cash_in = sum(t["total_amount"] for t in of("sale"))
    purchases = sum(t["total_amount"] for t in of("purchase"))
    expenses = sum(t["total_amount"] for t in of("expense"))
    cash_out = purchases + expenses

    # Kelengkapan hari
    recorded = {int(t["date"][8:]) for t in listed}
    marked = {n["date"]: n["status"] for n in notes}  # closed, forgot_logged, atau unresolved
    status = {day: "recorded" if day in recorded else marked.get(f"{prefix}{day:02d}", "empty") for day in range(1, period["days"] + 1)}

    def days_of(kind):
        return [d for d, s in status.items() if s == kind]

    closed = days_of("closed")
    open_days = period["days"] - len(closed)
    percent = _round(len(recorded) / open_days * 100) if open_days else 0

    # Rincian per barang dan per biaya
    by_product, by_expense = {}, {}
    for t in of("sale"):
        for i in t["items"]:
            r = by_product.setdefault(i["product_id"] or i["name"], {"name": i["name"], "unit": i["unit"], "qty": 0, "total": 0})
            r["qty"] = r3(r["qty"] + (i["qty"] or 0))
            r["total"] += i["total"]
    for t in of("expense"):
        for i in t["items"]:
            r = by_expense.setdefault(i["name"].lower(), {"name": i["name"], "total": 0, "count": 0})
            r["total"] += i["total"]
            r["count"] += 1
    return {
        "cash_in": cash_in, "cash_out": cash_out, "purchases": purchases, "expenses": expenses, "diff": cash_in - cash_out,
        "status": status, "recorded": len(recorded), "closed": closed, "forgot": days_of("forgot_logged"),
        "unresolved": days_of("unresolved"), "empty": days_of("empty"), "open_days": open_days, "percent": percent,
        "top": sorted(by_product.values(), key=lambda r: -r["total"]),
        "expense_list": sorted(by_expense.values(), key=lambda r: -r["total"]),
        "trace": [
            f"cash_in: jumlah {len(of('sale'))} catatan laku = {cash_in}",
            f"cash_out: {purchases} + {expenses} = {cash_out}",
            f"cash_diff: {cash_in} - {cash_out} = {cash_in - cash_out}",
            f"completeness: {len(recorded)} / ({period['days']} - {len(closed)}) = {percent}%",
        ],
    }
