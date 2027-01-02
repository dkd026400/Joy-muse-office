# -*- coding: utf-8 -*-
"""2027 기초연금 (4월 차등지급) — 카드뉴스 6장 (1080x1080 · 로컬 전용)
브랜드 색감: 크림 #FBF7F2 · 딥 그린 #44604B · 테라코타 #BA302A · 머스터드 #FFE15C
changes-2027-20270101 / newyear-greetings-2027-20270101 카드와 같은 톤.
"""
import os
import sys
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from base import Canvas, F, S, W, H  # noqa: E402
from kit import text_fit  # noqa: E402

OUT = "/workspace/tmp/Joy-muse-office/shared/basic-pension-2027-20270102"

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


def head(c, icon_ch, eyebrow_txt, line1, line2, s1=44, s2=56):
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


# ================================================== 01 — 표지
def card1():
    c = Canvas(bg=CREAM)
    chrome(c, 1)
    y = head(c, "💰", "2027년 기초연금 · 2027년 1월 1일 기준", "2027년 기초연금,", "4월부터 이렇게 달라져요", s1=42, s2=56)

    # 히어로
    hy0, hy1 = y + 12, y + 12 + 122
    c.shadow((ML, hy0, MR, hy1), 26, blur=14, dy=7, alpha=14)
    c.rrect((ML, hy0, MR, hy1), 26, fill=SAGE_D)
    emoji(c, "📌", ML + 48, hy0 + 40, 26)
    put(c, "c1-h1", ML + 84, hy0 + 40, "모두 똑같이 오르는 게 아니라,", MR - ML - 112, 29, 20, WHITE, "b", anchor="lm", track=-0.6)
    emoji(c, "✅", ML + 48, hy0 + 86, 24)
    put(c, "c1-h2", ML + 84, hy0 + 86, "4월부터 소득 구간 3개로 나눠 지급해요", MR - ML - 112, 29, 20, MUSTARD, "b", anchor="lm", track=-0.6)

    # 4 타일 (2열 × 2행)
    tiles = [
        ("소득 하위 0~30%", "월 38만 원", "2026년 34만 9,700원 → 3만 300원↑", TERRA),
        ("소득 하위 30~45%", "월 35만 9,000원", "물가 상승률 반영 · 약 174만 명", TERRA),
        ("소득 하위 45~70%", "월 34만 9,700원", "2026년과 같은 금액 · 약 290만 명", SAGE_D),
        ("소득 하위 45% 이하 부부", "감액 20% → 10%", "합산 55만 9,520원 → 68만 4,000원", TERRA),
    ]
    gap = 14
    tw = (MR - ML - gap) / 2
    th = 172
    ty0 = hy1 + 22
    for i, (name, big, sub, col) in enumerate(tiles):
        r, k = divmod(i, 2)
        x0 = ML + k * (tw + gap)
        y0 = ty0 + r * (th + gap)
        panel(c, x0, y0, x0 + tw, y0 + th, r=20)
        c.rrect((x0 + 20, y0, x0 + 76, y0 + 7), 4, fill=col)
        put(c, f"c1-name{i}", x0 + 20, y0 + 38, name, tw - 36, 22, 16, INK_SOFT, "sb", anchor="lm", track=-0.5)
        put(c, f"c1-big{i}", x0 + 20, y0 + 88, big, tw - 34, 38, 26, col, "b", anchor="lm", track=-0.8)
        put(c, f"c1-sub{i}", x0 + 20, y0 + 138, sub, tw - 34, 20, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)

    strip_dark(c, ty0 + 2 * (th + gap) - gap + 18, 72, "정부 「2027년부터 이렇게 달라집니다」 2026.12.31 발간 기준", icon="📚",
               bg=SAGE_D, fg=WHITE, size=24, r=18, min_size=17, tag="c1-strip")
    c.text((ML, 1002), "4월 차등 지급·부부감액 완화는 국회 통과 전 개정안 기준이에요", F("m", 19), INK_MUTE)
    c.save(os.path.join(OUT, "card-1.png"))


