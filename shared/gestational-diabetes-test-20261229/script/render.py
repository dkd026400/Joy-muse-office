# -*- coding: utf-8 -*-
"""임산부 임당검사 (임신성 당뇨 검사) — 카드뉴스 6장 (1080x1080)

01 임당검사 한눈에 (24~28주 · 인슐린 저항성)
02 일반 vs 고위험군 조기 검사 시기
03 50g 선별 → 100g 정밀 / 75g 검사 정상 수치 비교
04 50g vs 100g·75g 금식·준비 비교
05 관리해야 하는 이유(위험 3가지) + 관리법 3가지
06 검사 전 체크리스트 3단계

크림·세이지·테라코타·머스타드 톤, GmarketSans + NotoColorEmoji, 3배 슈퍼샘플링.
"""
import os
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
from base import (
    Canvas, F, S, W, H, chip,
    CREAM, CREAM_D, WHITE, INK, INK_SOFT, INK_MUTE,
    SAGE, SAGE_D, SAGE_M, SAGE_L, SAGE_XL,
    CORAL, CORAL_D, CORAL_L, GOLD, GOLD_L,
    ic_check, ic_check_badge, ic_arrow, ic_minus_badge, ic_plus_badge,
)
from kit import text_fit, fit

OUT = "/workspace/downloads/gestational-diabetes-test-20261229"
BORDER_L = (232, 226, 214)
EMOJI_FONT_PATH = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
ML, MR = 76, 1004
TERRA = (186, 48, 42)
TERRA_D = (146, 36, 32)
TERRA_L = (251, 232, 228)
MUSTARD = (255, 225, 92)
WARN = []
TOTAL = 6


def chk(tag, s, font, maxw):
    w = Canvas.tw(s, font)
    if w > maxw:
        WARN.append(f"[OVER:{tag}] {w:.1f} > {maxw} :: {s}")
    return w


def tf(c, tag, x, y, s, max_w, size, min_size, fill, weight="b", anchor="la", track=0.0):
    f, w = text_fit(c, x, y, s, max_w, size, min_size, fill, weight, anchor=anchor, track=track)
    if w > max_w + 0.5:
        WARN.append(f"[TF:{tag}] {w:.1f} > {max_w} :: {s}")
    fs = f.size / S
    if fs < min_size - 0.01:
        WARN.append(f"[SHRINK:{tag}] {fs:.1f} < {min_size} :: {s}")
    return f, w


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
    c.tracked((ML, 54), "조이의 임신육아 노트", F("m", 21), INK_MUTE, track=-0.6, stroke_w=0.15)
    c.text((MR, 54), f"{n:02d} / {TOTAL:02d}", F("sb", 21), INK_MUTE, anchor="ra", stroke_w=0.15)


def head(c, icon_ch, eyebrow_txt, line1, line2, size=44, size2=56, hl=MUSTARD, col2=TERRA):
    emoji(c, icon_ch, ML + 14, 132, 26)
    c.tracked((ML + 40, 130), eyebrow_txt, F("sb", 23), INK_SOFT, track=-0.8, anchor="lm", stroke_w=0.2)
    f1, f2 = F("b", size), F("b", size2)
    c.tracked((ML, 164), line1, f1, INK, track=-1.6)
    w2 = (sum(f2.getlength(ch) for ch in line2) + (-1.9) * S * (len(line2) - 1)) / S
    y2 = 164 + size * 1.32
    c.rect((ML - 6, y2 + size2 * 0.47, ML + w2 + 10, y2 + size2 * 1.0), hl)
    c.tracked((ML, y2), line2, f2, col2, track=-1.9)
    chk("head1", line1, f1, MR - ML)
    chk("head2", line2, f2, MR - ML - 10)
    chk("eyebrow", eyebrow_txt, F("sb", 23), 940)
    return y2 + size2 * 1.25


