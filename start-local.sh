#!/bin/sh
# Chạy website trên máy (macOS / Linux). Cần Python 3.
cd "$(dirname "$0")"
echo "Đang mở website tại http://localhost:8000  (Ctrl+C để dừng)"
( sleep 1; open http://localhost:8000 2>/dev/null || xdg-open http://localhost:8000 2>/dev/null ) &
python3 -m http.server 8000
