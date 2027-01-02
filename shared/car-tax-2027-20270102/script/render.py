# -*- coding: utf-8 -*-
"""2027 자동차세 연납 — 카드뉴스 6장 (1080x1080 · 로컬 전용)
톤: changes-2027-20270101 과 동일 (크림 · 딥그린 #44604B · 테라코타 #BA302A · 머스터드 #FFE15C)
"""
import os
import sys
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from base import Canvas, F, S, W, H  # noqa: E402
from kit import text_fit  # noqa: E402

OUT = "/workspace/downloads/car-tax-2027-20270102"

CREAM     = (251, 247, 242)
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
TERRA     = (186, 48, 42)
TERRA_D   = (146, 36, 32)
TERRA_L   = (251, 232, 228)
MUSTARD   = (255, 225, 92)
BORDER    = (232, 226, 214)

EMOJI_FONT_PATH = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
ML, MR = 76, 1004
TOTAL = 6
WARN = []


def chk(tag, s, font, maxw):
    w = Canvas.tw(s, font)
    if w > maxw:
        WARN.append(f"[OVER:{tag}] {w:.1f} > {maxw} :: {s}")
    return w


def put(c, tag, x, y, s, max_w, size, min_size, fill, weight="b", anchor="lm", track=0.0):
    f, w = text_fit(c, x, y, s, max_w, size, min_size, fill, weight, anchor=anchor, track=track)
    if w > max_w + 0.5:
        WARN.append(f"[TF:{tag}] {w:.1f} > {max_w} :: {s}")
    fs = f.size / S
    if fs < min_size - 0.01:
        WARN.append(f"[SHRINK:{tag}] {fs:.1f} < {min_size} :: {s}")
    return f, w


def txt(c, tag, x, y, s, size, fill, weight="b", anchor="lm", track=0.0, maxw=None):
    f = F(weight, size)
    w = Canvas.tw(s, f) + track * (len(s) - 1)
    if maxw is not None and w > maxw:
        WARN.append(f"[OVR:{tag}] {w:.1f} > {maxw} :: {s}")
    if track:
        c.tracked((x, y), s, f, fill, track=track, anchor=anchor)
    else:
        c.text((x, y), s, f, fill, anchor=anchor)
    return w