def bottom_tip(c, txt, y=930, fill_bg=SAGE_L, fg=INK, size=23):
    c.rrect((ML, y, MR, y + 62), 10, fill=fill_bg)
    emoji(c, "👉", ML + 34, y + 31, 20)
    tf(c, "bottom_tip", ML + 60, y + 30, txt, MR - ML - 88, size, 14, fg, "sb", anchor="lm", track=-0.4)


def strip(c, y, h, ic, txt, bg, fg, size=21, min_size=14, tag="strip"):
    c.rrect((ML, y, MR, y + h), 12, fill=bg)
    if ic:
        emoji(c, ic, ML + 32, y + h / 2, 20)
        tf(c, tag, ML + 58, y + h / 2 - 1, txt, MR - ML - 84, size, min_size, fg, "sb", anchor="lm", track=-0.4)
    else:
        tf(c, tag, ML + 26, y + h / 2 - 1, txt, MR - ML - 52, size, min_size, fg, "sb", anchor="lm", track=-0.4)


def tag_pill(c, x, cy, label, fg, bg, size=18, pad=16, h=32, anchor="lm"):
    fm = F("sb", size)
    w = c.tw(label, fm) + pad * 2
    x0 = x if anchor == "lm" else (x - w if anchor == "rm" else x - w / 2)
    c.rrect((x0, cy - h / 2, x0 + w, cy + h / 2), h / 2, fill=bg)
    c.text((x0 + w / 2, cy), label, fm, fg, anchor="mm")
    return w


def panel(c, x0, y0, x1, y1, r=16, fill=WHITE, outline=BORDER_L):
    c.shadow((x0, y0, x1, y1), r, blur=14, dy=6, alpha=10)
    c.rrect((x0, y0, x1, y1), r, fill=fill, outline=outline, width=1.5)


# ================================================== 01 임당검사 한눈에
def card1():
    c = Canvas()
    chrome(c, 1)
    head(c, "🩺", "임신 24~28주 · 임신성 당뇨 확인 검사", "임당검사는", "임신성 당뇨 확인 검사", size=44, size2=56)

    # 정의 박스
    by0, by1 = 302, 396
    c.shadow((ML, by0, MR, by1), 16, blur=14, dy=6, alpha=12)
    c.rrect((ML, by0, MR, by1), 16, fill=SAGE_D)
    c.text((ML + 28, by0 + 24), "임신성 당뇨병", F("sb", 20), SAGE_L, anchor="lm")
    tf(c, "c1-def", ML + 28, by0 + 62, "임신 중 처음 발견되는 높은 혈당", MR - ML - 56, 32, 20, WHITE, "b", anchor="lm", track=-0.8)

    # 흐름 3단계
    fy0, fy1 = 414, 548
    tw = (MR - ML - 2 * 44) / 3
    flows = [
        ("🌙", "태반 호르몬 ↑", "임신 중 늘어나요"),
        ("🩸", "인슐린 저항성 ↑", "2~3배 커져요"),
        ("📈", "혈당 ↑", "임신성 당뇨"),
    ]
    for i, (ic, t1, t2) in enumerate(flows):
        x0 = ML + i * (tw + 44)
        x1 = x0 + tw
        panel(c, x0, fy0, x1, fy1, r=16, fill=TERRA_L if i == 2 else WHITE, outline=(240, 200, 190) if i == 2 else BORDER_L)
        emoji(c, ic, x0 + tw / 2, fy0 + 34, 24)
        tf(c, f"c1-f1-{i}", x0 + tw / 2, fy0 + 76, t1, tw - 24, 24, 15, TERRA if i == 2 else INK, "b", anchor="mm", track=-0.6)
        tf(c, f"c1-f2-{i}", x0 + tw / 2, fy0 + 108, t2, tw - 24, 18, 12, INK_SOFT, "sb", anchor="mm", track=-0.3)
        if i < 2:
            ic_arrow(c, x1 + 22, (fy0 + fy1) / 2, 24, INK_SOFT, 2.6)

    strip(c, 566, 54, "🚫", "단 음식을 많이 먹어서 생기는 병이 아니에요", MUSTARD, INK, size=22, min_size=14, tag="c1-sweet")
    strip(c, 632, 54, "👶", "정상 체중이어도, 단 음식을 안 먹어도 생길 수 있어요", WHITE, INK, size=21, min_size=14, tag="c1-weight")

    # 3줄 요약 박스
    sy0, sy1 = 706, 896
    panel(c, ML, sy0, MR, sy1, r=16)
    c.text((ML + 28, sy0 + 30), "이것만 기억하세요", F("b", 20), SAGE_D, anchor="lm")
    lines = [
        ("1", "임신 중에는 인슐린이 일을 잘 안 해요(인슐린 저항성)"),
        ("2", "몸이 인슐린을 충분히 못 만들면 혈당이 높아져요"),
        ("3", "임신 24~28주에 모든 산모가 검사를 받아요"),
    ]
    for i, (num, t) in enumerate(lines):
        yy = sy0 + 68 + i * 44
        c.circle(ML + 42, yy, 15, fill=SAGE_D)
        c.text((ML + 42, yy + 1), num, F("b", 17), WHITE, anchor="mm")
        tf(c, f"c1-l{i}", ML + 70, yy, t, MR - ML - 100, 21, 14, INK, "sb", anchor="lm", track=-0.4)

    bottom_tip(c, "임신 24~28주에 모든 산모가 받는 정기 검사예요", size=22)
    c.save(os.path.join(OUT, "card-1.png"))


