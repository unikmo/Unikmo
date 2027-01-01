#!/usr/bin/env python3
"""Remove gold foil from a studio card photo and restore navy paper texture.

The photo is upscaled to the export size, foil regions are covered with
padded rectangles, and those regions are rebuilt from the surrounding navy
paper so the original lettering does not ghost through.

Usage:
  python3 scripts/inpaint-card-photo.py <input.png> <output.png>
"""
from __future__ import annotations

import sys

import cv2
import numpy as np

WIDTH = 2960
HEIGHT = 2100


def navy_mask(img: np.ndarray) -> np.ndarray:
    b, g, r = cv2.split(img)
    rf = r.astype(np.int16)
    gf = g.astype(np.int16)
    bf = b.astype(np.int16)
    luma = 0.2126 * rf + 0.7152 * gf + 0.0722 * bf
    return (luma < 72) & (bf + 4 >= rf) & (bf + 8 >= gf) & (r < 110) & (g < 114)


def card_interior(img: np.ndarray) -> tuple[int, int, int, int]:
    navy = navy_mask(img).astype(np.uint8)
    navy = cv2.morphologyEx(navy, cv2.MORPH_CLOSE, np.ones((11, 11), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(navy, 8)
    if count < 2:
        raise RuntimeError("Could not find the navy card in the photo")
    idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    ys, xs = np.where(labels == idx)
    inset = 30
    return (
        int(xs.min() + inset),
        int(ys.min() + inset),
        int(xs.max() - inset),
        int(ys.max() - inset),
    )


def content_mask(img: np.ndarray) -> np.ndarray:
    left, top, right, bottom = card_interior(img)
    navy = navy_mask(img)
    b, g, r = cv2.split(img)
    ri = r.astype(np.int16)
    gi = g.astype(np.int16)
    bi = b.astype(np.int16)
    luma = 0.2126 * ri + 0.7152 * gi + 0.0722 * bi
    gold = (ri > 80) & (gi > 55) & (ri > bi + 12) & (luma > 48)
    seed = np.zeros(img.shape[:2], np.uint8)
    interior = np.zeros_like(seed)
    interior[top : bottom + 1, left : right + 1] = 1
    seed[(interior == 1) & ((((navy == 0) & (luma > 46)) | gold))] = 255

    count, labels, stats, _ = cv2.connectedComponentsWithStats(seed, 8)
    kept = np.zeros_like(seed)
    for i in range(1, count):
        if stats[i, cv2.CC_STAT_AREA] >= 18:
            kept[labels == i] = 255

    count, labels, stats, _ = cv2.connectedComponentsWithStats(kept, 8)
    mask = np.zeros_like(seed)
    pad = 40
    for i in range(1, count):
        x, y, w, h, _area = stats[i]
        x0 = max(left, x - pad)
        y0 = max(top, y - pad)
        x1 = min(right, x + w + pad)
        y1 = min(bottom, y + h + pad)
        mask[y0 : y1 + 1, x0 : x1 + 1] = 255
    return mask


def restore_grain(filled: np.ndarray, mask: np.ndarray) -> np.ndarray:
    rng = np.random.default_rng(5)
    noise = rng.normal(0.0, 1.55, filled.shape).astype(np.float32)
    noise = cv2.GaussianBlur(noise, (0, 0), 0.6)
    out = filled.astype(np.float32)
    selected = mask > 0
    out[selected] = np.clip(out[selected] + noise[selected], 0, 255)
    return out.astype(np.uint8)


def inpaint(src: str, dst: str) -> None:
    original = cv2.imread(src, cv2.IMREAD_COLOR)
    if original is None:
        raise RuntimeError(f"Could not read {src}")
    img = cv2.resize(original, (WIDTH, HEIGHT), interpolation=cv2.INTER_LANCZOS4)
    mask = content_mask(img)
    filled = cv2.inpaint(img, mask, 8, cv2.INPAINT_NS)
    restored = restore_grain(filled, mask)
    # Keep the rebuilt paper everywhere the foil was. Only a narrow edge
    # is blended so the rectangle does not print as a hard seam.
    dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    feather = np.clip(dist / 10.0, 0, 1)[..., None]
    blended = filled.astype(np.float32) * (1.0 - feather) + restored.astype(np.float32) * feather
    blended = np.where(mask[..., None] > 0, blended, img)
    out = np.clip(blended, 0, 255).astype(np.uint8)
    if not cv2.imwrite(dst, out):
        raise RuntimeError(f"Could not write {dst}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python3 scripts/inpaint-card-photo.py <input.png> <output.png>")
    inpaint(sys.argv[1], sys.argv[2])
