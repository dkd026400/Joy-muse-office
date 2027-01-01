# -*- coding: utf-8 -*-
"""2027 설 민생지원금 지역별 총정리 — 카드뉴스 6장 (1080x1080 · 로컬 전용)
브랜드 색감: 크림 #FBF7F2 · 딥 그린 #44604B · 테라코타 #BA302A · 머스터드 #FFE15C
"""
import os
import sys
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from base import Canvas, F, S, W, H  # noqa: E402
from kit import text_fit  # noqa: E402

OUT = "/workspace/downloads/seol-support-2027-20261229"

# ---------- 팔레트 ----------
CREAM     = (251, 247, 242)
CREAM_D   = (242, 236, 226)
WHITE     = (255, 254, 251)
INK       = (43, 52, 47)
INK_SOFT  = (98, 110, 102)
INK_MUTE  = (140, 150, 143)
SAGE      = (127, 157, 131)
SAGE_D    = (68, 96, 75)      # #44604B 딥 그린
SAGE_M    = (168, 189, 168)
SAGE_L    = (228, 236, 224)
SAGE_XL   = (240, 245, 236)
CORAL     = (226, 106, 92)
CORAL_D   = (192, 74, 62)
CORAL_L   = (251, 230, 225)
GOLD      = (207, 155, 78)
GOLD_L    = (247, 236, 214)
TERRA     = (186, 48, 42)     # #BA302A 테라코타
TERRA_D   = (146, 36, 32)
TERRA_L   = (251, 232, 228)
MUSTARD   = (255, 225, 92)    # #FFE15C
BORDER    = (232, 226, 214)

EMOJI_FONT_PATH = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
ML, MR = 76, 1004
TOTAL = 6
WARN = []


# ================================================== 헬퍼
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
        a = {"lm": "lm", "rm": "rm", "mm": "mm", "la": "la", "ra": "ra", "ma": "ma"}[anchor]
        c.tracked((x, y), s, f, fill, track=track, anchor=a)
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
    c.tracked((ML, 52), "조이의 생활정보 노트", F("m", 21), INK_MUTE, track=-0.6, stroke_w=0.15)
    c.text((MR, 52), f"{n:02d} / {TOTAL:02d}", F("sb", 21), INK_MUTE, anchor="ra", stroke_w=0.15)


def head(c, icon_ch, eyebrow_txt, line1, line2, s1=44, s2=58):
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
        fm = F("b", size)
        w = c.tw(s, fm)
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


