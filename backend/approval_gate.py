"""Gerbang persetujuan. Satu-satunya file yang boleh menulis ke database.

ajukan()  : hasil bacaan AI masuk sebagai draf. Stok dan laporan belum berubah.
setujui() : pengguna menekan Simpan. Semua dihitung ulang di sini, baru catatan dan stok ditulis.
simpan_keadaan() : perubahan lain dari layar. Catatan dari AI tidak bisa diselundupkan lewat sini.
"""

import re
import secrets
from datetime import date, datetime, timedelta, timezone

from backend import database, math_engine, utang
from backend.ai_parser import T, UNIT_OF
from backend.database import dump, sekarang
from backend.math_engine import new_line, number_text, positive, r3, rupiah

_tulis = database.ambil_izin_tulis()

HARI_SIMPAN = 60        # data pengunjung yang tidak dibuka selama ini dihapus
BATAS_CATATAN = 400
BATAS_BARANG = 50
BATAS_RIWAYAT = 300
BATAS_JADWAL = 300
HARI_NOTA_SAMA = 30     # nota yang sama dalam rentang ini kemungkinan difoto dua kali
ASAL_AI = ("ketikan", "foto")
BIDANG = {"drafCatatan", "uang", "catatanTersimpan", "barangBaru", "perubahanStok", "rencana", "tawaran", "jawabanKosong", "hariKosong",
          "statusKalender", "tanggalPengingat", "ditunda", "langganan", "riwayat", "barang", "kenal", "jadwal"}


class GateError(Exception):
    def __init__(self, status, pesan, kode=""):
        super().__init__(pesan)
        self.status, self.pesan, self.kode = status, pesan, kode


# ---------- Stok ----------

def hitung_stok(barang, perubahan):
    """Stok awal ditambah semua perubahan, satu per satu. Mengembalikan (stok, perubahan pertama yang membuatnya minus)."""
    stok, minus = [b["stokAwal"] for b in barang], None
    for p in perubahan:
        lama = stok[p["barang"]]
        baru = p["jadi"] if p.get("jadi") is not None else r3(lama + p["ubah"])
        if baru < 0 and minus is None:
            minus = {**p, "tersedia": lama}
        stok[p["barang"]] = baru
    return stok, minus


def _baku(satuan):
    """Satuan yang ditulis pengguna ("packs", "buah") menjadi satuan yang dikenal mesin."""
    kata = " ".join(str(satuan or "pcs").lower().split())
    return UNIT_OF.get(kata, kata)


def daftar_barang(isi, tanpa_catatan=None):
    """Barang dari layar menjadi bentuk yang dipakai mesin baca dan mesin hitung."""
    stok, _ = hitung_stok(isi["barang"], [p for p in isi["perubahanStok"] if p["catatan"] != tanpa_catatan])
    hasil = []
    for b, sisa in [*zip(isi["barang"], stok), *((b, None) for b in isi["kenal"])]:
        nama = b["nama"].lower()
        hasil.append({
            "id": b["id"], "name": b["nama"], "short": b["nama"], "aliases": [nama, *b.get("sebutan", [])], "descriptors": b.get("keterangan", []),
            "base_unit": _baku(b["satuan"]), "unit_label": b["satuan"], "spoken_unit": b["satuan"], "usual_type": b.get("biasanya"),
            "unit_conversions": {_baku(k): v for k, v in (b.get("isi") or {}).items()}, "current_stock": sisa,
            "avg_daily_sales": b.get("lakuPerHari") or 0, "last_buy_price": b.get("harga") or None, "sell_price": b.get("jual") or None,
        })
    return hasil


# ---------- Menyiapkan ----------

def siapkan():
    database.buat_tabel()


def tambah_pengunjung():
    kode = secrets.token_hex(16)
    batas = (datetime.now(timezone.utc) - timedelta(days=HARI_SIMPAN)).isoformat(timespec="seconds")
    with _tulis() as conn:
        conn.execute("DELETE FROM pengunjung WHERE dibuat < ? AND id NOT IN (SELECT pengunjung FROM keadaan WHERE diubah >= ?)", (batas, batas))
        nomor = conn.execute("INSERT INTO pengunjung (kode, dibuat) VALUES (?, ?)", (kode, sekarang())).lastrowid
    return nomor, kode


