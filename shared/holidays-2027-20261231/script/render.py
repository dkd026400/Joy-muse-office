# -*- coding: utf-8 -*-
"""2027년 공휴일·대체공휴일 총정리 — 카드뉴스 6장 (1080x1080)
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

OUT = "/workspace/downloads/holidays-2027-20261231"

# ---------- 팔레트 ----------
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


def num_circle(c, cx, cy, r, num, fill, fg=WHITE, size=None):
    c.circle(cx, cy, r, fill=fill)
    c.text((cx, cy + 1), str(num), F("b", size or int(r * 1.08)), fg, anchor="mm")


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


def badge_ox(c, cx, cy, r, ok):
    bg = SAGE_D if ok else TERRA
    c.circle(cx, cy, r, fill=bg)
    if ok:
        c.line([(cx - r * 0.42, cy + r * 0.02), (cx - r * 0.08, cy + r * 0.36), (cx + r * 0.44, cy - r * 0.34)], WHITE, 3.2)
    else:
        c.line([(cx - r * 0.36, cy - r * 0.36), (cx + r * 0.36, cy + r * 0.36)], WHITE, 3.2)
        c.line([(cx + r * 0.36, cy - r * 0.36), (cx - r * 0.36, cy + r * 0.36)], WHITE, 3.2)


# ================================================== 01 — 표지
def card1():
    c = Canvas(bg=CREAM)
    chrome(c, 1)
    y = head(c, "📅", "2027년 · 우주항공청 월력요항 기준", "2027년 공휴일,", "이 한 장으로 정리", s1=42, s2=58)

    # 히어로 — 72일 / 119일
    hy0, hy1 = y + 14, y + 14 + 164
    c.shadow((ML, hy0, MR, hy1), 26, blur=14, dy=7, alpha=14)
    c.rrect((ML, hy0, MR, hy1), 26, fill=SAGE_D)
    midx = (ML + MR) / 2
    c.line([(midx, hy0 + 30), (midx, hy1 - 30)], SAGE_M, 1.6)
    c.text((ML + 34, hy0 + 44), "관공서 공휴일", F("sb", 25), SAGE_L, anchor="lm")
    c.tracked((ML + 32, hy0 + 100), "72일", F("b", 66), MUSTARD, track=-1.4)
    c.text((midx + 34, hy0 + 44), "주 5일제 휴일", F("sb", 25), SAGE_L, anchor="lm")
    c.tracked((midx + 32, hy0 + 100), "119일", F("b", 66), WHITE, track=-1.4)

    # 3 타일
    tiles = [
        ("3일 이상 연휴", "10번", "1월부터 12월까지", SAGE_D),
        ("대체공휴일", "7일", "2/9 · 5/3 · 7/19 …", TERRA),
        ("가장 긴 연휴", "4일", "설 연휴 2/6~2/9", SAGE_D),
    ]
    gap = 14
    tw = (MR - ML - gap * 2) / 3
    ty0, th = hy1 + 24, 142
    for i, (label, value, sub, col) in enumerate(tiles):
        x0 = ML + i * (tw + gap)
        x1 = x0 + tw
        panel(c, x0, ty0, x1, ty0 + th, r=20)
        c.rrect((x0 + 20, ty0, x0 + 76, ty0 + 7), 4, fill=col)
        put(c, f"c1-lab{i}", x0 + 20, ty0 + 40, label, tw - 34, 24, 18, INK_SOFT, "sb", anchor="lm", track=-0.5)
        txt(c, f"c1-val{i}", x0 + 18, ty0 + 84, value, 44, col, "b", anchor="lm", track=-1.0, maxw=tw - 30)
        put(c, f"c1-sub{i}", x0 + 20, ty0 + 120, sub, tw - 30, 19, 15, INK_SOFT, "sb", anchor="lm", track=-0.4)

    # 안내 박스
    ny0 = ty0 + th + 22
    c.rrect((ML, ny0, MR, ny0 + 118), 20, fill=SAGE_L)
    emoji(c, "📌", ML + 40, ny0 + 40, 24)
    put(c, "c1-note1", ML + 70, ny0 + 38, "노동절(5/1)·제헌절(7/17)이 공휴일이 된 해", MR - ML - 96, 27, 20, SAGE_D, "b", anchor="lm", track=-0.6)
    put(c, "c1-note2", ML + 70, ny0 + 80, "둘 다 토요일이라 월요일에 대체공휴일이 붙어요", MR - ML - 96, 22, 17, INK_SOFT, "sb", anchor="lm", track=-0.3)

    strip_dark(c, ny0 + 118 + 20, 76, "2026년 휴일 120일 → 2027년 119일", icon="✅", tag="c1-strip")
    c.text((ML, 1002), "출처: 우주항공청 「2027년 월력요항」(2026-06-29) · 확인 2026-12-31", F("m", 19), INK_MUTE)
    c.save(os.path.join(OUT, "card-1.png"))


# ================================================== 02 — 핵심 숫자 3개
def card2():
    c = Canvas(bg=CREAM)
    chrome(c, 2)
    y = head(c, "🔢", "핵심 숫자 3가지 · 2027년", "숫자 세 개로", "끝내는 2027년", s1=44, s2=58)

    rows = [
        ("72일", TERRA, "관공서 공휴일", "일요일 52일 + 24일 - 겹친 4일"),
        ("119일", SAGE_D, "주 5일제 휴일", "토요일 더한 124일 - 겹침 5일"),
        ("10번", SAGE_D, "3일 이상 연휴", "가장 긴 건 설 연휴 4일(2/6~2/9)"),
    ]
    ry0, rh, rgap = y + 16, 164, 16
    for i, (num, col, title, desc) in enumerate(rows):
        y0 = ry0 + i * (rh + rgap)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=24)
        c.rrect((ML + 4, y0 + 4, ML + 300, y1 - 4), 20, fill=col)
        c.tracked((ML + 152, (y0 + y1) / 2 - 22), num, F("b", 62), WHITE, track=-1.6, anchor="cm")
        tx = ML + 336
        put(c, f"c2-t{i}", tx, y0 + 58, title, MR - tx - 28, 34, 24, INK, "b", anchor="lm", track=-0.8)
        put(c, f"c2-d{i}", tx, y0 + 110, desc, MR - tx - 28, 25, 18, INK_SOFT, "sb", anchor="lm", track=-0.4)

    ny0 = ry0 + 3 * (rh + rgap) - rgap + 24
    c.rrect((ML, ny0, MR, ny0 + 92), 20, fill=GOLD_L)
    emoji(c, "📌", ML + 40, ny0 + 46, 26)
    put(c, "c2-note1", ML + 76, ny0 + 32, "2026년 휴일은 120일 → 2027년은 119일", MR - ML - 100, 27, 20, INK, "b", anchor="lm", track=-0.6)
    put(c, "c2-note2", ML + 76, ny0 + 66, "공휴일 수는 72일 그대로, 휴일만 하루 줄었어요", MR - ML - 100, 21, 16, INK_SOFT, "sb", anchor="lm", track=-0.3)
    c.save(os.path.join(OUT, "card-2.png"))


# ================================================== 03 — 상반기 주요 연휴
def card3():
    c = Canvas(bg=CREAM)
    chrome(c, 3)
    y = head(c, "🌱", "상반기 · 3일 이상 연휴 4번", "1월부터 6월까지,", "3일 이상 연휴", s1=44, s2=58)

    rows = [
        ("1/1~1/3", "금~일", "신정", "3일", SAGE_D),
        ("2/6~2/9", "토~화", "설날", "4일", TERRA),
        ("2/27~3/1", "토~월", "삼일절", "3일", SAGE_D),
        ("5/1~5/3", "토~월", "노동절", "3일", SAGE_D),
    ]
    ry0, rh, rgap = y + 14, 108, 13
    for i, (date, day, name, days, col) in enumerate(rows):
        y0 = ry0 + i * (rh + rgap)
        y1 = y0 + rh
        cy = (y0 + y1) / 2
        panel(c, ML, y0, MR, y1, r=20, fill=(255, 250, 244) if col == TERRA else WHITE,
              outline=(240, 205, 195) if col == TERRA else BORDER)
        c.rrect((ML, y0 + 10, ML + 8, y1 - 10), 4, fill=col)
        put(c, f"c3-date{i}", ML + 28, cy, date, 265, 36, 24, INK, "b", anchor="lm", track=-0.8)
        txt(c, f"c3-day{i}", ML + 300, cy + 1, day, 24, INK_SOFT, "sb", anchor="lm", track=-0.4, maxw=120)
        put(c, f"c3-name{i}", ML + 430, cy, name, 230, 32, 22, INK, "b", anchor="lm", track=-0.8)
        pill(c, MR - 22, cy, days, WHITE, col, size=26, pad=20, h=52, anchor="rm", weight="b")

    # 그 밖의 상반기 공휴일
    ny0 = ry0 + 4 * (rh + rgap) - rgap + 22
    c.rrect((ML, ny0, MR, ny0 + 130), 20, fill=SAGE_L)
    c.text((ML + 28, ny0 + 34), "그 밖의 상반기 공휴일", F("sb", 22), SAGE_D, anchor="lm")
    put(c, "c3-n1", ML + 28, ny0 + 72, "5/5(수) 어린이날 · 5/13(목) 부처님오신날", MR - ML - 56, 25, 18, INK, "b", anchor="lm", track=-0.5)
    put(c, "c3-n2", ML + 28, ny0 + 106, "6/6(일) 현충일 — 일요일인데 대체공휴일 없음", MR - ML - 56, 22, 17, TERRA_D, "b", anchor="lm", track=-0.4)

    strip_dark(c, ny0 + 130 + 20, 76, "가장 긴 연휴는 설날 4일 (2/6~2/9)", icon="🎉", tag="c3-strip")
    c.save(os.path.join(OUT, "card-3.png"))


# ================================================== 04 — 하반기 주요 연휴
def card4():
    c = Canvas(bg=CREAM)
    chrome(c, 4)
    y = head(c, "🍂", "하반기 · 3일 이상 연휴 6번", "7월부터 12월까지,", "3일 이상 연휴", s1=44, s2=58)

    rows = [
        ("7/17~7/19", "토~월", "제헌절", "3일"),
        ("8/14~8/16", "토~월", "광복절", "3일"),
        ("9/14~9/16", "화~목", "추석", "3일"),
        ("10/2~10/4", "토~월", "개천절", "3일"),
        ("10/9~10/11", "토~월", "한글날", "3일"),
        ("12/25~12/27", "토~월", "성탄절", "3일"),
    ]
    ry0, rh, rgap = y + 10, 88, 10
    for i, (date, day, name, days) in enumerate(rows):
        y0 = ry0 + i * (rh + rgap)
        y1 = y0 + rh
        cy = (y0 + y1) / 2
        panel(c, ML, y0, MR, y1, r=18)
        c.rrect((ML, y0 + 10, ML + 8, y1 - 10), 4, fill=SAGE_D)
        put(c, f"c4-date{i}", ML + 26, cy, date, 290, 32, 22, INK, "b", anchor="lm", track=-0.8)
        txt(c, f"c4-day{i}", ML + 330, cy + 1, day, 23, INK_SOFT, "sb", anchor="lm", track=-0.4, maxw=110)
        put(c, f"c4-name{i}", ML + 460, cy, name, 220, 30, 22, INK, "b", anchor="lm", track=-0.8)
        pill(c, MR - 20, cy, days, SAGE_D, SAGE_L, size=23, pad=16, h=44, anchor="rm", weight="b")

    strip_dark(c, ry0 + 6 * (rh + rgap) - rgap + 18, 74, "10월엔 3일 연휴가 두 번이나 있어요!", icon="✅", tag="c4-strip")
    c.save(os.path.join(OUT, "card-4.png"))


# ================================================== 05 — 대체공휴일 기준·주의
def card5():
    c = Canvas(bg=CREAM)
    chrome(c, 5)
    y = head(c, "🔁", "대체공휴일 · 2027년 7일", "언제 생기고,", "언제 없나요", s1=44, s2=58)

    rules = [
        (True, "국경일·부처님오신날·노동절·어린이날·성탄절", "토요일·일요일과 겹치면 대체공휴일"),
        (True, "설날·추석 연휴", "일요일과 겹칠 때만 대체공휴일"),
        (False, "1월 1일 · 현충일", "대체공휴일이 없어요"),
    ]
    ry0, rh, rgap = y + 12, 96, 10
    for i, (ok, title, sub) in enumerate(rules):
        y0 = ry0 + i * (rh + rgap)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=20)
        badge_ox(c, ML + 52, (y0 + y1) / 2, 24, ok)
        put(c, f"c5-t{i}", ML + 96, y0 + 36, title, MR - ML - 130, 26, 19, INK, "b", anchor="lm", track=-0.6)
        put(c, f"c5-s{i}", ML + 96, y0 + 68, sub, MR - ML - 130, 21, 16, SAGE_D if ok else TERRA_D, "sb", anchor="lm", track=-0.3)

    # 2027 대체공휴일 7일
    by0 = ry0 + 3 * (rh + rgap) - rgap + 20
    c.text((ML + 4, by0 + 20), "2027년 대체공휴일 7일", F("b", 26), INK, anchor="lm")
    chips = ["2/9(화)", "5/3(월)", "7/19(월)", "8/16(월)", "10/4(월)", "10/11(월)", "12/27(월)"]
    gap = 8
    cw = (MR - ML - gap * 6) / 7
    cy0 = by0 + 42
    for i, s in enumerate(chips):
        x0 = ML + i * (cw + gap)
        c.rrect((x0, cy0, x0 + cw, cy0 + 60), 14, fill=SAGE_L)
        put(c, f"c5-chip{i}", x0 + cw / 2, cy0 + 30, s, cw - 12, 22, 15,
            SAGE_D, "b", anchor="mm", track=-0.4)

    wy0 = cy0 + 60 + 20
    c.rrect((ML, wy0, MR, wy0 + 118), 22, fill=TERRA_L, outline=(240, 200, 190), width=1.5)
    emoji(c, "⚠️", ML + 40, wy0 + 38, 24)
    put(c, "c5-w1", ML + 72, wy0 + 36, "5인 미만 사업장은 유급휴일 의무가 없어요", MR - ML - 96, 26, 19, TERRA_D, "b", anchor="lm", track=-0.5)
    put(c, "c5-w2", ML + 72, wy0 + 76, "회사 취업규칙·근무표 확인, 임시공휴일 지정 시 변동", MR - ML - 96, 21, 16, INK_SOFT, "sb", anchor="lm", track=-0.3)

    strip_dark(c, wy0 + 118 + 20, 76, "현충일(6/6)은 일요일인데 대체공휴일이 없어요", icon="📌", tag="c5-strip")
    c.save(os.path.join(OUT, "card-5.png"))


# ================================================== 06 — 연차 추천
def card6():
    c = Canvas(bg=CREAM)
    chrome(c, 6)
    y = head(c, "🏖️", "연차 1~2일 추천 구간", "1~2일만 써서", "길게 쉬는 법", s1=44, s2=58)

    rows = [
        ("2/5(금) 1일", "2/5~2/9", "5일", False),
        ("5/4(화) 1일", "5/1~5/5", "5일", False),
        ("7/20(화) 1일", "7/17~7/21", "5일", False),
        ("8/13(금) 1일", "8/13~8/16", "4일", False),
        ("9/13(월)·9/17(금) 2일", "9/11~9/19", "9일", True),
        ("12/24(금) 1일", "12/24~12/27", "4일", False),
    ]
    ry0, rh, rgap = y + 12, 88, 10
    for i, (use, span, days, hi) in enumerate(rows):
        y0 = ry0 + i * (rh + rgap)
        y1 = y0 + rh
        cy = (y0 + y1) / 2
        panel(c, ML, y0, MR, y1, r=18,
              fill=(255, 246, 240) if hi else WHITE,
              outline=(236, 170, 158) if hi else BORDER,
              sw=2.0 if hi else 1.5)
        c.rrect((ML, y0 + 10, ML + 8, y1 - 10), 4, fill=TERRA if hi else SAGE_D)
        put(c, f"c6-use{i}", ML + 26, cy, use, 400, 27, 19, INK, "b", anchor="lm", track=-0.6)
        put(c, f"c6-span{i}", ML + 470, cy, span, 210, 27, 19, INK_SOFT, "b", anchor="lm", track=-0.6)
        pill(c, MR - 20, cy, days, WHITE if hi else SAGE_D, TERRA if hi else SAGE_L,
             size=25, pad=18, h=48, anchor="rm", weight="b")

    sy = ry0 + 6 * (rh + rgap) - rgap + 16
    strip_dark(c, sy, 74, "10/5~10/8 나흘 쓰면 10/2~10/11 10일!", icon="✨", tag="c6-strip")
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
    print("DONE holidays-2027 6 cards + preview ->", OUT)
