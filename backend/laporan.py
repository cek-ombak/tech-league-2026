"""Laporan bulan ini, dijumlahkan langsung dari catatan yang sudah disetujui."""

from datetime import date, timedelta

from backend.utang import saldo


def rentang(hari):
    """Tanggal yang berurutan digabung: [[mulai, selesai], ...]."""
    hasil = []
    for h in sorted(hari):
        if hasil and h - date.fromisoformat(hasil[-1][1]) == timedelta(days=1):
            hasil[-1][1] = h.isoformat()
        else:
            hasil.append([h.isoformat(), h.isoformat()])
    return hasil


def susun(isi, hari_ini, bulan_selesai=False):
    """bulan_selesai: `hari_ini` adalah hari terakhir bulan yang sudah lewat, jadi hari itu ikut dicek kosong atau tidak."""
    awal_bulan = hari_ini.replace(day=1)
    semua = [c for c in (isi or {}).get("catatanTersimpan", []) if c.get("baris")]
    catatan = [c for c in semua if awal_bulan.isoformat() <= c["hari"] <= hari_ini.isoformat()]
    tercatat = {date.fromisoformat(c["hari"]) for c in catatan}
    # Hari kosong dihitung sejak catatan pertama, supaya hari sebelum memakai aplikasi tidak dianggap lupa.
    pertama = min((date.fromisoformat(c["hari"]) for c in semua), default=hari_ini)
    mulai = max(awal_bulan, pertama)
    rentang_hari = [mulai + timedelta(days=n) for n in range((hari_ini - mulai).days + bulan_selesai)]
    tanda = (isi or {}).get("hariKosong") or {}
    masuk, keluar = sum(c["masuk"] for c in catatan), sum(c["keluar"] for c in catatan)

    laku = {}
    for c in catatan:
        for b in c["baris"]:
            if b["jenis"] == "sale" and b["total"]:
                r = laku.setdefault(b["nama"], {"nama": b["nama"], "jumlah": 0, "satuan": b["satuan"], "total": 0})
                r["jumlah"] = round(r["jumlah"] + (b["jumlah"] or 0), 3)
                r["total"] += b["total"]
    return {
        "masuk": masuk, "keluar": keluar, "selisih": masuk - keluar, "tercatat": len(tercatat),
        "utang": sum(o["sisa"] for o in saldo(isi or {"catatanTersimpan": []}).values() if o["sisa"] > 0),
        "bulanPertama": pertama.isoformat()[:7],
        "tutup": sum(tanda.get(h.isoformat()) == "tutup" for h in rentang_hari if h not in tercatat),
        "kosong": rentang(h for h in rentang_hari if h not in tercatat and h.isoformat() not in tanda),
        "laku": sorted(laku.values(), key=lambda r: -r["total"])[:5],
        "bukti": [{k: c[k] for k in ("id", "hari", "teks", "ringkas", "asal", "masuk", "keluar")} for c in sorted(catatan, key=lambda c: (c["hari"], c["tanggal"]), reverse=True)],
    }