# ================================================== 01 — 한눈에 (전 국민 X · 지자체별 10~30만)
def card1():
    c = Canvas(bg=CREAM)
    chrome(c, 1)
    y = head(c, "🧧", "2027 설(2.7) 앞두고 · 확인 12.29", "2027 설 민생지원금,", "지자체별 10~30만 원", s1=42, s2=58)

    # 히어로 — 전 국민 지급 아님
    hy0, hy1 = y + 14, y + 14 + 152
    c.shadow((ML, hy0, MR, hy1), 26, blur=14, dy=7, alpha=14)
    c.rrect((ML, hy0, MR, hy1), 26, fill=SAGE_D)
    emoji(c, "❌", ML + 50, hy0 + 46, 30)
    c.text((ML + 82, hy0 + 46), "전 국민에게 주는 돈?", F("sb", 28), SAGE_L, anchor="lm")
    c.tracked((ML + 32, hy0 + 80), "아니에요 · 시·군 자체 예산", F("b", 52), WHITE, track=-1.4)

    # 확정 5곳 타일
    tiles = [
        ("정읍시", "30만", "1/11~2/5", TERRA),
        ("기장군", "30만", "2/1~4/2", TERRA),
        ("성주군", "20만", "1/18~2/5", SAGE_D),
        ("의령군", "10만", "1/11~2/5", SAGE_D),
        ("무안군", "10만", "12/28~31", SAGE_D),
    ]
    gap = 12
    tw = (MR - ML - gap * 4) / 5
    ty0, th = hy1 + 28, 176
    for i, (name, amt, when, col) in enumerate(tiles):
        x0 = ML + i * (tw + gap)
        x1 = x0 + tw
        panel(c, x0, ty0, x1, ty0 + th, r=20)
        c.rrect((x0 + 20, ty0, x0 + 76, ty0 + 7), 4, fill=col)
        put(c, f"c1-name{i}", x0 + 20, ty0 + 42, name, tw - 34, 25, 19, INK_SOFT, "sb", anchor="lm", track=-0.6)
        txt(c, f"c1-amt{i}", x0 + 18, ty0 + 96, amt, 46, col, "b", anchor="lm", track=-1.0, maxw=tw - 30)
        put(c, f"c1-when{i}", x0 + 20, ty0 + 140, when, tw - 30, 20, 16, INK_SOFT, "sb", anchor="lm", track=-0.4)

    # 두 칸 — 기준일 / 지급 수단
    py0, ph = ty0 + th + 24, 130
    pw = (MR - ML - 16) / 2
    panel(c, ML, py0, ML + pw, py0 + ph, r=20)
    c.text((ML + 24, py0 + 40), "기준일", F("sb", 24), INK_SOFT, anchor="lm")
    put(c, "c1-base", ML + 24, py0 + 84, "그날부터 신청일까지 계속 거주", pw - 44, 28, 20, INK, "b", anchor="lm", track=-0.8)
    rx = ML + pw + 16
    panel(c, rx, py0, rx + pw, py0 + ph, r=20)
    c.text((rx + 24, py0 + 40), "지급 수단", F("sb", 24), INK_SOFT, anchor="lm")
    put(c, "c1-pay", rx + 24, py0 + 84, "선불카드 · 지역상품권", pw - 44, 28, 20, INK, "b", anchor="lm", track=-0.8)

    strip_dark(c, py0 + ph + 26, 80,
               [("설 2월 7일", F("b", 28), MUSTARD), ("   ·   ", F("b", 28), SAGE_M),
                ("정읍·의령 1월 11일 시작", F("b", 28), WHITE)],
               icon="📌", size=28, tag="c1-strip")
    c.save(os.path.join(OUT, "card-1.png"))


# ================================================== 02 — 확정 5곳 비교표
def card2():
    c = Canvas(bg=CREAM)
    chrome(c, 2)
    y = head(c, "💰", "확정된 5곳 · 2026.12.29 확인", "금액·신청 기간,", "한 표로 비교", s1=44, s2=58)

    cols = [(ML + 14, "지역"), (ML + 236, "1인 금액"), (ML + 462, "신청 기간"), (ML + 700, "사용 기한")]
    hy = y + 18
    c.rrect((ML, hy, MR, hy + 50), 14, fill=SAGE_L)
    for cx, label in cols:
        c.text((cx, hy + 25), label, F("sb", 21), SAGE_D, anchor="lm")

    rows = [
        ("정읍시", "12/31", "30만 원", "1/11~2/5", "5/31까지", "선불카드", TERRA),
        ("기장군", "12/18", "30만 원", "2/1~4/2", "8/31·9/30 상이", "농협 선불카드·공고 확인", TERRA),
        ("성주군", "1/7", "20만 원", "1/18~2/5", "6/30까지", "성주사랑카드", SAGE_D),
        ("의령군", "11/30", "10만 원", "1/11~2/5", "5/31까지", "지류 상품권", SAGE_D),
        ("무안군", "12/3", "10만 원", "12/28~31", "6/30까지", "지류 상품권", SAGE_D),
    ]
    ry0, rh, rgap = hy + 62, 100, 10
    for i, (name, base, amt, period, use, means, col) in enumerate(rows):
        y0 = ry0 + i * (rh + rgap)
        y1 = y0 + rh
        cy = (y0 + y1) / 2
        panel(c, ML, y0, MR, y1, r=18)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        c.text((ML + 26, cy - 18), name, F("b", 30), INK, anchor="lm")
        put(c, f"c2-base{i}", ML + 26, cy + 20, f"기준일 {base}", 170, 19, 15, INK_SOFT, "sb", anchor="lm", track=-0.4)
        c.text((ML + 236, cy - 1), amt, F("b", 38), col, anchor="lm")
        c.text((ML + 462, cy - 1), period, F("b", 30), INK, anchor="lm")
        c.text((ML + 700, cy - 16), use, F("b", 27), INK, anchor="lm")
        put(c, f"c2-means{i}", ML + 700, cy + 20, means, 290, 19, 15, INK_SOFT, "sb", anchor="lm", track=-0.4)

    sy = ry0 + 5 * (rh + rgap) - rgap + 20
    c.rrect((ML, sy, MR, sy + 62), 16, fill=SAGE_L)
    emoji(c, "📌", ML + 36, sy + 31, 22)
    put(c, "c2-note", ML + 62, sy + 30, "기준일~신청일 계속 거주 · 소득·재산·나이 무관", MR - ML - 86, 24, 18, SAGE_D, "b", anchor="lm", track=-0.6)
    c.save(os.path.join(OUT, "card-2.png"))


