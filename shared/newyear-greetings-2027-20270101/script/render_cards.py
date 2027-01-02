# -*- coding: utf-8 -*-
"""
2027 정미년 새해 인사 카드 6장 — AI 일러스트 배경(글자 없음) + Pillow 한글 문구 오버레이
- 배경: script/bg/raw-1..6.png (2027-01-02 2차 교체본 — images 명령으로 생성, 1024×1024 · card-1·3·4·5·6 새 일러스트, card-2는 기존 양 일러스트 그대로 유지)
- 출력: card-1.png ~ card-6.png, preview.png (1080×1080, 워터마크·로고 없음)
- 폰트: Noto Serif CJK KR Regular (명조 · 헤드라인/숫자) + Gmarket Sans Medium (작은 서브 문구)
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = 2                       # 슈퍼샘플링 배율
W = H = 1080
HERE = os.path.dirname(os.path.abspath(__file__))
BG_DIR = os.path.join(HERE, "bg")
OUT_DIR = os.path.dirname(HERE)
SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf"
SANS_M = os.path.join(HERE, "fonts", "GmarketSansMedium.ttf")

INK = (66, 54, 44)
ACCENT = (165, 72, 58)
MUTED = (126, 110, 92)
IVORY = (255, 251, 242)

# 카드별 설정 ------------------------------------------------------------
# ext  : 위쪽 하늘/여백을 늘리려고 아래를 살짝 잘라내는 픽셀(원본 1024 기준), 반사 확장
# veil : (높이, 최대 알파 0~1, 감쇠 지수) — 상단을 은은하게 밝히는 아이보리 그라데이션
# dark : True면 밝은 글자(어두운 풍경 카드) — 2027-01-02 교체 후 6장 모두 밝은 배경이라 dark=False
CARDS = [
    dict(n=1, lines=["올 한 해도", "웃을 일만 가득하시길"],
         sub="정미년 새해 복 많이 받으세요", size=64,
         accent=ACCENT, ink=INK, muted=MUTED, ext=40, veil=None, dark=False),
    dict(n=2, lines=["복도 돈도 양처럼", "몽글몽글 불려 보자"],
         sub="2027 정미년, 새해 복 많이 받아!", size=62,
         accent=ACCENT, ink=INK, muted=MUTED, ext=0, veil=None, dark=False),
    dict(n=3, lines=["건강이 제일이에요", "올해도 행복하게 함께해요"],
         sub="정미년 새해 복 많이 받으세요", size=60,
         accent=ACCENT, ink=INK, muted=MUTED, ext=0, veil=None, dark=False),
    dict(n=4, lines=["함께해서 든든했어요", "새해엔 더 크게 빛나시길"],
         sub="정미년 새해 복 많이 받으세요", size=62,
         accent=ACCENT, ink=INK, muted=MUTED, ext=40, veil=None, dark=False),
    dict(n=5, lines=["마음 써 주신 덕분에", "따뜻한 한 해였어요"],
         sub="정미년 새해 복 많이 받으세요", size=64,
         accent=ACCENT, ink=INK, muted=MUTED, ext=0, veil=None, dark=False),
    dict(n=6, lines=["서두르지 않아도 괜찮아", "올해는 다 잘 될 거야"],
         sub="정미년 새해 복 많이 받아!", size=60,
         accent=ACCENT, ink=INK, muted=MUTED,
         ext=40, veil=None, dark=False),
]


def F(path, size):
    return ImageFont.truetype(path, max(1, int(round(size * S))))


def tracked_w(s, font, track):
    return (sum(font.getlength(ch) for ch in s) + track * S * (len(s) - 1)) / S


def draw_tracked(d, xy, s, font, fill, track=0.0, anchor="ma"):
    """자간 지원 텍스트. anchor: 'ma'(가운데 정렬, 위 기준) / 'mm' / 'la'"""
    widths = [font.getlength(ch) for ch in s]
    total = sum(widths) + track * S * (len(s) - 1)
    x = xy[0] * S
    if anchor[0] == "c":
        x = x - total / 2
    elif anchor[0] == "r":
        x = x - total
    y = xy[1] * S
    a = "l" + anchor[1]
    for ch, w in zip(s, widths):
        d.text((x, y), ch, font=font, fill=fill, anchor=a)
        x += w + track * S
    return total / S


def load_bg(n, ext):
    """AI 배경을 1080×1080으로. ext>0이면 위쪽 여백을 반사 확장하고 아래를 그만큼 잘라낸다."""
    im = Image.open(os.path.join(BG_DIR, f"raw-{n}.png")).convert("RGB")
    im = im.resize((1024, 1024), Image.LANCZOS)
    if ext > 0:
        arr = np.asarray(im).astype(np.float32)
        top = arr[:ext][::-1]                      # 위쪽 ext행 반사
        kept = arr[: 1024 - ext]                   # 아래 ext행은 잘라냄
        # 이음매를 부드럽게 (반사 끝 6행 페이드)
        new = np.concatenate([top, kept], axis=0)  # 1024행
        im = Image.fromarray(np.clip(new, 0, 255).astype(np.uint8))
    return im.resize((W * S, H * S), Image.LANCZOS)


def apply_veil(bg, veil):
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


def apply_dark_veil(bg, dv):
    """밤 풍경 카드 상단을 은은하게 어둡게 — 밝은 글자 가독성용"""
    h, a_max, pw = dv
    rows = np.zeros(H * S, dtype=np.float32)
    limit = int(h * S)
    ys = np.arange(H * S)
    t = np.clip(1 - ys[:limit] / limit, 0, 1) ** pw
    rows[:limit] = a_max * t * 255
    mask = np.repeat(rows[:, None], W * S, axis=1).astype(np.uint8)
    layer = Image.new("RGB", bg.size, (34, 54, 70))
    return Image.composite(layer, bg, Image.fromarray(mask, "L"))


def render(card):
    n = card["n"]
    bg = load_bg(n, card["ext"])
    bg = apply_veil(bg, card["veil"])
    if card.get("dark_veil"):
        bg = apply_dark_veil(bg, card["dark_veil"])
    base = bg.convert("RGBA")

    ink = card["ink"] + (255,)
    accent = card["accent"] + (255,)
    muted = card["muted"] + (255,)

    # ---- 레이아웃 계산 ----
    size = card["size"]
    top_2027 = 74                      # '2027' 글자 위 기준
    y_year = top_2027 + 58             # '2027' 아래(헤드라인 시작)

    # 헤드라인 폭에 맞춰 자동 축소
    while size > 34:
        f_h = F(SERIF, size)
        if max(tracked_w(line, f_h, 0) for line in card["lines"]) <= 876:
            break
        size -= 1
    f_h = F(SERIF, size)
    lh = size * 1.34
    first_c = y_year + lh * 0.50
    line_centers = [first_c + i * lh for i in range(len(card["lines"]))]
    block_bottom = line_centers[-1] + lh * 0.5

    orn_y = block_bottom + 30
    sub_y = orn_y + 46

    # ---- 그리기 레이어 ----
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # 1) 2027 + 좌우 얇은 선 (실제 잉크 bbox 기준으로 간격 계산)
    f_year = F(SERIF, 40)
    yr = top_2027
    tmp = Image.new("RGBA", base.size, (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
    draw_tracked(td, (W / 2, yr), "2027", f_year, accent, track=9, anchor="mm")
    bb = tmp.getbbox()                       # 픽셀 단위(S 적용)
    x_l, x_r = bb[0] / S, bb[2] / S
    cy = (bb[1] + bb[3]) / 2 / S
    layer.alpha_composite(tmp)
    d = ImageDraw.Draw(layer)
    for x0, x1 in ((x_l - 30 - 74, x_l - 30), (x_r + 30, x_r + 30 + 74)):
        d.line([(x0 * S, cy * S), (x1 * S, cy * S)], fill=accent[:3] + (150,), width=max(1, int(1.4 * S)))

    # 2) 헤드라인
    for line, c_y in zip(card["lines"], line_centers):
        d.text((W / 2 * S, c_y * S), line, font=f_h, fill=ink, anchor="mm",
               stroke_width=int(round(0.45 * S)), stroke_fill=ink)

    # 3) 장식 구분선 ( — ◆ — )
    orn_col = accent[:3] + (165,)
    d.line([((W / 2 - 74) * S, orn_y * S), ((W / 2 - 16) * S, orn_y * S)], fill=orn_col, width=max(1, int(1.4 * S)))
    d.line([((W / 2 + 16) * S, orn_y * S), ((W / 2 + 74) * S, orn_y * S)], fill=orn_col, width=max(1, int(1.4 * S)))
    r = 4.2
    d.polygon([((W / 2) * S, (orn_y - r) * S), ((W / 2 + r) * S, orn_y * S),
               ((W / 2) * S, (orn_y + r) * S), ((W / 2 - r) * S, orn_y * S)], fill=accent[:3] + (210,))

    # 4) 서브 문구
    f_sub = F(SANS_M, 27)
    sub = card["sub"]
    sub_track = 1.6
    # 너무 길면 줄임
    s_size = 27
    while tracked_w(sub, F(SANS_M, s_size), sub_track) > 860 and s_size > 18:
        s_size -= 1
    f_sub = F(SANS_M, s_size)
    draw_tracked(d, (W / 2, sub_y), sub, f_sub, muted, track=sub_track, anchor="mm")

    # ---- 밤 카드는 글자 뒤 은은한 그림자 ----
    if card["dark"]:
        shadow = Image.new("RGBA", base.size, (0, 0, 0, 0))
        shadow.paste(layer, (0, 0))
        a = shadow.split()[3].point(lambda v: int(v * 0.55))
        shadow.putalpha(a)
        shadow = shadow.filter(ImageFilter.GaussianBlur(5 * S))
        base.alpha_composite(shadow, (0, int(3 * S)))
        base.alpha_composite(shadow, (0, int(3 * S)))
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
