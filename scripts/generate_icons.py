#!/usr/bin/env python3
"""Genereert de MagisterPro launcher-, adaptive- en splash-iconen zonder PIL.

Het logo is een indigo→fuchsia-verloop met een dikke witte M en een groen
statusstipje. Alle PNG's worden rechtstreeks naar android/app/src/main/res
geschreven; het script heeft alleen de Python-stdlib nodig.
"""
from __future__ import annotations

import os
import struct
import zlib

RES = os.path.join(os.path.dirname(__file__), "..", "android", "app", "src", "main", "res")

START = (79, 70, 229)     # #4f46e5
END = (168, 85, 247)      # #a855f7
EMERALD = (52, 211, 153)  # #34d399

# Punten van de M in een 100x100-vak.
M_POLY = [
    (20, 75), (20, 25), (36, 25), (50, 52), (64, 25), (80, 25),
    (80, 75), (67, 75), (67, 44), (54, 68), (46, 68), (33, 44), (33, 75),
]


def inside_poly(x: float, y: float, poly: list[tuple[float, float]]) -> bool:
    hit = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def lerp(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))  # type: ignore[return-value]


def rounded_box(x: float, y: float, radius: float) -> bool:
    if radius <= 0:
        return True
    cx = min(max(x, radius), 1.0 - radius)
    cy = min(max(y, radius), 1.0 - radius)
    return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2


def sample_legacy(x: float, y: float, round_icon: bool) -> tuple[int, int, int, int]:
    inside = (x - 0.5) ** 2 + (y - 0.5) ** 2 <= 0.5 ** 2 if round_icon else rounded_box(x, y, 0.22)
    if not inside:
        return (0, 0, 0, 0)
    grad = lerp(START, END, (x + y) / 2.0)
    mx = (x - 0.14) / 0.72
    my = (y - 0.14) / 0.72
    if 0 <= mx <= 1 and 0 <= my <= 1 and inside_poly(mx * 100, my * 100, M_POLY):
        return (255, 255, 255, 255)
    dx, dy = x - 0.80, y - 0.20
    if (dx * dx + dy * dy) <= 0.085 ** 2:
        return (255, 255, 255, 255)
    if (dx * dx + dy * dy) <= 0.055 ** 2:
        return (*EMERALD, 255)
    return (*grad, 255)


def sample_foreground(x: float, y: float) -> tuple[int, int, int, int]:
    # Binnen de veilige zone van adaptieve iconen (ca. 66% van het vak).
    mx = (x - 0.20) / 0.60
    my = (y - 0.20) / 0.60
    if 0 <= mx <= 1 and 0 <= my <= 1 and inside_poly(mx * 100, my * 100, M_POLY):
        return (255, 255, 255, 255)
    dx, dy = x - 0.79, y - 0.23
    if (dx * dx + dy * dy) <= 0.075 ** 2:
        return (255, 255, 255, 255)
    if (dx * dx + dy * dy) <= 0.045 ** 2:
        return (*EMERALD, 255)
    return (0, 0, 0, 0)


def sample_splash(x: float, y: float, w: int, h: int) -> tuple[int, int, int, int]:
    grad = lerp((10, 10, 22), (45, 24, 92), (x + y * (h / w)) / 2.0)
    scale = min(w, h) * 0.42
    cx, cy = w / 2, h / 2
    px = (x * w - (cx - scale / 2)) / scale
    py = (y * h - (cy - scale / 2)) / scale
    if 0 <= px <= 1 and 0 <= py <= 1 and inside_poly(px * 100, py * 100, M_POLY):
        return (255, 255, 255, 255)
    return (*grad, 255)


def render(w: int, h: int, sampler, supersample: int = 3) -> list[bytearray]:
    rows: list[bytearray] = []
    n = supersample
    inv = 1.0 / (n * n)
    for py in range(h):
        row = bytearray()
        for px in range(w):
            r = g = b = a = 0.0
            for sy in range(n):
                yy = (py + (sy + 0.5) / n) / h
                for sx in range(n):
                    xx = (px + (sx + 0.5) / n) / w
                    cr, cg, cb, ca = sampler(xx, yy)
                    r += cr * ca / 255.0
                    g += cg * ca / 255.0
                    b += cb * ca / 255.0
                    a += ca
            if a <= 0:
                row.extend((0, 0, 0, 0))
                continue
            row.extend((round(r / a), round(g / a), round(b / a), round(a * inv)))
        rows.append(row)
    return rows


def write_png(path: str, rows: list[bytearray]) -> None:
    w, h = len(rows[0]) // 4, len(rows)
    raw = bytearray()
    for row in rows:
        raw.append(0)
        raw.extend(row)

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as handle:
        handle.write(png)
    print(f"{os.path.relpath(path, os.path.join(RES, '..', '..', '..'))}: {w}x{h}")


def main() -> None:
    densities = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    for name, factor in densities.items():
        size = round(48 * factor)
        folder = os.path.join(RES, f"mipmap-{name}")
        write_png(
            os.path.join(folder, "ic_launcher.png"),
            render(size, size, lambda x, y: sample_legacy(x, y, False), 4),
        )
        write_png(
            os.path.join(folder, "ic_launcher_round.png"),
            render(size, size, lambda x, y: sample_legacy(x, y, True), 4),
        )
        fg = round(108 * factor)
        write_png(
            os.path.join(folder, "ic_launcher_foreground.png"),
            render(fg, fg, sample_foreground, 4),
        )

    splash_sizes = {
        "drawable": (480, 320),
        "drawable-land-mdpi": (480, 320),
        "drawable-land-hdpi": (800, 480),
        "drawable-land-xhdpi": (1280, 720),
        "drawable-land-xxhdpi": (1600, 960),
        "drawable-land-xxxhdpi": (1920, 1280),
        "drawable-port-mdpi": (320, 480),
        "drawable-port-hdpi": (480, 800),
        "drawable-port-xhdpi": (720, 1280),
        "drawable-port-xxhdpi": (960, 1600),
        "drawable-port-xxxhdpi": (1280, 1920),
    }
    for folder, (w, h) in splash_sizes.items():
        write_png(
            os.path.join(RES, folder, "splash.png"),
            render(w, h, lambda x, y, w=w, h=h: sample_splash(x, y, w, h), 2),
        )


if __name__ == "__main__":
    main()