def hapus_keadaan(pengunjung, usaha):
    with _tulis() as conn:
        conn.execute("DELETE FROM draf WHERE pengunjung = ? AND usaha = ?", (pengunjung, usaha))
        conn.execute("DELETE FROM keadaan WHERE pengunjung = ? AND usaha = ?", (pengunjung, usaha))


# ---------- Perubahan dari layar ----------

def _angka(n, bawah=0, atas=1e10):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and bawah <= n <= atas


def _catatan_utuh(c):
    """Catatan yang punya baris harus lengkap, karena laporan, utang, dan pertanyaan dihitung darinya."""
    baris = c.get("baris")
    if baris is None:
        return True
    return (isinstance(baris, list) and all(isinstance(c.get(k), str) for k in ("id", "tanggal", "hari", "ringkas", "asal", "teks")) and HARI.fullmatch(c["hari"]) is not None
            and all(_angka(c.get(k)) for k in ("masuk", "keluar"))
            and all(isinstance(b, dict) and isinstance(b.get("nama"), str) and isinstance(b.get("jenis"), str) and _angka(b.get("total"))
                    and (b.get("jumlah") is None or _angka(b["jumlah"])) and (b.get("hargaSatuan") is None or _angka(b["hargaSatuan"])) and isinstance(b.get("pihak") or "", str)
                    and "barang" in b and "satuan" in b for b in baris))


def _periksa_bentuk(isi):
    """Tolak data yang bentuknya rusak, supaya halaman lain tidak ikut rusak."""
    salah = GateError(400, T("Data dari layar tidak lengkap. Muat ulang halamannya.", "The data sent was not complete. Please reload the page."))
    if not isinstance(isi, dict) or set(isi) - BIDANG:
        raise salah
    for nama in ("catatanTersimpan", "barangBaru", "perubahanStok", "riwayat", "barang", "kenal"):
        if not isinstance(isi.get(nama), list) or not all(isinstance(x, dict) for x in isi[nama]):
            raise salah
    if not all(map(_catatan_utuh, isi["catatanTersimpan"])) or not isinstance(isi.get("rencana") or {}, dict) or not isinstance(isi.get("hariKosong") or {}, dict):
        raise salah
    if len(isi["barang"]) > 60 or len(isi["kenal"]) > 300 or len(isi["barangBaru"]) > BATAS_BARANG or len(isi["perubahanStok"]) > 5000:
        raise salah
    jadwal = isi.get("jadwal") or []
    if not isinstance(jadwal, list) or len(jadwal) > BATAS_JADWAL or not all(
            isinstance(j, dict) and isinstance(j.get("nama"), str) and 0 < len(j["nama"]) <= 80 and HARI.fullmatch(str(j.get("tanggal"))) and (j.get("jumlah") is None or _angka(j["jumlah"])) for j in jadwal):
        raise salah
    for b in [*isi["barang"], *isi["kenal"]]:
        if not isinstance(b.get("id"), str) or not isinstance(b.get("nama"), str) or not 0 < len(b["nama"]) <= 60 or not isinstance(b.get("satuan"), str):
            raise salah
        if not all(b.get(k) is None or _angka(b[k]) for k in ("harga", "jual", "lakuPerHari")):
            raise salah
        ukuran = b.get("isi") or {}
        if not isinstance(ukuran, dict) or not all(_angka(v, 0.0001) for v in ukuran.values()):
            raise salah
        if not all(isinstance(b.get(k, []), list) and all(isinstance(x, str) for x in b.get(k, [])) for k in ("sebutan", "keterangan")):
            raise salah
    if not all(_angka(b.get("stokAwal")) for b in isi["barang"]) or len({b["id"] for b in isi["barang"]}) != len(isi["barang"]):
        raise salah
    for p in isi["perubahanStok"]:
        nomor = p.get("barang")
        if not isinstance(nomor, int) or isinstance(nomor, bool) or not 0 <= nomor < len(isi["barang"]) or not isinstance(p.get("catatan"), str):
            raise salah
        if not (_angka(p.get("jadi")) or (p.get("jadi") is None and _angka(p.get("ubah"), -1e10))):
            raise salah


def _jejak_ai(isi):
    """Catatan dan perubahan stok yang berasal dari AI, dalam bentuk yang bisa dibandingkan."""
    catatan = {dump(c) for c in isi["catatanTersimpan"] if c.get("asal") in ASAL_AI}
    nomor = {c.get("id") for c in isi["catatanTersimpan"] if c.get("asal") in ASAL_AI}
    stok = {(p["catatan"], isi["barang"][p["barang"]]["id"], p.get("ubah"), p.get("jadi")) for p in isi["perubahanStok"] if p["catatan"] in nomor}
    return catatan, stok