# ================================================== 02 — 4월부터 3구간 차등
def card2():
    c = Canvas(bg=CREAM)
    chrome(c, 2)
    y = head(c, "📊", "2027년 4월 1일부터 · 국회 통과 전 개정안", "소득 하위 30%는 38만 원,", "나머지는 얼마나 받아요?", s1=42, s2=54)

    rows = [
        ("소득 하위 0~30% · 약 348만 명", "34만 9,700원", "38만 원", "+3만 300원", TERRA),
        ("소득 하위 30~45% · 약 174만 명", "34만 9,700원", "약 35만 9,000원", "물가 연동", TERRA),
        ("소득 하위 45~70% · 약 290만 명", "34만 9,700원", "34만 9,700원", "동결", SAGE_D),
    ]
    ry0 = y + 16
    rh = 146
    for i, (label, before, after, badge, col) in enumerate(rows):
        y0 = ry0 + i * (rh + 12)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        put(c, f"c2-lab{i}", ML + 28, y0 + 36, label, MR - ML - 210, 24, 17, INK_SOFT, "sb", anchor="lm", track=-0.5)
        pill(c, MR - 22, y0 + 36, badge, WHITE, col, size=21, pad=15, h=38, anchor="rm")
        c.text((ML + 28, y0 + 94), before, F("b", 30), INK_MUTE, anchor="lm")
        w1 = c.tw(before, F("b", 30))
        arrow_r(c, ML + 28 + w1 + 16, ML + 28 + w1 + 16 + 54, y0 + 95, INK_MUTE, t=8, hw=24, hl=16)
        put(c, f"c2-after{i}", ML + 28 + w1 + 16 + 72, y0 + 93, after, MR - (ML + 28 + w1 + 16 + 72) - 20, 40, 26, col, "b", anchor="lm", track=-0.8)

    ny0 = ry0 + 3 * (rh + 12) - 12 + 16
    c.rrect((ML, ny0, MR, ny0 + 104), 20, fill=GOLD_L)
    emoji(c, "📌", ML + 42, ny0 + 32, 25)
    put(c, "c2-n1", ML + 78, ny0 + 32, "수급 대상은 그대로, 만 65세 이상 소득 하위 70%", MR - ML - 100, 25, 18, INK, "b", anchor="lm", track=-0.5)
    put(c, "c2-n2", ML + 78, ny0 + 72, "바뀌는 건 '누가 받나'가 아니라 '얼마를 받나'예요", MR - ML - 100, 22, 16, INK_SOFT, "sb", anchor="lm", track=-0.3)

    strip_dark(c, ny0 + 104 + 16, 72, "1~3월은 세 구간 모두 2026년과 같은 34만 9,700원이에요", icon="✅",
               bg=SAGE_D, fg=WHITE, size=24, r=18, min_size=17, tag="c2-strip")
    c.text((ML, 1002), "30~45% 구간은 물가 변동률 반영 · 2026년 물가 2.7%면 약 35만 9,140원", F("m", 19), INK_MUTE)
    c.save(os.path.join(OUT, "card-2.png"))


# ================================================== 03 — 부부 감액 20% → 10%
def card3():
    c = Canvas(bg=CREAM)
    chrome(c, 3)
    y = head(c, "👫", "소득 하위 45% 이하 부부 · 약 234만 명", "부부가 함께 받으면 깎이던 20%,", "이제 10%만 깎아요", s1=38, s2=54)

    rows = [
        ("하위 0~30% 부부", "559,520원", "684,000원", "+124,480원", TERRA),
        ("하위 30~45% 부부", "559,520원", "약 646,200원", "+86,680원", TERRA),
        ("하위 45~70% 부부", "559,520원", "559,520원", "그대로", SAGE_D),
    ]
    ry0 = y + 14
    rh = 136
    for i, (label, before, after, delta, col) in enumerate(rows):
        y0 = ry0 + i * (rh + 12)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        put(c, f"c3-lab{i}", ML + 28, y0 + 34, label, 520, 23, 17, INK_SOFT, "sb", anchor="lm", track=-0.5)
        put(c, f"c3-delta{i}", MR - 24, y0 + 34, delta, 300, 25, 18, col, "b", anchor="rm", track=-0.6)
        c.text((ML + 28, y0 + 90), before, F("b", 30), INK_MUTE, anchor="lm")
        w1 = c.tw(before, F("b", 30))
        arrow_r(c, ML + 28 + w1 + 14, ML + 28 + w1 + 14 + 48, y0 + 90, INK_MUTE, t=8, hw=22, hl=15)
        c.text((ML + 28 + w1 + 14 + 62, y0 + 88), after, F("b", 38), col, anchor="lm")

    ny0 = ry0 + 3 * (rh + 12) - 12 + 16
    c.rrect((ML, ny0, MR, ny0 + 100), 20, fill=GOLD_L)
    emoji(c, "✅", ML + 42, ny0 + 32, 24)
    put(c, "c3-e1", ML + 78, ny0 + 32, "38만 원에서 10%만 빼면 한 사람 34만 2,000원", MR - ML - 100, 24, 17, INK, "b", anchor="lm", track=-0.5)
    put(c, "c3-e2", ML + 78, ny0 + 70, "두 사람을 합치면 월 68만 4,000원이에요", MR - ML - 100, 23, 17, TERRA_D, "b", anchor="lm", track=-0.4)

    strip_dark(c, ny0 + 100 + 16, 74, "2026년 34만 9,700원 × 80% = 1인 27만 9,760원 · 합계 55만 9,520원", icon="📌",
               bg=SAGE_D, fg=WHITE, size=24, r=18, min_size=17, tag="c3-strip")
    c.text((ML, 1002), "45~70% 구간 부부는 지금처럼 각 20% 감액 · 국회 통과 전 개정안 기준", F("m", 19), INK_MUTE)
    c.save(os.path.join(OUT, "card-3.png"))


