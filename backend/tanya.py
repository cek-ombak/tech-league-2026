"""Tanya catatanmu (F41). AI atau aturan bahasa hanya memilih soal dan rentang waktunya. Jawabannya selalu dihitung di sini,
dari catatan yang sudah disetujui, lengkap dengan catatan yang menjadi buktinya. Modul ini hanya membaca."""

import re
from datetime import date, timedelta

from backend.ai_parser import T
from backend.hitung import sisa_hari
from backend.math_engine import number_text, rupiah
from backend.utang import SAPAAN, cari_orang, saldo

SOAL = ("laku", "kurang_laku", "uang", "utang", "habis", "harga")
RENTANG = ("hari_ini", "kemarin", "minggu_ini", "minggu_lalu", "bulan_ini", "bulan_lalu", "semua")
HARI_HAMPIR_HABIS = 3
MAKS_BUKTI = 5

_BUKAN_TANYA = re.compile(r"\b(?:lupa|ga ?tau|gak ?tau|gatau|nggak tau|entah|forgot)\b")
_KATA_TANYA = re.compile(r"\?|\b(?:siapa|sapa|apa|apaan|apakah|berapa|brapa|brp|mana|kapan|gimana|who|what|which|how|when)\b")
_POLA = [(re.compile(pola), soal, wajib_tanya) for pola, soal, wajib_tanya in [
    (r"\b(?:daftar|total|cek|lihat|sisa) (?:utang|hutang|bon)|^(?:utang|hutang|bon)\b|\bwho (?:still )?owes\b|\blist of debts\b", "utang", False),
    (r"\b(?:ngutang|utang|utangnya|hutang|bon|ngebon|kasbon|belum bayar|blm bayar|owes?|debts?|not paid|unpaid)\b", "utang", True),
    (r"\b(?:paling|yang|yg) (?:gak|ga|nggak|ngga|tidak|kurang|jarang|sepi|sedikit)(?: \w+)? (?:laku|laris|kejual|terjual)|\bkurang laku\b|\bjarang laku\b|\b(?:worst|slowest) sell|\bsells? the least\b", "kurang_laku", False),
    (r"\bpaling (?:banyak )?(?:laku|laris|kejual|terjual)|\bterlaris\b|\bbest[- ]?sell|\b(?:sells?|sold) (?:the )?(?:most|best)\b", "laku", False),
    (r"\b(?:mau|hampir|bakal|bakalan|cepat|cepet|segera|(?:se)?bentar lagi) (?:mau )?(?:habis|abis)\b|\bmenipis\b|\b(?:running|run|runs) (?:low|out)\b|\babout to run\b", "habis", True),
    (r"\b(?:untung|keuntungan|laba|rugi|omzet|omset|pendapatan|pemasukan|pengeluaran|penghasilan|selisih|profit|income|revenue|expenses?|earn(?:ed)?|spen[dt])\b|\b(?:uang|duit)(?:nya|ku)? (?:masuk|keluar)\b|\bmoney (?:in|out)\b|\b(?:did|have) i ma(?:ke|de)\b", "uang", True),
    (r"\b(?:harga|terakhir (?:beli|dibeli)|last (?:price|buy|bought)|price)\b", "harga", True),
    (r"\b(?:laku|kejual|terjual|jual|sold|sell|sales)\b", "laku", True),
]]
_WAKTU = [(re.compile(pola), rentang) for pola, rentang in [
    (r"\bkemarin\b|\bkemaren\b|\byesterday\b", "kemarin"),
    (r"\bminggu (?:lalu|kemarin)\b|\blast week\b", "minggu_lalu"),
    (r"\bbulan (?:lalu|kemarin)\b|\blast month\b", "bulan_lalu"),
    (r"\bminggu ini\b|\bseminggu\b|\b7 hari\b|\bthis week\b", "minggu_ini"),
    (r"\bbulan ini\b|\bsebulan\b|\bthis month\b", "bulan_ini"),
    (r"\b(?:hari ini|tadi|today)\b", "hari_ini"),
    (r"\b(?:selama ini|semua|dari awal|all time|ever|so far)\b", "semua"),
]]


_KELUAR = re.compile(r"\b(?:uang|duit)(?:nya|ku)? keluar\b|\b(?:pengeluaran|biaya|expenses?|spen[dt])\b|\bmoney out\b")
_MASUK = re.compile(r"\b(?:uang|duit)(?:nya|ku)? masuk\b|\b(?:pemasukan|pendapatan|penghasilan|omzet|omset|income|revenue|earn(?:ed)?)\b|\bmoney in\b")


