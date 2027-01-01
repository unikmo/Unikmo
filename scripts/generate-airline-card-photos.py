#!/usr/bin/env python3
"""Build photographic airline A6 cards from the hotel studio photos.

Old gold foil is removed on the native photo, the cleaned paper is upscaled
with Lanczos and light sharpening, then Cormorant Garamond and Jost are
drawn with Pillow from the bundled font files.

Run: python3 scripts/generate-airline-card-photos.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np
import qrcode
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
WIDTH = 1920
HEIGHT = 1362
AIRLINE_TOKEN = "y2YdSZgMGBq1xmfL"
AIRLINE_URL = f"https://unikmo.com/r/{AIRLINE_TOKEN}"
SERIF = ROOT / "scripts/fonts/CormorantGaramond.ttf"
SANS = ROOT / "scripts/fonts/Jost.ttf"


def load_font(path: Path, size: int, weight: int) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(path), size)
    try:
        font.set_variation_by_axes([weight])
    except OSError:
        pass
    return font


def card_mask(img: np.ndarray) -> np.ndarray:
    b, g, r = cv2.split(img)
    rf, gf, bf = r.astype(np.int16), g.astype(np.int16), b.astype(np.int16)
    luma = 0.2126 * rf + 0.7152 * gf + 0.0722 * bf
    navy = ((luma < 72) & (bf + 8 >= rf) & (r < 112)).astype(np.uint8)
    navy = cv2.morphologyEx(navy, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(navy, 8)
    if count < 2:
        raise RuntimeError("Could not find the navy card")
    idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    card = (labels == idx).astype(np.uint8)
    # Gold foil and the cream QR punch holes in the navy mask. Fill them so
    # the printed area stays inside the card and can be removed.
    contours, _ = cv2.findContours(card, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = np.zeros_like(card)
    cv2.drawContours(filled, contours, -1, 1, thickness=cv2.FILLED)
    return cv2.erode(filled, np.ones((5, 5), np.uint8))


def foil_mask(img: np.ndarray, card: np.ndarray) -> np.ndarray:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    # Stay off the photographed rim. A local opening follows the paper
    # lighting, so the brighter left edge is not mistaken for foil.
    interior = cv2.erode(card, np.ones((13, 13), np.uint8))
    paper = cv2.morphologyEx(gray, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    delta = gray.astype(np.int16) - paper.astype(np.int16)
    seed = ((interior == 1) & (delta > 8) & (gray > 54)).astype(np.uint8) * 255
    seed = cv2.morphologyEx(seed, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(seed, 8)
    keep = np.zeros_like(seed)
    for index in range(1, count):
        if stats[index, cv2.CC_STAT_AREA] >= 4:
            keep[labels == index] = 255
    # Dilate past the dark foil bevel so the repair covers the whole stamp.
    mask = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
    mask[interior == 0] = 0
    return mask


def paper_grain(original: np.ndarray, clean: np.ndarray) -> np.ndarray:
    """Quilt overlapping patches of real paper grain from clean card areas."""
    blur = cv2.GaussianBlur(original, (0, 0), 0.8)
    grain = original.astype(np.float32) - blur.astype(np.float32)
    height, width = original.shape[:2]
    patch = 27
    step = 13
    origins: list[tuple[int, int]] = []
    for y in range(0, height - patch + 1, 3):
        for x in range(0, width - patch + 1, 3):
            if clean[y : y + patch, x : x + patch].all():
                origins.append((y, x))
    if len(origins) < 8:
        raise RuntimeError("Not enough clean navy paper to resample grain")
    rng = np.random.default_rng(11)
    canvas = np.zeros_like(grain)
    weight = np.zeros((height, width), np.float32)
    window_1d = np.hanning(patch).astype(np.float32)
    window = np.outer(window_1d, window_1d)
    window = np.maximum(window, 0.05)
    for y in range(0, height, step):
        for x in range(0, width, step):
            hh, ww = min(patch, height - y), min(patch, width - x)
            sy, sx = origins[int(rng.integers(0, len(origins)))]
            sy = min(sy, height - hh)
            sx = min(sx, width - ww)
            win = window[:hh, :ww]
            canvas[y : y + hh, x : x + ww] += grain[sy : sy + hh, sx : sx + ww] * win[..., None]
            weight[y : y + hh, x : x + ww] += win
    canvas /= np.maximum(weight, 1e-3)[..., None]
    source = grain[clean]
    target_std = float(source.std()) if source.size else 1.0
    current_std = float(canvas[clean].std()) if np.any(clean) else 1.0
    if current_std > 1e-3:
        canvas *= target_std / current_std
    return canvas


def clean_photo(path: Path) -> np.ndarray:
    img = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if img is None:
        raise RuntimeError(f"Could not read {path}")
    card = card_mask(img)
    mask = foil_mask(img, card)
    # Rebuild the whole card face from clean paper so the old stamp cannot
    # leave a smoother rectangle. Keep the photographed bevel, shadow, and
    # the soft lighting gradient, then lay matched paper grain back on.
    interior = cv2.erode(card, np.ones((11, 11), np.uint8))
    source = ((interior == 1) & (cv2.dilate(mask, np.ones((9, 9), np.uint8)) == 0)).astype(np.float32)
    weight = cv2.GaussianBlur(source, (0, 0), 18)
    acc = cv2.GaussianBlur(img.astype(np.float32) * source[..., None], (0, 0), 18)
    lighting = acc / np.maximum(weight, 1e-3)[..., None]
    filled = np.clip(lighting + paper_grain(img, source > 0), 0, 255)
    dist = cv2.distanceTransform(interior, cv2.DIST_L2, 3)
    feather = np.clip(dist / 3.5, 0, 1)[..., None]
    blended = img.astype(np.float32) * (1.0 - feather) + filled * feather
    blended = np.where(interior[..., None] > 0, blended, img)
    cleaned = np.clip(blended, 0, 255).astype(np.uint8)
    leftover = foil_mask(cleaned, card)
    if int(leftover.sum()) > 40:
        raise RuntimeError(f"Foil residue remains after cleaning {path.name}")
    return cleaned


def upscale(img: np.ndarray) -> np.ndarray:
    up = cv2.resize(img, (WIDTH, HEIGHT), interpolation=cv2.INTER_LANCZOS4)
    blur = cv2.GaussianBlur(up, (0, 0), 0.85)
    return cv2.addWeighted(up, 1.18, blur, -0.18, 0)


def card_bounds(img: np.ndarray) -> tuple[int, int, int, int]:
    card = card_mask(img)
    ys, xs = np.where(card == 1)
    inset = 18
    return int(xs.min() + inset), int(ys.min() + inset), int(xs.max() - inset), int(ys.max() - inset)


def gold_gradient(width: int, height: int) -> Image.Image:
    xs = np.linspace(0, 1, width, dtype=np.float32)
    ys = np.linspace(0, 1, height, dtype=np.float32)
    grid_x, grid_y = np.meshgrid(xs, ys)
    t = np.clip(0.62 * grid_x + 0.38 * grid_y, 0, 1)
    # Antique gold, a pale highlight band, then a deeper return.
    stops = np.array(
        [
            [108, 74, 28],
            [188, 142, 64],
            [252, 236, 190],
            [168, 122, 52],
            [124, 86, 34],
        ],
        dtype=np.float32,
    )
    positions = np.array([0.0, 0.28, 0.48, 0.74, 1.0], dtype=np.float32)
    channels = [np.interp(t, positions, stops[:, i]) for i in range(3)]
    rgb = np.stack(channels, axis=-1).astype(np.uint8)
    return Image.fromarray(rgb, "RGB")


def text_mask(text: str, font: ImageFont.FreeTypeFont, tracking: float) -> Image.Image:
    dummy = ImageDraw.Draw(Image.new("L", (1, 1)))
    widths = []
    for char in text:
        box = dummy.textbbox((0, 0), char, font=font)
        widths.append(box[2] - box[0])
    width = int(sum(widths) + tracking * max(len(text) - 1, 0) + 8)
    ascent, descent = font.getmetrics()
    height = ascent + descent + 8
    mask = Image.new("L", (max(width, 1), height), 0)
    draw = ImageDraw.Draw(mask)
    x = 4
    for char, char_w in zip(text, widths):
        draw.text((x, 4), char, font=font, fill=255)
        x += char_w + tracking
    return mask


def paste_foil(base: Image.Image, mask: Image.Image, xy: tuple[int, int]) -> None:
    x, y = xy
    gradient = gold_gradient(base.width, base.height).crop((x, y, x + mask.width, y + mask.height))
    shadow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    shadow_mask = ImageChops.offset(mask, 2, 2).filter(ImageFilter.GaussianBlur(1.2))
    shadow_layer = Image.new("RGBA", mask.size, (4, 6, 10, 0))
    shadow_layer.putalpha(shadow_mask.point(lambda v: int(v * 0.46)))
    shadow.paste(shadow_layer, (x, y), shadow_layer)
    base.alpha_composite(shadow)

    foil = Image.new("RGBA", mask.size, (0, 0, 0, 0))
    foil.paste(gradient, (0, 0))
    foil.putalpha(mask)
    # A darker lower-right edge and a pale upper-left lip read as stamped foil.
    lower = ImageChops.offset(mask, 1, 1)
    edge = Image.new("RGBA", mask.size, (92, 64, 24, 0))
    edge.putalpha(lower.point(lambda v: int(v * 0.22)))
    foil.alpha_composite(edge)
    highlight = ImageChops.offset(mask, -1, -1)
    shine = Image.new("RGBA", mask.size, (255, 246, 220, 0))
    shine.putalpha(highlight.point(lambda v: int(v * 0.34)))
    foil.alpha_composite(shine)
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    layer.paste(foil, (x, y), foil)
    base.alpha_composite(layer)


def draw_centered(base: Image.Image, text: str, font: ImageFont.FreeTypeFont, cx: int, cy: int, tracking: float) -> None:
    mask = text_mask(text, font, tracking)
    paste_foil(base, mask, (int(cx - mask.width / 2), int(cy - mask.height / 2)))


def draw_left(base: Image.Image, text: str, font: ImageFont.FreeTypeFont, x: int, cy: int, tracking: float) -> None:
    mask = text_mask(text, font, tracking)
    paste_foil(base, mask, (x, int(cy - mask.height / 2)))


def draw_right(base: Image.Image, text: str, font: ImageFont.FreeTypeFont, right: int, cy: int, tracking: float) -> None:
    mask = text_mask(text, font, tracking)
    paste_foil(base, mask, (int(right - mask.width), int(cy - mask.height / 2)))


def emblem_mask(size: int = 420) -> Image.Image:
    scale = 6
    canvas = Image.new("L", (size * scale, size * scale), 0)
    draw = ImageDraw.Draw(canvas)
    stroke = 7

    def p(x: float, y: float) -> tuple[float, float]:
        return (size * scale * x, size * scale * y)

    # Fine side-view airplane, nose to the left, with swept wings and a tail.
    fuselage = [
        p(0.08, 0.30),
        p(0.16, 0.275),
        p(0.62, 0.268),
        p(0.78, 0.29),
        p(0.88, 0.325),
        p(0.78, 0.355),
        p(0.60, 0.368),
        p(0.16, 0.36),
        p(0.08, 0.335),
    ]
    draw.line(fuselage + [fuselage[0]], fill=255, width=stroke, joint="curve")
    draw.line([p(0.34, 0.275), p(0.46, 0.08), p(0.54, 0.09), p(0.46, 0.272)], fill=255, width=stroke, joint="curve")
    draw.line([p(0.36, 0.36), p(0.46, 0.54), p(0.54, 0.53), p(0.46, 0.365)], fill=255, width=stroke, joint="curve")
    draw.line([p(0.72, 0.275), p(0.78, 0.16), p(0.84, 0.17), p(0.78, 0.30)], fill=255, width=stroke, joint="curve")
    draw.line([p(0.76, 0.35), p(0.88, 0.42), p(0.93, 0.40)], fill=255, width=stroke, joint="curve")
    draw.arc(
        [p(0.145, 0.292)[0], p(0.145, 0.292)[1], p(0.215, 0.348)[0], p(0.215, 0.348)[1]],
        200,
        340,
        fill=255,
        width=max(5, stroke - 1),
    )

    # Luggage tag: clipped shoulders, a punched hole, and a string loop.
    tag = [
        p(0.425, 0.685),
        p(0.575, 0.685),
        p(0.625, 0.745),
        p(0.625, 0.955),
        p(0.375, 0.955),
        p(0.375, 0.745),
    ]
    draw.line(tag + [tag[0]], fill=255, width=stroke, joint="curve")
    hx, hy = p(0.50, 0.745)
    radius = 10 * scale
    draw.ellipse((hx - radius, hy - radius, hx + radius, hy + radius), outline=255, width=max(5, stroke - 1))
    draw.arc(
        [p(0.448, 0.555)[0], p(0.448, 0.555)[1], p(0.552, 0.735)[0], p(0.552, 0.735)[1]],
        200,
        340,
        fill=255,
        width=max(5, stroke - 2),
    )
    draw.line([p(0.50, 0.555), p(0.50, 0.685)], fill=255, width=max(5, stroke - 2))
    return canvas.resize((size, size), Image.Resampling.LANCZOS)


def qr_image(url: str, size: int) -> Image.Image:
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0, box_size=1)
    qr.add_data(url)
    qr.make(fit=True)
    matrix = qr.get_matrix()
    modules = len(matrix)
    quiet = 4
    dim = modules + quiet * 2
    cell = max(1, size // dim)
    rendered = cell * dim
    image = Image.new("RGBA", (rendered, rendered), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    # Opaque navy quiet zone and modules stay crisp for phone cameras and decoders.
    navy = (18, 28, 40, 255)
    gold = (244, 228, 180, 255)
    draw.rectangle((0, 0, rendered - 1, rendered - 1), fill=navy)
    for y, row in enumerate(matrix):
        for x, filled in enumerate(row):
            if not filled:
                continue
            x0 = (x + quiet) * cell
            y0 = (y + quiet) * cell
            draw.rectangle((x0, y0, x0 + cell - 1, y0 + cell - 1), fill=gold)
    if rendered != size:
        image = image.resize((size, size), Image.Resampling.NEAREST)
    return image


def render_front(photo: Image.Image, bounds: tuple[int, int, int, int]) -> Image.Image:
    left, top, right, bottom = bounds
    base = photo.convert("RGBA")
    cx = (left + right) // 2
    card_h = bottom - top
    emblem = emblem_mask(int(card_h * 0.34))
    paste_foil(base, emblem, (cx - emblem.width // 2, int(top + card_h * 0.16)))
    title = load_font(SERIF, 92, 500)
    sub = load_font(SANS, 28, 400)
    draw_centered(base, "YOUR AIRLINE", title, cx, int(top + card_h * 0.66), 11)
    draw_centered(base, "PERSONAL BAGGAGE RECOVERY", sub, cx, int(top + card_h * 0.745), 7)
    return base.convert("RGB")


def render_back(photo: Image.Image, bounds: tuple[int, int, int, int]) -> Image.Image:
    left, top, right, bottom = bounds
    base = photo.convert("RGBA")
    mid = (left + right) // 2
    card_h = bottom - top
    rule = Image.new("L", (3, int(card_h * 0.72)), 255)
    paste_foil(base, rule, (mid - 1, int(top + card_h * 0.14)))

    qr_size = int(card_h * 0.40)
    qr = qr_image(AIRLINE_URL, qr_size)
    qr_x = left + ((mid - left) - qr_size) // 2
    qr_y = top + (card_h - qr_size) // 2 - int(card_h * 0.02)
    base.alpha_composite(qr, (qr_x, qr_y))

    serif = load_font(SERIF, 64, 500)
    code = load_font(SERIF, 36, 500)
    sans = load_font(SANS, 22, 450)
    right_cx = (mid + right) // 2
    draw_centered(base, "Scan for your", serif, right_cx, int(top + card_h * 0.40), 0.4)
    draw_centered(base, "personal message", serif, right_cx, int(top + card_h * 0.49), 0.4)
    draw_centered(base, "Your code: A4-09", code, right_cx, int(top + card_h * 0.58), 0.6)
    draw_left(base, "YOURAIRLINE.COM", sans, left + 54, bottom - 58, 2.4)
    draw_right(base, "POWERED BY UNIKMO", sans, right - 54, bottom - 58, 2.2)
    return base.convert("RGB")


def save_webp(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "WEBP", quality=98, method=6)


def main() -> None:
    front_clean = upscale(clean_photo(ROOT / "scripts/card-photo-bases/hotel-card-front.png"))
    back_clean = upscale(clean_photo(ROOT / "scripts/card-photo-bases/hotel-card-back.png"))
    front = render_front(Image.fromarray(cv2.cvtColor(front_clean, cv2.COLOR_BGR2RGB)), card_bounds(front_clean))
    back = render_back(Image.fromarray(cv2.cvtColor(back_clean, cv2.COLOR_BGR2RGB)), card_bounds(back_clean))
    front_out = ROOT / "public/airlines/airline-card.webp"
    back_out = ROOT / "public/airlines/airline-card-back.webp"
    save_webp(front, front_out)
    save_webp(back, back_out)
    print("wrote", front_out)
    print("wrote", back_out)
    print("airline qr", AIRLINE_URL)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(error, file=sys.stderr)
        raise
