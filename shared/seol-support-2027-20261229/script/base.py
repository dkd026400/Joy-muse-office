# -*- coding: utf-8 -*-
"""공통 드로잉 헬퍼 — 1080x1080 카드뉴스 (슈퍼샘플링 S배 렌더 후 다운스케일)"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = 3
W = H = 1080

FONT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")

# ---------- 팔레트 ----------
CREAM     = (250, 247, 240)
CREAM_D   = (242, 236, 226)
WHITE     = (255, 254, 251)
INK       = (43, 52, 47)
INK_SOFT  = (98, 110, 102)
INK_MUTE  = (140, 150, 143)
SAGE      = (127, 157, 131)
SAGE_D    = (68, 96, 75)
SAGE_M    = (168, 189, 168)
SAGE_L    = (228, 236, 224)
SAGE_XL   = (240, 245, 236)
CORAL     = (226, 106, 92)
CORAL_D   = (192, 74, 62)
CORAL_L   = (251, 230, 225)
GOLD      = (207, 155, 78)
GOLD_L    = (247, 236, 214)


def F(weight, size):
    path = {
        "black": "GmarketSansBold.ttf",
        "xb":    "GmarketSansBold.ttf",
        "b":     "GmarketSansBold.ttf",
        "sb":    "GmarketSansMedium.ttf",
        "m":     "GmarketSansMedium.ttf",
        "r":     "GmarketSansLight.ttf",
        "paper": "GmarketSansBold.ttf",
    }[weight]
    return ImageFont.truetype(os.path.join(FONT_DIR, path), max(1, int(round(size * S))))


class Canvas:
    def __init__(self, w=W, h=H, bg=CREAM):
        self.w, self.h = w, h
        self.img = Image.new("RGB", (w * S, h * S), bg)
        self.d = ImageDraw.Draw(self.img)

    # ---- 좌표/굵기 스케일 ----
    @staticmethod
    def _pt(p):
        return (p[0] * S, p[1] * S)

    @staticmethod
    def _lw(width):
        return max(1, int(round(width * S)))

    # ---- 도형 ----
    def rrect(self, box, r, fill=None, outline=None, width=1):
        x0, y0, x1, y1 = [v * S for v in box]
        self.d.rounded_rectangle(
            [x0, y0, x1, y1], radius=r * S, fill=fill,
            outline=outline, width=self._lw(width) if outline else 1)

    def rect(self, box, fill):
        self.d.rectangle([v * S for v in box], fill=fill)

    def circle(self, cx, cy, r, fill=None, outline=None, width=1):
        self.d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S],
                       fill=fill, outline=outline,
                       width=self._lw(width) if outline else 1)

    def ellipse(self, box, fill=None, outline=None, width=1):
        self.d.ellipse([v * S for v in box], fill=fill, outline=outline,
                       width=self._lw(width) if outline else 1)

    def line(self, pts, fill, width=1):
        self.d.line([(p[0] * S, p[1] * S) for p in pts], fill=fill,
                    width=self._lw(width), joint="curve")

    def arc(self, box, start, end, fill, width=1):
        self.d.arc([v * S for v in box], start, end, fill=fill, width=self._lw(width))

    def poly(self, pts, fill):
        self.d.polygon([(p[0] * S, p[1] * S) for p in pts], fill=fill)

    # ---- 그림자 ----
    def shadow(self, box, r, blur=20, dy=10, alpha=26, color=(52, 66, 56)):
        layer = Image.new("L", self.img.size, 0)
        ld = ImageDraw.Draw(layer)
        x0, y0, x1, y1 = [v * S for v in box]
        ld.rounded_rectangle([x0, y0 + dy * S, x1, y1 + dy * S], radius=r * S, fill=alpha)
        layer = layer.filter(ImageFilter.GaussianBlur(blur * S / 1.5))
        tint = Image.new("RGB", self.img.size, color)
        self.img.paste(tint, (0, 0), layer)
        self.d = ImageDraw.Draw(self.img)

    # ---- 텍스트 ----
    def text(self, xy, s, font, fill, anchor="la", stroke_w=0.0):
        sw = max(1, int(round(stroke_w * S))) if stroke_w > 0 else 0
        self.d.text((xy[0] * S, xy[1] * S), s, font=font, fill=fill, anchor=anchor,
                    stroke_width=sw, stroke_fill=fill if sw else None)

    @staticmethod
    def tw(s, font):
        return font.getlength(s) / S

    def tracked(self, xy, s, font, fill, track=0.0, anchor="la", stroke_w=0.0):
        """자간(track: 논리 px) 지원 텍스트. anchor: la / ls / ma / rs"""
        widths = [font.getlength(ch) for ch in s]
        total = sum(widths) + track * S * (len(s) - 1)
        total_l = total / S
        x, y = xy
        if anchor[0] == "c":
            x = x - total_l / 2
        elif anchor[0] == "r":
            x = x - total_l
        sw = max(1, int(round(stroke_w * S))) if stroke_w > 0 else 0
        for ch, w in zip(s, widths):
            self.d.text((x * S, y * S), ch, font=font, fill=fill, anchor="l" + anchor[1],
                        stroke_width=sw, stroke_fill=fill if sw else None)
            x += w / S + track
        return total_l

    def marker(self, x, y_baseline, s, font, color, pad_x=14, pad_y=8, r=10):
        """텍스트 뒤 형광펜/하이라이트 박스"""
        w = self.tw(s, font)
        asc, desc = font.getmetrics()
        top = y_baseline - asc / S
        box = (x - pad_x, top - pad_y, x + w + pad_x, y_baseline + desc / S - desc / S + pad_y)
        self.rrect(box, r, fill=color)
        return w

    def dashed_hr(self, x0, x1, y, fill, width=2, dash=10, gap=8):
        x = x0
        while x < x1:
            self.line([(x, y), (min(x + dash, x1), y)], fill, width)
            x += dash + gap

    def save(self, path):
        out = self.img.resize((self.w, self.h), Image.LANCZOS)
        out.save(path, "PNG", optimize=True)
        return path


# ---------- 아이콘 (벡터) ----------
def ic_check(c, cx, cy, r, col, lw=3.0):
    c.line([(cx - r * 0.52, cy + r * 0.02), (cx - r * 0.12, cy + r * 0.42), (cx + r * 0.55, cy - r * 0.40)], col, lw)


def ic_check_badge(c, cx, cy, r, bg, fg, lw=3.0):
    c.circle(cx, cy, r, fill=bg)
    c.line([(cx - r * 0.42, cy + r * 0.02), (cx - r * 0.08, cy + r * 0.36), (cx + r * 0.44, cy - r * 0.34)], fg, lw)


def ic_minus_badge(c, cx, cy, r, bg, fg, lw=3.0):
    c.circle(cx, cy, r, fill=bg)
    c.line([(cx - r * 0.42, cy), (cx + r * 0.42, cy)], fg, lw)


def ic_plus_badge(c, cx, cy, r, bg, fg, lw=3.0):
    c.circle(cx, cy, r, fill=bg)
    c.line([(cx - r * 0.42, cy), (cx + r * 0.42, cy)], fg, lw)
    c.line([(cx, cy - r * 0.42), (cx, cy + r * 0.42)], fg, lw)


def ic_num_badge(c, cx, cy, r, bg, fg, num, font):
    c.circle(cx, cy, r, fill=bg)
    c.text((cx, cy + r * 0.02), str(num), font, fg, anchor="mm")


def ic_arrow(c, cx, cy, size, col, lw=2.6):
    c.line([(cx - size * 0.55, cy), (cx + size * 0.5, cy)], col, lw)
    c.line([(cx + size * 0.5, cy), (cx + size * 0.12, cy - size * 0.34)], col, lw)
    c.line([(cx + size * 0.5, cy), (cx + size * 0.12, cy + size * 0.34)], col, lw)


def ic_calendar(c, cx, cy, s, col, lw=2.6):
    x0, y0, x1, y1 = cx - s, cy - s * 0.85, cx + s, cy + s * 0.95
    c.rrect((x0, y0, x1, y1), r=s * 0.22, outline=col, width=lw)
    c.line([(x0, y0 + s * 0.36), (x1, y0 + s * 0.36)], col, lw)
    c.line([(cx - s * 0.45, y0 - s * 0.2), (cx - s * 0.45, y0 + s * 0.1)], col, lw)
    c.line([(cx + s * 0.45, y0 - s * 0.2), (cx + s * 0.45, y0 + s * 0.1)], col, lw)
    for i, dx in enumerate((-0.42, 0.0, 0.42)):
        c.circle(cx + s * dx, cy + s * 0.2, s * 0.1, fill=col)


def ic_doc(c, cx, cy, s, col, lw=2.6):
    x0, y0, x1, y1 = cx - s * 0.78, cy - s, cx + s * 0.78, cy + s
    c.rrect((x0, y0, x1, y1), r=s * 0.18, outline=col, width=lw)
    for k in range(3):
        yy = y0 + s * 0.42 + k * s * 0.38
        c.line([(x0 + s * 0.28, yy), (x1 - s * (0.28 if k < 2 else 0.6), yy)], col, lw * 0.75)


def ic_card(c, cx, cy, s, col, lw=2.6):
    x0, y0, x1, y1 = cx - s, cy - s * 0.68, cx + s, cy + s * 0.68
    c.rrect((x0, y0, x1, y1), r=s * 0.2, outline=col, width=lw)
    c.line([(x0, y0 + s * 0.42), (x1, y0 + s * 0.42)], col, lw)
    c.line([(x0 + s * 0.25, y1 - s * 0.22), (x0 + s * 0.72, y1 - s * 0.22)], col, lw)


def ic_shield(c, cx, cy, s, col, lw=2.6):
    pts = [(cx, cy - s), (cx + s * 0.82, cy - s * 0.62), (cx + s * 0.82, cy + s * 0.15),
           (cx, cy + s)]
    c.line(pts, col, lw)
    c.line(pts[::-1] + [(cx + s * 0.82, cy + s * 0.15)], col, lw)


def ic_heart(c, cx, cy, s, col, lw=2.6):
    c.arc((cx - s, cy - s * 0.9, cx, cy + s * 0.1), 150, 360, col, lw)
    c.arc((cx, cy - s * 0.9, cx + s, cy + s * 0.1), 180, 30, col, lw)
    c.line([(cx - s * 0.98, cy - s * 0.25), (cx, cy + s * 0.95)], col, lw)
    c.line([(cx + s * 0.98, cy - s * 0.25), (cx, cy + s * 0.95)], col, lw)


def ic_pill(c, cx, cy, s, col, lw=2.6):
    c.rrect((cx - s, cy - s * 0.52, cx + s, cy + s * 0.52), r=s * 0.52, outline=col, width=lw)
    c.line([(cx - s * 0.05, cy - s * 0.5), (cx - s * 0.05, cy + s * 0.5)], col, lw * 0.8)


def ic_home_won(c, cx, cy, s, col, lw=2.6):
    """동전(원) 아이콘"""
    c.circle(cx, cy, s, outline=col, width=lw)
    c.text((cx, cy), "₩", F("b", s * 1.15), col, anchor="mm")


# ---------- 도표·그래프 헬퍼 ----------
def chip(c, x, cy, s, font, fg, bg, pad_x=20, h=40, anchor="lm"):
    """알약 모양 라벨. x는 anchor 기준점, cy는 세로 중심."""
    w = c.tw(s, font) + pad_x * 2
    if anchor == "lm":
        x0 = x
    elif anchor == "rm":
        x0 = x - w
    elif anchor == "mm":
        x0 = x - w / 2
    else:
        x0 = x
    c.rrect((x0, cy - h / 2, x0 + w, cy + h / 2), h / 2, fill=bg)
    c.text((x0 + w / 2, cy + 1), s, font, fg, anchor="mm")
    return w


def rich(c, x, baseline, parts, anchor="ls"):
    """한 줄에 여러 폰트/색을 이어 그리기. parts=[(text, font, color), ...]"""
    gaps = 0
    widths = []
    for i, (s, f, _) in enumerate(parts):
        widths.append(c.tw(s, f))
        if i:
            gaps += 0
    total = sum(widths)
    if anchor[0] == "c":
        x = x - total / 2
    elif anchor[0] == "r":
        x = x - total
    for (s, f, col), w in zip(parts, widths):
        c.text((x, baseline), s, f, col, anchor="ls")
        x += w
    return total


def rich_w(c, parts):
    return sum(c.tw(s, f) for s, f, _ in parts)


def arrow_down(c, x, y0, y1, col, lw=2.6, head=11):
    """아래로 향하는 화살표(플로차트 연결선)."""
    c.line([(x, y0), (x, y1 - head * 0.4)], col, lw)
    c.poly([(x, y1), (x - head * 0.62, y1 - head), (x + head * 0.62, y1 - head)], col)


def bracket_h(c, x0, x1, y, col, lw=1.8, tick=7):
    """가로 구간 표시(양 끝이 위로 꺾인 괄호)."""
    c.line([(x0, y - tick), (x0, y), (x1, y), (x1, y - tick)], col, lw)


def dashed_v(c, x, y0, y1, fill, width=2, dash=9, gap=7):
    y = y0
    while y < y1:
        c.line([(x, y), (x, min(y + dash, y1))], fill, width)
        y += dash + gap
