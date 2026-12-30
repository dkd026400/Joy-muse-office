# -*- coding: utf-8 -*-
"""월세 세액공제 2027 한도 1,400만 원 — 카드뉴스 6장 (1080x1080 · 로컬 전용)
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

OUT = "/workspace/downloads/rent-tax-credit-2027-20261231"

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


# ================================================== 01 — 표지 (2027 월세 세액공제 확대)
def card1():
    c = Canvas(bg=CREAM)
    chrome(c, 1)
    y = head(c, "🏠", "2027년 1월 1일부터 · 확인 12.31", "2027 월세 세액공제,", "한도 1,400만 원", s1=44, s2=58)

    # 히어로 — 1,000만 → 1,400만
    hy0, hy1 = y + 14, y + 14 + 164
    c.shadow((ML, hy0, MR, hy1), 26, blur=14, dy=7, alpha=14)
    c.rrect((ML, hy0, MR, hy1), 26, fill=SAGE_D)
    emoji(c, "📈", ML + 50, hy0 + 44, 28)
    c.text((ML + 84, hy0 + 44), "공제 대상 월세 한도", F("sb", 26), SAGE_L, anchor="lm")
    # 1,000만 → 1,400만
    f_old, f_new = F("b", 54), F("b", 64)
    x = ML + 30
    c.text((x, hy0 + 108), "1,000만", f_old, SAGE_M, anchor="lm")
    w1 = c.tw("1,000만", f_old)
    arrow_r(c, x + w1 + 18, x + w1 + 18 + 62, hy0 + 108, MUSTARD, t=10, hw=30, hl=20)
    c.text((x + w1 + 18 + 78, hy0 + 106), "1,400만 원", f_new, WHITE, anchor="lm")
    pill(c, MR - 26, hy0 + 44, "연 400만 원↑", SAGE_D, MUSTARD, size=21, pad=14, h=36, anchor="rm")

    # 타일 3개
    tiles = [
        ("최대 공제액", "238만 원", "17% 기준", TERRA),
        ("청년 공제율", "17%", "2027~2029년 지급분", SAGE_D),
        ("반영 시기", "2028년 초", "연말정산에 반영", SAGE_D),
    ]
    gap = 14
    tw = (MR - ML - gap * 2) / 3
    ty0, th = hy1 + 26, 156
    for i, (name, big, sub, col) in enumerate(tiles):
        x0 = ML + i * (tw + gap)
        x1 = x0 + tw
        panel(c, x0, ty0, x1, ty0 + th, r=20)
        c.rrect((x0 + 20, ty0, x0 + 76, ty0 + 7), 4, fill=col)
        put(c, f"c1-name{i}", x0 + 20, ty0 + 40, name, tw - 34, 23, 18, INK_SOFT, "sb", anchor="lm", track=-0.6)
        txt(c, f"c1-big{i}", x0 + 18, ty0 + 90, big, 44, col, "b", anchor="lm", track=-1.0, maxw=tw - 30)
        put(c, f"c1-sub{i}", x0 + 20, ty0 + 130, sub, tw - 30, 20, 15, INK_SOFT, "sb", anchor="lm", track=-0.4)

    # 월 환산 비교
    py0, ph = ty0 + th + 24, 128
    pw = (MR - ML - 16) / 2
    panel(c, ML, py0, ML + pw, py0 + ph, r=20)
    c.text((ML + 24, py0 + 38), "2026년 기준 (월 환산)", F("sb", 23), INK_SOFT, anchor="lm")
    put(c, "c1-before", ML + 24, py0 + 84, "월 약 83만 3,000원", pw - 44, 30, 20, INK_SOFT, "b", anchor="lm", track=-0.8)
    rx = ML + pw + 16
    c.shadow((rx, py0 - 4, rx + pw, py0 + ph + 4), 20, blur=14, dy=7, alpha=12)
    c.rrect((rx, py0 - 4, rx + pw, py0 + ph + 4), 20, fill=TERRA_L, outline=(240, 200, 190), width=1.5)
    c.text((rx + 24, py0 + 34), "2027년 기준 (월 환산)", F("sb", 23), TERRA_D, anchor="lm")
    put(c, "c1-after", rx + 24, py0 + 82, "월 약 116만 7,000원", pw - 44, 30, 20, TERRA_D, "b", anchor="lm", track=-0.8)

    strip_dark(c, py0 + ph + 26, 80,
               [("2026년에 낸 월세는", F("b", 27), MUSTARD), ("  아직 ", F("b", 27), SAGE_L),
                ("1,000만 원 한도", F("b", 29), WHITE)],
               icon="📌", size=27, tag="c1-strip")
    c.save(os.path.join(OUT, "card-1.png"))


# ================================================== 02 — 1,000만 → 1,400만 비교
def card2():
    c = Canvas(bg=CREAM)
    chrome(c, 2)
    y = head(c, "📊", "공제 대상 월세 한도 · 연간", "1,000만 → 1,400만 원,", "월 116만 7,000원까지", s1=44, s2=50)

    # 막대 비교
    by0 = y + 10
    bar_x0 = ML + 208
    bar_max = MR - 178 - bar_x0
    rows = [
        ("2026년", "1,000만 원", 1000, SAGE_M, "월 83만 3,000원", INK_SOFT),
        ("2027년", "1,400만 원", 1400, TERRA, "월 116만 7,000원", TERRA_D),
    ]
    for i, (yr, amt, val, col, sub, subcol) in enumerate(rows):
        ry = by0 + 8 + i * 108
        c.text((ML, ry + 30), yr, F("b", 30), INK, anchor="lm")
        c.text((ML, ry + 66), sub, F("sb", 20), INK_SOFT, anchor="lm")
        c.rrect((bar_x0, ry + 10, bar_x0 + bar_max, ry + 54), 14, fill=CREAM_D)
        bw = bar_max * val / 1400
        c.rrect((bar_x0, ry + 10, bar_x0 + bw, ry + 54), 14, fill=col)
        c.text((bar_x0 + bar_max + 16, ry + 31), amt, F("b", 30), col if col != SAGE_M else INK_SOFT, anchor="lm")
        chk(f"c2-bar{i}", amt, F("b", 30), 160)

    # +400만 원 표시
    c.rrect((ML, by0 + 8 + 232 - 10, MR, by0 + 8 + 232 + 40), 16, fill=GOLD_L)
    emoji(c, "✅", ML + 36, by0 + 8 + 247, 22)
    put(c, "c2-plus", ML + 64, by0 + 8 + 246, "한도만 400만 원 늘어요 · 2027년 지급분부터", MR - ML - 86, 24, 18, INK, "b", anchor="lm", track=-0.4)

    # 최대 공제액 비교 2줄
    ly0 = by0 + 8 + 232 + 56
    lh = 122
    items = [
        ("17% 구간 (총급여 5,500만 원 이하 · 청년)", "170만 원", "238만 원", "+68만 원", TERRA),
        ("15% 구간 (총급여 5,500만~8,000만 원)", "150만 원", "210만 원", "+60만 원", SAGE_D),
    ]
    for i, (label, before, after, plus, col) in enumerate(items):
        y0 = ly0 + i * (lh + 12)
        y1 = y0 + lh
        cy = (y0 + y1) / 2
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        put(c, f"c2-lab{i}", ML + 28, y0 + 34, label, MR - ML - 60, 23, 17, INK_SOFT, "sb", anchor="lm", track=-0.5)
        c.text((ML + 28, y0 + 82), before, F("b", 32), INK_MUTE, anchor="lm")
        w1 = c.tw(before, F("b", 32))
        arrow_r(c, ML + 28 + w1 + 14, ML + 28 + w1 + 14 + 46, y0 + 82, INK_MUTE, t=8, hw=22, hl=15)
        c.text((ML + 28 + w1 + 14 + 60, y0 + 81), after, F("b", 38), col, anchor="lm")
        pill(c, MR - 22, cy, plus, WHITE, col, size=22, pad=16, h=40, anchor="rm")

    strip_dark(c, ly0 + 2 * (lh + 12) - 12 + 20, 78,
               "조세특례제한법 개정 · 법률 제22152호 · 2026.12.22 공포", icon="📌",
               bg=SAGE_D, fg=WHITE, size=25, r=18, min_size=18, tag="c2-strip")
    c.save(os.path.join(OUT, "card-2.png"))


# ================================================== 03 — 소득별 공제율·최대 환급액
def card3():
    c = Canvas(bg=CREAM)
    chrome(c, 3)
    y = head(c, "💰", "2027년 지급분부터 · 내 공제율은?", "소득 구간별 공제율,", "최대 238만 원", s1=44, s2=58)

    cols = [(ML + 30, "총급여 구간"), (ML + 500, "공제율"), (ML + 650, "최대 공제액")]
    hy = y + 12
    c.rrect((ML, hy, MR, hy + 50), 14, fill=SAGE_L)
    for cx, label in cols:
        c.text((cx, hy + 25), label, F("sb", 22), SAGE_D, anchor="lm")

    rows = [
        ("총급여 5,500만 원 이하", "종합소득금액 4,500만 원 이하", "17%", "238만 원", TERRA),
        ("5,500만 초과~8,000만 원", "종합소득금액 7,000만 원 이하", "15%", "210만 원", SAGE_D),
        ("청년 특례 (만 15~34세)", "2027~2029년 지급분", "17%", "238만 원", TERRA),
    ]
    ry0, rh, gap = hy + 62, 112, 12
    for i, (t1, t2, rate, maxv, col) in enumerate(rows):
        y0 = ry0 + i * (rh + gap)
        y1 = y0 + rh
        cy = (y0 + y1) / 2
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        put(c, f"c3-t1-{i}", ML + 28, y0 + 40, t1, 430, 29, 20, INK, "b", anchor="lm", track=-0.8)
        put(c, f"c3-t2-{i}", ML + 28, y0 + 78, t2, 430, 21, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)
        c.text((ML + 500, cy - 1), rate, F("b", 44), col, anchor="lm")
        c.text((ML + 650, cy - 1), maxv, F("b", 40), INK, anchor="lm")

    # 청년 특례 안내
    ny0 = ry0 + 3 * (rh + gap) - gap + 20
    c.shadow((ML, ny0, MR, ny0 + 112), 20, blur=12, dy=6, alpha=10)
    c.rrect((ML, ny0, MR, ny0 + 112), 20, fill=GOLD_L)
    emoji(c, "📌", ML + 42, ny0 + 56, 26)
    put(c, "c3-note1", ML + 76, ny0 + 38, "청년 나이 기준은 시행령에서 확정돼요", MR - ML - 100, 25, 18, INK, "b", anchor="lm", track=-0.5)
    put(c, "c3-note2", ML + 76, ny0 + 76, "정부안: 만 15~34세 + 군 복무 최대 6년", MR - ML - 100, 21, 16, INK_SOFT, "sb", anchor="lm", track=-0.3)

    strip_dark(c, ny0 + 112 + 18, 76, "총급여 8,000만 원 초과 땐 청년도 대상 아님", icon="🙅",
               bg=SAGE_D, fg=WHITE, size=25, r=18, min_size=18, tag="c3-strip")
    c.save(os.path.join(OUT, "card-3.png"))


# ================================================== 04 — 2026 vs 2027 적용 시기
def card4():
    c = Canvas(bg=CREAM)
    chrome(c, 4)
    y = head(c, "🗓️", "헷갈림 방지 · 지급일 기준", "2026년 vs 2027년,", "적용 시기가 달라요", s1=44, s2=58)

    pw = (MR - ML - 18) / 2
    py0 = y + 20
    ph = 404
    blocks = [
        ("2026년에 낸 월세", "2027년 초 연말정산", "한도 1,000만 원", "청년 17% 없음", SAGE_M, SAGE_D, WHITE),
        ("2027년 1월 1일부터 낸 월세", "2028년 초 연말정산", "한도 1,400만 원", "청년 17% 적용", TERRA, TERRA_D, WHITE),
    ]
    for k, (top, when, limit, extra, col, headcol, fg) in enumerate(blocks):
        x0 = ML + k * (pw + 18)
        x1 = x0 + pw
        c.shadow((x0, py0, x1, py0 + ph), 22, blur=14, dy=7, alpha=10)
        c.rrect((x0, py0, x1, py0 + ph), 22, fill=WHITE, outline=BORDER, width=1.5)
        c.rrect((x0, py0, x1, py0 + 96), 22, fill=col)
        c.rect((x0, py0 + 70, x1, py0 + 96), fill=col)
        put(c, f"c4-top{k}", x0 + 24, py0 + 46, top, pw - 48, 25, 18, fg, "b", anchor="lm", track=-0.6)
        # 연말정산 시기
        c.text((x0 + 24, py0 + 146), "연말정산 시기", F("sb", 21), INK_SOFT, anchor="lm")
        put(c, f"c4-when{k}", x0 + 24, py0 + 190, when, pw - 48, 31, 21, headcol, "b", anchor="lm", track=-0.9)
        dashed_hr(c, x0 + 22, x1 - 22, py0 + 230, BORDER, 1.5, 8, 6)
        c.text((x0 + 24, py0 + 266), "공제 대상 한도", F("sb", 21), INK_SOFT, anchor="lm")
        put(c, f"c4-limit{k}", x0 + 24, py0 + 312, limit, pw - 48, 34, 22, col if k else SAGE_D, "b", anchor="lm", track=-1.0)
        c.text((x0 + 24, py0 + 362), extra, F("sb", 22), INK_SOFT if k == 0 else TERRA_D, anchor="lm")

    # 경계선 안내
    ny0 = py0 + ph + 20
    c.rrect((ML, ny0, MR, ny0 + 92), 20, fill=SAGE_L)
    emoji(c, "📌", ML + 42, ny0 + 46, 26)
    put(c, "c4-bound1", ML + 76, ny0 + 32, "2026년 12월 31일 지급분 → 2026년 귀속", MR - ML - 100, 24, 18, SAGE_D, "b", anchor="lm", track=-0.5)
    put(c, "c4-bound2", ML + 76, ny0 + 66, "2027년 1월 1일 지급분 → 2027년 귀속", MR - ML - 100, 24, 18, TERRA_D, "b", anchor="lm", track=-0.5)

    strip_dark(c, ny0 + 92 + 18, 76, "계약일이 아니라 월세를 지급한 날 기준!", icon="✅",
               bg=SAGE_D, fg=WHITE, size=26, r=18, min_size=18, tag="c4-strip")
    c.save(os.path.join(OUT, "card-4.png"))


# ================================================== 05 — 조건·서류 3종
def card5():
    c = Canvas(bg=CREAM)
    chrome(c, 5)
    y = head(c, "📋", "대상·주택·서류 체크", "조건 맞으면 서류 3종,", "회사에 내면 돼요", s1=44, s2=54)

    # 왼쪽: 조건 체크
    lw = 470
    ly0 = y + 10
    panel(c, ML, ly0, ML + lw, ly0 + 470, r=22)
    c.text((ML + 26, ly0 + 44), "이 5가지만 맞으면 돼요", F("b", 26), INK, anchor="lm")
    checks = [
        "무주택 세대주 (세대원 가능)",
        "총급여 8,000만 원 이하",
        "85㎡ 이하 또는 기준시가 4억 이하",
        "전입신고로 주소 일치",
        "관리비·보증금 뺀 순수 월세",
    ]
    for i, s in enumerate(checks):
        cy = ly0 + 98 + i * 74
        c.circle(ML + 44, cy, 18, fill=SAGE_D)
        c.line([(ML + 35, cy + 1), (ML + 42, cy + 8), (ML + 54, cy - 7)], WHITE, 3.2)
        put(c, f"c5-ck{i}", ML + 76, cy, s, lw - 100, 24, 18, INK, "sb", anchor="lm", track=-0.4)

    # 오른쪽: 서류 3종
    rx0 = ML + lw + 16
    rw = MR - rx0
    c.shadow((rx0, ly0, MR, ly0 + 470), 22, blur=14, dy=7, alpha=10)
    c.rrect((rx0, ly0, MR, ly0 + 470), 22, fill=WHITE, outline=BORDER, width=1.5)
    c.rrect((rx0, ly0, MR, ly0 + 70), 22, fill=TERRA)
    c.rect((rx0, ly0 + 46, MR, ly0 + 70), fill=TERRA)
    c.text((rx0 + 24, ly0 + 35), "준비 서류 3종", F("b", 28), WHITE, anchor="lm")
    docs = [
        ("1", "주민등록표등본"),
        ("2", "임대차계약증서 사본"),
        ("3", "계좌이체 영수증 등\n월세 지급 증빙"),
    ]
    for i, (n, s) in enumerate(docs):
        yy = ly0 + 112 + i * 118
        num_circle(c, rx0 + 46, yy + 24, 24, n, TERRA, WHITE, 26)
        lines_ = s.split("\n")
        for j, ln in enumerate(lines_):
            put(c, f"c5-doc{i}-{j}", rx0 + 84, yy + 24 + (j - (len(lines_) - 1) / 2) * 34, ln, rw - 104, 25, 18, INK, "b", anchor="lm", track=-0.5)
        if i < 2:
            dashed_hr(c, rx0 + 24, MR - 24, yy + 92, BORDER, 1.4, 8, 6)

    # 아래 주의 박스 2개
    ny0 = ly0 + 470 + 20
    c.rrect((ML, ny0, MR, ny0 + 92), 20, fill=GOLD_L)
    emoji(c, "😊", ML + 42, ny0 + 46, 26)
    put(c, "c5-ok1", ML + 76, ny0 + 32, "집주인 동의·확정일자 필요 없어요", MR - ML - 100, 25, 18, INK, "b", anchor="lm", track=-0.5)
    put(c, "c5-ok2", ML + 76, ny0 + 66, "전입신고 안 하면 주소가 달라 못 받아요", MR - ML - 100, 21, 16, TERRA_D, "sb", anchor="lm", track=-0.3)

    ny1 = ny0 + 92 + 12
    c.rrect((ML, ny1, MR, ny1 + 76), 20, fill=TERRA_L)
    emoji(c, "🚫", ML + 42, ny1 + 38, 24)
    put(c, "c5-no", ML + 76, ny1 + 37, "현금영수증 소득공제와는 하나만 선택!", MR - ML - 100, 25, 18, TERRA_D, "b", anchor="lm", track=-0.5)
    c.save(os.path.join(OUT, "card-5.png"))


# ================================================== 06 — 5년 경정청구·확인 3가지
def card6():
    c = Canvas(bg=CREAM)
    chrome(c, 6)
    y = head(c, "🔎", "놓친 해도 되찾기", "놓쳐도 5년 경정청구,", "확인할 것 3가지", s1=44, s2=56)

    steps = [
        ("1", "2027년 초 연말정산 = 2026년 귀속", "서류 3종 챙기고 빠뜨린 공제 확인", SAGE_D),
        ("2", "2027년 1월부터 월세 이체 내역", "2028년 초 연말정산에 대비해 모아 두기", SAGE_D),
        ("3", "놓친 해는 홈택스에서 경정청구", "법정신고기한 지난 날부터 5년 안에", TERRA),
    ]
    sy0, sh, sgap = y + 12, 118, 12
    for i, (num, title, sub, col) in enumerate(steps):
        y0 = sy0 + i * (sh + sgap)
        y1 = y0 + sh
        cy = (y0 + y1) / 2
        panel(c, ML, y0, MR, y1, r=20)
        num_circle(c, ML + 56, cy, 32, num, col, WHITE, 34)
        put(c, f"c6-t{i}", ML + 104, cy - 25, title, MR - ML - 130, 30, 20, INK, "b", anchor="lm", track=-0.8)
        put(c, f"c6-s{i}", ML + 104, cy + 20, sub, MR - ML - 130, 23, 17, col, "sb", anchor="lm", track=-0.5)

    # 주의 박스
    ny0 = sy0 + 3 * (sh + sgap) - sgap + 20
    c.rrect((ML, ny0, MR, ny0 + 92), 20, fill=GOLD_L)
    emoji(c, "⚠️", ML + 42, ny0 + 46, 26)
    put(c, "c6-note1", ML + 78, ny0 + 32, "월세를 일부러 미루면 연체이자 주의", MR - ML - 100, 26, 19, INK, "b", anchor="lm", track=-0.5)
    put(c, "c6-note1b", ML + 78, ny0 + 66, "지급일 기준이라 계약 조건부터 확인하세요", MR - ML - 100, 21, 16, INK_SOFT, "sb", anchor="lm", track=-0.3)

    ny1 = ny0 + 92 + 10
    c.rrect((ML, ny1, MR, ny1 + 70), 20, fill=TERRA_L)
    emoji(c, "💸", ML + 42, ny1 + 35, 24)
    put(c, "c6-note2", ML + 78, ny1 + 34, "내야 할 세금 한도 안에서만 공제돼요", MR - ML - 100, 25, 18, TERRA_D, "b", anchor="lm", track=-0.5)

    strip_dark(c, ny1 + 70 + 18, 76, "궁금하면 국세상담센터 126 · 홈택스 hometax.go.kr", icon="📞",
               bg=SAGE_D, fg=WHITE, size=24, r=18, min_size=17, tag="c6-strip")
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
    print("DONE rent-tax-credit-2027 6 cards + preview ->", OUT)