def _periksa_rencana(isi, lama):
    rencana = isi.get("rencana")
    if not rencana or rencana == (lama or {}).get("rencana") or rencana.get("status") != "setuju":
        return
    jumlah = rencana.get("jumlah")
    if not isinstance(jumlah, list) or len(jumlah) > len(isi["barang"]) or not all(_angka(n) for n in jumlah) or not _angka(isi.get("uang")):
        raise GateError(400, T("Rencana belanjanya tidak lengkap.", "The purchase plan is not complete."))
    total = sum(math_engine.money(n * (b.get("harga") or 0)) for n, b in zip(jumlah, isi["barang"]))
    if total > isi["uang"]:
        raise GateError(400, T(f"Total {rupiah(total)} lewat dari uangmu {rupiah(isi['uang'])}.", f"The total {rupiah(total)} is over your {rupiah(isi['uang'])}."))


def _pihak(catatan):
    """Nama yang berutang atau membayar utang di satu catatan."""
    return [b["pihak"] for b in (catatan or {}).get("baris") or [] if b.get("pihak")]


def _utang_minus(isi, nama):
    """Orang di `nama` yang utangnya jadi minus, atau None."""
    return next((o["nama"] for o in utang.saldo(isi) if o["sisa"] < 0 and any(utang.orang_sama(o["nama"], n) for n in nama)), None)


def _tulis_keadaan(conn, pengunjung, usaha, isi, revisi):
    isi["riwayat"] = isi["riwayat"][:BATAS_RIWAYAT]
    semua = isi["catatanTersimpan"]  # catatan utang yang lama tetap disimpan, supaya sisa utangnya tidak berubah
    isi["catatanTersimpan"] = [*semua[:BATAS_CATATAN], *(c for c in semua[BATAS_CATATAN:] if _pihak(c))]
    conn.execute("INSERT INTO keadaan (pengunjung, usaha, isi, revisi, diubah) VALUES (?, ?, ?, ?, ?) ON CONFLICT (pengunjung, usaha) "
                 "DO UPDATE SET isi = excluded.isi, revisi = excluded.revisi, diubah = excluded.diubah", (pengunjung, usaha, dump(isi), revisi, sekarang()))


def simpan_keadaan(pengunjung, usaha, isi, revisi):
    _periksa_bentuk(isi)
    with _tulis() as conn:
        lama, revisi_lama = database.ambil_keadaan(conn, pengunjung, usaha)
        if lama and revisi != revisi_lama:
            raise GateError(409, T("Data ini baru saja berubah di tab lain.", "This data was just changed in another tab."), "revisi")
        if lama:  # catatan dari AI hanya boleh dihapus, tidak boleh ditambah atau diubah lewat sini
            (catatan, stok), (catatan_lama, stok_lama) = _jejak_ai(isi), _jejak_ai(lama)
            if catatan - catatan_lama or stok - stok_lama:
                raise GateError(403, T("Catatan dari AI harus disetujui dulu lewat halaman Periksa.", "AI records must be approved on the Check page first."), "izin")
            ada = {c.get("id") for c in isi["catatanTersimpan"]}
            lebih = _utang_minus(isi, [n for c in lama["catatanTersimpan"] if c.get("id") not in ada for n in _pihak(c)])
            if lebih:
                raise GateError(400, T(f"Utang {lebih} sudah dibayar. Batalkan dulu pembayarannya.", f"{lebih}'s debt was already paid. Undo the payment first."))
        _, minus = hitung_stok(isi["barang"], isi["perubahanStok"])
        if minus:
            raise GateError(400, T(f"Stok {isi['barang'][minus['barang']]['nama'].lower()} jadi minus.", f"{isi['barang'][minus['barang']]['nama']} would go below zero."))
        _periksa_rencana(isi, lama)
        _tulis_keadaan(conn, pengunjung, usaha, isi, revisi_lama + 1)
    return revisi_lama + 1


# ---------- Draf dari AI ----------

