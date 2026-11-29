#!/usr/bin/env python3
"""Bouwt extension.zip deterministisch uit de map extension/.

De Chrome Web Store verwacht de manifest.json bovenaan in het zipbestand.
"""
from __future__ import annotations

import os
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SOURCE = os.path.join(ROOT, "extension")
OUTPUT = os.path.join(ROOT, "extension.zip")
FILES = [
    "manifest.json",
    "background.js",
    "popup.html",
    "popup.js",
    "content/accounts.js",
    "content/magister-skin.js",
    "content/magisterpro.js",
    "content/shared.js",
    "content/skin.css",
]


def main() -> None:
    with zipfile.ZipFile(OUTPUT, "w", zipfile.ZIP_DEFLATED) as archive:
        for name in FILES:
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(os.path.join(SOURCE, name), "rb") as handle:
                archive.writestr(info, handle.read())
    print(f"{os.path.relpath(OUTPUT, ROOT)} ({os.path.getsize(OUTPUT)} bytes)")


if __name__ == "__main__":
    main()
