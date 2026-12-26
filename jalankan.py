"""Menyalakan Cek Ombak. Di Mac cukup klik dua kali jalankan.command."""

import os
import socket
import sys
import threading
import webbrowser

import uvicorn


def alamat_wifi():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


if __name__ == "__main__":
    port = int(os.getenv("PORT") or 8000)
    untuk_hp = "--hp" in sys.argv
    print(f"\n  Buka di laptop : http://127.0.0.1:{port}")
    print(f"  Buka di HP     : http://{alamat_wifi()}:{port}  (Wi-Fi harus sama)" if untuk_hp else "  Mau buka di HP? Jalankan lagi dengan: python jalankan.py --hp")
    print("  Untuk berhenti : tekan Ctrl + C\n")
    if "--diam" not in sys.argv:
        threading.Timer(1.5, webbrowser.open, [f"http://127.0.0.1:{port}"]).start()
    uvicorn.run("backend.main:app", host="0.0.0.0" if untuk_hp else "127.0.0.1", port=port, log_level="warning")
