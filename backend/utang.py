"""Utang pelanggan (F22). Sisa utang selalu dijumlahkan ulang dari catatan yang sudah disetujui, tidak pernah disimpan sendiri."""

PEREMPUAN = set("bu ibu mbak mba mbok tante bude teh uni ci cik mrs ms".split())
LAKI = set("pak bapak mas bang abang om pakde aa uda koh mr".split())
SAPAAN = PEREMPUAN | LAKI | {"kak", "kakak", "dek", "adek"}


def kunci_orang(nama):
    """Nama tanpa sapaan: "Bu Ani" menjadi "ani"."""
    kata = str(nama or "").lower().split()
    inti = [k for k in kata if k not in SAPAAN]
    return " ".join(inti or kata)


def _jenis(nama):
    kata = set(str(nama or "").lower().split())
    return "p" if kata & PEREMPUAN else "l" if kata & LAKI else ""


def orang_sama(a, b):
    """"Bu Ani" dan "ani" orang yang sama, tetapi "Bu Joko" dan "Pak Joko" dua orang."""
    return kunci_orang(a) == kunci_orang(b) and not (_jenis(a) and _jenis(b) and _jenis(a) != _jenis(b))


def cari_orang(daftar, nama):
    """Semua orang di `daftar` ([{"nama", ...}]) yang cocok dengan nama ini. Lebih dari satu berarti harus ditanyakan."""
    return [o for o in daftar if orang_sama(o["nama"], nama)]


def saldo(isi, tanpa_catatan=None):
    """[{"nama", "sisa"}] dari semua catatan. `tanpa_catatan` dipakai saat satu catatan sedang diperbaiki."""
    hasil = []
    for c in reversed(isi["catatanTersimpan"]):
        if c.get("id") == tanpa_catatan:
            continue
        for b in c.get("baris") or []:
            if not b.get("pihak"):
                continue
            orang = next(iter(cari_orang(hasil, b["pihak"])), None)
            if not orang:
                orang = {"nama": b["pihak"], "sisa": 0}
                hasil.append(orang)
            elif _jenis(b["pihak"]) and not _jenis(orang["nama"]):
                orang["nama"] = b["pihak"]  # "ani" ternyata "Bu Ani"
            orang["sisa"] += -b["total"] if b["jenis"] == "repay" else b["total"]
    return hasil