# ================================================== 02 시기 — 일반 vs 고위험군
def card2():
    c = Canvas()
    chrome(c, 2)
    head(c, "📅", "임산부 임당검사 시기", "보통 24~28주에,", "고위험군은 더 일찍", size=42, size2=54)

    # 좌우 비교
    py0, py1 = 300, 500
    pw = (MR - ML - 16) / 2
    # 일반
    x0 = ML
    panel(c, x0, py0, x0 + pw, py1, r=16)
    c.rrect((x0, py0, x0 + pw, py0 + 9), 4, fill=SAGE_D)
    tag_pill(c, x0 + 22, py0 + 40, "일반 산모", WHITE, SAGE_D, size=19, pad=14, h=32)
    tf(c, "c2-normal1", x0 + 22, py0 + 88, "임신 24~28주", pw - 44, 36, 22, INK, "b", anchor="lm", track=-1.0)
    tf(c, "c2-normal2", x0 + 22, py0 + 136, "이 시기에 한 번 검사해요", pw - 44, 20, 13, INK_SOFT, "sb", anchor="lm", track=-0.4)

    # 고위험군
    x0 = ML + pw + 16
    panel(c, x0, py0, x0 + pw, py1, r=16, fill=TERRA_L, outline=(240, 200, 190))
    c.rrect((x0, py0, x0 + pw, py0 + 9), 4, fill=TERRA)
    tag_pill(c, x0 + 22, py0 + 40, "고위험군", WHITE, TERRA, size=19, pad=14, h=32)
    tf(c, "c2-high1", x0 + 22, py0 + 88, "임신 초기 검사부터", pw - 44, 32, 20, TERRA_D, "b", anchor="lm", track=-1.0)
    tf(c, "c2-high2", x0 + 22, py0 + 126, "정상이면 24~28주에 다시 검사해요", pw - 44, 18, 12, INK, "sb", anchor="lm", track=-0.3)

    # 고위험군 목록
    ly0, ly1 = 512, 776
    panel(c, ML, ly0, MR, ly1, r=16)
    c.text((ML + 26, ly0 + 28), "이런 경우엔 미리 검사해 봐요", F("b", 22), INK, anchor="lm")
    items = [
        "이전 임신에서 임신성 당뇨를 진단받았어요",
        "직계 가족 중에 당뇨병이 있어요",
        "임신 전 비만이거나 혈당 이상이 있었어요",
        "이전에 4kg 이상 거대아를 낳았어요",
        "원인 없이 사산·조산·유산한 적이 있어요",
    ]
    for i, t in enumerate(items):
        yy = ly0 + 66 + i * 40
        c.circle(ML + 44, yy, 5, fill=TERRA)
        tf(c, f"c2-item{i}", ML + 62, yy, t, MR - ML - 100, 21, 13, INK, "sb", anchor="lm", track=-0.4)

    strip(c, 788, 52, "👯", "쌍둥이 이상 다태임신도 임신성 당뇨가 더 흔해요", TERRA_L, TERRA_D, size=21, min_size=13, tag="c2-twins")
    strip(c, 850, 52, "📌", "고위험군이면 첫 진료 때부터 혈당 검사를 해요", SAGE_XL, SAGE_D, size=20, min_size=13, tag="c2-first")

    bottom_tip(c, "조기 검사가 정상이어도 24~28주에 다시 검사해요", size=22)
    c.save(os.path.join(OUT, "card-2.png"))


