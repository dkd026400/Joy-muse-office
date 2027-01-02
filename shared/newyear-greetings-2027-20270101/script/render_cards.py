# -*- coding: utf-8 -*-
"""
2027 정미년 새해 인사 카드 6장 (v5 — 깔끔한 디지털/플랫 캐릭터 일러스트 스타일)
- 배경: script/bg/raw-1..6.png (2027-01-02 v5 — images 명령으로 생성한 또렷한 아웃라인·플랫 셀 셰이딩의 귀여운 디지털 일러스트, 단색 크림 배경, 글자 없음)
- 출력: card-1.png ~ card-6.png, preview.png (1080×1080, 워터마크·로고 없음)
- 폰트: Jua (헤드라인·연도 — 동글동글 귀여운 캐주얼 폰트) + NanumSquareRound Bold (서브 문구)
- 모든 텍스트 가로 중앙정렬(x = W/2)
"""
import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = 2                       # 슈퍼샘플링 배율
W = H = 1080
HERE = os.path.dirname(os.path.abspath(__file__))
BG_DIR = os.path.join(HERE, "bg")
OUT_DIR = os.path.dirname(HERE)
FONT_MAIN = os.path.join(HERE, "fonts", "Jua-Regular.ttf")
FONT_SUB = os.path.join(HERE, "fonts", "NanumSquareRoundB.ttf")

INK = (66, 54, 44)
ACCENT = (184, 84, 68)
MUTED = (132, 110, 90)
IVORY = (255, 251, 242)

# 카드별 설정 ------------------------------------------------------------
# ext   : 위쪽 여백을 늘리려고 아래를 살짝 잘라내는 픽셀(원본 1024 기준), 반사 확장
# shift : 일러스트를 아래로 살짝 내려 문구와의 간격을 확보하는 픽셀(원본 1024 기준)
# veil  : (높이, 최대 알파 0~1, 감쇠 지수) — 상단을 은은하게 밝히는 아이보리 그라데이션 (단색 배경은 None)
CARDS = [
    dict(n=1, lines=["올 한 해도", "웃을 일만 가득하시길"],
         sub="정미년 새해 복 많이 받으세요", size=68,
         ext=0, shift=0, veil=None),
    dict(n=2, lines=["복도 돈도 양처럼", "몽글몽글 불려 보자"],
         sub="2027 정미년, 새해 복 많이 받아!", size=64,
         ext=0, shift=0, veil=None),
    dict(n=3, lines=["건강이 제일이에요", "올해도 행복하게 함께해요"],
         sub="정미년 새해 복 많이 받으세요", size=58,
         ext=0, shift=30, veil=None),
    dict(n=4, lines=["함께해서 든든했어요", "새해엔 더 크게 빛나시길"],
         sub="정미년 새해 복 많이 받으세요", size=60,
         ext=0, shift=0, veil=None),
    dict(n=5, lines=["마음 써 주신 덕분에", "따뜻한 한 해였어요"],
         sub="정미년 새해 복 많이 받으세요", size=64,
         ext=0, shift=0, veil=None),
    dict(n=6, lines=["서두르지 않아도 괜찮아", "올해는 다 잘 될 거야"],
         sub="정미년 새해 복 많이 받아!", size=58,
         ext=0, shift=24, veil=None),
]


def F(path, size):
    return ImageFont.truetype(path, max(1, int(round(size * S))))


def fit_size(path, text, start, max_w=860, min_size=30):
    size = start
    while size > min_size:
        f = F(path, size)
        if f.getlength(text) / S <= max_w:
            break
        size -= 1
    return size


def tracked_w(s, font, track):
    return (sum(font.getlength(ch) for ch in s) + track * S * (len(s) - 1)) / S