# ================================================== 04 — 7월부터 직역연금 수급자·배우자
def card4():
    c = Canvas(bg=CREAM)
    chrome(c, 4)
    y = head(c, "📋", "2027년 7월 1일부터 · 국회 통과 전 개정안", "공무원·군인·사학연금 받아도,", "소득 낮으면 받을 수 있어요", s1=38, s2=52)

    rows = [
        ("지금까지", "직역연금 수급자·배우자는 원칙 제외", "소득·재산이 낮아도 대상에서 빠졌어요", TERRA),
        ("2027년 7월부터", "소득 하위 45% 이하면 지급", "구간에 따라 최대 월 38만 원", SAGE_D),
        ("대상 규모", "약 11만 명", "공무원연금 · 군인연금 · 사학연금 · 별정우체국연금", SAGE_D),
    ]
    ry0 = y + 16
    rh = 152
    for i, (label, big, sub, col) in enumerate(rows):
        y0 = ry0 + i * (rh + 14)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        pill(c, ML + 28, y0 + 38, label, WHITE, col, size=20, pad=14, h=36, anchor="lm")
        put(c, f"c4-big{i}", ML + 28, y0 + 86, big, MR - ML - 56, 32, 22, INK, "b", anchor="lm", track=-0.7)
        put(c, f"c4-sub{i}", ML + 28, y0 + 124, sub, MR - ML - 56, 21, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)

    ny0 = ry0 + 3 * (rh + 14) - 14 + 18
    c.rrect((ML, ny0, MR, ny0 + 104), 20, fill=GOLD_L)
    emoji(c, "📌", ML + 42, ny0 + 32, 24)
    put(c, "c4-n1", ML + 78, ny0 + 32, "연금 정보를 서로 연계하는 작업이 필요해서", MR - ML - 100, 24, 17, INK, "b", anchor="lm", track=-0.4)
    put(c, "c4-n2", ML + 78, ny0 + 70, "4월 차등 지급보다 3개월 늦은 7월에 시작해요", MR - ML - 100, 22, 16, INK_SOFT, "sb", anchor="lm", track=-0.3)

    c.text((ML, 1002), "기초연금법 개정안(의안 2224166) 국회 통과 전 기준", F("m", 19), INK_MUTE)
    c.save(os.path.join(OUT, "card-4.png"))