# ================================================== 03 정상 수치 비교
def card3():
    c = Canvas()
    chrome(c, 3)
    head(c, "📊", "50g 선별검사 → 100g 정밀검사", "정상 수치,", "한눈에 비교해요", size=42, size2=56)

    # 50g 선별검사 스트립
    sy0, sy1 = 300, 372
    c.shadow((ML, sy0, MR, sy1), 16, blur=14, dy=6, alpha=12)
    c.rrect((ML, sy0, MR, sy1), 16, fill=SAGE_D)
    c.text((ML + 24, sy0 + 24), "50g 선별검사", F("b", 24), MUSTARD, anchor="lm")
    c.text((ML + 24, sy0 + 52), "마신 뒤 1시간 후 채혈", F("sb", 19), SAGE_L, anchor="lm")
    c.text((MR - 24, sy0 + 32), "140 mg/dL 미만이면 통과", F("b", 24), WHITE, anchor="rm")
    c.text((MR - 24, sy0 + 56), "고위험 산모는 130까지 봐요", F("sb", 16), SAGE_L, anchor="rm")

    # 100g 표 (왼쪽) / 75g 표 (오른쪽)
    ty0 = 390
    tw = (MR - ML - 16) / 2
    # 100g
    x0 = ML
    panel(c, x0, ty0, x0 + tw, 746, r=16)
    c.rrect((x0, ty0, x0 + tw, ty0 + 9), 4, fill=TERRA)
    tag_pill(c, x0 + 20, ty0 + 40, "100g 정밀검사", WHITE, TERRA, size=19, pad=14, h=32)
    tf(c, "c3-100-sub", x0 + 20, ty0 + 72, "2단계 · 0시간부터 3시간까지", tw - 34, 17, 12, INK_MUTE, "sb", anchor="lm", track=-0.2)
    rows100 = [("공복", "95"), ("1시간 후", "180"), ("2시간 후", "155"), ("3시간 후", "140")]
    funit = F("sb", 15)
    wu = c.tw("mg/dL", funit)
    for i, (when, val) in enumerate(rows100):
        yy = ty0 + 104 + i * 50
        c.rrect((x0 + 20, yy - 22, x0 + tw - 20, yy + 22), 8, fill=SAGE_XL if i % 2 == 0 else WHITE)
        c.text((x0 + 36, yy), when, F("sb", 21), INK, anchor="lm")
        c.text((x0 + tw - 30, yy), "mg/dL", funit, INK_MUTE, anchor="rm")
        c.text((x0 + tw - 30 - wu - 8, yy), f"≥ {val}", F("b", 26), TERRA if i == 0 else SAGE_D, anchor="rm")
    tf(c, "c3-100-note", x0 + 20, ty0 + 322, "4개 중 2개 이상 넘으면 임신성 당뇨", tw - 34, 19, 13, TERRA_D, "b", anchor="lm", track=-0.4)

    # 75g
    x0 = ML + tw + 16
    panel(c, x0, ty0, x0 + tw, 746, r=16)
    c.rrect((x0, ty0, x0 + tw, ty0 + 9), 4, fill=SAGE_D)
    tag_pill(c, x0 + 20, ty0 + 40, "75g 검사", WHITE, SAGE_D, size=19, pad=14, h=32)
    tf(c, "c3-75-sub", x0 + 20, ty0 + 72, "1단계 · 0시간부터 2시간까지", tw - 34, 17, 12, INK_MUTE, "sb", anchor="lm", track=-0.2)
    rows75 = [("공복", "92"), ("1시간 후", "180"), ("2시간 후", "153")]
    for i, (when, val) in enumerate(rows75):
        yy = ty0 + 104 + i * 50
        c.rrect((x0 + 20, yy - 22, x0 + tw - 20, yy + 22), 8, fill=SAGE_XL if i % 2 == 0 else WHITE)
        c.text((x0 + 36, yy), when, F("sb", 21), INK, anchor="lm")
        c.text((x0 + tw - 30, yy), "mg/dL", funit, INK_MUTE, anchor="rm")
        c.text((x0 + tw - 30 - wu - 8, yy), f"≥ {val}", F("b", 26), SAGE_D, anchor="rm")
    # 3시간 행은 비어 있음을 표시
    yy = ty0 + 104 + 3 * 50
    c.rrect((x0 + 20, yy - 22, x0 + tw - 20, yy + 22), 8, fill=WHITE)
    c.text((x0 + 36, yy), "3시간 후", F("sb", 21), INK_MUTE, anchor="lm")
    c.text((x0 + tw - 36, yy), "검사 안 해요", F("sb", 18), INK_MUTE, anchor="rm")
    tf(c, "c3-75-note", x0 + 20, ty0 + 322, "3개 중 1개 이상 넘으면 임신성 당뇨", tw - 34, 19, 13, SAGE_D, "b", anchor="lm", track=-0.4)

    strip(c, 760, 50, "🏥", "병원에 따라 100g(2단계) 또는 75g(1단계) 검사를 골라요", SAGE_XL, SAGE_D, size=19, min_size=12, tag="c3-choose")
    strip(c, 816, 50, "📌", "50g 선별에서 기준을 넘어도 확정은 아니에요", WHITE, INK, size=19, min_size=12, tag="c3-not")
    strip(c, 872, 50, "✅", "수치는 병원마다 기준이 조금 다를 수 있어요", WHITE, INK_SOFT, size=19, min_size=12, tag="c3-diff")

    bottom_tip(c, "표 수치는 진단 기준이고, 정상은 그 미만이에요", y=936, size=22)
    c.save(os.path.join(OUT, "card-3.png"))