def draw_tracked(d, xy, s, font, fill, track=0.0, anchor="mm"):
    """자간 지원 텍스트. anchor 가로: 'm'(가운데) / 'l'(왼쪽) / 'r'(오른쪽)"""
    widths = [font.getlength(ch) for ch in s]
    total = sum(widths) + track * S * (len(s) - 1)
    x = xy[0] * S
    if anchor[0] == "m":
        x = x - total / 2
    elif anchor[0] == "r":
        x = x - total
    y = xy[1] * S
    a = "l" + anchor[1]
    for ch, w in zip(s, widths):
        d.text((x, y), ch, font=font, fill=fill, anchor=a)
        x += w + track * S
    return total / S


def heart_points(cx, cy, size, n=96):
    """하트 외곽선 점들 (cx, cy 중심, size = 대략적인 높이)"""
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        # y는 위가 양수 → 화면 좌표는 아래가 커지므로 부호 반대로
        pts.append((cx + x * size / 32.0, cy - y * size / 32.0))
    return pts


def load_bg(n, ext, shift=0):
    """AI 배경을 1080×1080으로. ext>0이면 위쪽 여백을 반사 확장하고, shift>0이면 아래로 내린다."""
    im = Image.open(os.path.join(BG_DIR, f"raw-{n}.png")).convert("RGB")
    im = im.resize((1024, 1024), Image.LANCZOS)
    if ext > 0:
        arr = np.asarray(im).astype(np.float32)
        top = arr[:ext][::-1]
        kept = arr[: 1024 - ext]
        new = np.concatenate([top, kept], axis=0)
        im = Image.fromarray(np.clip(new, 0, 255).astype(np.uint8))
    if shift > 0:
        arr = np.asarray(im).astype(np.float32)
        fill = arr[:24].reshape(-1, 3).mean(axis=0)
        pad = np.repeat(fill[None, None, :], shift, axis=0).repeat(1024, axis=1)
        new = np.concatenate([pad, arr[: 1024 - shift]], axis=0)
        im = Image.fromarray(np.clip(new, 0, 255).astype(np.uint8))
    return im.resize((W * S, H * S), Image.LANCZOS)


def apply_veil(bg, veil):
    """상단을 은은하게 아이보리로 밝혀 문구 가독성을 높인다."""
    if not veil:
        return bg
    h, a_max, pw = veil
    rows = np.zeros(H * S, dtype=np.float32)
    limit = int(h * S)
    ys = np.arange(H * S)
    t = np.clip(1 - ys[:limit] / limit, 0, 1) ** pw
    rows[:limit] = a_max * t * 255
    mask = np.repeat(rows[:, None], W * S, axis=1).astype(np.uint8)
    layer = Image.new("RGB", bg.size, IVORY)
    return Image.composite(layer, bg, Image.fromarray(mask, "L"))