# ================================================== 03 — 정읍·의령 5부제 요일표
def card3():
    c = Canvas(bg=CREAM)
    chrome(c, 3)
    y = head(c, "🗓️", "1/11~15 첫 주 · 출생연도 끝자리", "정읍시·의령군,", "가는 날이 달라요", s1=44, s2=58)

    days = ["1/11 (월)", "1/12 (화)", "1/13 (수)", "1/14 (목)", "1/15 (금)"]
    jeong = ["5 · 0", "4 · 9", "3 · 8", "2 · 7", "1 · 6"]
    uir = ["1 · 6", "2 · 7", "3 · 8", "4 · 9", "5 · 0"]

    pw = (MR - ML - 20) / 2
    py0 = y + 16
    for k, (tname, amt, vals, col) in enumerate([("정읍시", "30만 원", jeong, SAGE_D), ("의령군", "10만 원", uir, TERRA)]):
        x0 = ML + k * (pw + 20)
        x1 = x0 + pw
        c.shadow((x0, py0, x1, py0 + 470), 22, blur=14, dy=7, alpha=10)
        c.rrect((x0, py0, x1, py0 + 470), 22, fill=WHITE, outline=BORDER, width=1.5)
        c.rrect((x0, py0, x1, py0 + 70), 22, fill=col)
        c.rect((x0, py0 + 46, x1, py0 + 70), fill=col)
        c.text((x0 + 24, py0 + 35), tname, F("b", 30), WHITE, anchor="lm")
        c.text((x1 - 24, py0 + 35), amt, F("sb", 24), MUSTARD, anchor="rm")
        for i, (d, v) in enumerate(zip(days, vals)):
            ry = py0 + 78 + i * 76
            cy = ry + 38
            if i < 4:
                dashed_hr(c, x0 + 22, x1 - 22, ry + 75, BORDER, 1.4, 8, 6)
            c.text((x0 + 24, cy), d, F("sb", 25), INK_SOFT, anchor="lm")
            c.text((x1 - 24, cy - 1), v, F("b", 40), col, anchor="rm")

    # 예시 한 줄
    ey = py0 + 470 + 14
    c.rrect((ML, ey, MR, ey + 54), 16, fill=GOLD_L)
    emoji(c, "📌", ML + 36, ey + 27, 22)
    put(c, "c3-ex", ML + 62, ey + 26, "1990년생(끝자리 0) → 정읍 11일(월) · 의령 15일(금)", MR - ML - 84, 23, 17, INK, "b", anchor="lm", track=-0.4)

    strip_dark(c, ey + 68, 78, "1/18(월)부터는 출생연도와 상관없이 신청", icon="✅",
               bg=SAGE_D, fg=WHITE, size=26, r=18, min_size=19, tag="c3-strip")
    c.save(os.path.join(OUT, "card-3.png"))