# ================================================== 04 금식·준비 비교
def card4():
    c = Canvas()
    chrome(c, 4)
    head(c, "💧", "임당검사 전 금식해야 할까?", "50g은 금식 없이,", "100g·75g은 8시간 금식", size=42, size2=52)

    # 비교 표
    ty0, ty1 = 298, 700
    panel(c, ML, ty0, MR, ty1, r=16)
    col0 = ML + 20
    col1 = ML + 246
    col2 = ML + 600
    # 헤더
    c.rrect((ML + 1, ty0 + 1, MR - 1, ty0 + 62), 16, fill=SAGE_D)
    c.rect((ML + 1, ty0 + 36, MR - 1, ty0 + 62), SAGE_D)
    c.text((col0 + 8, ty0 + 32), "구분", F("b", 21), WHITE, anchor="lm")
    c.text((col1, ty0 + 32), "50g 선별검사", F("b", 23), MUSTARD, anchor="lm")
    c.text((col2, ty0 + 32), "100g·75g 정밀검사", F("b", 23), MUSTARD, anchor="lm")

    rows = [
        ("금식", "필요 없어요", ["전날부터 최소 8시간 금식"]),
        ("언제 마셔요", "식사 여부 상관없이", ["공복에 마셔요"]),
        ("채혈 횟수", "1시간 후 1번", ["100g은 0·1·2·3시간 4번", "75g은 0·1·2시간 3번"]),
        ("검사 3일 전까지", "평소 식사 그대로", ["평소 식사 그대로"]),
    ]
    for i, (label, v1, v2lines) in enumerate(rows):
        ry = ty0 + 62 + i * 85
        if i % 2 == 1:
            c.rect((ML + 1, ry, MR - 1, ry + 85), (250, 247, 240))
        tf(c, f"c4-label-{i}", col0 + 8, ry + 43, label, col1 - col0 - 14, 20, 13, SAGE_D, "b", anchor="lm")
        tf(c, f"c4-v1-{i}", col1, ry + 43, v1, col2 - col1 - 16, 22, 14, INK, "sb", anchor="lm", track=-0.4)
        if len(v2lines) == 1:
            tf(c, f"c4-v2-{i}", col2, ry + 43, v2lines[0], MR - col2 - 20, 22, 14,
               TERRA if i == 0 else INK, "b" if i == 0 else "sb", anchor="lm", track=-0.4)
        else:
            for j, ln in enumerate(v2lines):
                tf(c, f"c4-v2-{i}-{j}", col2, ry + 29 + j * 29, ln, MR - col2 - 20, 20, 13, INK, "sb", anchor="lm", track=-0.4)
        if i > 0:
            c.line([(ML + 16, ry), (MR - 16, ry)], BORDER_L, 1.5)

    # 주의사항
    wy0, wy1 = 718, 880
    c.shadow((ML, wy0, MR, wy1), 16, blur=14, dy=6, alpha=12)
    c.rrect((ML, wy0, MR, wy1), 16, fill=TERRA)
    emoji(c, "⚠️", ML + 40, wy0 + 38, 28)
    c.text((ML + 76, wy0 + 37), "이것만은 하지 마세요", F("b", 24), MUSTARD, anchor="lm")
    tf(c, "c4-warn1", ML + 28, wy0 + 82, "며칠 전부터 굶거나 탄수화물을 끊으면 안 돼요", MR - ML - 56, 26, 17, WHITE, "b", anchor="lm", track=-0.6)
    tf(c, "c4-warn2", ML + 28, wy0 + 120, "검사 3일 전까지는 평소처럼 식사하고 활동해요", MR - ML - 56, 20, 14, (255, 226, 220), "sb", anchor="lm", track=-0.4)

    strip(c, 898, 52, "💧", "100g·75g은 전날부터 공복, 검사 중 생수는 마셔도 돼요", SAGE_XL, SAGE_D, size=20, min_size=13, tag="c4-water")
    bottom_tip(c, "검사 전 식사 지침은 병원 안내를 먼저 확인해요", y=956, size=21)
    c.save(os.path.join(OUT, "card-4.png"))