def arah_uang(teks):
    """"keluar", "masuk", atau None kalau yang ditanya selisihnya atau dua-duanya."""
    t = teks.lower()
    if re.search(r"\b(?:untung|keuntungan|laba|rugi|selisih|profit)\b", t):
        return None
    keluar, masuk = bool(_KELUAR.search(t)), bool(_MASUK.search(t))
    return None if keluar == masuk else "keluar" if keluar else "masuk"


# Kata yang wajar muncul di pertanyaan penjualan. Sisanya dianggap nama barang yang belum dikenal.
_KATA_BIASA = set("""laku laris terlaris terjual kejual jual jualan penjualan paling yang yg apa apaan apakah aja saja berapa brapa brp siapa mana kapan gimana
    hari ini tadi kemarin kemaren minggu seminggu bulan sebulan lalu selama semua dari awal barang produk total totalnya banyak banyaknya sedikit udah sudah telah aku saya kita
    di warung toko sih ya yaa dong nih itu ada kurang jarang gak ga nggak ngga tidak sepi hasil dan dapat jumlah jumlahnya coba tolong lihat cek tunjukkan
    what which how many much did do does have has i we you sell sells sold selling seller sellers sales the most best least worst slowest today yesterday this week month last my
    so far all time ever of item items product products are is was were in on total show me""".split())


def kenali(teks, produk):
    """Pertanyaan tentang catatan menjadi {"soal", "rentang", "barang", "orang", "nama", "arah"}. None kalau itu catatan biasa."""
    t = " ".join(re.sub(r"[^\w\s?-]", " ", teks.lower()).split())
    if _BUKAN_TANYA.search(t) or re.search(r"\d", re.sub(r"\b7 hari\b", "", t)):
        return None  # kalimat yang menyebut angka hampir pasti catatan
    bertanya = bool(_KATA_TANYA.search(t))
    soal = next((s for pola, s, wajib in _POLA if pola.search(t) and (bertanya or not wajib)), None)
    if not soal:
        return None
    if soal == "utang" and re.search(r"\b(?:bayar|lunas|lunasi|lunasin|paid)\b", re.sub(r"\b(?:belum|blm) bayar\b|\bnot paid\b", "", t)) and not bertanya:
        return None
    rentang = next((r for pola, r in reversed(_WAKTU) if pola.search(t)), None)
    # "minggu kemarin" juga mengandung kata "kemarin", jadi yang lebih khusus didahulukan
    rentang = next((r for r in ("minggu_lalu", "bulan_lalu") if any(p.search(t) and x == r for p, x in _WAKTU)), rentang)
    polos = t.replace("?", " ").split()
    barang = next((p["id"] for p in produk for a in sorted([p["name"].lower(), *(p.get("aliases") or [])], key=len, reverse=True)
                   if re.search(rf"\b{re.escape(a)}\b", " ".join(polos))), None)
    if soal == "harga" and not barang:
        return None
    orang = next((f"{k} {polos[i + 1]}" for i, k in enumerate(polos[:-1]) if k in SAPAAN and not _KATA_TANYA.search(polos[i + 1])), None)
    asing = [k for k in polos if k not in _KATA_BIASA] if soal == "laku" and not barang else []
    return {"soal": soal, "rentang": rentang, "barang": barang, "orang": orang, "nama": " ".join(asing) if 0 < len(asing) <= 3 else None,
            "arah": arah_uang(t) if soal == "uang" else None}


def _tanggal(rentang, hari_ini):
    """(mulai, selesai, sebutannya)."""
    senin, awal = hari_ini - timedelta(days=hari_ini.weekday()), hari_ini.replace(day=1)
    satu = timedelta(days=1)
    return {
        "hari_ini": (hari_ini, hari_ini, T("Hari ini", "Today")),
        "kemarin": (hari_ini - satu, hari_ini - satu, T("Kemarin", "Yesterday")),
        "minggu_ini": (senin, hari_ini, T("Minggu ini", "This week")),
        "minggu_lalu": (senin - 7 * satu, senin - satu, T("Minggu lalu", "Last week")),
        "bulan_ini": (awal, hari_ini, T("Bulan ini", "This month")),
        "bulan_lalu": ((awal - satu).replace(day=1), awal - satu, T("Bulan lalu", "Last month")),
        "semua": (date(2000, 1, 1), hari_ini, T("Selama ini", "So far")),
    }[rentang]


def _satuan(produk):
    return produk.get("unit_label") or produk["base_unit"]


def _jumlah(r):
    return f"{number_text(r['jumlah'])} {r['satuan']}" if r["jumlah"] else ""


def _tulis(teks):
    """Versi Inggris menulis Rp50,000, sama seperti halaman lainnya."""
    return T(teks, re.sub(r"Rp\d{1,3}(?:\.\d{3})+", lambda m: m[0].replace(".", ","), teks))