# ================================================== 04 — 기장·성주·무안 일정
def card4():
    c = Canvas(bg=CREAM)
    chrome(c, 4)
    y = head(c, "📍", "기장군 · 성주군 · 무안군", "세 곳 일정,", "이렇게 됩니다", s1=44, s2=58)

    blocks = [
        ("기장군", "30만 원", TERRA, [
            ("신청 2/1~4/2 · 기준일 12/18", INK, 30, "b"),
            ("농협 선불카드 · 기장군 내 사용", INK_SOFT, 23, "sb"),
            ("사용 8/31·9/30 상이 · 공고 확인", INK_SOFT, 23, "sb"),
            ("접수·요일제는 군청 별도 안내", TERRA_D, 23, "b"),
        ]),
        ("성주군", "20만 원", SAGE_D, [
            ("신청 1/18~2/5 · 기준일 1/7", INK, 30, "b"),
            ("성주사랑카드·선불카드 · 연매출 30억↓", INK_SOFT, 23, "sb"),
            ("사용 6/30까지 · 신생아도 포함", INK_SOFT, 23, "sb"),
            ("지급 기간 출생신고 아기도 대상", TERRA_D, 23, "b"),
        ]),
        ("무안군", "10만 원", SAGE_D, [
            ("현장 12/28~31 · 미수령 1/4~29 방문", INK, 30, "b"),
            ("기준일 12/3 · 지류 무안사랑상품권", INK_SOFT, 23, "sb"),
            ("사용 6/30까지 · 세대주 원칙", INK_SOFT, 23, "sb"),
            ("남악·오룡은 남악복합주민센터", TERRA_D, 23, "b"),
        ]),
    ]
    by0, bh, bg_ = y + 14, 180, 14
    for i, (name, amt, col, lines_) in enumerate(blocks):
        y0 = by0 + i * (bh + bg_)
        y1 = y0 + bh
        panel(c, ML, y0, MR, y1, r=22)
        c.rrect((ML + 2, y0 + 2, ML + 232, y1 - 2), 20, fill=col)
        c.text((ML + 30, y0 + 54), name, F("sb", 27), (235, 240, 230) if col == SAGE_D else (255, 228, 222), anchor="lm")
        c.text((ML + 30, y0 + 112), amt, F("b", 46), WHITE, anchor="lm", stroke_w=0.0)
        tx = ML + 258
        for j, (s, fcol, size, wt) in enumerate(lines_):
            yy = y0 + 36 + j * 39
            put(c, f"c4-{i}-{j}", tx, yy, s, MR - tx - 22, size, 19, fcol, wt, anchor="lm", track=-0.6)

    strip_dark(c, by0 + 3 * (bh + bg_) - bg_ + 18, 76, "금액·기간이 다르니 내 지역부터 확인!", icon="🔎",
               bg=SAGE_L, fg=SAGE_D, size=26, r=18, min_size=19, tag="c4-strip")
    c.save(os.path.join(OUT, "card-4.png"))


# ================================================== 05 — 예산 의결·공고 전
def card5():
    c = Canvas(bg=CREAM)
    chrome(c, 5)
    y = head(c, "⚠️", "확정 아님 · 기준일·신청일 미확정", "예산만 통과,", "공고 전인 4곳", s1=44, s2=58)

    rows = [
        ("횡성군", "20만 원", "12/18 의결 · 1월 중 신청 계획", SAGE_D),
        ("장성군", "20만 원", "12/18 의결 · 설 전 지급 목표", SAGE_D),
        ("당진시", "17만 원", "12/24 의결 · 당초 30만→17만", TERRA),
        ("철원군", "30만 원 추진", "12/21 의결 · 세부 공고 전", SAGE_D),
    ]
    ry0, rh, gap = y + 14, 104, 12
    for i, (name, amt, note, col) in enumerate(rows):
        y0 = ry0 + i * (rh + gap)
        y1 = y0 + rh
        cy = (y0 + y1) / 2
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        c.text((ML + 26, cy - 18), name, F("b", 30), INK, anchor="lm")
        put(c, f"c5-note{i}", ML + 26, cy + 20, note, 560, 22, 17, INK_SOFT, "sb", anchor="lm", track=-0.4)
        c.text((ML + 520, cy - 1), amt, F("b", 36), col, anchor="lm")
        pill(c, MR - 20, cy, "미확정", TERRA_D, TERRA_L, size=20, pad=14, h=34, anchor="rm")

    wy0 = ry0 + 4 * (rh + gap) - gap + 20
    wy1 = wy0 + 156
    c.shadow((ML, wy0, MR, wy1), 24, blur=14, dy=7, alpha=12)
    c.rrect((ML, wy0, MR, wy1), 24, fill=TERRA_L, outline=(240, 200, 190), width=1.5)
    pill(c, ML + 28, wy0 + 42, "공고가 나와야 확정", WHITE, TERRA, size=22, pad=16, h=38)
    c.tracked((ML + 28, wy0 + 90), "기준일·신청 기간은 아직 몰라요", F("b", 40), TERRA_D, track=-1.2)

    strip_dark(c, wy1 + 20, 74, "추진·의결 금액이 달라질 수 있어요 · 당진 30만→17만 원", icon="📌",
               bg=SAGE_D, fg=WHITE, size=25, r=18, min_size=18, tag="c5-strip")
    c.save(os.path.join(OUT, "card-5.png"))