def render(card):
    n = card["n"]
    bg = load_bg(n, card["ext"], card.get("shift", 0))
    bg = apply_veil(bg, card.get("veil"))
    base = bg.convert("RGBA")

    ink = INK + (255,)
    accent = ACCENT + (255,)
    muted = MUTED + (255,)

    # ---- 레이아웃 계산 ----
    top_2027 = 80                      # '2027' 글자 위 기준
    y_year = top_2027 + 62

    # 헤드라인 폭에 맞춰 자동 축소
    size = card["size"]
    while size > 30:
        f_h = F(FONT_MAIN, size)
        if max(f_h.getlength(line) / S for line in card["lines"]) <= 860:
            break
        size -= 1
    f_h = F(FONT_MAIN, size)
    lh = size * 1.26
    first_c = y_year + lh * 0.52
    line_centers = [first_c + i * lh for i in range(len(card["lines"]))]
    block_bottom = line_centers[-1] + lh * 0.52

    orn_y = block_bottom + 34
    sub_y = orn_y + 48

    # ---- 그리기 레이어 ----
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # 1) 2027 + 좌우 동글 장식선 (실제 잉크 bbox 기준으로 간격 계산)
    f_year = F(FONT_MAIN, 42)
    tmp = Image.new("RGBA", base.size, (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
    draw_tracked(td, (W / 2, top_2027 + 24), "2027", f_year, accent, track=10, anchor="mm")
    bb = tmp.getbbox()
    x_l, x_r = bb[0] / S, bb[2] / S
    cy = (bb[1] + bb[3]) / 2 / S
    layer.alpha_composite(tmp)
    d = ImageDraw.Draw(layer)
    line_w = max(1, int(2.2 * S))
    line_col = ACCENT + (140,)
    dot_col = ACCENT + (170,)
    for x0, x1 in ((x_l - 34 - 66, x_l - 30), (x_r + 30, x_r + 30 + 66)):
        d.line([(x0 * S, cy * S), (x1 * S, cy * S)], fill=line_col, width=line_w)
        # 둥근 끝 + 작은 점
        r0 = 1.9
        for xx in (x0, x1):
            d.ellipse([((xx - r0) * S, (cy - r0) * S), ((xx + r0) * S, (cy + r0) * S)], fill=dot_col)
        # 바깥쪽 끝에 살짝 더 큰 동그라미
        ox = x0 if x0 < W / 2 else x1
        r1 = 3.0
        d.ellipse([((ox - r1) * S, (cy - r1) * S), ((ox + r1) * S, (cy + r1) * S)], fill=accent)

    # 2) 헤드라인 (가운데 정렬)
    for line, c_y in zip(card["lines"], line_centers):
        d.text((W / 2 * S, c_y * S), line, font=f_h, fill=ink, anchor="mm")

    # 3) 장식 구분선 ( — ♥ — )
    orn_col = ACCENT + (150,)
    oy = orn_y * S
    hw = int(2.2 * S)
    for x0, x1 in ((W / 2 - 78, W / 2 - 20), (W / 2 + 20, W / 2 + 78)):
        d.line([(x0 * S, oy), (x1 * S, oy)], fill=orn_col, width=hw)
        for xx in (x0, x1):
            r0 = 1.9
            d.ellipse([((xx - r0) * S, (orn_y - r0) * S), ((xx + r0) * S, (orn_y + r0) * S)], fill=orn_col)
    d.polygon([(x * S, y * S) for x, y in heart_points(W / 2, orn_y - 0.5, 15)], fill=ACCENT + (215,))

    # 4) 서브 문구 (가운데 정렬)
    sub = card["sub"]
    sub_track = 1.2
    s_size = 30
    while tracked_w(sub, F(FONT_SUB, s_size), sub_track) > 860 and s_size > 18:
        s_size -= 1
    f_sub = F(FONT_SUB, s_size)
    draw_tracked(d, (W / 2, sub_y), sub, f_sub, muted, track=sub_track, anchor="mm")

    base.alpha_composite(layer)

    out = base.convert("RGB").resize((W, H), Image.LANCZOS)
    path = os.path.join(OUT_DIR, f"card-{n}.png")
    out.save(path, "PNG", optimize=True)
    return path, dict(size=size, block_bottom=round(block_bottom), sub_y=round(sub_y))


def make_preview(paths, out_path):
    cell, gap, margin = 520, 24, 36
    cols, rows = 3, 2
    w = margin * 2 + cols * cell + (cols - 1) * gap
    h = margin * 2 + rows * cell + (rows - 1) * gap
    canvas = Image.new("RGB", (w, h), (245, 240, 231))
    for i, p in enumerate(paths):
        im = Image.open(p).convert("RGB").resize((cell, cell), Image.LANCZOS)
        r, c = divmod(i, cols)
        x = margin + c * (cell + gap)
        y = margin + r * (cell + gap)
        canvas.paste(im, (x, y))
    canvas.save(out_path, "PNG", optimize=True)
    return out_path


if __name__ == "__main__":
    paths = []
    for card in CARDS:
        p, info = render(card)
        paths.append(p)
        print(p, info)
    print(make_preview(paths, os.path.join(OUT_DIR, "preview.png")))
