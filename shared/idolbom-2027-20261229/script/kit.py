# -*- coding: utf-8 -*-
"""카드 공통 헬퍼 — eyebrow, 제목, 칩, 하단 캡션, 폭 맞춤 텍스트"""
from base import *


def eyebrow(c, x, y, s, col=INK_SOFT, bar=CORAL, size=22):
    c.rect((x, y + 2, x + 4, y + size + 6), bar)
    c.tracked((x + 16, y + 1), s, F("sb", size), col, track=1.6)


def fit(c, s, font, max_w, min_size, weight="b", track=0.0):
    """폭에 맞는 폰트 크기를 찾아 (font, width) 반환"""
    size = font.size / S
    while size > min_size:
        f = F(weight, size)
        w = c.tw(s, f) + track * (len(s) - 1)
        if w <= max_w:
            return f, w
        size -= 1
    f = F(weight, min_size)
    return f, c.tw(s, f) + track * (len(s) - 1)


def text_fit(c, x, y, s, max_w, size, min_size, fill, weight="b", anchor="la", track=0.0):
    f, w = fit(c, s, F(weight, size), max_w, min_size, weight, track)
    if track:
        a = {"mm": "cm", "ma": "ca", "ml": "cl"}.get(anchor, anchor)
        c.tracked((x, y), s, f, fill, track=track, anchor=a)
    else:
        c.text((x, y), s, f, fill, anchor=anchor)
    return f, w


def footer(c, s, y=1002, col=INK_MUTE, size=19, x=88, max_w=904):
    f, w = fit(c, s, F("m", size), max_w, 15, "m")
    c.text((x, y), s, f, col)


def pill_num(c, cx, cy, r, num, fg=WHITE, bg=CORAL, size=22):
    c.circle(cx, cy, r, fill=bg)
    c.text((cx, cy + 1), str(num), F("b", size), fg, anchor="mm")


def bullet_row(c, x, y, label, value, lw=150, label_size=22, value_size=23,
               label_col=INK_SOFT, value_col=INK):
    """label: value 한 줄. value는 남은 폭에 맞춰 축소."""
    c.text((x, y), label, F("sb", label_size), label_col)
    text_fit(c, x + lw, y - 1, value, 904 - lw - 40, value_size, 16, value_col, "b")
