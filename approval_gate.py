"""
approval_gate.py: gerbang persetujuan manusia (human-in-the-loop).

Satu-satunya modul yang memegang izin tulis ke database. Alurnya:
    propose() -> hasil baca AI masuk sebagai draf "pending". Stok dan laporan belum berubah.
    edit()    -> isian pemilik disimpan di draf. Statusnya tetap "pending".
    decide()  -> pemilik memutuskan Setuju, Ubah, atau Tolak. Baru setelah itu transaksi dan stok ditulis.
Sebelum menulis, gerbang menghitung ulang semuanya dengan math_engine dan tidak percaya angka dari layar.
"""
from datetime import datetime, timedelta, timezone

import database
import math_engine
from database import dump, now
from math_engine import join_text, new_line, number_text

_write = database.take_writer()  # izin tulis cuma satu, dan dipegang modul ini

DECISION_LABEL = {"approved": "Disetujui", "edited_approved": "Diubah lalu Disetujui", "rejected": "Ditolak"}
DAY_LABEL = {"closed": "Warung tutup", "forgot_logged": "Lupa dicatat", "unresolved": "Belum jelas"}
TYPE_LABEL = {"sale": "laku", "purchase": "belanja", "damaged": "rusak", "expense": "biaya"}
VISITOR_DAYS = 30  # salinan data pengunjung yang lebih lama dari ini dihapus


class GateError(Exception):
    """Permintaan yang ditahan gerbang. Pesannya ditampilkan ke pemilik."""

    def __init__(self, status, message):
        super().__init__(message)
        self.status, self.message = status, message


# ----------------------------------------------------------------------
# Menulis ke tabel (hanya dipanggil dari modul ini)
# ----------------------------------------------------------------------

_PRODUCT_COLUMNS = ("id", "name", "short", "aliases", "descriptors", "base_unit", "spoken_unit", "unit_conversions", "order_step",
                    "current_stock", "avg_daily_sales", "last_buy_price", "sell_price")
_ITEM_COLUMNS = ("product_id", "name", "qty", "unit", "typed_qty", "typed_unit", "factor", "unit_price", "total")


def _save_products(conn, business_id, products):
    columns = ", ".join(_PRODUCT_COLUMNS)
    marks = ", ".join("?" * (len(_PRODUCT_COLUMNS) + 1))
    updates = ", ".join(f"{c} = excluded.{c}" for c in _PRODUCT_COLUMNS if c != "id")
    conn.executemany(
        f"INSERT INTO products (business_id, {columns}) VALUES ({marks}) ON CONFLICT (business_id, id) DO UPDATE SET {updates}",
        [(business_id, *(dump(p[c]) if c in ("aliases", "descriptors", "unit_conversions") else p[c] for c in _PRODUCT_COLUMNS)) for p in products])