def _jejak(alat, detail, hitungan, izin=False):
    return {"alat": alat, "izin": izin, "detail": detail, "waktu": datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"), "hitungan": hitungan}


def _ada(isi):
    if not isi:
        raise GateError(409, T("Datanya belum siap. Muat ulang halamannya.", "The data is not ready. Please reload the page."), "revisi")
    return isi


def catat_langkah(pengunjung, usaha, detail, hitungan=()):
    """Langkah AI yang tidak menghasilkan draf tetap masuk Riwayat."""
    with _tulis() as conn:
        isi, revisi = database.ambil_keadaan(conn, pengunjung, usaha)
        _ada(isi)["riwayat"].insert(0, _jejak("baca_catatan", detail, list(hitungan)))
        _tulis_keadaan(conn, pengunjung, usaha, isi, revisi + 1)
    return isi, revisi + 1


def ajukan(pengunjung, usaha, draf, detail=None):
    with _tulis() as conn:
        isi, revisi = database.ambil_keadaan(conn, pengunjung, usaha)
        _ada(isi)
        nomor = conn.execute("INSERT INTO draf (pengunjung, usaha, isi, dibuat) VALUES (?, ?, ?, ?)", (pengunjung, usaha, dump(draf), sekarang())).lastrowid
        if detail:
            isi["riwayat"].insert(0, _jejak("baca_catatan", detail, rincian(hitung(draf, isi))))
            revisi += 1
            _tulis_keadaan(conn, pengunjung, usaha, isi, revisi)
    return nomor, isi, revisi


_BISA_DIUBAH = ("type", "product_id", "name", "is_new", "qty", "unit", "unit_size", "left", "price", "price_mode", "price_ok", "approx", "debtor")


def gabung(draf, ubahan, isi):
    """Isian pengguna digabung ke draf. Yang tidak dikirim berarti tidak berubah."""
    hasil = {**draf, "baris": [dict(b) for b in draf["baris"]]}
    if not ubahan:
        return hasil
    if ubahan.get("hari"):
        hasil["hari"] = ubahan["hari"]
    if ubahan.get("tanpa_total"):
        hasil["total_nota"] = None
    kenal = {b["id"]: b for b in [*isi["barang"], *isi["kenal"]]}
    isian = {b["id"]: b for b in ubahan.get("baris") or []}
    baris = []
    for b in hasil["baris"]:
        baru = isian.get(b["id"], {})
        if baru.get("hapus"):
            continue
        b.update({k: baru[k] for k in _BISA_DIUBAH if k in baru})
        if "product_id" in baru or "is_new" in baru:
            b["unsure_product"] = None
            pilihan = kenal.get(b["product_id"])
            if b["product_id"] and not pilihan:
                raise GateError(400, T("Barang itu tidak ada di daftarmu.", "That item is not in your list."))
            if pilihan:
                b.update(name=pilihan["nama"], is_new=False)
        if b["basis"] == "left" and b["type"] not in (None, "sale", "used", "damaged"):
            b.update(basis="qty", left=None)  # sisa stok hanya masuk akal untuk barang yang keluar
        if b["type"] == "repay":
            b.update(product_id=None, is_new=False, price_mode="total", name=T("Bayar utang", "Debt payment"))
        elif b["type"] != "sale":
            b["debtor"] = None  # hanya penjualan yang bisa diutang
        if b["type"] in math_engine.NO_MONEY:
            b.update(price=None, price_mode="total")
        elif b["type"] == "sale" and b["price"] is None:
            b["price_mode"] = "catalog"
        elif b["price_mode"] == "catalog" and b["type"] != "sale":
            b["price_mode"] = "total"
        if baru:
            b["pre_trace"] = []
        baris.append(b)
    hasil["baris"] = baris
    return hasil


def hitung(draf, isi):
    return math_engine.validate_batch(draf["baris"], daftar_barang(isi, draf.get("menggantikan")), draf.get("total_nota"), draf.get("total_ditulis"),
                                      utang.saldo(isi, draf.get("menggantikan")))


def catatan_kembar(draf, cek, isi):
    """Catatan tersimpan yang isinya sama persis. Pengguna hanya diperingatkan, karena bisa saja memang terjadi dua kali."""
    if not cek["rows"] or cek["incomplete"]:
        return None
    isi_draf = sorted((r["line"]["name"].lower(), r["line"]["type"], r["base_qty"] or 0, r["total"] or 0, r["line"].get("debtor") or "") for r in cek["rows"])
    for c in isi["catatanTersimpan"]:
        if not c.get("baris") or c.get("asal") != draf["asal"] or c.get("id") == draf.get("menggantikan"):
            continue
        jarak = abs((date.fromisoformat(c["hari"]) - date.fromisoformat(draf["hari"])).days)
        if jarak > (HARI_NOTA_SAMA if draf["asal"] == "foto" else 0):
            continue
        if isi_draf == sorted((b["nama"].lower(), b["jenis"], b["jumlah"] or 0, b["total"] or 0, b.get("pihak") or "") for b in c["baris"]):
            return {k: c[k] for k in ("id", "tanggal", "ringkas")}
    return None


def harga_terakhir(baris, draf, isi):
    """Harga beli satuan di catatan sebelumnya (F31). None kalau barangnya belum pernah dibeli."""
    if baris["line"]["type"] != "purchase" or not baris["product"]:
        return None
    lama = [(c["hari"], c["tanggal"], b["hargaSatuan"]) for c in isi["catatanTersimpan"] if c.get("baris") and c.get("id") != draf.get("menggantikan") and c["hari"] <= draf["hari"]
            for b in c.get("baris") or [] if b["jenis"] == "purchase" and b["barang"] == baris["product"]["id"] and b.get("hargaSatuan")]
    if not lama:
        return None
    hari, _, harga = max(lama)
    return {"hari": hari, "harga": harga}


KATA = {"sale": ("laku", "sold"), "purchase": ("dibeli", "bought"), "damaged": ("rusak", "damaged"), "used": ("terpakai", "used"),
        "harvest": ("hasil", "harvested"), "done": ("selesai", "finished"), "expense": ("dibayar", "paid"), "repay": ("bayar utang", "paid")}


def _satuan(baris):
    """Satuan yang ditampilkan: tulisan pengguna sendiri kalau itu satuan ecerannya."""
    produk, satuan = baris["product"], baris["line"]["unit"]
    return produk.get("unit_label") or satuan if produk and satuan == produk["base_unit"] else satuan


def ringkas(cek):
    bagian = []
    for r in cek["rows"]:
        b, kata = r["line"], T(*KATA[r["line"]["type"]])
        if b["type"] == "repay":
            bagian.append(T(f"{b['debtor']} bayar utang {rupiah(r['total'])}", f"{b['debtor']} paid {rupiah(r['total'])} of debt"))
            continue
        if b["type"] == "expense" or b.get("general"):
            bagian.append(f"{b['name']} {rupiah(r['total'])}")
        elif b["basis"] == "left":
            bagian.append(f"{b['name']} {T('sisa', 'left:')} {number_text(b['left'])} {r['product'].get('unit_label') or r['product']['base_unit']}")
        else:
            bagian.append(f"{b['name']} {kata} {number_text(b['qty'])} {_satuan(r)}")
        if b.get("debtor"):
            bagian[-1] += T(f" ({b['debtor']} ngutang)", f" ({b['debtor']} owes)")
    return ", ".join(bagian)


def rincian(cek):
    """Hitungan dalam bahasa biasa, untuk tombol "Lihat hitungan" di Riwayat."""
    hasil = []
    for r in cek["rows"]:
        b = r["line"]
        if r["left_calc"]:
            c = r["left_calc"]
            hasil.append([b["name"], T(f"{number_text(c['expected'])} − sisa {number_text(c['left'])} = {number_text(r['base_qty'])}",
                                       f"{number_text(c['expected'])} − {number_text(c['left'])} left = {number_text(r['base_qty'])}")])
        elif r["base_qty"] is not None and r["factor"] != 1:
            hasil.append([b["name"], f"{number_text(b['qty'])} {_satuan(r)} × {number_text(r['factor'])} = {number_text(r['base_qty'])} {r['product'].get('unit_label') or r['product']['base_unit']}"])
        if r["total"] and r["base_qty"] and r["unit_price"]:
            hasil.append([T(f"Uang {b['name'].lower()}", f"{b['name']}, money"), f"{number_text(r['base_qty'])} × {rupiah(r['unit_price'])} = {rupiah(r['total'])}"])
        elif r["total"]:
            hasil.append([b["name"] or T("Uang", "Money"), rupiah(r["total"])])
    for e in cek["effects"]:
        if e["before"] is not None:
            hasil.append([T(f"Stok {e['name'].lower()}", f"{e['name']}, stock"), T(f"{number_text(e['before'])} jadi {number_text(e['after'])}", f"{number_text(e['before'])} to {number_text(e['after'])}")])
    if cek["money_owed"]:
        hasil.append([T("Belum dibayar", "Not paid yet"), rupiah(cek["money_owed"])])
    if cek["receipt"]:
        hasil.append([T("Beda dengan total nota", "Difference from receipt total"), rupiah(cek["receipt"]["diff"])])
    return hasil


def _masalah(cek):
    if not cek["rows"]:
        return T("Belum ada yang bisa disimpan.", "There is nothing to save yet.")
    if cek["incomplete"]:
        n = len(cek["incomplete"])
        return T(f"Masih ada {n} pertanyaan yang belum dijawab.", f"{n} question{'s' if n > 1 else ''} still need an answer.")
    if cek["receipt"] and cek["receipt"]["diff"]:
        return T("Jumlahnya belum cocok dengan total nota.", "The amounts do not match the receipt total yet.")
    return None


def setujui(pengunjung, usaha, nomor, ubahan):
    """Satu-satunya jalan dari bacaan AI ke catatan dan stok."""
    with _tulis() as conn:
        isi, revisi = database.ambil_keadaan(conn, pengunjung, usaha)
        _ada(isi)
        baris_draf = database.ambil_draf(conn, pengunjung, usaha, nomor)
        if not baris_draf:
            raise GateError(404, T("Drafnya tidak ditemukan. Tulis ulang catatannya.", "The draft was not found. Please write the record again."))
        if baris_draf["status"] != "menunggu":
            raise GateError(409, T("Catatan ini sudah disimpan sebelumnya.", "This record was already saved."), "sudah")
        asal = baris_draf["isi"]
        draf = gabung(asal, ubahan, isi)
        ganti = draf.get("menggantikan")
        lama = next((c for c in isi["catatanTersimpan"] if c["id"] == ganti), None)
        if ganti and not lama:
            raise GateError(404, T("Catatan yang mau diperbaiki sudah tidak ada.", "The record you are fixing no longer exists."))
        cek = hitung(draf, isi)
        masalah = _masalah(cek)
        if masalah:
            raise GateError(400, masalah)

        kunci = ganti or "c" + secrets.token_hex(6)
        waktu = lama["tanggal"] if lama else datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
        _tambah_barang_baru(isi, cek)
        perubahan = _perubahan_stok(isi, cek, kunci, waktu)
        letak = next((i for i, p in enumerate(isi["perubahanStok"]) if p["catatan"] == kunci), None)
        sisa = [p for p in isi["perubahanStok"] if p["catatan"] != kunci]
        letak = len(sisa) if letak is None else letak
        semua = [*sisa[:letak], *perubahan, *sisa[letak:]]
        _, minus = hitung_stok(isi["barang"], semua)
        if minus:
            nama = isi["barang"][minus["barang"]]["nama"].lower()
            raise GateError(400, T(f"Angka ini membuat stok {nama} minus di catatan yang lebih baru.", f"This would make {nama} go below zero in a newer record."))
        isi["perubahanStok"] = semua

        catatan = {
            "id": kunci, "asal": draf["asal"], "teks": draf["teks"], "tanggal": waktu, "hari": draf["hari"], "ringkas": ringkas(cek),
            "masuk": cek["money_in"], "keluar": cek["money_out"], "draf": nomor, "baris": [{
                "barang": r.get("id_baru") or (r["product"]["id"] if r["product"] and not r["product"].get("is_new") else None), "nama": r["line"]["name"], "jenis": r["line"]["type"],
                "jumlah": r["base_qty"], "satuan": (r["product"] or {}).get("unit_label") or r["line"]["unit"], "hargaSatuan": r["unit_price"], "total": r["total"] or 0,
                **({"pihak": r["line"]["debtor"]} if r["line"].get("debtor") else {}),
                "asli": {**r["line"], "pre_trace": [], "product_id": r.get("id_baru") or r["line"]["product_id"], "is_new": r["line"]["is_new"] and not r.get("id_baru")},
            } for r in cek["rows"]],
        }
        isi["catatanTersimpan"] = [catatan if c["id"] == kunci else c for c in isi["catatanTersimpan"]] if lama else [catatan, *isi["catatanTersimpan"]]
        lebih = _utang_minus(isi, [*_pihak(catatan), *_pihak(lama)])
        if lebih:
            raise GateError(400, T(f"Utang {lebih} jadi minus. Cek lagi jumlah yang sudah dibayar.", f"{lebih}'s debt would go below zero. Check what was already paid."))
        if perubahan and (isi.get("rencana") or {}).get("status") == "tolak":
            isi["rencana"] = None  # saran lama tidak berlaku lagi
        isi["drafCatatan"] = None if draf["teks"] == isi.get("drafCatatan") else isi.get("drafCatatan")
        isi["riwayat"].insert(0, _jejak("perbaiki_catatan" if lama else "simpan_catatan", catatan["ringkas"], rincian(cek), izin=True))
        _tulis_keadaan(conn, pengunjung, usaha, isi, revisi + 1)
        diubah = [{**b, "pre_trace": []} for b in draf["baris"]] != [{**b, "pre_trace": []} for b in asal["baris"]] or draf["hari"] != asal["hari"]
        conn.execute("UPDATE draf SET status = ?, hasil = ?, diputuskan = ? WHERE id = ?", ("diubah" if diubah else "disetujui", dump(draf), sekarang(), nomor))
    return {"catatan": catatan, "stok": [e for e in cek["effects"] if e["before"] is not None], "isi": isi, "revisi": revisi + 1}


def _tambah_barang_baru(isi, cek):
    """Barang yang baru pertama kali dibeli masuk daftar stok. Kalau baru laku atau rusak, stok awalnya tidak diketahui, jadi tidak dikarang."""
    for r in cek["rows"]:
        produk = r["product"]
        belum_distok = produk and (produk.get("is_new") or str(produk["id"]).startswith("k:"))  # "k:" berarti baru pernah laku
        if not belum_distok or r["line"]["type"] not in math_engine.ADDS_STOCK or not isi["barang"]:
            continue
        ada = next((b for b in isi["barang"] if b["nama"].lower() == produk["name"].lower()), None)
        if not ada:
            if len(isi["barangBaru"]) >= BATAS_BARANG:
                continue
            ada = {"id": "b" + secrets.token_hex(5), "nama": produk["name"], "satuan": produk["base_unit"], "stokAwal": 0, "stok": 0,
                   "lakuPerHari": 0, "harga": r["unit_price"] or 0, "jual": produk.get("sell_price"), "sendiri": True}
            isi["barangBaru"].append(ada)
            isi["barang"].append(dict(ada))
        r["id_baru"] = ada["id"]


def _perubahan_stok(isi, cek, kunci, waktu):
    letak = {b["id"]: i for i, b in enumerate(isi["barang"])}
    hasil = []
    for r in sorted(cek["rows"], key=lambda r: (r["line"]["basis"] == "left", r["line"]["type"] not in math_engine.ADDS_STOCK)):
        produk, jenis = r["product"], r["line"]["type"]
        nomor = letak.get(r.get("id_baru") or (produk or {}).get("id"))
        if nomor is None or jenis in ("expense", "done"):
            continue
        p = {"catatan": kunci, "barang": nomor, "jenis": jenis, "waktu": waktu}
        if r["line"]["basis"] == "left":
            hasil.append({**p, "jenis": "left", "jadi": r["line"]["left"]})
        elif positive(r["base_qty"]):
            hasil.append({**p, "ubah": r["base_qty"] if jenis in math_engine.ADDS_STOCK else -r["base_qty"]})
    return hasil


def draf_dari_catatan(isi, kunci):
    """Buka lagi catatan lama untuk diperbaiki."""
    c = next((c for c in isi["catatanTersimpan"] if c["id"] == kunci and c.get("asal") in ASAL_AI), None)
    if not c:
        raise GateError(404, T("Catatannya tidak ditemukan.", "The record was not found."))
    ada = {b["id"] for b in [*isi["barang"], *isi["kenal"]]}
    baris = []
    for b in c["baris"]:
        asli = {**new_line(), **b["asli"]}
        if asli["product_id"] and asli["product_id"] not in ada:  # barangnya sudah dihapus dari daftar
            asli.update(product_id=None, is_new=True, new_base_unit=asli["unit"])
        baris.append(asli)
    return {"asal": c["asal"], "teks": c["teks"], "hari": c["hari"], "baris": baris, "total_nota": None, "total_ditulis": None,
            "pesan": [], "pembaca": "", "menggantikan": kunci}


HARI = re.compile(r"\d{4}-\d{2}-\d{2}")