# ================================================== 05 관리 이유 + 관리법
def card5():
    c = Canvas()
    chrome(c, 5)
    head(c, "🛡️", "임신성 당뇨, 왜 관리할까요?", "잘 관리하면", "괜찮아요", size=42, size2=60)

    # 위험 3타일
    tiles = [
        ("👶", "거대아", "4kg 이상 큰 아기"),
        ("🫀", "임신중독증", "자간전증 위험 ↑"),
        ("🍼", "신생아 저혈당", "출산 후 혈당 뚝"),
    ]
    ty0, ty1 = 300, 440
    tw = (MR - ML - 24) / 3
    for i, (ic, t1, t2) in enumerate(tiles):
        x0 = ML + i * (tw + 12)
        x1 = x0 + tw
        panel(c, x0, ty0, x1, ty1, r=14, fill=TERRA_L if i == 1 else WHITE, outline=(240, 200, 190) if i == 1 else BORDER_L)
        emoji(c, ic, x0 + tw / 2, ty0 + 34, 24)
        tf(c, f"c5-t1-{i}", x0 + tw / 2, ty0 + 76, t1, tw - 20, 23, 14, INK, "b", anchor="mm", track=-0.6)
        tf(c, f"c5-t2-{i}", x0 + tw / 2, ty0 + 108, t2, tw - 20, 17, 12, INK_SOFT, "sb", anchor="mm", track=-0.3)

    # 관리법 3가지
    my0 = 458
    items = [
        ("1", "식사 조절", "3끼와 간식을 나눠 규칙적으로 식사해요"),
        ("2", "가벼운 운동", "식사 후 10~15분 걷기, 주 5회 30분 정도 산책이 좋아요"),
        ("3", "혈당 측정·진료", "하루 4~7회 자가측정 · 식사·운동으로 안 되면 인슐린으로 도와요"),
    ]
    rh = 128
    for i, (num, t1, t2) in enumerate(items):
        y0 = my0 + i * (rh + 12)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=14)
        c.rrect((ML, y0, ML + 9, y1), 4, fill=SAGE_D)
        c.circle(ML + 54, y0 + rh / 2, 25, fill=SAGE_D)
        c.text((ML + 54, y0 + rh / 2 + 1), num, F("b", 25), WHITE, anchor="mm")
        c.text((ML + 100, y0 + 42), t1, F("b", 25), INK, anchor="lm")
        tf(c, f"c5-m{i}", ML + 100, y0 + 88, t2, MR - ML - 128, 20, 13, INK_SOFT, "sb", anchor="lm", track=-0.4)

    strip(c, 884, 50, "💉", "인슐린은 태반을 거의 통과하지 않아 태아에 직접 영향이 없어요", SAGE_XL, SAGE_D, size=19, min_size=12, tag="c5-insulin")
    bottom_tip(c, "식사·운동이 기본, 목표는 정상에 가까운 혈당이에요", y=942, size=21)
    c.save(os.path.join(OUT, "card-5.png"))