# ================================================== 05 — 1~3월은 그대로 + 소급 + 고시 전
def card5():
    c = Canvas(bg=CREAM)
    chrome(c, 5)
    y = head(c, "📅", "2027년 1~3월 · 지급일 매월 25일", "1월 25일 들어오는 금액은,", "2026년과 같아요", s1=40, s2=54)

    hy0, hy1 = y + 12, y + 12 + 118
    c.shadow((ML, hy0, MR, hy1), 26, blur=14, dy=7, alpha=14)
    c.rrect((ML, hy0, MR, hy1), 26, fill=SAGE_D)
    emoji(c, "📌", ML + 48, hy0 + 38, 25)
    put(c, "c5-h1", ML + 84, hy0 + 38, "단독가구 최대 월 34만 9,700원", MR - ML - 112, 29, 20, WHITE, "b", anchor="lm", track=-0.6)
    emoji(c, "✅", ML + 48, hy0 + 82, 23)
    put(c, "c5-h2", ML + 84, hy0 + 82, "부부가구 합계 최대 월 55만 9,520원", MR - ML - 112, 29, 20, MUSTARD, "b", anchor="lm", track=-0.6)

    rows = [
        ("1~3월 물가 인상분", "소득 하위 45% 이하 소급", "월 9,090원 · 3개월 27,270원 예산 반영 (지급 방식은 미발표)", TERRA),
        ("2027년 선정기준액", "아직 고시 전이에요", "2026년 기준 단독 247만 원 · 부부 395만 2,000원", SAGE_D),
    ]
    ry0 = hy1 + 18
    rh = 132
    for i, (label, big, sub, col) in enumerate(rows):
        y0 = ry0 + i * (rh + 12)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        num_circle(c, ML + 52, y0 + rh / 2, 26, i + 1, col, WHITE, 28)
        put(c, f"c5-lab{i}", ML + 96, y0 + 32, label, MR - ML - 124, 22, 16, INK_SOFT, "sb", anchor="lm", track=-0.4)
        put(c, f"c5-big{i}", ML + 96, y0 + 72, big, MR - ML - 124, 31, 22, INK, "b", anchor="lm", track=-0.8)
        put(c, f"c5-sub{i}", ML + 96, y0 + 106, sub, MR - ML - 124, 20, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)

    ny0 = ry0 + 2 * (rh + 12) - 12 + 16
    c.rrect((ML, ny0, MR, ny0 + 104), 20, fill=GOLD_L)
    emoji(c, "⚠️", ML + 42, ny0 + 32, 24)
    put(c, "c5-n1", ML + 78, ny0 + 32, "법 개정이 늦어지면 현행법대로 물가 2.7% 반영", MR - ML - 100, 24, 17, INK, "b", anchor="lm", track=-0.4)
    put(c, "c5-n2", ML + 78, ny0 + 70, "1월부터 35만 9,140원이 될 수도 있어요", MR - ML - 100, 22, 16, TERRA_D, "b", anchor="lm", track=-0.4)

    strip_dark(c, ny0 + 104 + 16, 72, "2027년 기준연금액·선정기준액 고시는 1월 1일 기준 아직 전이에요", icon="📌",
               bg=SAGE_D, fg=WHITE, size=24, r=18, min_size=17, tag="c5-strip")
    c.text((ML, 1002), "1~3월 금액은 2027년 예산 기준 · 4월부터는 국회 통과 전 개정안 기준", F("m", 19), INK_MUTE)
    c.save(os.path.join(OUT, "card-5.png"))


# ================================================== 06 — 신청 방법·준비물
def card6():
    c = Canvas(bg=CREAM)
    chrome(c, 6)
    y = head(c, "📝", "만 65세 생일 한 달 전부터 · 연중 신청", "부모님 기초연금 신청,", "이렇게 하시면 돼요", s1=42, s2=54)

    items = [
        ("신청 시기", "만 65세 생일이 속한 달의 1개월 전부터", "예: 1962년 2월생이면 2027년 1월부터 신청할 수 있어요", TERRA),
        ("신청 장소", "주민센터 · 국민연금공단 지사 · 복지로", "대리 신청은 배우자·자녀·친족도 가능 (위임장 필요)", SAGE_D),
        ("준비물", "신분증 · 본인 명의 통장 · 배우자 동의서", "신청서·소득·재산 신고서는 방문 작성 · 전월세 계약서는 해당자만", SAGE_D),
    ]
    ry0 = y + 14
    rh = 140
    for i, (label, big, sub, col) in enumerate(items):
        y0 = ry0 + i * (rh + 12)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        num_circle(c, ML + 54, y0 + rh / 2, 27, i + 1, col, WHITE, 29)
        put(c, f"c6-lab{i}", ML + 98, y0 + 32, label, MR - ML - 126, 22, 16, INK_SOFT, "sb", anchor="lm", track=-0.4)
        put(c, f"c6-big{i}", ML + 98, y0 + 74, big, MR - ML - 126, 31, 22, INK, "b", anchor="lm", track=-0.8)
        put(c, f"c6-sub{i}", ML + 98, y0 + 110, sub, MR - ML - 126, 20, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)

    ny0 = ry0 + 3 * (rh + 12) - 12 + 16
    c.rrect((ML, ny0, MR, ny0 + 80), 20, fill=GOLD_L)
    emoji(c, "📌", ML + 42, ny0 + 40, 24)
    put(c, "c6-note", ML + 78, ny0 + 39, "이미 받고 계신 분은 따로 신청하지 않아도 돼요", MR - ML - 100, 25, 18, INK, "b", anchor="lm", track=-0.5)
    strip_dark(c, ny0 + 80 + 14, 74, "상담은 국민연금공단 1355 · 보건복지상담센터 129", icon="✅",
               bg=SAGE_D, fg=WHITE, size=24, r=18, min_size=17, tag="c6-strip")
    c.text((ML, 1002), "2027년 1월 21일부터 장애인연금 수급자가 65세가 되면 기초연금 신청으로 간주해요", F("m", 19), INK_MUTE)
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
    print("DONE basic-pension-2027 6 cards + preview ->", OUT)