def _save_transaction(conn, business_id, t):
    cursor = conn.execute(
        "INSERT INTO transactions (business_id, draft_action_id, date, type, total_amount, raw_evidence_text, receipt_preview) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (business_id, t["draft_action_id"], t["date"], t["type"], t["total_amount"], t["raw_evidence_text"], dump(t["receipt_preview"])))
    conn.executemany(
        f"INSERT INTO transaction_items (transaction_id, {', '.join(_ITEM_COLUMNS)}, from_left) VALUES ({', '.join('?' * (len(_ITEM_COLUMNS) + 2))})",
        [(cursor.lastrowid, *(i[c] for c in _ITEM_COLUMNS), dump(i["from_left"])) for i in t["items"]])


def _save_log(conn, business_id, user_input, source_type, steps, trace, decision=None, draft_id=None):
    conn.execute(
        "INSERT INTO ai_audit_logs (business_id, timestamp, user_input, source_type, steps, backend_calc_trace_json, user_decision, decided_at, "
        "related_draft_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (business_id, now(), user_input, source_type, dump(steps), dump(trace), decision, now() if decision else None, draft_id))


def _add_step(conn, business_id, draft_id, text, decision=None, title=None, recount=()):
    """Tambahkan langkah approval_gate ke riwayat draf ini, bersama hitungan ulangnya kalau ada."""
    row = conn.execute("SELECT * FROM ai_audit_logs WHERE business_id = ? AND related_draft_id = ?", (business_id, draft_id)).fetchone()
    steps = database.load(row["steps"])
    if steps[-1]["text"] == text:
        return  # penolakan yang sama tidak perlu dicatat berulang
    steps.append({"module": "approval_gate.py", "text": text})
    trace = database.load(row["backend_calc_trace_json"])
    if title:
        trace += [f"-- {title}, hasilnya sama --"] if recount == trace else [f"-- {title} --", *recount]
    conn.execute("UPDATE ai_audit_logs SET steps = ?, backend_calc_trace_json = ?, user_decision = ?, decided_at = ? WHERE id = ?",
                 (dump(steps), dump(trace), decision, now() if decision else None, row["id"]))


# ----------------------------------------------------------------------
# Menyiapkan data
# ----------------------------------------------------------------------

def _fill_with_seed(conn, business_id):
    from seed_data import build_seed  # diimpor di sini karena hanya dipakai saat mengisi data contoh
    products, transactions = build_seed()
    _save_products(conn, business_id, products)
    for t in transactions:
        _save_transaction(conn, business_id, t)


def _photo_names(conn, business_id):
    previews = (database.load(r["receipt_preview"]) for r in conn.execute(
        "SELECT receipt_preview FROM draft_actions WHERE business_id = ? AND receipt_preview IS NOT NULL", (business_id,)))
    return [p["file"] for p in previews if p.get("file")]


def _delete_photos(names):
    for name in names:
        (database.UPLOAD_DIR / name).unlink(missing_ok=True)


def prepare():
    """Dipanggil saat aplikasi mulai: buat tabel, lalu isi data contoh kalau database masih kosong."""
    database.create_tables()
    with _write() as conn:
        if not database.get_business(conn, database.DEFAULT_BUSINESS):
            conn.execute("INSERT INTO businesses (id, name, created_at) VALUES (?, ?, ?)", (database.DEFAULT_BUSINESS, "Warung contoh", now()))
            _fill_with_seed(conn, database.DEFAULT_BUSINESS)


def add_visitor(visitor):
    """Salinan warung contoh untuk satu browser, supaya juri yang membuka link bersamaan tidak saling menimpa."""
    limit = (datetime.now(timezone.utc) - timedelta(days=VISITOR_DAYS)).isoformat(timespec="seconds")
    old_photos = []
    with _write() as conn:
        existing = database.find_visitor(conn, visitor)
        if existing:
            return existing
        for row in conn.execute("SELECT id FROM businesses WHERE visitor IS NOT NULL AND created_at < ?", (limit,)).fetchall():
            old_photos += _photo_names(conn, row["id"])
            conn.execute("DELETE FROM businesses WHERE id = ?", (row["id"],))
        business_id = conn.execute("INSERT INTO businesses (visitor, name, created_at) VALUES (?, ?, ?)", (visitor, "Warung contoh", now())).lastrowid
        _fill_with_seed(conn, business_id)
    _delete_photos(old_photos)
    return business_id


def reset(business_id):
    """F10: kembalikan semua data ke keadaan awal."""
    with _write() as conn:
        photos = _photo_names(conn, business_id)
        for table in ("ai_audit_logs", "transactions", "draft_actions", "missing_day_notes", "products"):
            conn.execute(f"DELETE FROM {table} WHERE business_id = ?", (business_id,))
        conn.execute("UPDATE businesses SET changed = 0 WHERE id = ?", (business_id,))
        _fill_with_seed(conn, business_id)
    _delete_photos(photos)


# ----------------------------------------------------------------------
# Draf
# ----------------------------------------------------------------------

def check(draft_type, payload, products):
    """Hitung isi draf memakai stok saat ini. Dipakai untuk tampilan dan dihitung ulang sebelum menyimpan."""
    if draft_type == "shopping_plan":
        plan = math_engine.recalc_plan(payload["plan"])
        return plan, math_engine.validate_batch(math_engine.plan_to_lines(plan), products)
    return None, math_engine.validate_batch(payload["lines"], products, payload["receipt_total"], payload["stated_total"])


def _summary(plan, batch):
    return {"money_in": batch["money_in"], "money_out": batch["money_out"], "receipt": batch["receipt"], "blocking": batch["blocking"],
            "budget_ok": plan["over"] == 0 if plan else None}


def propose(business_id, draft_type, source_type, raw_input, payload, steps, trace=None, receipt_preview=None):
    """Hasil baca AI masuk ke sini. Statusnya selalu "pending", dan hanya tabel draf serta riwayat yang ditulis."""
    with _write() as conn:
        plan, batch = check(draft_type, payload, database.get_products(conn, business_id))
        draft_id = conn.execute(
            "INSERT INTO draft_actions (business_id, type, source_type, raw_input, receipt_preview, parsed_payload, math_validation, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (business_id, draft_type, source_type, raw_input, dump(receipt_preview), dump(payload), dump(_summary(plan, batch)), now())).lastrowid
        _save_log(conn, business_id, raw_input, source_type, steps, trace if trace is not None else batch["trace"], draft_id=draft_id)
    return draft_id


def log_only(business_id, user_input, source_type, steps, trace=()):
    """Permintaan yang tidak menghasilkan draf tetap tercatat di riwayat."""
    with _write() as conn:
        _save_log(conn, business_id, user_input, source_type, steps, list(trace), decision="Tidak ada draf")


# Kolom yang boleh diubah pemilik. Sisanya (tulisan asli, jejak hitungan) selalu diambil dari draf di database.
_EDITABLE = ("type", "product_id", "name", "is_new", "new_base_unit", "qty", "unit", "unit_size", "basis", "left", "price_mode", "price",
             "price_ok", "unreadable", "general")
_AMOUNTS = ("product_id", "qty", "unit", "unit_size", "basis", "left", "price", "price_mode")


def _merge(draft, edits, products):
    """Gabungkan isian pemilik ke isi draf."""
    payload = dict(draft["edited_payload"] or draft["parsed_payload"])
    edits = edits or {}
    if edits.get("date"):
        payload["date"] = edits["date"]
    if draft["type"] == "shopping_plan":
        # Dari layar cuma diterima jumlahnya. Harga, kebutuhan, dan batas uang selalu dari hitungan di database.
        if edits.get("quantities") is not None:
            payload["plan"] = math_engine.set_plan_qty(payload["plan"], edits["quantities"])
        return payload
    if "receipt_total" in edits:
        payload["receipt_total"] = edits["receipt_total"]
    if edits.get("lines") is not None:
        known = {p["id"]: p for p in products}
        stored = {line["id"]: line for line in payload["lines"]}
        stored = {line["id"]: line for line in draft["parsed_payload"]["lines"]} | stored
        lines = []
        for edit in edits["lines"]:
            base = stored.get(edit["id"]) or new_line(id=edit["id"], raw="Ditambahkan pemilik", unit="pcs")
            line = {**base, **{k: edit[k] for k in _EDITABLE if k in edit}}
            if edit.get("unsure_product", True) is None:
                line["unsure_product"] = None  # pemilik sudah memilih barangnya
            product = known.get(line["product_id"])
            if product:
                line["name"] = product["name"]
            if line["type"] != "expense" and not line["unit"]:
                line["unit"] = product["base_unit"] if product else line["new_base_unit"] or "pcs"
            if any(line[k] != base[k] for k in _AMOUNTS):
                line["pre_trace"] = []
            lines.append(line)
        payload["lines"] = lines
    return payload


def _pending_draft(conn, business_id, draft_id):
    draft = database.get_draft(conn, business_id, draft_id)
    if not draft:
        raise GateError(404, "Draf tidak ditemukan.")
    if draft["status"] != "pending":
        raise GateError(409, "Draf ini sudah diputuskan.")
    return draft


def edit(business_id, draft_id, edits):
    """Simpan isian pemilik ke draf dan hitung ulang. Stok dan laporan tetap belum berubah."""
    with _write() as conn:
        products = database.get_products(conn, business_id)
        draft = _pending_draft(conn, business_id, draft_id)
        if draft["type"] == "shopping_plan" and edits.get("swap"):
            current = (draft["edited_payload"] or draft["parsed_payload"])["plan"]
            ids = [i["product_id"] for i in current["items"]]
            if edits["swap"]["in_id"] not in ids or edits["swap"].get("out_id") not in (None, *ids):
                raise GateError(400, "Barang itu tidak ada di saran belanja ini.")
            swapped = math_engine.swap_plan_item(current, edits["swap"]["in_id"], edits["swap"].get("out_id"))
            if not swapped["ok"]:
                raise GateError(400, f"Masih kurang. Butuh {number_text(swapped['need'])}, uang yang bebas cuma {number_text(swapped['left'])}.")
            edits = {**edits, "quantities": {i["product_id"]: i["qty"] for i in swapped["plan"]["items"]}}
        payload = _merge(draft, edits, products)
        plan, batch = check(draft["type"], payload, products)
        conn.execute("UPDATE draft_actions SET edited_payload = ?, math_validation = ? WHERE id = ?",
                     (dump(payload), dump(_summary(plan, batch)), draft_id))
    return {**draft, "edited_payload": payload}


# ----------------------------------------------------------------------
# Keputusan pemilik
# ----------------------------------------------------------------------

def _line_changes(before, after):
    """Apa saja yang diubah pemilik dibanding bacaan AI. Tampil di Riwayat AI."""
    changes = []
    old = {line["id"]: line for line in before}
    for b in after:
        a, name = old.get(b["id"]), b["name"] or "Baris"
        if not a:
            changes.append(f"{name} ditambahkan")
            continue
        if a["name"] != b["name"]:
            changes.append(f"{a['name'] or 'Barang kosong'} jadi {name}")
        if a["type"] != b["type"]:
            changes.append(f"{name}: {TYPE_LABEL.get(a['type'], 'belum jelas')} jadi {TYPE_LABEL.get(b['type'], 'belum jelas')}")
        if a["qty"] != b["qty"] and b["basis"] == "qty":
            changes.append(f"{name}: jumlah {'kosong' if a['qty'] is None else number_text(a['qty'])} jadi {number_text(b['qty'])}")
        if a["left"] != b["left"] and b["basis"] == "left":
            changes.append(f"{name}: sisa diisi {number_text(b['left'])}")
        if a["unit"] != b["unit"] and b["qty"]:
            changes.append(f"{name}: satuannya jadi {b['unit']}")
        if a["unit_size"] != b["unit_size"] and b["unit_size"]:
            changes.append(f"{name}: 1 {b['unit']} = {number_text(b['unit_size'])}")
        if (a["price"], a["price_mode"]) != (b["price"], b["price_mode"]) and b["type"] != "damaged":
            changes.append(f"{name}: harga {'kosong' if a['price'] is None else number_text(a['price'])} jadi "
                           f"{'harga tersimpan' if b['price'] is None else number_text(b['price'])}")
    kept = {b["id"] for b in after}
    return changes + [f"{a['name'] or 'Baris'} dihapus" for a in before if a["id"] not in kept]


def _changes(draft, payload):
    before = draft["parsed_payload"]
    if draft["type"] == "shopping_plan":
        old = {i["product_id"]: i["qty"] for i in before["plan"]["items"]}
        changes = [f"{i['name']}: {number_text(old[i['product_id']])} jadi {number_text(i['qty'])}"
                   for i in payload["plan"]["items"] if i["qty"] != old[i["product_id"]]]
    else:
        changes = _line_changes(before["lines"], payload["lines"])
        if before["receipt_total"] != payload["receipt_total"]:
            changes.append(f"total nota jadi {number_text(payload['receipt_total'])}")
    if before["date"] != payload["date"]:
        changes.append(f"tanggal jadi {int(payload['date'][8:])}")
    return changes


def _problem(plan, batch):
    """Alasan draf belum boleh disimpan, atau None kalau sudah aman."""
    if plan and plan["over"] > 0:
        return f"Total {number_text(plan['total'])} lewat {number_text(plan['over'])} dari uangmu {number_text(plan['budget'])}. Kurangi dulu, ya."
    if plan and not any(i["qty"] > 0 for i in plan["items"]):
        return "Belum ada barang yang dipilih."
    if batch["incomplete"]:
        return f"Masih ada {len(batch['incomplete'])} baris yang belum lengkap."
    if batch["blocking"]:
        return "Belum ada yang bisa dicatat."
    return None


def decide(business_id, draft_id, decision, edits=None):
    """
    Keputusan pemilik. `decision`: "approved", "edited_approved", atau "rejected".
    Kalau yang disetujui berbeda dari bacaan AI, statusnya otomatis "edited_approved".
    """
    if decision not in DECISION_LABEL:
        raise GateError(400, "Butuh keputusan pemilik: Setuju, Ubah, atau Tolak.")
    with _write() as conn:
        draft = _pending_draft(conn, business_id, draft_id)
        if decision == "rejected":
            conn.execute("UPDATE draft_actions SET status = 'rejected', decided_at = ? WHERE id = ?", (now(), draft_id))
            _add_step(conn, business_id, draft_id, "Pemilik menolak. Stok dan laporan tidak berubah.", DECISION_LABEL["rejected"])
            return {"status": "rejected"}

        products = database.get_products(conn, business_id)
        payload = _merge(draft, edits, products)
        plan, batch = check(draft["type"], payload, products)
        problem = _problem(plan, batch)
        if problem:
            _add_step(conn, business_id, draft_id, f"Belum disimpan. {problem}")
        else:
            result = _save_decision(conn, business_id, draft, payload, products, plan, batch)
    if problem:
        raise GateError(400, problem)
    return result


def _save_decision(conn, business_id, draft, payload, products, plan, batch):
    """Satu-satunya tempat transaksi pemilik ditulis dan stok berubah."""
    changes = _changes(draft, payload)
    status = "edited_approved" if changes else "approved"
    updated, ids = math_engine.apply_to_products(products, batch)
    for t in math_engine.build_transactions(batch, ids):
        _save_transaction(conn, business_id, {**t, "draft_action_id": draft["id"], "date": payload["date"],
                                              "raw_evidence_text": draft["raw_input"], "receipt_preview": draft["receipt_preview"]})
    speed = math_engine.sales_velocity(updated, database.get_transactions(conn, business_id))
    _save_products(conn, business_id, [{**p, "avg_daily_sales": speed[p["id"]]["avg"]} for p in updated])
    conn.execute("UPDATE businesses SET changed = 1 WHERE id = ?", (business_id,))
    conn.execute("UPDATE draft_actions SET status = ?, edited_payload = ?, math_validation = ?, decided_at = ? WHERE id = ?",
                 (status, dump(payload) if changes else None, dump(_summary(plan, batch)), now(), draft["id"]))

    done = f"Pemilik mengubah: {join_text(changes)}. Lalu disetujui." if changes else "Pemilik menyetujui."
    trace = [*(plan["trace"] if plan and changes else []), *(t for t in batch["trace"] if not plan or t.startswith("stock("))]
    title = "dihitung ulang setelah diubah pemilik" if changes else "dihitung ulang saat disetujui"
    _add_step(conn, business_id, draft["id"], f"{done} Stok dan laporan diperbarui.", DECISION_LABEL[status], title, trace)
    return {"status": status, "date": payload["date"], "money_in": batch["money_in"], "money_out": batch["money_out"],
            "stock_changes": len(batch["effects"])}


# ----------------------------------------------------------------------
# Hari yang kosong
# ----------------------------------------------------------------------

def mark_days(business_id, dates, status):
    """Tandai hari kosong: tutup, lupa dicatat, atau belum jelas. `status` None menghapus tandanya. Tidak ada transaksi yang dibuat."""
    label = DAY_LABEL[status] if status else "Tanda dibatalkan"
    with _write() as conn:
        recorded = {t["date"] for t in database.get_transactions(conn, business_id)}
        taken = sorted(set(dates) & recorded)
        if taken:
            raise GateError(400, f"Tanggal {math_engine.day_ranges(int(d[8:]) for d in taken)} sudah punya catatan.")
        conn.executemany("DELETE FROM missing_day_notes WHERE business_id = ? AND date = ?", [(business_id, d) for d in dates])
        if status:
            conn.executemany("INSERT INTO missing_day_notes (business_id, date, status, note) VALUES (?, ?, ?, ?)",
                             [(business_id, d, status, label) for d in dates])
        conn.execute("UPDATE businesses SET changed = 1 WHERE id = ?", (business_id,))
        days = math_engine.day_ranges(int(d[8:]) for d in dates)
        _save_log(conn, business_id, f"Tanggal {days}: {label.lower()}", "missing_day", [
            {"module": "math_engine.py", "text": f"Tanggal {days} tidak punya catatan sama sekali."},
            {"module": "approval_gate.py", "text": f"{f'Pemilik menandai: {label.lower()}' if status else 'Pemilik membatalkan tandanya'}. "
                                                   "Tidak ada transaksi yang dibuat."},
        ], [f"missing_days: tanggal {days} = 0 catatan"], decision=label)