def _isi(teks, rincian=(), bukti=(), halaman=None):
    bukti = sorted(bukti, key=lambda c: (c["hari"], c["tanggal"]), reverse=True)
    return {"teks": _tulis(teks), "rincian": [[_tulis(x) for x in r] for r in rincian], "jumlahBukti": len(bukti), "halaman": halaman,
            "bukti": [{k: c[k] for k in ("id", "hari", "ringkas")} for c in bukti[:MAKS_BUKTI]]}


def _utang(isi, orang):
    berutang = sorted((o for o in saldo(isi) if o["sisa"] > 0), key=lambda o: -o["sisa"])
    if orang:
        berutang = cari_orang(berutang, orang)
        if not berutang:
            nama = " ".join(k.capitalize() for k in orang.split())
            return _isi(T(f"{nama} tidak punya utang di catatanmu.", f"{nama} has no debt in your records."), halaman="utang")
    if not berutang:
        return _isi(T("Tidak ada utang yang tercatat.", "No debts are recorded."), halaman="utang")
    bukti = [c for c in isi["catatanTersimpan"] if any(b.get("pihak") and cari_orang(berutang, b["pihak"]) for b in c.get("baris") or [])]
    if len(berutang) == 1:
        teks = T(f"{berutang[0]['nama']} masih ngutang {rupiah(berutang[0]['sisa'])}.", f"{berutang[0]['nama']} still owes {rupiah(berutang[0]['sisa'])}.")
        return _isi(teks, bukti=bukti, halaman="utang")
    total = sum(o["sisa"] for o in berutang)
    return _isi(T(f"{len(berutang)} orang masih ngutang, totalnya {rupiah(total)}.", f"{len(berutang)} people still owe you {rupiah(total)} in total."),
                [(o["nama"], rupiah(o["sisa"])) for o in berutang], bukti, "utang")


def _habis(produk):
    punya = [p for p in produk if p["current_stock"] is not None]
    if not punya:
        return _isi(T("Belum ada stok yang dicatat.", "No stock is recorded yet."))
    dekat = [(sisa_hari(p["current_stock"], p["avg_daily_sales"] or 0) if p["current_stock"] > 0 else 0, p) for p in punya]
    dekat = sorted(((h, p) for h, p in dekat if h is not None and h <= HARI_HAMPIR_HABIS), key=lambda x: x[0])
    if not dekat:
        return _isi(T("Belum ada barang yang mau habis dalam 3 hari.", "Nothing will run out within 3 days."), halaman="saran")
    teks = T(f"{len(dekat)} barang perlu dibeli dalam 3 hari. Yang paling cepat habis {dekat[0][1]['name']}.",
             f"{len(dekat)} item(s) to restock within 3 days. {dekat[0][1]['name']} runs out first.")
    return _isi(teks, [(p["name"], T("Habis", "Out") if h <= 0 else T(f"sisa {number_text(p['current_stock'])} {_satuan(p)}, ±{max(1, int(h))} hari",
                                                                             f"{number_text(p['current_stock'])} {_satuan(p)} left, ±{max(1, int(h))} day(s)")) for h, p in dekat], halaman="saran")


def _harga(isi, barang):
    beli = [(c, b) for c in isi["catatanTersimpan"] for b in c.get("baris") or [] if b["jenis"] == "purchase" and b["barang"] == barang["id"] and b.get("hargaSatuan")]
    satuan = _satuan(barang)
    if not beli:
        harga = [f"{label} {rupiah(barang[k])}" for label, k in ((T("dijual", "sells for"), "sell_price"), (T("beli", "costs"), "last_buy_price")) if barang.get(k)]
        return _isi(f"{barang['name']}: {', '.join(harga)} per {satuan}." if harga else T(f"Harga {barang['name'].lower()} belum tercatat.", f"No price recorded for {barang['name'].lower()}."))
    beli.sort(key=lambda x: (x[0]["hari"], x[0]["tanggal"]), reverse=True)
    terakhir = beli[0]
    teks = T(f"{barang['name']} terakhir dibeli {rupiah(terakhir[1]['hargaSatuan'])} per {satuan}.", f"{barang['name']} was last bought at {rupiah(terakhir[1]['hargaSatuan'])} per {satuan}.")
    return _isi(teks, [(c["hari"], rupiah(b["hargaSatuan"])) for c, b in beli[:MAKS_BUKTI]] if len(beli) > 1 else [], {c["id"]: c for c, _ in beli}.values())


