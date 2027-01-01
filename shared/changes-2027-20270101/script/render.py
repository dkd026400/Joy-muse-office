# -*- coding: utf-8 -*-
"""2027년 달라지는 제도 총정리 — 카드뉴스 6장 (1080x1080 · 로컬 전용)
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

OUT = "/workspace/downloads/changes-2027-20270101"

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




# ================================================== 01 — 표지 (2027년 달라지는 제도 6가지)
def card1():
    c = Canvas(bg=CREAM)
    chrome(c, 1)
    y = head(c, "🗓️", "2027년 1월 1일 기준 · 확인 01.01", "2027년 달라지는 제도,", "6가지만 골라봤어요", s1=44, s2=58)

    # 히어로
    hy0, hy1 = y + 14, y + 14 + 128
    c.shadow((ML, hy0, MR, hy1), 26, blur=14, dy=7, alpha=14)
    c.rrect((ML, hy0, MR, hy1), 26, fill=SAGE_D)
    emoji(c, "📌", ML + 48, hy0 + 42, 26)
    put(c, "c1-h1", ML + 84, hy0 + 42, "세금은 2027년에 번 몫부터,", MR - ML - 112, 29, 20, WHITE, "b", anchor="lm", track=-0.6)
    emoji(c, "✅", ML + 48, hy0 + 90, 24)
    put(c, "c1-h2", ML + 84, hy0 + 90, "출산·육아 지원금은 7월 시행 예정", MR - ML - 112, 29, 20, MUSTARD, "b", anchor="lm", track=-0.6)

    # 6 타일 (2열 × 3행)
    tiles = [
        ("월급·4대보험", "국민연금 10%", "본인 5.0% · 고용보험 2.0%", TERRA),
        ("세금·연말정산", "월세 1,400만", "부양가족 공제 300만", TERRA),
        ("출산·육아", "아이맞이 7월 예정", "첫째 1,000만~셋째 1,500만", SAGE_D),
        ("일하는 부모", "출산휴가 225만", "반차 6/10 · 임신기 시차", SAGE_D),
        ("서울생활", "낀세대 연금 4월", "월 2만 원 · 최대 240만", SAGE_D),
        ("병원비", "임플란트 2개", "1/1 · 레진 13세까지", TERRA),
    ]
    gap = 14
    tw = (MR - ML - gap) / 2
    th = 116
    ty0 = hy1 + 24
    for i, (name, big, sub, col) in enumerate(tiles):
        r, k = divmod(i, 2)
        x0 = ML + k * (tw + gap)
        y0 = ty0 + r * (th + 12)
        panel(c, x0, y0, x0 + tw, y0 + th, r=20)
        c.rrect((x0 + 20, y0, x0 + 76, y0 + 7), 4, fill=col)
        put(c, f"c1-name{i}", x0 + 20, y0 + 32, name, tw - 36, 21, 16, INK_SOFT, "sb", anchor="lm", track=-0.5)
        put(c, f"c1-big{i}", x0 + 20, y0 + 66, big, tw - 34, 34, 24, col, "b", anchor="lm", track=-0.8)
        put(c, f"c1-sub{i}", x0 + 20, y0 + 96, sub, tw - 34, 19, 14, INK_SOFT, "sb", anchor="lm", track=-0.3)

    strip_dark(c, ty0 + 3 * (th + 12) + 4, 74, "정부 「2027년부터 이렇게 달라집니다」 350건 중 체감 제도만", icon="📚",
               bg=SAGE_D, fg=WHITE, size=24, r=18, min_size=17, tag="c1-strip")
    c.save(os.path.join(OUT, "card-1.png"))


# ================================================== 02 — 1월 월급·보험료
def card2():
    c = Canvas(bg=CREAM)
    chrome(c, 2)
    y = head(c, "💰", "1월 월급명세서부터 · 1월 1일 시행", "국민연금 10%·고용보험 2.0%,", "월급에서 얼마 더 나와요?", s1=40, s2=52)

    rows = [
        ("국민연금 (근로자 몫)", "4.75%", "5.0%", TERRA),
        ("실업급여 보험료 (근로자 몫)", "0.9%", "1.0%", TERRA),
        ("장기요양보험료 (소득 대비)", "0.9448%", "0.9994%", TERRA),
        ("건강보험료율", "7.19%", "7.19%", SAGE_D),
    ]
    ry0 = y + 12
    rh = 108
    for i, (label, before, after, col) in enumerate(rows):
        y0 = ry0 + i * (rh + 12)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        put(c, f"c2-lab{i}", ML + 28, y0 + 34, label, MR - ML - 70, 23, 17, INK_SOFT, "sb", anchor="lm", track=-0.5)
        c.text((ML + 28, y0 + 78), before, F("b", 32), INK_MUTE, anchor="lm")
        w1 = c.tw(before, F("b", 32))
        if i == 3:
            txt(c, "c2-same", ML + 28 + w1 + 24, y0 + 77, "그대로", 28, SAGE_D, "b", anchor="lm", track=-0.6)
            pill(c, MR - 24, y0 + 76, "동결", WHITE, SAGE_D, size=24, pad=18, h=44, anchor="rm")
        else:
            arrow_r(c, ML + 28 + w1 + 16, ML + 28 + w1 + 16 + 52, y0 + 78, INK_MUTE, t=8, hw=24, hl=16)
            c.text((ML + 28 + w1 + 16 + 68, y0 + 77), after, F("b", 40), col, anchor="lm")

    ny0 = ry0 + 4 * (rh + 12) - 12 + 18
    c.rrect((ML, ny0, MR, ny0 + 96), 20, fill=GOLD_L)
    emoji(c, "✅", ML + 42, ny0 + 48, 26)
    put(c, "c2-ex1", ML + 78, ny0 + 34, "월급 300만 원이면 국민연금 7,500원 + 고용보험 3,000원", MR - ML - 100, 25, 18, INK, "b", anchor="lm", track=-0.5)
    put(c, "c2-ex2", ML + 78, ny0 + 68, "= 국민연금+고용보험만 합쳐서 1만 500원을 더 내요", MR - ML - 100, 23, 17, TERRA_D, "b", anchor="lm", track=-0.4)

    strip_dark(c, ny0 + 96 + 16, 76, "장기요양은 세대당 월평균 1,100원↑ 별도 · 건강보험료율 7.19% 동결", icon="📌",
               bg=SAGE_D, fg=WHITE, size=24, r=18, min_size=17, tag="c2-strip")
    c.save(os.path.join(OUT, "card-2.png"))


# ================================================== 03 — 2027년 귀속 세금
def card3():
    c = Canvas(bg=CREAM)
    chrome(c, 3)
    y = head(c, "🧾", "2027년에 번 몫부터 · 2027년 귀속", "월세 1,400만·부양가족 300만,", "세금 이렇게 달라져요", s1=40, s2=52)

    items = [
        ("월세 세액공제 한도", "1,000만 원", "1,400만 원", "2027년 1월 1일부터 낸 월세부터"),
        ("기본공제 부양가족 소득요건", "100만 원 이하", "300만 원 이하", "소득금액 합계 300만 원 이하 · 근로소득만 있으면 총급여 750만 원 이하"),
        ("근로장려금 맞벌이 소득요건", "4,400만 원", "5,200만 원", "최대 지급액 330만 → 360만 원"),
        ("프리랜서 원천징수세율", "3.3%", "2.2%", "보험·방문판매·음료배달은 종전 3.3% 유지"),
    ]
    ly0 = y + 12
    lh = 136
    for i, (label, before, after, sub) in enumerate(items):
        y0 = ly0 + i * (lh + 12)
        y1 = y0 + lh
        col = TERRA if i < 2 else SAGE_D
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        put(c, f"c3-lab{i}", ML + 28, y0 + 30, label, MR - ML - 60, 23, 17, INK_SOFT, "sb", anchor="lm", track=-0.5)
        c.text((ML + 28, y0 + 74), before, F("b", 30), INK_MUTE, anchor="lm")
        w1 = c.tw(before, F("b", 30))
        arrow_r(c, ML + 28 + w1 + 14, ML + 28 + w1 + 14 + 46, y0 + 74, INK_MUTE, t=8, hw=22, hl=15)
        c.text((ML + 28 + w1 + 14 + 60, y0 + 73), after, F("b", 36), col, anchor="lm")
        put(c, f"c3-sub{i}", ML + 28, y0 + 108, sub, MR - ML - 60, 20, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)

    ny0 = ly0 + 4 * (lh + 12) - 12 + 16
    c.rrect((ML, ny0, MR, ny0 + 76), 20, fill=TERRA_L)
    emoji(c, "⚠️", ML + 42, ny0 + 38, 24)
    put(c, "c3-warn", ML + 76, ny0 + 37, "2027년 1~2월 연말정산은 2026년 귀속이라 아직 그대로예요", MR - ML - 100, 24, 17, TERRA_D, "b", anchor="lm", track=-0.5)
    c.save(os.path.join(OUT, "card-3.png"))


# ================================================== 04 — 출산·육아 (7월)
def card4():
    c = Canvas(bg=CREAM)
    chrome(c, 4)
    y = head(c, "🍼", "7월 1일 시행 예정 · 2027년 1월 1일생부터", "아이맞이지원금·아동기본수당,", "7월 시행 예정이에요", s1=38, s2=50)

    pw = (MR - ML - 16) / 2
    py0 = y + 10
    ph = 304

    # 왼쪽: 아이맞이지원금
    c.shadow((ML, py0, ML + pw, py0 + ph), 22, blur=14, dy=7, alpha=10)
    c.rrect((ML, py0, ML + pw, py0 + ph), 22, fill=WHITE, outline=BORDER, width=1.5)
    c.rrect((ML, py0, ML + pw, py0 + 66), 22, fill=TERRA)
    c.rect((ML, py0 + 44, ML + pw, py0 + 66), fill=TERRA)
    c.text((ML + 24, py0 + 33), "아이맞이지원금", F("b", 27), WHITE, anchor="lm")
    rows = [("첫째", "1,000만 원"), ("둘째", "1,200만 원"), ("셋째 이상", "1,500만 원")]
    for i, (k, v) in enumerate(rows):
        yy = py0 + 104 + i * 52
        put(c, f"c4-k{i}", ML + 26, yy, k, 150, 23, 17, INK_SOFT, "sb", anchor="lm", track=-0.4)
        put(c, f"c4-v{i}", ML + pw - 24, yy, v, 200, 30, 20, INK, "b", anchor="rm", track=-0.6)
        if i < 2:
            dashed_hr(c, ML + 24, ML + pw - 24, yy + 26, BORDER, 1.4, 8, 6)
    put(c, "c4-note1", ML + 24, py0 + 264, "기본지역 기준 · 우대지역은 +500만 원", pw - 44, 20, 15, TERRA_D, "sb", anchor="lm", track=-0.3)

    # 오른쪽: 아동기본수당
    rx0 = ML + pw + 16
    c.shadow((rx0, py0, MR, py0 + ph), 22, blur=14, dy=7, alpha=10)
    c.rrect((rx0, py0, MR, py0 + ph), 22, fill=WHITE, outline=BORDER, width=1.5)
    c.rrect((rx0, py0, MR, py0 + 66), 22, fill=SAGE_D)
    c.rect((rx0, py0 + 44, MR, py0 + 66), fill=SAGE_D)
    c.text((rx0 + 24, py0 + 33), "아동기본수당", F("b", 27), WHITE, anchor="lm")
    put(c, "c4-r1", rx0 + 24, py0 + 104, "매월 20만 원", pw - 44, 32, 22, SAGE_D, "b", anchor="lm", track=-0.8)
    put(c, "c4-r2", rx0 + 24, py0 + 140, "우대지역은 월 30만 원", pw - 44, 21, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)
    dashed_hr(c, rx0 + 24, MR - 24, py0 + 166, BORDER, 1.4, 8, 6)
    put(c, "c4-r3", rx0 + 24, py0 + 198, "가정양육 0~1세", pw - 44, 22, 16, INK_SOFT, "sb", anchor="lm", track=-0.4)
    put(c, "c4-r4", rx0 + 24, py0 + 236, "월 30만 원 더", pw - 44, 30, 20, TERRA, "b", anchor="lm", track=-0.6)
    put(c, "c4-r5", rx0 + 24, py0 + 274, "어린이집을 안 보내면 추가", pw - 44, 20, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)

    # 확정 vs 대기 안내
    ny0 = py0 + ph + 16
    c.rrect((ML, ny0, MR, ny0 + 122), 20, fill=GOLD_L)
    emoji(c, "📌", ML + 42, ny0 + 30, 26)
    put(c, "c4-n1", ML + 78, ny0 + 30, "예산은 확정, 근거 법안은 국회 본회의 표결 전", MR - ML - 100, 25, 18, INK, "b", anchor="lm", track=-0.5)
    put(c, "c4-n2", ML + 78, ny0 + 62, "금액·지급 방식은 예산·정부 개편안 기준 · 법안 통과 후 확정", MR - ML - 100, 21, 16, INK_SOFT, "sb", anchor="lm", track=-0.3)
    put(c, "c4-n3", ML + 78, ny0 + 94, "2027년 출생아는 아동수당 대신 아동기본수당 체계로 전환", MR - ML - 100, 21, 16, INK_SOFT, "sb", anchor="lm", track=-0.3)

    strip_dark(c, ny0 + 122 + 14, 72, "아이맞이지원금 분기별 4회 지급 · 1~6월 출생아는 7월에 차액 정산", icon="✅",
               bg=TERRA, fg=WHITE, size=23, r=18, min_size=16, tag="c4-s1")
    strip_dark(c, ny0 + 122 + 14 + 82, 72, "아동수당 1월분부터 만 10세 미만 · 1/21부터 아동수당·첫만남이용권 자동 지급", icon="✅",
               bg=SAGE_D, fg=WHITE, size=23, r=18, min_size=16, tag="c4-s2")
    strip_dark(c, ny0 + 122 + 14 + 82 * 2, 72, "둘째 출산크레딧 12→15개월 · 혼인지원금 100만 원(하반기 예정·상임위 계류)", icon="✅",
               bg=TERRA, fg=WHITE, size=23, r=18, min_size=16, tag="c4-s3")
    c.save(os.path.join(OUT, "card-4.png"))


# ================================================== 05 — 일하는 부모·직장인
def card5():
    c = Canvas(bg=CREAM)
    chrome(c, 5)
    y = head(c, "💼", "회사에서 챙길 것 · 2027년", "출산휴가 225만·임신기 시차,", "직장인은 이것부터", s1=40, s2=54)

    items = [
        ("출산전후휴가 급여 상한", "30일 기준 220만 → 225만 원", "배우자 출산휴가·난임치료휴가 급여 상한도 올라요", "1월 1일", TERRA),
        ("임신기 시차출퇴근", "노동자 1명당 월 20만 원 지원", "임신기 노동자 시차출퇴근 허용한 중소·중견기업에 유연근무 장려금", "1월 1일", SAGE_D),
        ("연차 반일(반차) 사용", "연 5일 범위에서 반일 단위 청구", "불리한 처우 금지 · 위반 시 500만 원 이하 벌금", "6월 10일", SAGE_D),
    ]
    ly0 = y + 12
    lh = 152
    for i, (label, big, sub, when, col) in enumerate(items):
        y0 = ly0 + i * (lh + 14)
        y1 = y0 + lh
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        num_circle(c, ML + 54, y0 + lh / 2, 28, i + 1, col, WHITE, 30)
        put(c, f"c5-lab{i}", ML + 100, y0 + 34, label, 620, 23, 17, INK_SOFT, "sb", anchor="lm", track=-0.5)
        pill(c, MR - 22, y0 + 34, when, WHITE, col if i < 2 else TERRA, size=20, pad=14, h=36, anchor="rm")
        put(c, f"c5-big{i}", ML + 100, y0 + 82, big, MR - ML - 128, 32, 22, INK, "b", anchor="lm", track=-0.8)
        put(c, f"c5-sub{i}", ML + 100, y0 + 122, sub, MR - ML - 128, 21, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)

    ny0 = ly0 + 3 * (lh + 14) - 14 + 18
    c.rrect((ML, ny0, MR, ny0 + 78), 20, fill=GOLD_L)
    emoji(c, "📌", ML + 42, ny0 + 39, 24)
    put(c, "c5-note", ML + 78, ny0 + 38, "육아기 10시 출근제 조건은 이전 글에서 확인하세요", MR - ML - 100, 25, 18, INK, "b", anchor="lm", track=-0.5)
    strip_dark(c, ny0 + 78 + 16, 74, "출산휴가 급여는 고용24 신청 · 임신기 시차 장려금은 사업주 신청", icon="✅",
               bg=SAGE_D, fg=WHITE, size=23, r=18, min_size=16, tag="c5-strip")
    c.save(os.path.join(OUT, "card-5.png"))


# ================================================== 06 — 병원비·생활 숫자
def card6():
    c = Canvas(bg=CREAM)
    chrome(c, 6)
    y = head(c, "🦷", "1월 1일부터 · 부모님·아이 병원비", "임플란트 2개·레진 13세,", "병원비 이렇게 달라져요", s1=40, s2=54)

    items = [
        ("65세 이상 완전 무치악 임플란트", "평생 2개 건강보험 적용", "사전등록 필수 · 1인 약 230만 원 부담↓ (완전틀니는 7년 후)", TERRA),
        ("광중합형 복합레진 (충치 충전)", "5~12세 → 5~13세", "13세 아동 약 14만 명, 연 22만 원 부담↓", SAGE_D),
        ("외래진료 본인부담", "연 300회 초과 시 90%", "301회부터 · 18세 미만·임산부 등은 제외", SAGE_D),
    ]
    ly0 = y + 10
    lh = 132
    for i, (label, big, sub, col) in enumerate(items):
        y0 = ly0 + i * (lh + 12)
        y1 = y0 + lh
        panel(c, ML, y0, MR, y1, r=20)
        c.rrect((ML, y0, ML + 8, y1), 4, fill=col)
        num_circle(c, ML + 54, y0 + lh / 2, 27, i + 1, col, WHITE, 29)
        put(c, f"c6-lab{i}", ML + 98, y0 + 32, label, MR - ML - 126, 22, 16, INK_SOFT, "sb", anchor="lm", track=-0.4)
        put(c, f"c6-big{i}", ML + 98, y0 + 72, big, MR - ML - 126, 32, 22, INK, "b", anchor="lm", track=-0.8)
        put(c, f"c6-sub{i}", ML + 98, y0 + 106, sub, MR - ML - 126, 20, 15, INK_SOFT, "sb", anchor="lm", track=-0.3)

    ny0 = ly0 + 3 * (lh + 12) - 12 + 16
    c.rrect((ML, ny0, MR, ny0 + 120), 20, fill=SAGE_L)
    emoji(c, "🗓️", ML + 42, ny0 + 28, 24)
    put(c, "c6-t1", ML + 78, ny0 + 28, "1월 1일 휘발유 최고가격 해제 (경유·등유는 1/15까지 유지)", MR - ML - 100, 23, 17, SAGE_D, "b", anchor="lm", track=-0.4)
    put(c, "c6-t2", ML + 78, ny0 + 60, "3월 유아 무상교육·보육 3~5세 · 4월 기초연금 월 38만 원", MR - ML - 100, 23, 17, SAGE_D, "b", anchor="lm", track=-0.4)
    put(c, "c6-t3", ML + 78, ny0 + 92, "4월 기초연금 부부감액 10%는 저소득 구간 기준", MR - ML - 100, 23, 17, SAGE_D, "b", anchor="lm", track=-0.4)

    strip_dark(c, ny0 + 120 + 16, 74, "외래진료 횟수는 건강보험 25시 앱에서 확인할 수 있어요 (약 3개월 시차)", icon="📌",
               bg=SAGE_D, fg=WHITE, size=23, r=18, min_size=16, tag="c6-strip")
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
    print("DONE changes-2027 6 cards + preview ->", OUT)
