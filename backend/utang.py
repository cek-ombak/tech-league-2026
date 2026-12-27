"""Utang pelanggan (F22). Sisa utang selalu dijumlahkan ulang dari catatan yang sudah disetujui, tidak pernah disimpan sendiri."""

SAPAAN = set("bu ibu pak bapak mas mbak mba mbok kak kakak bang abang om tante dek adek bude pakde teh aa uni uda koh ci cik mr mrs ms".split())


def kunci_orang(nama):
    """"Bu Ani" dan "ani" dianggap orang yang sama."""
    kata = str(nama or "").lower().split()
    inti = [k for k in kata if k not in SAPAAN]
    return " ".join(inti or kata)


def saldo(isi, tanpa_catatan=None):
    """{kunci: {"nama", "sisa"}} dari semua catatan. `tanpa_catatan` dipakai saat satu catatan sedang diperbaiki."""
    hasil = {}
    for c in reversed(isi["catatanTersimpan"]):
        if c.get("id") == tanpa_catatan:
            continue
        for b in c.get("baris") or []:
            if not b.get("pihak"):
                continue
            orang = hasil.setdefault(kunci_orang(b["pihak"]), {"nama": b["pihak"], "sisa": 0})
            orang["sisa"] += -b["total"] if b["jenis"] == "repay" else b["total"]
    return hasil