def _laku(soal, barang, nama, catatan, kapan, produk):
    """`nama` dipakai untuk barang yang tidak ada di daftar stok, misalnya rokok yang cuma pernah ditulis di catatan."""
    laku, bukti = {}, {}
    for c in catatan:
        for b in c["baris"]:
            umum = not b["jumlah"]  # "uang masuk 150rb" tidak menyebut barangnya
            if b["jenis"] != "sale" or umum or (barang and b["barang"] != barang["id"]) or (nama and nama not in b["nama"].lower()):
                continue
            r = laku.setdefault(b["barang"] or b["nama"].lower(), {"nama": b["nama"], "jumlah": 0, "satuan": b["satuan"], "total": 0})
            r["jumlah"], r["total"] = round(r["jumlah"] + b["jumlah"], 3), r["total"] + (b["total"] or 0)
            bukti[c["id"]] = c
    kecil = kapan.lower()
    if barang or nama:
        r = next(iter(laku.values()), None)
        if not r:
            dicari = nama or barang["name"].lower()
            return _isi(T(f"{kapan} belum ada {dicari} yang tercatat laku.", f"No {dicari} sales recorded {kecil}."))
        return _isi(T(f"{kapan} {r['nama'].lower()} laku {_jumlah(r)}, {rupiah(r['total'])}.", f"{kapan} you sold {_jumlah(r)} of {r['nama'].lower()}, {rupiah(r['total'])}."), bukti=bukti.values(), halaman="laporan")
    if not laku:
        return _isi(T(f"{kapan} belum ada penjualan yang tercatat.", f"No sales recorded {kecil}."))
    if soal == "kurang_laku":  # barang di stok yang belum laku sama sekali ikut dihitung
        for p in produk:
            if p["current_stock"] is not None and p["sell_price"]:
                laku.setdefault(p["id"], {"nama": p["name"], "jumlah": 0, "satuan": _satuan(p), "total": 0})
        urut = sorted(laku.values(), key=lambda r: r["total"])
        teks = T(f"{kapan} yang paling sedikit terjual {urut[0]['nama']}", f"{kapan} the slowest seller is {urut[0]['nama']}")
    else:
        urut = sorted(laku.values(), key=lambda r: -r["total"])
        teks = T(f"{kapan} yang paling laku {urut[0]['nama']}", f"{kapan} the best seller is {urut[0]['nama']}")
    teks += f", {_jumlah(urut[0])}." if urut[0]["jumlah"] else T(", belum terjual.", ", none sold.")
    return _isi(teks, [(r["nama"], f"{_jumlah(r)}, {rupiah(r['total'])}" if r["jumlah"] else T("belum terjual", "none sold")) for r in urut[:5]], bukti.values(), "laporan")


def jawab(isi, produk, hari_ini, soal, rentang=None, barang=None, orang=None, nama=None, arah=None):
    """Hitung jawabannya. Semua angka berasal dari catatan yang sudah disetujui. `arah` hanya untuk soal uang."""
    barang = next((p for p in produk if p["id"] == barang), None)
    if soal == "utang":
        return _utang(isi, orang)
    if soal == "habis":
        return _habis(produk)
    if soal == "harga" and barang:
        return _harga(isi, barang)
    mulai, selesai, kapan = _tanggal(rentang or "bulan_ini", hari_ini)
    catatan = [c for c in isi["catatanTersimpan"] if c.get("baris") and mulai.isoformat() <= c["hari"] <= selesai.isoformat()]
    if soal in ("laku", "kurang_laku", "harga"):
        return _laku(soal, barang, nama if not barang else None, catatan, kapan, produk)
    if not catatan:
        return _isi(T(f"{kapan} belum ada catatan.", f"No records {kapan.lower()}."))
    masuk, keluar = sum(c["masuk"] for c in catatan), sum(c["keluar"] for c in catatan)
    rinci = [(T("Uang masuk", "Money in"), rupiah(masuk)), (T("Uang keluar", "Money out"), rupiah(keluar))]
    if arah:  # yang ditanya disebut lebih dulu, satunya tetap ada di rincian
        nilai = keluar if arah == "keluar" else masuk
        teks = T(f"{kapan} total uang {arah} {rupiah(nilai)}.", f"Total money {'out' if arah == 'keluar' else 'in'} {kapan.lower()}: {rupiah(nilai)}.")
        return _isi(teks, rinci, [c for c in catatan if c[arah]], "laporan")
    selisih = masuk - keluar
    teks = (T(f"{kapan} uang masuk lebih besar {rupiah(selisih)}.", f"{kapan} money in is ahead by {rupiah(selisih)}.") if selisih > 0 else
            T(f"{kapan} uang keluar lebih besar {rupiah(-selisih)}.", f"{kapan} money out is ahead by {rupiah(-selisih)}.") if selisih < 0 else
            T(f"{kapan} uang masuk dan keluar sama besar.", f"{kapan} money in and out are equal."))
    return _isi(teks + T(" Ini bukan laba bersih.", " This is not net profit."), rinci,
                [c for c in catatan if c["masuk"] or c["keluar"]], "laporan")