@lru_cache(maxsize=400)
def _render_emoji(ch, px):
    f = ImageFont.truetype(EMOJI_FONT_PATH, 109)
    tmp = Image.new("RGBA", (200, 200), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    d.text((100, 100), ch, font=f, embedded_color=True, anchor="mm")
    bbox = tmp.getbbox()
    if bbox:
        tmp = tmp.crop(bbox)
    w, h = tmp.size
    scale = px / max(w, h)
    nw, nh = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
    return tmp.resize((nw, nh), Image.Resampling.LANCZOS)


def emoji(c, ch, x, y, size, anchor="mm"):
    im = _render_emoji(ch, int(round(size * S)))
    px, py = int(round(x * S)), int(round(y * S))
    w, h = im.size
    if anchor == "lm":
        ox, oy = px, py - h // 2
    elif anchor == "rm":
        ox, oy = px - w, py - h // 2
    else:
        ox, oy = px - w // 2, py - h // 2
    c.img.paste(im, (ox, oy), im)
    c.d = ImageDraw.Draw(c.img)
    return w / S


def chrome(c, n):
    c.tracked((ML, 52), "조이의 생활경제 노트", F("m", 21), INK_MUTE, track=-0.6, stroke_w=0.15)
    c.text((MR, 52), f"{n:02d} / {TOTAL:02d}", F("sb", 21), INK_MUTE, anchor="ra", stroke_w=0.15)


def head(c, icon_ch, eyebrow_txt, line1, line2, s1=42, s2=56):
    emoji(c, icon_ch, ML + 14, 124, 26)
    c.tracked((ML + 40, 122), eyebrow_txt, F("sb", 23), INK_SOFT, track=-0.8, anchor="lm", stroke_w=0.2)
    f1, f2 = F("b", s1), F("b", s2)
    c.tracked((ML, 152), line1, f1, INK, track=-1.6)
    w2 = sum(f2.getlength(ch) for ch in line2) / S + (-1.9) * (len(line2) - 1)
    y2 = 152 + s1 * 1.30
    c.rect((ML - 6, y2 + s2 * 0.50, ML + w2 + 10, y2 + s2 * 1.02), MUSTARD)
    c.tracked((ML, y2), line2, f2, TERRA, track=-1.9)
    chk("head1", line1, f1, MR - ML)
    chk("head2", line2, f2, MR - ML - 10)
    chk("eyebrow", eyebrow_txt, F("sb", 23), 900)
    return y2 + s2 * 1.25


def panel(c, x0, y0, x1, y1, r=22, fill=WHITE, outline=BORDER, shadow=True, sw=1.5):
    if shadow:
        c.shadow((x0, y0, x1, y1), r, blur=14, dy=7, alpha=10)
    c.rrect((x0, y0, x1, y1), r, fill=fill, outline=outline, width=sw)


def pill(c, x, cy, label, fg, bg, size=22, pad=16, h=38, anchor="lm", weight="sb"):
    fm = F(weight, size)
    w = c.tw(label, fm) + pad * 2
    x0 = x if anchor == "lm" else (x - w if anchor == "rm" else x - w / 2)
    c.rrect((x0, cy - h / 2, x0 + w, cy + h / 2), h / 2, fill=bg)
    c.text((x0 + w / 2, cy - 1), label, fm, fg, anchor="mm")
    return w


def arrow_r(c, x0, x1, cy, col, t=12, hw=34, hl=24):
    c.poly([(x0, cy - t / 2), (x1 - hl, cy - t / 2), (x1 - hl, cy - hw / 2), (x1, cy),
            (x1 - hl, cy + hw / 2), (x1 - hl, cy + t / 2), (x0, cy + t / 2)], col)


def num_circle(c, cx, cy, r, num, fill, fg=WHITE, size=None):
    c.circle(cx, cy, r, fill=fill)
    c.text((cx, cy + 1), str(num), F("b", size or int(r * 1.08)), fg, anchor="mm")


def dashed_hr(c, x0, x1, y, fill, width=1.6, dash=9, gap=7):
    x = x0
    while x < x1:
        c.line([(x, y), (min(x + dash, x1), y)], fill, width)
        x += dash + gap


def strip_dark(c, y, h, parts, icon=None, bg=SAGE_D, fg=WHITE, size=28, r=18, min_size=20, tag="strip"):
    c.rrect((ML, y, MR, y + h), r, fill=bg)
    cy = y + h / 2
    if isinstance(parts, str):
        s = parts
        if icon:
            emoji(c, icon, ML + 44, cy, size + 2)
            xs = ML + 44 + (size + 2) / 2 + 18
            put(c, tag, xs, cy - 1, s, MR - xs - 24, size, min_size, fg, "b", anchor="lm", track=-0.6)
        else:
            put(c, tag, (ML + MR) / 2, cy - 1, s, MR - ML - 40, size, min_size, fg, "b", anchor="mm", track=-0.6)
    else:
        total = sum(c.tw(s, f) for s, f, _ in parts)
        xs = ML + (MR - ML - total) / 2
        if icon:
            emoji(c, icon, ML + 44, cy, size + 2)
            xs = ML + 44 + (size + 2) / 2 + 18
        if xs + total > MR - 20:
            WARN.append(f"[STRIP:{tag}] {xs + total:.1f} > {MR - 20}")
        maxf = max(parts, key=lambda p: p[1].size)[1]
        asc, desc = maxf.getmetrics()
        base = cy + (asc - desc) / (2 * S) - 1
        x = xs
        for s, f, col in parts:
            c.text((x, base), s, f, col, anchor="ls")
            x += c.tw(s, f)


def badge_xo(c, cx, cy, r, ok, fg=WHITE):
    bg = SAGE_D if ok else TERRA
    c.circle(cx, cy, r, fill=bg)
    lw = 4.2
    if ok:
        c.line([(cx - r * 0.42, cy + r * 0.02), (cx - r * 0.08, cy + r * 0.36), (cx + r * 0.46, cy - r * 0.34)], fg, lw)
    else:
        c.line([(cx - r * 0.36, cy - r * 0.36), (cx + r * 0.36, cy + r * 0.36)], fg, lw)
        c.line([(cx + r * 0.36, cy - r * 0.36), (cx - r * 0.36, cy + r * 0.36)], fg, lw)


# ================================================== 01 — 표지 (기간·핵심)
def card1():
    c = Canvas(bg=CREAM)
    chrome(c, 1)
    y = head(c, "🚗", "2027년 1월 연납 · 2027.01.02 확인", "자동차세 1월에 미리 내면,", "약 4.58% 아껴요", s1=42, s2=58)

    # 히어로: 기간
    hy0, hy1 = y + 10, y + 10 + 148
    c.shadow((ML, hy0, MR, hy1), 26, blur=14, dy=7, alpha=14)
    c.rrect((ML, hy0, MR, hy1), 26, fill=SAGE_D)
    emoji(c, "🗓️", ML + 46, hy0 + 36, 24)
    put(c, "c1-lab", ML + 82, hy0 + 36, "2027년 1월 연납 신청·납부 기간", MR - ML - 110, 24, 17, SAGE_L, "sb", anchor="lm", track=-0.5)
    put(c, "c1-big", ML + 44, hy0 + 86, "1월 16일(토) ~ 2월 1일(월)", MR - ML - 80, 48, 34, WHITE, "b", anchor="lm", track=-1.4)
    emoji(c, "📌", ML + 46, hy0 + 124, 20)
    put(c, "c1-sub", ML + 76, hy0 + 123, "법정 기한 1월 31일(일) → 하루 연장 · 공고 기준 마감", MR - ML - 100, 21, 15, MUSTARD, "sb", anchor="lm", track=-0.4)

    # 4.58% 스탯
    sy0, sy1 = hy1 + 16, hy1 + 16 + 150
    panel(c, ML, sy0, MR, sy1, r=24)
    put(c, "c1-statlab", ML + 30, sy0 + 34, "1월 연납 실제 공제율", 380, 22, 16, INK_SOFT, "sb", anchor="lm", track=-0.4)
    put(c, "c1-stat", ML + 28, sy0 + 90, "약 4.58%", 400, 74, 48, TERRA, "b", anchor="lm", track=-1.8)
    put(c, "c1-statf", ML + 30, sy0 + 128, "공제율 5% × 334일 ÷ 365일", 400, 19, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)
    c.rect((ML + 452, sy0 + 22, ML + 454, sy1 - 22), BORDER)
    put(c, "c1-ex1", ML + 478, sy0 + 46, "연세액 52만 원 차라면", MR - ML - 500, 23, 16, INK_SOFT, "sb", anchor="lm", track=-0.4)
    put(c, "c1-ex2", ML + 478, sy0 + 96, "약 2만 3,800원 절약", MR - ML - 500, 36, 24, INK, "b", anchor="lm", track=-0.9)

    # 3 타일
    tiles = [
        ("📍", "서울 등록 차량은", "서울 이택스 · STAX", "서울 외는 위택스 · 스마트위택스", TERRA),
        ("🚫", "자동이체는 안 돼요", "기한 안에 직접 납부", "신청만 하면 연납이 되지 않아요", SAGE_D),
        ("💻", "온라인 창구는 먼저 열려요", "위택스 1월 14일 ~ 2월 4일", "지자체 공고는 1월 16일 ~ 2월 1일", SAGE_D),
    ]
    ty = sy1 + 14
    th = 84
    for i, (ic, lab, big, sub, col) in enumerate(tiles):
        y0 = ty + i * (th + 10)
        panel(c, ML, y0, MR, y0 + th, r=18)
        c.rrect((ML, y0, ML + 8, y0 + th), 4, fill=col)
        emoji(c, ic, ML + 44, y0 + th / 2, 28)
        put(c, f"c1-t{i}-lab", ML + 84, y0 + 24, lab, MR - ML - 110, 20, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)
        put(c, f"c1-t{i}-big", ML + 84, y0 + 52, big, MR - ML - 110, 27, 19, INK, "b", anchor="lm", track=-0.6)
        put(c, f"c1-t{i}-sub", MR - 20, y0 + 52, sub, 380, 19, 14, INK_SOFT, "sb", anchor="rm", track=-0.3)

    strip_dark(c, ty + 3 * (th + 10) - 10 + 12, 62, "공고 기준 2월 1일 전에 끝내는 게 안전해요", icon="✅",
               bg=SAGE_D, fg=WHITE, size=23, r=16, min_size=16, tag="c1-strip")
    c.save(os.path.join(OUT, "card-1.png"))


# ================================================== 02 — 4.58% 계산 구조
def card2():
    c = Canvas(bg=CREAM)
    chrome(c, 2)
    y = head(c, "🧮", "공제 계산 · 2027년은 평년 365일", "5%가 아니라 4.58%,", "334일분에만 붙어요", s1=42, s2=56)

    # 12개월 스트립
    put(c, "c2-mlab", ML, y + 12, "2027년 12개월 중 공제되는 기간", 700, 21, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)
    bx0, gap = ML, 6
    bw = (MR - ML - gap * 11) / 12
    by0, by1 = y + 30, y + 88
    for i in range(12):
        x0 = bx0 + i * (bw + gap)
        if i == 0:
            c.rrect((x0, by0, x0 + bw, by1), 10, fill=CREAM_D, outline=BORDER, width=1.5)
            c.text((x0 + bw / 2, (by0 + by1) / 2 - 8), "1월", F("b", 20), INK_MUTE, anchor="mm")
            c.text((x0 + bw / 2, (by0 + by1) / 2 + 14), "제외", F("sb", 15), INK_MUTE, anchor="mm")
        else:
            c.rrect((x0, by0, x0 + bw, by1), 10, fill=SAGE_D if i in (1, 11) else SAGE)
            c.text((x0 + bw / 2, (by0 + by1) / 2), f"{i + 1}월", F("b", 20), WHITE, anchor="mm")
    # 괄호선
    x_l = bx0 + (bw + gap)
    c.line([(x_l + 4, by1 + 8), (x_l + 4, by1 + 18), (MR - 4, by1 + 18), (MR - 4, by1 + 8)], SAGE_D, 2.4)
    put(c, "c2-br", (x_l + MR) / 2, by1 + 40, "2월 1일 ~ 12월 31일 · 334일", 500, 22, 16, SAGE_D, "b", anchor="mm", track=-0.5)

    # 등식 패널
    ey0, ey1 = by1 + 62, by1 + 62 + 140
    panel(c, ML, ey0, MR, ey1, r=24)
    cy = ey0 + 66
    boxes = [("연세액", "52만 원", INK, 30), ("공제 대상", "334/365", SAGE_D, 31), ("이자율", "5%", SAGE_D, 34), ("공제액 (약)", "2만 3,790원", TERRA, 34)]
    ws = [190, 150, 120, 240]
    gaps = 30
    total_w = sum(ws) + gaps * 3
    x = ML + (MR - ML - total_w) / 2
    ops = ["×", "×", "="]
    for i, (lab, val, col, sz) in enumerate(boxes):
        w = ws[i]
        c.rrect((x, ey0 + 24, x + w, ey1 - 24), 16, fill=SAGE_XL if i < 3 else TERRA_L)
        c.text((x + w / 2, ey0 + 46), lab, F("sb", 18), INK_SOFT, anchor="mm")
        put(c, f"c2-eq{i}", x + w / 2, ey0 + 90, val, w - 14, sz, 19, col, "b", anchor="mm", track=-0.8)
        if i < 3:
            c.text((x + w + gaps / 2, cy + 4), ops[i], F("b", 30), INK_MUTE, anchor="mm")
        x += w + gaps

    # 예시 패널
    py0, py1 = ey1 + 14, ey1 + 14 + 118
    c.rrect((ML, py0, MR, py1), 22, fill=GOLD_L)
    emoji(c, "🚘", ML + 44, py0 + 36, 26)
    put(c, "c2-ex1", ML + 82, py0 + 34, "2,000cc 새 차라면 : 자동차세 40만 + 지방교육세 12만 = 52만 원", MR - ML - 104, 24, 17, INK, "b", anchor="lm", track=-0.5)
    put(c, "c2-ex2", ML + 82, py0 + 78, "1월 연납 시 약 2만 3,800원 아껴서 약 49만 6,000원", MR - ML - 104, 28, 19, TERRA_D, "b", anchor="lm", track=-0.6)

    # 지방교육세 안내
    gy0 = py1 + 14
    c.rrect((ML, gy0, MR, gy0 + 70), 18, fill=SAGE_L)
    emoji(c, "💡", ML + 42, gy0 + 35, 24)
    put(c, "c2-g1", ML + 78, gy0 + 35, "자동차세가 줄면 지방교육세(자동차세의 30%)도 같이 줄어요", MR - ML - 100, 23, 16, SAGE_D, "b", anchor="lm", track=-0.4)

    # 배기량별 예시 3칸
    put(c, "c2-cclab", ML + 4, gy0 + 70 + 26, "다른 배기량은 이만큼 아껴요 (신차·표준세율·지방교육세 포함)", 760, 20, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)
    tw3 = (MR - ML - 24) / 3
    ty3 = gy0 + 70 + 44
    ccs = [("1,600cc", "연 29만 1,200원", "약 1만 3,300원 절약", SAGE_D),
           ("2,000cc", "연 52만 원", "약 2만 3,800원 절약", TERRA),
           ("2,500cc", "연 65만 원", "약 3만 원 절약", SAGE_D)]
    for i, (cc, yearly, save, col) in enumerate(ccs):
        x0 = ML + i * (tw3 + 12)
        panel(c, x0, ty3, x0 + tw3, ty3 + 94, r=18)
        c.text((x0 + 20, ty3 + 28), cc, F("b", 24), INK, anchor="lm")
        put(c, f"c2-cc{i}y", x0 + 20, ty3 + 58, yearly, tw3 - 36, 19, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)
        put(c, f"c2-cc{i}s", x0 + 20, ty3 + 80, save, tw3 - 36, 20, 14, col, "b", anchor="lm", track=-0.4)

    strip_dark(c, ty3 + 94 + 14, 62, "공제액 = 연세액 × 남은 일수 ÷ 365 × 5% · 지난 1월(31일)은 빠져요", icon="📌",
               bg=SAGE_D, fg=WHITE, size=21, r=16, min_size=15, tag="c2-strip")
    c.save(os.path.join(OUT, "card-2.png"))


# ================================================== 03 — 4회 비교
def card3():
    c = Canvas(bg=CREAM)
    chrome(c, 3)
    y = head(c, "📅", "연납은 네 번 기회 · 2027년 기준", "1월이 가장 유리해요,", "늦게 낼수록 줄어요", s1=42, s2=56)

    rows = [
        ("1월", "1월 16일~2월 1일", "2월~12월 · 334일", 4.58, "약 2만 3,800원", TERRA, True),
        ("3월", "3월 16일~3월 31일", "4월~12월 · 275일", 3.77, "약 1만 9,600원", SAGE_D, False),
        ("6월", "6월 16일~6월 30일", "제2기분(7~12월)의 5%", 2.52, "약 1만 3,100원", SAGE, False),
        ("9월", "9월 16일~9월 30일", "제2기분의 2.5%", 1.25, "약 6,500원", SAGE_M, False),
    ]
    ry = y + 8
    rh = 118
    bar_x0, bar_x1 = 392, 760
    maxv = 4.58
    for i, (mon, period, target, pct, won, col, hi) in enumerate(rows):
        y0 = ry + i * (rh + 10)
        c.rrect((ML, y0, MR, y0 + rh), 20, fill=WHITE if not hi else (255, 250, 240), outline=TERRA if hi else BORDER, width=2.4 if hi else 1.5)
        c.shadow((ML, y0, MR, y0 + rh), 20, blur=12, dy=6, alpha=8)
        # 월 원
        c.circle(ML + 54, y0 + 58, 34, fill=col)
        c.text((ML + 54, y0 + 59), mon, F("b", 30), WHITE, anchor="mm")
        # 기간
        put(c, f"c3-p{i}", ML + 104, y0 + 36, period, 250, 21, 15, INK_SOFT, "sb", anchor="lm", track=-0.4)
        put(c, f"c3-t{i}", ML + 104, y0 + 68, target, 250, 22, 15, INK, "b", anchor="lm", track=-0.5)
        put(c, f"c3-w{i}", ML + 104, y0 + 96, won, 250, 19, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)
        # 가로 막대
        track_y = y0 + 44
        bw_max = bar_x1 - bar_x0
        c.rrect((bar_x0, track_y - 12, bar_x1, track_y + 12), 6, fill=CREAM_D)
        bw = max(26, bw_max * pct / maxv)
        c.rect((bar_x0, track_y - 12, bar_x0 + bw, track_y + 12), col)
        # 퍼센트
        put(c, f"c3-pct{i}", bar_x1 + 14, track_y - 1, f"{pct:.2f}%", 150, 31 if hi else 27, 19, col if hi else INK, "b", anchor="lm", track=-0.6)
        # 작은 라벨
        c.text((bar_x1 + 16, y0 + 76), "연세액 대비", F("sb", 16), INK_MUTE, anchor="lm")

    # 6/9월은 제2기분
    ny = ry + 4 * (rh + 10) - 10 + 14
    c.rrect((ML, ny, MR, ny + 78), 20, fill=SAGE_L)
    emoji(c, "💡", ML + 42, ny + 39, 24)
    put(c, "c3-note", ML + 78, ny + 38, "6월·9월은 하반기 몫(제2기분) 세액에만 공제가 붙어요", MR - ML - 100, 24, 17, SAGE_D, "b", anchor="lm", track=-0.4)

    strip_dark(c, ny + 78 + 16, 70, "1월과 9월, 아끼는 금액은 3배 넘게 차이 나요 (연세액 52만 원 기준)", icon="📌",
               bg=SAGE_D, fg=WHITE, size=23, r=18, min_size=16, tag="c3-strip")
    c.save(os.path.join(OUT, "card-3.png"))


# ================================================== 04 — 신청 창구
def card4():
    c = Canvas(bg=CREAM)
    chrome(c, 4)
    y = head(c, "💻", "신청 창구 · 차량 등록지 기준", "서울은 이택스·STAX,", "그 외는 위택스예요", s1=42, s2=56)

    pw = (MR - ML - 16) / 2
    py0 = y + 10
    ph = 332

    # 왼쪽: 서울
    c.shadow((ML, py0, ML + pw, py0 + ph), 22, blur=14, dy=7, alpha=10)
    c.rrect((ML, py0, ML + pw, py0 + ph), 22, fill=WHITE, outline=BORDER, width=1.5)
    c.rrect((ML, py0, ML + pw, py0 + 62), 22, fill=TERRA)
    c.rect((ML, py0 + 40, ML + pw, py0 + 62), fill=TERRA)
    c.text((ML + 24, py0 + 31), "서울 등록 차량", F("b", 26), WHITE, anchor="lm")
    put(c, "c4-l1", ML + 24, py0 + 106, "서울시 이택스", pw - 44, 36, 22, INK, "b", anchor="lm", track=-0.8)
    put(c, "c4-l2", ML + 24, py0 + 144, "etax.seoul.go.kr · STAX 앱", pw - 44, 21, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)
    dashed_hr(c, ML + 24, ML + pw - 24, py0 + 172, BORDER, 1.4, 8, 6)
    put(c, "c4-l3", ML + 24, py0 + 206, "신고납부 → 자동차세 연납", pw - 44, 23, 16, TERRA_D, "b", anchor="lm", track=-0.4)
    put(c, "c4-l4", ML + 24, py0 + 250, "1월 연납 기간에는 위택스에서", pw - 44, 20, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)
    put(c, "c4-l5", ML + 24, py0 + 282, "서울 차량 신청이 안 돼요", pw - 44, 20, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)

    # 오른쪽: 서울 외
    rx0 = ML + pw + 16
    c.shadow((rx0, py0, MR, py0 + ph), 22, blur=14, dy=7, alpha=10)
    c.rrect((rx0, py0, MR, py0 + ph), 22, fill=WHITE, outline=BORDER, width=1.5)
    c.rrect((rx0, py0, MR, py0 + 62), 22, fill=SAGE_D)
    c.rect((rx0, py0 + 40, MR, py0 + 62), fill=SAGE_D)
    c.text((rx0 + 24, py0 + 31), "서울 외 지역", F("b", 26), WHITE, anchor="lm")
    put(c, "c4-r1", rx0 + 24, py0 + 106, "위택스", pw - 44, 36, 22, INK, "b", anchor="lm", track=-0.8)
    put(c, "c4-r2", rx0 + 24, py0 + 144, "wetax.go.kr · 스마트위택스 앱", pw - 44, 21, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)
    dashed_hr(c, rx0 + 24, MR - 24, py0 + 172, BORDER, 1.4, 8, 6)
    put(c, "c4-r3", rx0 + 24, py0 + 206, "이달의 지방세 → 자동차세 → 신청하기", pw - 44, 22, 15, SAGE_D, "b", anchor="lm", track=-0.4)
    put(c, "c4-r4", rx0 + 24, py0 + 250, "스마트위택스에선 연세액 납부 메뉴로", pw - 44, 20, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)
    put(c, "c4-r5", rx0 + 24, py0 + 282, "신청·납부까지 한 번에 해요", pw - 44, 20, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)

    # 그 밖의 신청·납부 방법 2x2
    gy0 = py0 + ph + 16
    gw = (MR - ML - 14) / 2
    gh = 92
    items = [
        ("📞", "전화·방문 신청", "차량 등록지 구청 세무부서 (구로구 1/1~ · 영동군 1/4~)"),
        ("☎️", "ARS 납부", "지방세입 ARS 142211 · 서울 1599-3900"),
        ("🏦", "계좌이체·가상계좌", "고지서 전용계좌 · 은행 CD/ATM"),
        ("💳", "카드·간편결제", "카카오페이·네이버페이·페이코·삼성페이 등"),
    ]
    for i, (ic, title, sub) in enumerate(items):
        r, k = divmod(i, 2)
        x0 = ML + k * (gw + 14)
        y0 = gy0 + r * (gh + 14)
        panel(c, x0, y0, x0 + gw, y0 + gh, r=18)
        emoji(c, ic, x0 + 42, y0 + gh / 2, 28)
        put(c, f"c4-g{i}t", x0 + 80, y0 + 34, title, gw - 96, 23, 16, INK, "b", anchor="lm", track=-0.5)
        put(c, f"c4-g{i}s", x0 + 80, y0 + 64, sub, gw - 96, 17, 13, INK_SOFT, "sb", anchor="lm", track=-0.2)

    strip_dark(c, gy0 + 2 * gh + 14 + 16, 70, "본인 명의 차가 아니면 관할 구청 세무부서에 전화로 신청해요", icon="📌",
               bg=SAGE_D, fg=WHITE, size=23, r=18, min_size=16, tag="c4-strip")
    c.save(os.path.join(OUT, "card-4.png"))


# ================================================== 05 — 신청 전 체크
def card5():
    c = Canvas(bg=CREAM)
    chrome(c, 5)
    y = head(c, "🚫", "신청 전 체크 · 자동이체 주의", "자동이체는 안 돼요,", "고지서 와도 직접 낼 것", s1=42, s2=56)

    rows = [
        (False, "정기분 자동이체, 연납에도 될까요?", "안 돼요 · 연납은 자동이체가 적용되지 않아요"),
        (True, "작년에 연납했던 차는 고지서가 자동으로 와요", "별도 신청 없이 1월 중 발송 · 납부는 직접"),
        (True, "신청만 하고 안 내도 가산세는 없어요", "다만 연납은 취소되고 6월·12월 정기분으로 돌아와요"),
        (True, "연세액 10만 원 이하 차는 1월·3월만", "6월에 전액 부과되는 구조라 기회가 두 번이에요"),
        (False, "1월에 새로 산 차·이전 등록 차는 고지서가 안 와요", "처음 연납하는 차는 직접 신청해야 해요"),
    ]
    ry = y + 10
    rh = 106
    for i, (ok, q, a) in enumerate(rows):
        y0 = ry + i * (rh + 12)
        panel(c, ML, y0, MR, y0 + rh, r=18)
        badge_xo(c, ML + 50, y0 + rh / 2, 23, ok)
        put(c, f"c5-q{i}", ML + 96, y0 + 36, q, MR - ML - 124, 25, 17, INK, "b", anchor="lm", track=-0.5)
        put(c, f"c5-a{i}", ML + 96, y0 + 74, a, MR - ML - 124, 21, 15, SAGE_D if ok else TERRA_D, "sb", anchor="lm", track=-0.3)

    strip_dark(c, ry + 5 * (rh + 12) - 12 + 16, 72, "연납은 선택이에요 · 안 해도 불이익은 없어요", icon="✅",
               bg=SAGE_D, fg=WHITE, size=25, r=18, min_size=17, tag="c5-strip")
    c.save(os.path.join(OUT, "card-5.png"))


# ================================================== 06 — 환급·이사·카드
def card6():
    c = Canvas(bg=CREAM)
    chrome(c, 6)
    y = head(c, "🔄", "연납한 뒤에 생기는 일", "팔거나 폐차하면,", "남은 기간 돌려받아요", s1=42, s2=56)

    # 타임라인 3단계
    ty0 = y + 16
    tw = (MR - ML - 52) / 3
    th = 186
    steps = [
        ("1월", "연납 완료", "1년 치 세금을\n미리 냈어요", SAGE_D),
        ("n월", "팔거나 폐차", "이전·말소등록일\n다음 날부터 계산", TERRA),
        ("12월", "잔여 기간 환급", "남은 날만큼\n일할 계산해서 반환", SAGE_D),
    ]
    for i, (mon, title, sub, col) in enumerate(steps):
        x0 = ML + i * (tw + 26)
        c.shadow((x0, ty0, x0 + tw, ty0 + th), 20, blur=12, dy=6, alpha=10)
        c.rrect((x0, ty0, x0 + tw, ty0 + th), 20, fill=WHITE, outline=BORDER, width=1.5)
        c.rrect((x0, ty0, x0 + tw, ty0 + 8), 4, fill=col)
        c.text((x0 + 22, ty0 + 42), mon, F("sb", 21), INK_SOFT, anchor="lm")
        put(c, f"c6-t{i}", x0 + 22, ty0 + 82, title, tw - 40, 28, 19, col, "b", anchor="lm", track=-0.6)
        for j, line in enumerate(sub.split("\n")):
            put(c, f"c6-s{i}{j}", x0 + 22, ty0 + 124 + j * 30, line, tw - 40, 21, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)
        if i < 2:
            ax = x0 + tw + 6
            c.line([(ax, ty0 + th / 2), (ax + 14, ty0 + th / 2)], SAGE_D, 2.6)
            c.poly([(ax + 22, ty0 + th / 2), (ax + 12, ty0 + th / 2 - 7), (ax + 12, ty0 + th / 2 + 7)], SAGE_D)

    # 환급 안내 패널
    ry0 = ty0 + th + 18
    c.rrect((ML, ry0, MR, ry0 + 112), 22, fill=GOLD_L)
    emoji(c, "💰", ML + 44, ry0 + 56, 30)
    put(c, "c6-r1", ML + 86, ry0 + 38, "환급 계좌를 미리 신청해 두면 찾으러 갈 일이 없어요", MR - ML - 110, 25, 17, INK, "b", anchor="lm", track=-0.5)
    put(c, "c6-r2", ML + 86, ry0 + 80, "이전·말소등록일 다음 날 ~ 12월 31일까지 남은 날만큼 일할 계산", MR - ML - 110, 21, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)

    # 두 개 메모
    gy0 = ry0 + 112 + 16
    gw = (MR - ML - 14) / 2
    gh = 204
    # 이사
    panel(c, ML, gy0, ML + gw, gy0 + gh, r=20)
    emoji(c, "🏠", ML + 30, gy0 + 40, 27)
    put(c, "c6-h1", ML + 70, gy0 + 39, "이사해서 등록지를 옮겨도", gw - 92, 22, 16, INK, "b", anchor="lm", track=-0.4)
    put(c, "c6-h2", ML + 26, gy0 + 96, "그 해 자동차세는", gw - 48, 22, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)
    put(c, "c6-h3", ML + 26, gy0 + 136, "다시 부과되지 않아요", gw - 48, 27, 18, SAGE_D, "b", anchor="lm", track=-0.6)
    put(c, "c6-h4", ML + 26, gy0 + 174, "연납한 해에는 한 번만 내요", gw - 48, 18, 13, INK_SOFT, "sb", anchor="lm", track=-0.2)

    rx0 = ML + gw + 14
    panel(c, rx0, gy0, MR, gy0 + gh, r=20)
    emoji(c, "💳", rx0 + 30, gy0 + 40, 27)
    put(c, "c6-c1", rx0 + 70, gy0 + 39, "카드로 낼 계획이라면", gw - 92, 22, 16, INK, "b", anchor="lm", track=-0.4)
    put(c, "c6-c2", rx0 + 26, gy0 + 92, "서울 이택스 공지에 카드사별", gw - 48, 19, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)
    put(c, "c6-c3", rx0 + 26, gy0 + 124, "부분 무이자 할부가 있어요", gw - 48, 21, 15, TERRA_D, "b", anchor="lm", track=-0.4)
    put(c, "c6-c4", rx0 + 26, gy0 + 158, "앞 1~6개월은 이자 부담", gw - 48, 18, 13, INK_SOFT, "sb", anchor="lm", track=-0.2)
    put(c, "c6-c5", rx0 + 26, gy0 + 182, "카드 포인트·마일리지 적립은 제외", gw - 48, 18, 13, INK_SOFT, "sb", anchor="lm", track=-0.2)

    strip_dark(c, gy0 + gh + 16, 70, "2027년 1월 카드사 부분 무이자 할부는 서울시 이택스 공지 기준이에요", icon="📌",
               bg=SAGE_D, fg=WHITE, size=21, r=18, min_size=15, tag="c6-strip")
    c.save(os.path.join(OUT, "card-6.png"))


# ================================================== 미리보기 (3×2)
def build_preview():
    names = [f"card-{i}.png" for i in range(1, 7)]
    imgs = [Image.open(os.path.join(OUT, n)) for n in names]
    cw = ch = 700
    pad = 26
    cols, rows = 3, 2
    sheet = Image.new("RGB", (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1)), CREAM_D)
    for idx, im in enumerate(imgs):
        r, col = divmod(idx, cols)
        sheet.paste(im.resize((cw, ch), Image.Resampling.LANCZOS),
                    (pad + col * (cw + pad), pad + r * (ch + pad)))
    sheet.save(os.path.join(OUT, "preview.png"))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    card1(); card2(); card3(); card4(); card5(); card6(); build_preview()
    if WARN:
        print("\n".join(WARN))
    else:
        print("no layout warnings")
    print("DONE car-tax 6 cards + preview ->", OUT)
