#!/bin/bash
# Klik dua kali untuk menyalakan Cek Ombak di Mac.
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null; then echo "Python belum terpasang. Unduh dulu di https://www.python.org/downloads/"; read -r; exit 1; fi
if ! python3 -c "import sys; sys.exit(sys.version_info < (3, 9))"; then echo "Python di Mac ini terlalu lama. Unduh yang baru di https://www.python.org/downloads/"; read -r; exit 1; fi
[ -d .venv ] || python3 -m venv .venv
.venv/bin/python -m pip install -q -r requirements.txt || { echo "Gagal memasang. Cek internetnya, lalu coba lagi."; read -r; exit 1; }
.venv/bin/python jalankan.py "$@"