# ================================================== 06 — 내 지역 확인 3단계 & 주의
def card6():
    c = Canvas(bg=CREAM)
    chrome(c, 6)
    y = head(c, "🔎", "내 지역은? · 확인 3단계", "내 지역 지원금,", "이렇게 확인하세요", s1=44, s2=56)

    steps = [
        ("1", "시·군청 누리집 공지", "'민생지원금' 검색해 보기", SAGE_D),
        ("2", "주소지 행정복지센터", "기준일·신청 기간 전화 문의", SAGE_D),
        ("3", "지역사랑상품권 앱", "가맹점·잔액 확인", TERRA),
    ]
    sy0, sh, sgap = y + 12, 120, 12
    for i, (num, title, sub, col) in enumerate(steps):
        y0 = sy0 + i * (sh + sgap)
        y1 = y0 + sh
        cy = (y0 + y1) / 2
        panel(c, ML, y0, MR, y1, r=20)
        num_circle(c, ML + 56, cy, 32, num, col, WHITE, 34)
        c.text((ML + 104, cy - 25), title, F("b", 32), INK, anchor="lm")
        put(c, f"c6-sub{i}", ML + 104, cy + 22, sub, MR - ML - 130, 25, 18, col, "b", anchor="lm", track=-0.6)

    # 주의 박스 1 — 서울·경기도 등
    ny0 = sy0 + 3 * (sh + sgap) - sgap + 20
    c.rrect((ML, ny0, MR, ny0 + 92), 20, fill=GOLD_L)
    emoji(c, "🤔", ML + 44, ny0 + 46, 28)
    put(c, "c6-note1", ML + 78, ny0 + 32, "서울·경기도 등은 확인된 곳 없음", MR - ML - 100, 27, 20, INK, "b", anchor="lm", track=-0.6)
    put(c, "c6-note1b", ML + 78, ny0 + 66, "없는 게 아니라, 확인된 게 없다는 뜻이에요", MR - ML - 100, 21, 16, INK_SOFT, "sb", anchor="lm", track=-0.3)

    # 주의 박스 2 — 강릉 마감(2026-12-31 18:00 완료)
    ny1 = ny0 + 92 + 10
    c.rrect((ML, ny1, MR, ny1 + 70), 20, fill=TERRA_L)
    emoji(c, "⏰", ML + 44, ny1 + 35, 26)
    put(c, "c6-note2", ML + 78, ny1 + 34, "강릉시 10만 원 · 12/31 오후 6시 마감됐어요", MR - ML - 100, 26, 19, TERRA_D, "b", anchor="lm", track=-0.5)

    strip_dark(c, ny1 + 70 + 18, 76, "사용 기한 지나면 못 써요 · 기한 꼭 메모!", icon="📌",
               bg=SAGE_D, fg=WHITE, size=25, r=18, min_size=18, tag="c6-strip")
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
    card1(); card2(); card3(); card4(); card5(); card6(); build_preview()
    if WARN:
        print("\n".join(WARN))
    else:
        print("no layout warnings")
    print("DONE seol-support-2027 6 cards + preview ->", OUT)