# ================================================== 06 검사 전 체크리스트
def card6():
    c = Canvas()
    chrome(c, 6)
    head(c, "✅", "임당검사 전 체크리스트", "검사 전,", "3가지만 챙겨요", size=42, size2=60)

    items = [
        ("1", "검사 종류·금식 확인", "50g인지 100g·75g인지, 언제부터 금식인지 병원에 물어봐요"),
        ("2", "평소 식사 그대로", "며칠 전부터 굶거나 탄수화물을 끊지 않아요"),
        ("3", "검사 당일 준비", "100g·75g은 최소 8시간 공복, 물은 OK · 병원 안내 따르기"),
    ]
    ry0, rh, gap = 306, 150, 14
    for i, (num, t1, t2) in enumerate(items):
        y0 = ry0 + i * (rh + gap)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=16)
        c.rrect((ML, y0, ML + 9, y1), 4, fill=TERRA if i == 0 else SAGE_D)
        c.circle(ML + 62, y0 + rh / 2, 31, fill=TERRA if i == 0 else SAGE_D)
        c.text((ML + 62, y0 + rh / 2 + 1), num, F("b", 31), WHITE, anchor="mm")
        c.text((ML + 116, y0 + 48), t1, F("b", 28), INK, anchor="lm")
        tf(c, f"c6-t{i}", ML + 116, y0 + 100, t2, MR - ML - 144, 21, 13, INK_SOFT, "sb", anchor="lm", track=-0.4)

    strip(c, 818, 52, "📌", "병원마다 기준이 조금 다를 수 있어요", MUSTARD, INK, size=21, min_size=13, tag="c6-diff")
    strip(c, 880, 52, "🙋", "검사 시기와 방법은 담당 선생님 안내가 먼저예요", WHITE, INK, size=20, min_size=13, tag="c6-doc")
    bottom_tip(c, "걱정하지 말고 정해진 시기에 검사만 받으면 돼요", y=944, size=21)
    c.save(os.path.join(OUT, "card-6.png"))


# ================================================== 미리보기 (카드 6장 · 3×2)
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
    print("DONE gestational-diabetes-test 6 cards + preview")
