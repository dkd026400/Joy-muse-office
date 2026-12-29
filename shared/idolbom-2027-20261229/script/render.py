# -*- coding: utf-8 -*-
"""아이돌봄서비스 2027 (소득·재산 조사 전환 · 초등 지원율 인상 · 이용료 5% 인상) — 카드뉴스 6장 (1080x1080)

01 2027년 3가지 변화 — 판정 방식 · 초등 지원율 · 이용료
02 소득·재산 조사(38개 항목) + 소득인정액 계산 + 기본재산액
03 초등 자녀 지원율·본인부담금 (가~마형) + 나형 월 40시간 예시
04 시간당 이용료 5% 인상 (4개 서비스) + 이유(돌봄수당) + 할증
05 신청 절차 4단계 + 기존 이용 가구 1월 재판정 + 문의처
06 다자녀·쌍둥이·취약가구 추가 지원 (2×2)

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

OUT = "/workspace/downloads/idolbom-2027-20261229"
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
    c.tracked((ML, 54), "조이의 생활정보 노트", F("m", 21), INK_MUTE, track=-0.6, stroke_w=0.15)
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


# ================================================== 01 2027년 3가지 변화
def card1():
    c = Canvas()
    chrome(c, 1)
    head(c, "🔔", "2027. 1. 1. 시행 · 성평등가족부고시 제2026-53호", "아이돌봄서비스,", "3가지가 바뀌어요", size=44, size2=58)

    rows = [
        ("1", "지원 유형 판정", "건강보험료", "소득·재산 조사(38개 항목)", SAGE_D, SAGE_XL),
        ("2", "초등 자녀 지원율", "80·50·25·10%", "85·60·30·15%", SAGE_D, SAGE_XL),
        ("3", "시간당 이용료", "12,790원", "13,430원 (+5%)", TERRA, TERRA_L),
    ]
    ry0, rh, gap = 306, 162, 12
    for i, (num, label, before, after, col, bg) in enumerate(rows):
        y0 = ry0 + i * (rh + gap)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1)
        c.rrect((ML, y0, ML + 9, y1), 4, fill=col)
        c.circle(ML + 58, y0 + rh / 2, 27, fill=col)
        c.text((ML + 58, y0 + rh / 2 + 1), num, F("b", 27), WHITE, anchor="mm")
        tag_pill(c, ML + 102, y0 + 38, label, WHITE, col, size=19, pad=14, h=32)
        # 변경 전 → 변경 후
        fb = F("sb", 25)
        wb = c.tw(before, fb)
        c.text((ML + 102, y0 + 98), before, fb, INK_MUTE, anchor="lm", stroke_w=0.1)
        ax = ML + 102 + wb + 16
        ic_arrow(c, ax + 18, y0 + 98, 26, INK_SOFT, 2.6)
        tf(c, f"c1-after{i}", ax + 46, y0 + 98, after, MR - 26 - (ax + 46), 34, 20, col if col == TERRA else SAGE_D, "b", anchor="lm", track=-1.0)

    strip(c, 830, 52, "📌", "기존 이용 가구는 1월 재판정 결과가 나오기 전까지 1월 말까지 지난해 기준", WHITE, INK, size=20, min_size=13, tag="c1-old")
    bottom_tip(c, "1월 1일부터 새 기준이 적용돼요")
    c.save(os.path.join(OUT, "card-1.png"))


# ================================================== 02 소득·재산 조사 38개 항목
def card2():
    c = Canvas()
    chrome(c, 2)
    head(c, "🔍", "건강보험료 → 소득·재산 조사로 전환", "집·차·땅까지 본다?", "38개 항목 조사해요", size=42, size2=56)

    tiles = [
        ("소득 14개", "근로·사업·임대·연금\n실업급여·산재급여 등", SAGE_D, SAGE_XL),
        ("재산 21개", "주택·토지·건축물·보증금\n자동차·회원권·입주권 등", SAGE_D, SAGE_XL),
        ("공제 3개", "65세 이상·장애인\n34세 이하 근로·사업소득", SAGE_D, SAGE_XL),
    ]
    ty0, ty1 = 300, 470
    tw = (MR - ML - 24) / 3
    for i, (t1, t2, col, bg) in enumerate(tiles):
        x0 = ML + i * (tw + 12)
        x1 = x0 + tw
        panel(c, x0, ty0, x1, ty1)
        c.rect((x0 + 18, ty0, x0 + 150, ty0 + 7), col)
        tf(c, f"c2-t1-{i}", x0 + 20, ty0 + 46, t1, tw - 36, 30, 18, col, "b", anchor="lm", track=-0.8)
        lines = t2.split("\n")
        for j, ln in enumerate(lines):
            tf(c, f"c2-t2-{i}-{j}", x0 + 20, ty0 + 94 + j * 30, ln, tw - 34, 18, 12, INK, "sb", anchor="lm", track=-0.3)

    strip(c, 484, 52, "🚫", "예금 같은 금융재산과 빚은 빼고 조사해요", MUSTARD, INK, size=21, min_size=14, tag="c2-none")

    # 소득인정액 계산 박스
    by0, by1 = 548, 752
    c.shadow((ML, by0, MR, by1), 16, blur=14, dy=6, alpha=12)
    c.rrect((ML, by0, MR, by1), 16, fill=SAGE_D)
    c.tracked((ML + 28, by0 + 22), "소득인정액 = 소득평가액 + 재산의 소득환산액", F("b", 30), MUSTARD, track=-1.0)
    c.line([(ML + 28, by0 + 60), (MR - 28, by0 + 60)], (255, 255, 255), 1.2)
    tf(c, "c2-eq1", ML + 28, by0 + 84, "소득평가액 = 근로소득 × 0.7(30% 공제) + 기타소득 - 공제", MR - ML - 56, 22, 14, WHITE, "sb", anchor="lm", track=-0.4)
    tf(c, "c2-eq2", ML + 28, by0 + 116, "재산의 소득환산액 = (재산 - 기본재산액) × 연 4% ÷ 12개월", MR - ML - 56, 22, 14, WHITE, "sb", anchor="lm", track=-0.4)
    c.dashed_hr(ML + 28, MR - 28, by0 + 144, (150, 175, 155), 1.4, 8, 6)
    tf(c, "c2-eq3", ML + 28, by0 + 166, "기본재산액   대도시 1억 3,500만 · 중소도시 8,500만 · 농어촌 7,250만 원", MR - ML - 56, 19, 12, SAGE_L, "sb", anchor="lm", track=-0.4)

    strip(c, 766, 52, "👪", "같이 사는 2촌 이내 혈족 + 주소지가 다른 부모·미성년 자녀까지 합산", SAGE_XL, SAGE_D, size=19, min_size=13, tag="c2-scope")
    strip(c, 826, 52, "🏙", "특별·광역시·특례시(수원 등)는 대도시 · 세종특별자치시는 중소도시", WHITE, INK, size=19, min_size=13, tag="c2-region")
    bottom_tip(c, "재산은 전액이 아니라 연 4%를 월 소득으로 환산해 더해요")
    c.save(os.path.join(OUT, "card-2.png"))


# ================================================== 03 초등 자녀 지원율·본인부담
def card3():
    c = Canvas()
    chrome(c, 3)
    head(c, "🎒", "시간제 기본형 · 평일 낮 1시간 · 아동 1명", "초등 자녀 지원율,", "미취학과 똑같아졌어요", size=42, size2=52)

    tiers = [
        ("가형", "75% 이하", "80%", "85%", "2,014원", 0.85, SAGE_D),
        ("나형", "~120%", "50%", "60%", "5,372원", 0.60, TERRA),
        ("다형", "~150%", "25%", "30%", "9,400원", 0.30, SAGE_D),
        ("라형", "~250%", "10%", "15%", "11,414원", 0.15, SAGE_D),
    ]
    ry0, rh, gap = 300, 72, 8
    for i, (name, rng, before, after, pay, ratio, col) in enumerate(tiers):
        y0 = ry0 + i * (rh + gap)
        y1 = y0 + rh
        panel(c, ML, y0, MR, y1, r=12)
        # 유형 라벨
        c.rrect((ML + 1, y0 + 1, ML + 96, y1 - 1), 12, fill=col if col == TERRA else SAGE_L)
        c.rect((ML + 80, y0 + 1, ML + 96, y1 - 1), col if col == TERRA else SAGE_L)
        c.text((ML + 48, y0 + 24), name, F("b", 21), WHITE if col == TERRA else SAGE_D, anchor="mm")
        c.text((ML + 48, y0 + 48), rng, F("sb", 14), WHITE if col == TERRA else SAGE_D, anchor="mm")
        # 2026 → 2027
        c.text((ML + 112, y0 + rh / 2), f"{before} →", F("sb", 19), INK_MUTE, anchor="lm")
        c.text((ML + 196, y0 + rh / 2), after, F("b", 27), col if col == TERRA else SAGE_D, anchor="lm")
        # 막대 (2027 지원율)
        bx0, bx1 = ML + 278, ML + 640
        c.rrect((bx0, y0 + 26, bx1, y0 + 46), 4, fill=CREAM_D)
        c.rect((bx0, y0 + 26, bx0 + (bx1 - bx0) * ratio, y0 + 46), col if col == TERRA else SAGE_M)
        c.text((bx1 + 12, y0 + 36), "2027 지원율", F("sb", 14), INK_MUTE, anchor="lm")
        # 본인부담
        c.text((MR - 24, y0 + 24), "본인부담", F("sb", 15), INK_MUTE, anchor="rm")
        tf(c, f"c3-pay{i}", MR - 24, y0 + 48, pay, 170, 25, 14, col if col == TERRA else SAGE_D, "b", anchor="rm", track=-0.6)

    # 강조 박스
    hy0, hy1 = 624, 764
    c.shadow((ML, hy0, MR, hy1), 16, blur=14, dy=6, alpha=12)
    c.rrect((ML, hy0, MR, hy1), 16, fill=TERRA)
    c.text((ML + 28, hy0 + 28), "나형 초등 자녀 · 시간제 기본형", F("sb", 20), (255, 226, 220), anchor="lm")
    c.tracked((ML + 28, hy0 + 52), "6,394원 → 5,372원", F("b", 44), WHITE, track=-1.4)
    c.text((MR - 28, hy0 + 76), "시간당 1,022원↓", F("b", 25), MUSTARD, anchor="rm")
    c.text((ML + 28, hy0 + 118), "월 40시간이면 월 4만 880원 덜 내요", F("sb", 20), (255, 226, 220), anchor="lm")

    strip(c, 776, 50, "🍼", "0~5세 자녀는 지원율 그대로 · 나형 5,116원 → 5,372원", SAGE_XL, SAGE_D, size=19, min_size=13, tag="c3-young")
    strip(c, 834, 50, "💸", "마형은 정부지원 없이 시간당 13,430원 전액 본인부담", WHITE, INK, size=19, min_size=13, tag="c3-ma")
    bottom_tip(c, "2026년엔 2018.12.31. 이전 출생만 지원율이 낮았어요", size=21)
    c.save(os.path.join(OUT, "card-3.png"))


# ================================================== 04 시간당 이용료 5% 인상
def card4():
    c = Canvas()
    chrome(c, 4)
    head(c, "💳", "2027년 시간당 이용료 · 평일 낮 기준", "시간당 이용료,", "5% 올랐어요", size=42, size2=58)

    fees = [
        ("시간제 기본형", "12,790원", "13,430원", "+640원", SAGE_D, SAGE_M),
        ("시간제 종합형", "16,620원", "17,450원", "+830원", SAGE_D, SAGE_M),
        ("영아종일제", "12,790원", "13,430원", "+640원", SAGE_D, SAGE_M),
        ("질병감염아동", "15,340원", "16,110원", "+770원", TERRA, CORAL),
    ]
    fy0, fh, fgap = 300, 82, 8
    for i, (name, before, after, diff, col, bar) in enumerate(fees):
        y0 = fy0 + i * (fh + fgap)
        y1 = y0 + fh
        panel(c, ML, y0, MR, y1, r=12)
        c.rrect((ML + 1, y0 + 1, ML + 9, y1 - 1), 4, fill=col)
        tf(c, f"c4-name{i}", ML + 28, y0 + 30, name, 260, 23, 15, INK, "b", anchor="lm", track=-0.6)
        c.text((ML + 190, y0 + 28), before, F("sb", 21), INK_MUTE, anchor="lm")
        ic_arrow(c, ML + 300, y0 + 28, 22, INK_SOFT, 2.4)
        c.text((ML + 322, y0 + 28), after, F("b", 28), col, anchor="lm")
        c.text((MR - 24, y0 + 28), diff, F("b", 23), TERRA_D, anchor="rm")
        # 막대 (2027 요금 비율)
        bx0, bx1 = ML + 28, MR - 100
        c.rrect((bx0, y0 + 54, bx1, y0 + 66), 3, fill=CREAM_D)
        ratio = int(after.replace("원", "").replace(",", "")) / 17450
        c.rect((bx0, y0 + 54, bx0 + (bx1 - bx0) * ratio, y0 + 66), bar)

    # 이유 박스
    ry0, ry1 = 660, 796
    c.shadow((ML, ry0, MR, ry1), 16, blur=14, dy=6, alpha=12)
    c.rrect((ML, ry0, MR, ry1), 16, fill=SAGE_D)
    w = tag_pill(c, ML + 26, ry0 + 30, "왜 올랐나", TERRA_D, MUSTARD, size=17, pad=14, h=30)
    c.text((ML + 26 + w + 12, ry0 + 29), "이용료는 아이돌봄사에게 주는 시간당 '돌봄수당'이 기준", F("sb", 19), SAGE_L, anchor="lm")
    c.tracked((ML + 26, ry0 + 50), "2027년 돌봄수당 5% 인상 → 이용료도 5%", F("b", 34), MUSTARD, track=-1.2)
    tf(c, "c4-reason2", ML + 26, ry0 + 114, "정부지원 대상이면 지원율만큼 정부가 지원 — 이용가정은 본인부담금만 내요", MR - ML - 52, 18, 12, SAGE_L, "sb", anchor="lm", track=-0.3)

    strip(c, 806, 50, "🌙", "밤 10시~오전 6시 · 일요일·공휴일은 기본요금 50% 할증 (겹쳐도 50%)", TERRA_L, TERRA_D, size=19, min_size=13, tag="c4-night")
    strip(c, 862, 50, "📌", "종합형은 돌봄+아동 관련 가사, 질병감염은 감염병 아동 돌봄이에요", WHITE, INK, size=19, min_size=13, tag="c4-kind")
    bottom_tip(c, "정부지원금도 함께 올라서 초등 나형은 오히려 내려요", size=21)
    c.save(os.path.join(OUT, "card-4.png"))


# ================================================== 05 신청 절차 & 1월 재판정
def card5():
    c = Canvas()
    chrome(c, 5)
    head(c, "🗓️", "신청 방법 · 기존 이용 가구는 1월 재판정", "신청은 읍·면·동,", "1월엔 재판정부터", size=42, size2=54)

    steps = [
        ("1", "읍·면·동 방문 또는 복지로", "복지로는 맞벌이·등록 한부모만"),
        ("2", "소득·재산 조사(38개 항목)", "행복e음 연계 공적자료로 확인"),
        ("3", "시·군·구가 유형 결정", "신청 후 처리기한 14일 이내"),
        ("4", "국민행복카드 등록 → 신청", "아이돌봄 누리집·모바일 앱"),
    ]
    # 2x2 스텝 카드
    cx0, cy0 = ML, 300
    cw = (MR - ML - 14) / 2
    chh = 96
    for i, (num, t1, t2) in enumerate(steps):
        r, col_i = divmod(i, 2)
        x0 = cx0 + col_i * (cw + 14)
        y0 = cy0 + r * (chh + 10)
        x1, y1 = x0 + cw, y0 + chh
        panel(c, x0, y0, x1, y1, r=14)
        c.circle(x0 + 38, y0 + chh / 2, 22, fill=TERRA if i == 2 else SAGE_D)
        c.text((x0 + 38, y0 + chh / 2 + 1), num, F("b", 22), WHITE, anchor="mm")
        tf(c, f"c5-t1-{i}", x0 + 72, y0 + 32, t1, cw - 88, 21, 14, INK, "b", anchor="lm", track=-0.5)
        tf(c, f"c5-t2-{i}", x0 + 72, y0 + 64, t2, cw - 88, 17, 12, INK_SOFT, "sb", anchor="lm", track=-0.3)

    # 기존 이용 가구 박스
    by0, by1 = 524, 706
    c.shadow((ML, by0, MR, by1), 16, blur=14, dy=6, alpha=12)
    c.rrect((ML, by0, MR, by1), 16, fill=TERRA_L, outline=(240, 200, 190), width=1.5)
    w = tag_pill(c, ML + 26, by0 + 32, "기존 이용 가구", WHITE, TERRA, size=18, pad=14, h=32)
    c.text((ML + 26 + w + 12, by0 + 32), "2027년 1월 소득·재산 재판정", F("sb", 20), TERRA_D, anchor="lm")
    c.tracked((ML + 26, by0 + 54), "결과 나오기 전까지 1월 말까지", F("b", 34), INK, track=-1.0)
    c.tracked((ML + 26, by0 + 96), "지난해 판정 기준이 그대로 적용돼요", F("b", 34), TERRA_D, track=-1.0)
    tf(c, "c5-box-sub", ML + 26, by0 + 150, "결과가 나오면 아이돌봄 누리집에서 내 유형·본인부담금을 확인해 보세요", MR - ML - 52, 18, 12, INK_SOFT, "sb", anchor="lm", track=-0.3)

    strip(c, 718, 50, "⏰", "정부지원 시간: 시간제 연 960시간 · 한부모·조손·장애부모·청소년부모 1,080시간", SAGE_XL, SAGE_D, size=18, min_size=12, tag="c5-hour")
    strip(c, 774, 50, "📞", "아이돌봄 누리집 1577-8136 · 서비스제공기관 1577-2514", SAGE_XL, SAGE_D, size=19, min_size=13, tag="c5-call")
    strip(c, 830, 50, "📌", "기존 이용 가구도 1월 재판정 신청 필수 — 마감은 주소지 주민센터 확인", WHITE, INK, size=19, min_size=13, tag="c5-notice")
    bottom_tip(c, "성평등가족부 아이돌봄지원과 02-2100-6363", size=21)
    c.save(os.path.join(OUT, "card-5.png"))


# ================================================== 06 다자녀·쌍둥이 추가 지원
def card6():
    c = Canvas()
    chrome(c, 6)
    head(c, "👶", "추가 지원 · 가~라형(기준 중위소득 250% 이하)", "다자녀·쌍둥이는", "더 받아요", size=42, size2=58)

    tiles = [
        ("👧👦", "다자녀", "12세 이하 자녀 2명 이상", "본인부담금 10% 추가 지원", SAGE_D, SAGE_XL),
        ("👯", "쌍둥이 동시 돌봄", "30분당 6,715 → 5,036원", "시간제 25% 할인", TERRA, TERRA_L),
        ("🏠", "한부모·조손 등 가형", "지원율 90%", "기본형 본인부담 1,342원", SAGE_D, SAGE_XL),
        ("🌿", "인구감소지역", "본인부담금 5% 추가 지원", "다자녀 할인과 함께 적용", SAGE_D, SAGE_XL),
    ]
    tw = (MR - ML - 14) / 2
    th = 228
    for i, (ic, tag, big, sub, col, bg) in enumerate(tiles):
        r, col_i = divmod(i, 2)
        x0 = ML + col_i * (tw + 14)
        y0 = 300 + r * (th + 14)
        x1, y1 = x0 + tw, y0 + th
        panel(c, x0, y0, x1, y1, r=16)
        c.rrect((x0, y0, x1, y0 + 8), 4, fill=col)
        emoji(c, ic, x0 + 40, y0 + 50, 30)
        tag_pill(c, x0 + 70, y0 + 50, tag, WHITE, col, size=18, pad=14, h=32)
        tf(c, f"c6-big{i}", x0 + 24, y0 + 112, big, tw - 46, 27, 16, INK, "b", anchor="lm", track=-0.8)
        tf(c, f"c6-sub{i}", x0 + 24, y0 + 160, sub, tw - 46, 24, 15, col if col == TERRA else SAGE_D, "b", anchor="lm", track=-0.6)
        c.rrect((x0 + 22, y0 + 186, x1 - 22, y0 + 196), 5, fill=bg)

    strip(c, 784, 50, "📍", "지자체마다 자체 지원이 달라요 — 거주지 지자체 안내도 확인", SAGE_XL, SAGE_D, size=19, min_size=13, tag="c6-local")
    strip(c, 840, 50, "📌", "다자녀·인구감소지역 할인은 마형을 빼고 적용돼요", WHITE, INK, size=19, min_size=13, tag="c6-ma")
    # 하단 기준 안내 (2줄): 다자녀·쌍둥이·인구감소지역은 누리집 현행 안내 기준 / 한부모 등 가형 90%는 고시 확정
    ny0, ny1 = 904, 1000
    c.rrect((ML, ny0, MR, ny1), 10, fill=SAGE_L)
    emoji(c, "👉", ML + 34, (ny0 + ny1) / 2, 20)
    tf(c, "c6-note1", ML + 60, ny0 + 30, "다자녀 10%·쌍둥이 25%·인구감소지역 5%는 고시 확정분이 아닌 아이돌봄 누리집 현행 안내 기준", MR - ML - 88, 20, 14, INK, "sb", anchor="lm", track=-0.4)
    tf(c, "c6-note2", ML + 60, ny0 + 64, "2027년 지침 발표 후 재확인 필요 · 한부모 등 가형 90%는 고시 제2026-53호 확정", MR - ML - 88, 18, 13, INK_SOFT, "sb", anchor="lm", track=-0.4)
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
    print("DONE idolbom-2027 6 cards + preview")
