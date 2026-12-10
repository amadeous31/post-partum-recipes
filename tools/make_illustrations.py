#!/usr/bin/env python3
"""Draw a simple SVG illustration for recipes that have no photo.

Each dish is described in SPECS below (vessel, liquid colour, ingredients).
The script writes images/<id>.svg and, with --apply, fills the recipe's
`photo` / `photo_credit` fields when `photo` is empty.

Usage:  python3 tools/make_illustrations.py [--apply] [id ...]
Then:   node tools/build.js
"""
import hashlib
import math
import random
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W, H = 800, 600

CUISINE = {  # background, vessel colour, vessel accent
    "chinese": ("#f6e3d8", "#fbfbf7", "#2f5d9e"),
    "vietnamese": ("#e3eed6", "#f7f7f2", "#3d6fa8"),
    "french": ("#e2e8f4", "#fdf8ee", "#c9a66b"),
    "greek": ("#dcedf0", "#ffffff", "#1d6f8a"),
    "italian": ("#f3e6d3", "#c96f43", "#8e4424"),
}

# vessel: bowl | claypot | cup | plate
# items: list of (kind, count)
SPECS = {
    # Chinese
    "black-chicken-herbal-soup": ("bowl", "#8a5a2b", [("blackchicken", 4), ("date", 4), ("goji", 9), ("ginger", 3)]),
    "brown-sugar-ginger-eggs": ("bowl", "#7a3e17", [("egg", 2), ("ginger", 5)]),
    "carp-tofu-soup": ("bowl", "#f3eee2", [("fish", 2), ("tofu", 7), ("scallion", 10), ("ginger", 2)]),
    "millet-porridge": ("bowl", "#f2c94c", [("date", 5), ("millet", 60)]),
    "papaya-fish-soup": ("bowl", "#f4ead6", [("papaya", 6), ("fish", 2), ("ginger", 2)]),
    "peanut-pork-trotter-soup": ("bowl", "#efe4cf", [("trotter", 3), ("peanut", 14)]),
    "pork-trotter-ginger-vinegar": ("claypot", "#3b2414", [("trotter", 3), ("egg", 2), ("ginger", 6)]),
    "red-date-goji-tea": ("cup", "#c0703a", [("date", 3), ("goji", 7)]),
    "sesame-oil-chicken": ("claypot", "#8a4b1d", [("chicken", 6), ("ginger", 7)]),
    "sesame-oil-pork-liver": ("plate", None, [("liver", 8), ("ginger", 8), ("scallion", 8)]),
    "chicken-red-date-goji-soup": ("bowl", "#f1dfb5", [("chicken", 4), ("date", 5), ("goji", 10), ("ginger", 3)]),
    "pork-rib-lotus-root-soup": ("bowl", "#efe2c8", [("rib", 4), ("lotus", 4), ("date", 3)]),
    "steamed-tofu-minced-chicken": ("plate", None, [("silkentofu", 6), ("mince", 10), ("scallion", 14)]),
    "black-bean-millet-porridge": ("bowl", "#5b3f4a", [("blackbean", 30), ("millet", 30), ("date", 4)]),
    "shiitake-bok-choy-egg-drop": ("bowl", "#efe3b8", [("bokchoy", 3), ("shiitake", 5), ("eggribbon", 6)]),
    # Vietnamese
    "ca-kho-to": ("claypot", "#5a2d12", [("fishsteak", 3), ("pepper", 30), ("scallion", 8)]),
    "canh-bi-do": ("bowl", "#f2b552", [("pumpkin", 8), ("mince", 8), ("herb", 4)]),
    "canh-bi-do-tom": ("bowl", "#f4c46a", [("pumpkin", 7), ("shrimp", 5), ("scallion", 8)]),
    "canh-mong-gio-du-du": ("bowl", "#eee6cf", [("trotter", 3), ("greenpapaya", 8), ("herb", 3)]),
    "canh-rau-ngot": ("bowl", "#dfe8c4", [("katuk", 22), ("mince", 8)]),
    "canh-ga-la-khoai-lang": ("bowl", "#eee8c8", [("greens", 8), ("chicken", 4), ("ginger", 3)]),
    "chao-mong-gio": ("bowl", "#f3eedf", [("trotter", 2), ("rice", 70), ("scallion", 10), ("pepper", 12)]),
    "chao-ga-dau-xanh": ("bowl", "#f3e7b8", [("chicken", 4), ("mungbean", 40), ("scallion", 10), ("pepper", 10)]),
    "che-dau-den": ("bowl", "#3d2a3a", [("blackbean", 35), ("coconut", 1)]),
    "ga-ac-tan": ("claypot", "#5c3a1e", [("blackchicken", 4), ("date", 4), ("goji", 8), ("lotusseed", 6)]),
    "ga-rang-gung": ("plate", None, [("chicken", 8), ("ginger", 10), ("scallion", 6)]),
    "mong-gio-ham-dau-phong": ("claypot", "#cfb48a", [("trotter", 3), ("peanut", 16)]),
    "thit-kho-tieu": ("claypot", "#6b3410", [("porkbelly", 5), ("pepper", 30)]),
    "thit-heo-rim-gung-nghe": ("plate", None, [("porkslice", 7), ("turmeric", 6), ("ginger", 6), ("pepper", 20)]),
    "ca-hap-thi-la": ("plate", None, [("wholefish", 1), ("dill", 9), ("ginger", 6), ("scallion", 6)]),
    # French
    "poule-au-pot": ("bowl", "#f1dfa6", [("chicken", 4), ("carrot", 6), ("leek", 5), ("herb", 2)]),
    "pot-au-feu": ("bowl", "#e9cf9b", [("beef", 4), ("carrot", 5), ("leek", 4), ("potato", 3)]),
    "pot-au-feu-volaille": ("bowl", "#f2e2a8", [("chicken", 4), ("carrot", 5), ("leek", 4), ("turnip", 3)]),
    "lentilles-petit-sale": ("bowl", "#6f5236", [("lentil", 70), ("porkbelly", 3), ("carrot", 4)]),
    "lentilles-vertes-carottes": ("bowl", "#5d5a3a", [("lentil", 80), ("carrot", 7), ("herb", 3)]),
    "veloute-potiron": ("bowl", "#f0a33c", [("cream", 1), ("seeds", 8)]),
    "riz-au-lait": ("bowl", "#fbf3df", [("rice", 70), ("vanilla", 1)]),
    "poisson-en-papillote": ("plate", None, [("papillote", 1)]),
    "ratatouille-oeufs-poches": ("claypot", "#b8432c", [("zucchini", 6), ("pepperred", 5), ("eggplant", 4), ("egg", 2)]),
    "compote-pommes-poires": ("bowl", "#efd9a0", [("apple", 9), ("cinnamon", 1)]),
    # Greek
    "avgolemono": ("bowl", "#f5e7a2", [("chicken", 3), ("rice", 40), ("lemon", 1)]),
    "fakes": ("bowl", "#7a5434", [("lentil", 70), ("carrot", 4), ("lemon", 1)]),
    "fasolada": ("bowl", "#e08b4c", [("whitebean", 26), ("carrot", 5), ("herb", 3)]),
    "stifado": ("claypot", "#7a2f1c", [("beef", 5), ("pearlonion", 9), ("bayleaf", 2)]),
    "rizogalo": ("bowl", "#fbf3df", [("rice", 60), ("cinnamondust", 1)]),
    "lemon-chicken-sweet-potato-chard": ("plate", None, [("chickenbreast", 2), ("sweetpotato", 6), ("chard", 4), ("lemon", 2)]),
    "baked-fish-tomato-dill": ("plate", None, [("fillet", 2), ("tomato", 9), ("olive", 6), ("dill", 6)]),
    "greek-yogurt-bowl": ("bowl", "#fbfbf5", [("walnut", 6), ("pear", 5), ("seeds", 14)]),
    # Italian
    "stracciatella": ("bowl", "#f0dc8a", [("eggribbon", 9), ("greens", 7)]),
    "pasta-e-ceci": ("bowl", "#d9a55a", [("chickpea", 22), ("pasta", 18), ("rosemary", 2)]),
    "pollo-cacciatora-bianco": ("claypot", "#d8b779", [("chicken", 5), ("pepperred", 4), ("pepperyellow", 4), ("mushroom", 4)]),
    "acquacotta": ("bowl", "#e2a25f", [("chard", 4), ("carrot", 5), ("egg", 1)]),
    "pesce-acqua-pazza": ("plate", None, [("fillet", 2), ("tomato", 10), ("herb", 5)]),
}


def rng_for(rid):
    return random.Random(int(hashlib.md5(rid.encode()).hexdigest(), 16))


# ---------- item drawers: (x, y, s, r) -> svg ----------
def rot(x, y, r):
    return f'transform="translate({x:.1f},{y:.1f}) rotate({r.uniform(0, 360):.0f})"'


def d_ginger(x, y, s, r):
    rx, ry = 22 * s, 16 * s
    return (f'<g {rot(x, y, r)}><ellipse rx="{rx:.1f}" ry="{ry:.1f}" fill="#f1d58a" stroke="#c9a24a" stroke-width="2"/>'
            f'<ellipse rx="{rx*.6:.1f}" ry="{ry*.55:.1f}" fill="none" stroke="#e3bf62" stroke-width="1.5"/></g>')


def d_date(x, y, s, r):
    return (f'<g {rot(x, y, r)}><ellipse rx="{16*s:.1f}" ry="{11*s:.1f}" fill="#8e1f1b"/>'
            f'<path d="M{-10*s:.1f},{-3*s:.1f} Q0,{4*s:.1f} {10*s:.1f},{-2*s:.1f}" stroke="#5f1210" stroke-width="2" fill="none"/>'
            f'<ellipse cx="{-5*s:.1f}" cy="{-5*s:.1f}" rx="{4*s:.1f}" ry="{2*s:.1f}" fill="#c4544b"/></g>')


def d_goji(x, y, s, r):
    return f'<g {rot(x, y, r)}><ellipse rx="{8*s:.1f}" ry="{4.5*s:.1f}" fill="#e2412b"/><ellipse cx="-2" cy="-1.5" rx="2.5" ry="1.2" fill="#ff8a70"/></g>'


def d_egg(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><ellipse rx="{34*s:.1f}" ry="{24*s:.1f}" fill="#fffdf6" stroke="#e8dcc0" stroke-width="2"/>'
            f'<circle r="{14*s:.1f}" fill="#f7b928"/><circle cx="{-4*s:.1f}" cy="{-4*s:.1f}" r="{4*s:.1f}" fill="#ffd970"/></g>')


def d_eggribbon(x, y, s, r):
    return (f'<path {rot(x, y, r)} d="M{-34*s:.1f},0 q{12*s:.1f},{-14*s:.1f} {24*s:.1f},0 t{24*s:.1f},0 t{24*s:.1f},0" '
            f'stroke="#fff3b0" stroke-width="{9*s:.1f}" fill="none" stroke-linecap="round"/>')


def leaf(x, y, s, r, fill, vein, L=30, Wd=13):
    return (f'<g {rot(x, y, r)}><path d="M{-L*s:.1f},0 Q0,{-Wd*s:.1f} {L*s:.1f},0 Q0,{Wd*s:.1f} {-L*s:.1f},0Z" fill="{fill}"/>'
            f'<path d="M{-L*s*.9:.1f},0 L{L*s*.9:.1f},0" stroke="{vein}" stroke-width="1.5"/></g>')


def d_greens(x, y, s, r):
    return leaf(x, y, s, r, "#3f8a3a", "#2c6528")


def d_katuk(x, y, s, r):
    return leaf(x, y, s * .55, r, "#3c8b3e", "#2a6a2c")


def d_chard(x, y, s, r):
    return (f'<g {rot(x, y, r)}><path d="M{-46*s:.1f},0 Q0,{-26*s:.1f} {46*s:.1f},0 Q0,{26*s:.1f} {-46*s:.1f},0Z" fill="#2f7a3a"/>'
            f'<path d="M{-48*s:.1f},0 L{44*s:.1f},0" stroke="#d1404f" stroke-width="{5*s:.1f}"/></g>')


def d_bokchoy(x, y, s, r):
    return (f'<g {rot(x, y, r)}><path d="M{-50*s:.1f},0 Q{-10*s:.1f},{-12*s:.1f} {10*s:.1f},0 Q{-10*s:.1f},{12*s:.1f} {-50*s:.1f},0Z" fill="#eef3dc"/>'
            f'<path d="M{5*s:.1f},0 Q{30*s:.1f},{-26*s:.1f} {52*s:.1f},0 Q{30*s:.1f},{26*s:.1f} {5*s:.1f},0Z" fill="#3e8b3c"/></g>')


def d_scallion(x, y, s, r):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{5*s:.1f}" fill="#8bc34a" stroke="#4f8a24" stroke-width="2"/>'


def d_herb(x, y, s, r):
    out = [f'<g {rot(x, y, r)}>']
    for a in (0, 72, 144, 216, 288):
        out.append(f'<ellipse cx="{9*s*math.cos(math.radians(a)):.1f}" cy="{9*s*math.sin(math.radians(a)):.1f}" rx="{8*s:.1f}" ry="{6*s:.1f}" fill="#4a9a3f"/>')
    out.append('</g>')
    return "".join(out)


def d_dill(x, y, s, r):
    out = [f'<g {rot(x, y, r)} stroke="#5b9e3c" stroke-width="2" fill="none" stroke-linecap="round"><path d="M{-30*s:.1f},0 L{30*s:.1f},0"/>']
    for i in range(-3, 4):
        out.append(f'<path d="M{i*8*s:.1f},0 l{6*s:.1f},{-10*s:.1f} M{i*8*s:.1f},0 l{6*s:.1f},{10*s:.1f}"/>')
    out.append('</g>')
    return "".join(out)


def d_rosemary(x, y, s, r):
    out = [f'<g {rot(x, y, r)}><path d="M{-40*s:.1f},0 L{40*s:.1f},0" stroke="#6b4e2e" stroke-width="2"/>']
    for i in range(-4, 5):
        out.append(f'<ellipse cx="{i*9*s:.1f}" cy="{-6*s:.1f}" rx="{2.5*s:.1f}" ry="{7*s:.1f}" fill="#3d6b4a"/>'
                   f'<ellipse cx="{i*9*s+4:.1f}" cy="{6*s:.1f}" rx="{2.5*s:.1f}" ry="{7*s:.1f}" fill="#3d6b4a"/>')
    out.append('</g>')
    return "".join(out)


def d_bayleaf(x, y, s, r):
    return leaf(x, y, s, r, "#6f8a4a", "#4d6532", L=34, Wd=14)


def chunk(x, y, s, r, fill, edge, w=30, h=22):
    return (f'<g {rot(x, y, r)}><rect x="{-w*s/2:.1f}" y="{-h*s/2:.1f}" width="{w*s:.1f}" height="{h*s:.1f}" rx="{8*s:.1f}" fill="{fill}" stroke="{edge}" stroke-width="2"/>'
            f'<rect x="{-w*s/2+4:.1f}" y="{-h*s/2+3:.1f}" width="{w*s*.45:.1f}" height="{h*s*.3:.1f}" rx="3" fill="#ffffff" opacity=".22"/></g>')


def d_chicken(x, y, s, r):
    return chunk(x, y, s, r, "#e8c28a", "#b88a4e", 40, 28)


def d_blackchicken(x, y, s, r):
    return chunk(x, y, s, r, "#3b3236", "#1e181b", 40, 28)


def d_chickenbreast(x, y, s, r):
    return (f'<g {rot(x, y, r)}><path d="M{-55*s:.1f},0 Q{-40*s:.1f},{-30*s:.1f} {20*s:.1f},{-26*s:.1f} Q{60*s:.1f},{-10*s:.1f} {50*s:.1f},{14*s:.1f} Q{0},{34*s:.1f} {-55*s:.1f},0Z" fill="#e9c592" stroke="#b98a52" stroke-width="2"/>'
            f'<path d="M{-30*s:.1f},{-8*s:.1f} L{30*s:.1f},{-8*s:.1f} M{-25*s:.1f},{6*s:.1f} L{35*s:.1f},{6*s:.1f}" stroke="#c08a4c" stroke-width="3" opacity=".6"/></g>')


def d_beef(x, y, s, r):
    return chunk(x, y, s, r, "#7a3a26", "#4f2214", 42, 30)


def d_porkbelly(x, y, s, r):
    return (f'<g {rot(x, y, r)}><rect x="{-22*s:.1f}" y="{-16*s:.1f}" width="{44*s:.1f}" height="{32*s:.1f}" rx="6" fill="#8a4a1e"/>'
            f'<rect x="{-22*s:.1f}" y="{-16*s:.1f}" width="{44*s:.1f}" height="{8*s:.1f}" rx="4" fill="#e8c9a0"/>'
            f'<rect x="{-22*s:.1f}" y="{0:.1f}" width="{44*s:.1f}" height="{5*s:.1f}" fill="#d9b48a"/></g>')


def d_porkslice(x, y, s, r):
    return chunk(x, y, s, r, "#d7a46a", "#a8723c", 48, 18)


def d_rib(x, y, s, r):
    return (f'<g {rot(x, y, r)}><rect x="{-26*s:.1f}" y="{-14*s:.1f}" width="{52*s:.1f}" height="{28*s:.1f}" rx="10" fill="#c98f62" stroke="#9a6440" stroke-width="2"/>'
            f'<circle cx="{-20*s:.1f}" r="{7*s:.1f}" fill="#f3e9d6"/></g>')


def d_trotter(x, y, s, r):
    return (f'<g {rot(x, y, r)}><path d="M{-40*s:.1f},{-18*s:.1f} Q0,{-30*s:.1f} {40*s:.1f},{-14*s:.1f} Q{48*s:.1f},{8*s:.1f} {30*s:.1f},{20*s:.1f} Q0,{30*s:.1f} {-36*s:.1f},{18*s:.1f} Q{-50*s:.1f},0 {-40*s:.1f},{-18*s:.1f}Z" fill="#c07a4f" stroke="#8a4f2c" stroke-width="2.5"/>'
            f'<circle cx="{-18*s:.1f}" cy="0" r="{8*s:.1f}" fill="#f4ead8" stroke="#d9c7a8" stroke-width="2"/>'
            f'<path d="M{5*s:.1f},{-10*s:.1f} Q{20*s:.1f},0 {8*s:.1f},{12*s:.1f}" stroke="#a3603a" stroke-width="2" fill="none"/></g>')


def d_mince(x, y, s, r):
    out = [f'<g transform="translate({x:.1f},{y:.1f})">']
    for _ in range(5):
        out.append(f'<circle cx="{r.uniform(-10,10)*s:.1f}" cy="{r.uniform(-6,6)*s:.1f}" r="{r.uniform(3,6)*s:.1f}" fill="#b07a52"/>')
    out.append('</g>')
    return "".join(out)


def d_liver(x, y, s, r):
    return chunk(x, y, s, r, "#6a2a26", "#3e1512", 46, 20)


def d_fish(x, y, s, r):
    return (f'<g {rot(x, y, r)}><rect x="{-30*s:.1f}" y="{-18*s:.1f}" width="{60*s:.1f}" height="{36*s:.1f}" rx="12" fill="#f6efe6" stroke="#d8c9b6" stroke-width="2"/>'
            f'<path d="M{-15*s:.1f},{-14*s:.1f} q{6*s:.1f},{14*s:.1f} 0,{28*s:.1f} M0,{-14*s:.1f} q{6*s:.1f},{14*s:.1f} 0,{28*s:.1f} M{15*s:.1f},{-14*s:.1f} q{6*s:.1f},{14*s:.1f} 0,{28*s:.1f}" stroke="#e4d6c2" stroke-width="2" fill="none"/></g>')


def d_fishsteak(x, y, s, r):
    return (f'<g {rot(x, y, r)}><ellipse rx="{42*s:.1f}" ry="{28*s:.1f}" fill="#9a5a2a" stroke="#5f3414" stroke-width="3"/>'
            f'<ellipse rx="{30*s:.1f}" ry="{18*s:.1f}" fill="#b8763e"/><circle r="{5*s:.1f}" fill="#f0e4cc"/></g>')


def d_fillet(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f}) rotate({r.uniform(-15,15):.0f})"><path d="M{-80*s:.1f},0 Q{-60*s:.1f},{-34*s:.1f} {20*s:.1f},{-30*s:.1f} Q{80*s:.1f},{-20*s:.1f} {80*s:.1f},0 Q{80*s:.1f},{22*s:.1f} {20*s:.1f},{30*s:.1f} Q{-60*s:.1f},{34*s:.1f} {-80*s:.1f},0Z" fill="#f4d7c3" stroke="#d6a98a" stroke-width="2"/>'
            + "".join(f'<path d="M{i*22*s:.1f},{-24*s:.1f} q{10*s:.1f},{24*s:.1f} 0,{48*s:.1f}" stroke="#e8b99c" stroke-width="2.5" fill="none"/>' for i in range(-2, 3))
            + '</g>')


def d_wholefish(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})">'
            f'<path d="M-170,0 Q-90,-62 60,-48 Q130,-38 150,0 Q130,38 60,48 Q-90,62 -170,0Z" fill="#d9d4c8" stroke="#8f887a" stroke-width="3"/>'
            f'<path d="M150,0 L215,-48 L200,0 L215,48Z" fill="#c9c3b6" stroke="#8f887a" stroke-width="3"/>'
            f'<circle cx="-125" cy="-10" r="10" fill="#fff"/><circle cx="-125" cy="-10" r="5" fill="#333"/>'
            f'<path d="M-95,-38 Q-80,0 -95,38" stroke="#8f887a" stroke-width="3" fill="none"/>'
            + "".join(f'<path d="M{-50+i*40},-34 q14,34 0,68" stroke="#b5ae9f" stroke-width="2" fill="none"/>' for i in range(5))
            + '</g>')


def d_shrimp(x, y, s, r):
    return (f'<g {rot(x, y, r)}><path d="M{-20*s:.1f},{-12*s:.1f} A{20*s:.1f},{20*s:.1f} 0 1,0 {18*s:.1f},{-6*s:.1f}" stroke="#f08a4b" stroke-width="{13*s:.1f}" fill="none" stroke-linecap="round"/>'
            f'<path d="M{-20*s:.1f},{-12*s:.1f} A{20*s:.1f},{20*s:.1f} 0 1,0 {18*s:.1f},{-6*s:.1f}" stroke="#fbd0b0" stroke-width="{3*s:.1f}" fill="none" stroke-dasharray="4 6"/></g>')


def d_tofu(x, y, s, r):
    return chunk(x, y, s, r, "#fbf8ef", "#e2d9c2", 30, 30)


def d_silkentofu(x, y, s, r):
    return chunk(x, y, s, r, "#fbf7e8", "#e7dcbf", 56, 40)


def d_papaya(x, y, s, r):
    return chunk(x, y, s, r, "#f08b3a", "#c8651d", 30, 26)


def d_greenpapaya(x, y, s, r):
    return chunk(x, y, s, r, "#d7e8a8", "#a7bf6c", 32, 24)


def d_pumpkin(x, y, s, r):
    return (f'<g {rot(x, y, r)}><rect x="{-18*s:.1f}" y="{-15*s:.1f}" width="{36*s:.1f}" height="{30*s:.1f}" rx="6" fill="#f39a2e" stroke="#c76d12" stroke-width="2"/>'
            f'<rect x="{-18*s:.1f}" y="{-15*s:.1f}" width="{36*s:.1f}" height="{6*s:.1f}" rx="3" fill="#3f7a3a"/></g>')


def d_sweetpotato(x, y, s, r):
    return chunk(x, y, s, r, "#f08a2c", "#b5601a", 56, 22)


def d_potato(x, y, s, r):
    return chunk(x, y, s, r, "#f1d892", "#c4a85a", 40, 32)


def d_turnip(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><circle r="{20*s:.1f}" fill="#f6f1ea" stroke="#d6c8d8" stroke-width="2"/>'
            f'<path d="M{-18*s:.1f},{-8*s:.1f} A{20*s:.1f},{20*s:.1f} 0 0,1 {18*s:.1f},{-8*s:.1f}" fill="#b36aa6" opacity=".8"/></g>')


def d_carrot(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><ellipse rx="{15*s:.1f}" ry="{12*s:.1f}" fill="#ef7d22" stroke="#c45d10" stroke-width="2"/>'
            f'<ellipse rx="{6*s:.1f}" ry="{5*s:.1f}" fill="#f7a65b"/></g>')


def d_leek(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><ellipse rx="{18*s:.1f}" ry="{13*s:.1f}" fill="#e8f0cf" stroke="#9fbf6a" stroke-width="2.5"/>'
            f'<ellipse rx="{11*s:.1f}" ry="{8*s:.1f}" fill="none" stroke="#b8d08a" stroke-width="2"/><ellipse rx="{4*s:.1f}" ry="{3*s:.1f}" fill="#cfe0a6"/></g>')


def d_lotus(x, y, s, r):
    out = [f'<g transform="translate({x:.1f},{y:.1f})"><ellipse rx="{32*s:.1f}" ry="{26*s:.1f}" fill="#f3e6cf" stroke="#cdb48e" stroke-width="2"/>']
    for a in range(0, 360, 60):
        out.append(f'<ellipse cx="{17*s*math.cos(math.radians(a)):.1f}" cy="{13*s*math.sin(math.radians(a)):.1f}" rx="{5*s:.1f}" ry="{4*s:.1f}" fill="#c9ae84"/>')
    out.append(f'<ellipse rx="{5*s:.1f}" ry="{4*s:.1f}" fill="#c9ae84"/></g>')
    return "".join(out)


def d_lotusseed(x, y, s, r):
    return f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{9*s:.1f}" ry="{7*s:.1f}" fill="#f3e4c0" stroke="#c9b07e" stroke-width="1.5"/>'


def d_shiitake(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><ellipse rx="{24*s:.1f}" ry="{18*s:.1f}" fill="#6b4226" stroke="#4a2c18" stroke-width="2"/>'
            f'<path d="M{-10*s:.1f},{-6*s:.1f} L{10*s:.1f},{6*s:.1f} M{10*s:.1f},{-6*s:.1f} L{-10*s:.1f},{6*s:.1f}" stroke="#d9c3a5" stroke-width="3"/></g>')


def d_mushroom(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><path d="M{-22*s:.1f},0 A{22*s:.1f},{18*s:.1f} 0 0,1 {22*s:.1f},0Z" fill="#c9a27a" stroke="#8e6b48" stroke-width="2"/>'
            f'<rect x="{-6*s:.1f}" y="0" width="{12*s:.1f}" height="{14*s:.1f}" rx="3" fill="#efe2cc"/></g>')


def d_peanut(x, y, s, r):
    return (f'<g {rot(x, y, r)}><ellipse cx="{-6*s:.1f}" rx="{8*s:.1f}" ry="{6.5*s:.1f}" fill="#d9a066"/>'
            f'<ellipse cx="{6*s:.1f}" rx="{7*s:.1f}" ry="{6*s:.1f}" fill="#d9a066"/><path d="M0,{-5*s:.1f} L0,{5*s:.1f}" stroke="#b57d45" stroke-width="1.5"/></g>')


def small(color, rx, ry, edge=None):
    def f(x, y, s, r):
        e = f' stroke="{edge}" stroke-width="1"' if edge else ""
        return f'<ellipse {rot(x, y, r)} rx="{rx*s:.1f}" ry="{ry*s:.1f}" fill="{color}"{e}/>'
    return f


d_rice = small("#fffdf4", 6, 3, "#e9e1c8")
d_millet = small("#f6d76a", 3.5, 3.2)
d_mungbean = small("#f2d14a", 4.5, 4)
d_blackbean = small("#251b22", 8, 6)
d_lentil = small("#6b4a2c", 4.5, 3.5, "#4b3018")
d_whitebean = small("#f5ecd6", 11, 7, "#d6c7a2")
d_pepper = small("#222", 2.2, 2.2)
d_seeds = small("#4a5a2a", 5, 3)


def d_chickpea(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><circle r="{10*s:.1f}" fill="#e7c27c" stroke="#bf9752" stroke-width="1.5"/>'
            f'<path d="M{-3*s:.1f},{-8*s:.1f} Q{2*s:.1f},0 {-3*s:.1f},{8*s:.1f}" stroke="#c9a060" stroke-width="1.5" fill="none"/></g>')


def d_pasta(x, y, s, r):
    return (f'<g {rot(x, y, r)}><rect x="{-9*s:.1f}" y="{-7*s:.1f}" width="{18*s:.1f}" height="{14*s:.1f}" rx="3" fill="#f2d48a" stroke="#c9a654" stroke-width="1.5"/>'
            f'<ellipse cx="{9*s:.1f}" rx="{3*s:.1f}" ry="{6*s:.1f}" fill="#c9a654"/></g>')


def d_tomato(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><circle r="{16*s:.1f}" fill="#d8322a"/><circle r="{16*s:.1f}" fill="none" stroke="#a51f19" stroke-width="2"/>'
            f'<ellipse cx="{-5*s:.1f}" cy="{-6*s:.1f}" rx="{5*s:.1f}" ry="{3*s:.1f}" fill="#ff8a7a"/></g>')


def d_olive(x, y, s, r):
    return f'<ellipse {rot(x, y, r)} rx="{12*s:.1f}" ry="{8*s:.1f}" fill="#4a2a3c" stroke="#2c1824" stroke-width="2"/>'


def d_pearlonion(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><circle r="{15*s:.1f}" fill="#f4e3c8" stroke="#c9a679" stroke-width="2"/>'
            f'<path d="M{-8*s:.1f},{-10*s:.1f} Q0,0 {-8*s:.1f},{10*s:.1f} M{8*s:.1f},{-10*s:.1f} Q0,0 {8*s:.1f},{10*s:.1f}" stroke="#d9bc94" stroke-width="1.5" fill="none"/></g>')


def d_lemon(x, y, s, r):
    out = [f'<g transform="translate({x:.1f},{y:.1f})"><circle r="{30*s:.1f}" fill="#f7d21c" stroke="#d1a600" stroke-width="2"/><circle r="{25*s:.1f}" fill="#fff1a0"/>']
    for a in range(0, 360, 45):
        out.append(f'<path d="M0,0 L{25*s*math.cos(math.radians(a)):.1f},{25*s*math.sin(math.radians(a)):.1f}" stroke="#f3d34a" stroke-width="2"/>')
    out.append('</g>')
    return "".join(out)


def d_zucchini(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})"><circle r="{17*s:.1f}" fill="#3f7a2a"/><circle r="{14*s:.1f}" fill="#e8efc0"/>'
            f'<circle r="{5*s:.1f}" fill="#d4dfa0"/></g>')


def d_eggplant(x, y, s, r):
    return chunk(x, y, s, r, "#e9dcc0", "#5b2f5e", 30, 26)


def d_pepperred(x, y, s, r):
    return chunk(x, y, s, r, "#d9372b", "#a3221a", 40, 14)


def d_pepperyellow(x, y, s, r):
    return chunk(x, y, s, r, "#f2c230", "#c49610", 40, 14)


def d_turmeric(x, y, s, r):
    return f'<g {rot(x, y, r)}><ellipse rx="{12*s:.1f}" ry="{9*s:.1f}" fill="#f2a20c" stroke="#c77a00" stroke-width="1.5"/></g>'


def d_walnut(x, y, s, r):
    return (f'<g {rot(x, y, r)}><path d="M{-16*s:.1f},0 Q{-16*s:.1f},{-14*s:.1f} 0,{-12*s:.1f} Q{16*s:.1f},{-14*s:.1f} {16*s:.1f},0 Q{16*s:.1f},{14*s:.1f} 0,{12*s:.1f} Q{-16*s:.1f},{14*s:.1f} {-16*s:.1f},0Z" fill="#a8743e" stroke="#7a5026" stroke-width="2"/>'
            f'<path d="M0,{-12*s:.1f} L0,{12*s:.1f} M{-10*s:.1f},{-4*s:.1f} q5,4 0,8 M{10*s:.1f},{-4*s:.1f} q-5,4 0,8" stroke="#7a5026" stroke-width="1.5" fill="none"/></g>')


def d_pear(x, y, s, r):
    return (f'<g {rot(x, y, r)}><path d="M{-26*s:.1f},0 Q{-20*s:.1f},{-14*s:.1f} 0,{-10*s:.1f} Q{26*s:.1f},{-16*s:.1f} {28*s:.1f},0 Q{26*s:.1f},{16*s:.1f} 0,{10*s:.1f} Q{-20*s:.1f},{14*s:.1f} {-26*s:.1f},0Z" fill="#f6f0cf" stroke="#b9c25a" stroke-width="3"/></g>')


def d_apple(x, y, s, r):
    return chunk(x, y, s, r, "#f6e3a8", "#d8b860", 24, 20)


def d_cinnamon(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f}) rotate(-20)"><rect x="-80" y="-10" width="160" height="20" rx="8" fill="#8b4a23" stroke="#5c2c10" stroke-width="2"/>'
            f'<path d="M-70,-4 L70,-4" stroke="#b46a3a" stroke-width="3"/></g>')


def d_cinnamondust(x, y, s, r):
    return "".join(f'<circle cx="{x + r.uniform(-60,60):.1f}" cy="{y + r.uniform(-25,25):.1f}" r="{r.uniform(1.5,3.5):.1f}" fill="#9a5a2a" opacity=".85"/>' for _ in range(90))


def d_vanilla(x, y, s, r):
    return f'<path transform="translate({x:.1f},{y:.1f}) rotate(-15)" d="M-90,0 Q0,-10 90,0" stroke="#3a2416" stroke-width="7" fill="none" stroke-linecap="round"/>'


def d_cream(x, y, s, r):
    return f'<path transform="translate({x:.1f},{y:.1f})" d="M-70,0 C-50,-30 -10,30 10,0 S60,-25 80,5" stroke="#fff6e4" stroke-width="12" fill="none" stroke-linecap="round" opacity=".9"/>'


def d_coconut(x, y, s, r):
    return f'<path transform="translate({x:.1f},{y:.1f})" d="M-90,10 C-60,-25 -20,25 10,-5 S70,-20 95,8" stroke="#fffaf0" stroke-width="16" fill="none" stroke-linecap="round" opacity=".95"/>'


def d_papillote(x, y, s, r):
    return (f'<g transform="translate({x:.1f},{y:.1f})">'
            f'<path d="M-230,10 Q-200,-95 0,-100 Q200,-95 230,10 Q200,70 0,75 Q-200,70 -230,10Z" fill="#efe1c2" stroke="#c9b48a" stroke-width="3"/>'
            f'<path d="M-200,-10 Q0,-60 200,-10 Q0,40 -200,-10Z" fill="#f6d9c4" stroke="#d6a98a" stroke-width="2"/>'
            f'<circle cx="-90" cy="-20" r="20" fill="#f7d21c" stroke="#d1a600" stroke-width="2"/><circle cx="-90" cy="-20" r="15" fill="#fff1a0"/>'
            f'<circle cx="40" cy="-18" r="20" fill="#f7d21c" stroke="#d1a600" stroke-width="2"/><circle cx="40" cy="-18" r="15" fill="#fff1a0"/>'
            f'<ellipse cx="-20" cy="5" rx="26" ry="9" fill="#d7e8b0"/><ellipse cx="110" cy="0" rx="26" ry="9" fill="#d7e8b0"/>'
            f'<path d="M-150,-15 l30,-8 M140,-20 l28,6" stroke="#5b9e3c" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M-230,10 Q0,40 230,10" stroke="#c9b48a" stroke-width="3" fill="none" stroke-dasharray="10 6"/></g>')


DRAW = {k[2:]: v for k, v in globals().items() if k.startswith("d_")}
COLD = {"greek-yogurt-bowl"}
BIG = {"wholefish", "papillote", "cinnamon", "cream", "coconut", "vanilla", "cinnamondust", "lemon"}


def steam():
    out = ['<g stroke="#ffffff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7">']
    for dx in (-70, 0, 70):
        out.append(f'<path d="M{400+dx},150 c-22,-26 22,-44 0,-70 s22,-44 0,-70"/>')
    out.append('</g>')
    return "".join(out)


def place(r, n, cx, cy, rx, ry, min_d):
    pts = []
    tries = 0
    while len(pts) < n and tries < 4000:
        tries += 1
        a, rad = r.uniform(0, 2 * math.pi), math.sqrt(r.uniform(0, 1))
        x, y = cx + rx * rad * math.cos(a), cy + ry * rad * math.sin(a)
        if all((x - px) ** 2 + ((y - py) * 1.6) ** 2 > min_d ** 2 for px, py in pts) or tries > 3000:
            pts.append((x, y))
    return pts


def draw_items(r, items, cx, cy, rx, ry, scale=1.4):
    out = []
    placed = []
    for kind, n in items:
        if kind in BIG:
            for i in range(n):
                off = (i - (n - 1) / 2) * 120
                out.append((cy + 1000, DRAW[kind](cx + off + r.uniform(-20, 20), cy + r.uniform(-8, 8), 1, r)))
            continue
        many = n > 20
        s = scale if not many else 1.25
        md = 12 if many else 46 * scale
        for (x, y) in place(r, n, cx, cy, rx * .86, ry * .78, md):
            placed.append((x, y))
            out.append((y if not many else y - 1000, DRAW[kind](x, y, s, r)))
    out.sort(key=lambda t: t[0])
    return "".join(svg for _, svg in out)


def render(rid, cuisine, spec):
    vessel, liquid, items = spec
    bg, body, accent = CUISINE[cuisine]
    r = rng_for(rid)
    p = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
         f'<rect width="{W}" height="{H}" fill="{bg}"/>',
         f'<circle cx="{W/2}" cy="{H/2+20}" r="330" fill="#ffffff" opacity=".35"/>',
         f'<ellipse cx="400" cy="{535 if vessel != "plate" else 470}" rx="{300 if vessel != "cup" else 200}" ry="34" fill="#000" opacity=".10"/>']
    hot = any(k in ("soup", "porridge") for k in ()) or vessel in ("bowl", "claypot", "cup")
    if vessel == "bowl":
        cx, cy, rx, ry = 400, 285, 275, 108
        p.append(f'<path d="M{cx-rx},{cy} C{cx-rx+10},{cy+150} {cx-140},{cy+220} {cx},{cy+220} C{cx+140},{cy+220} {cx+rx-10},{cy+150} {cx+rx},{cy}Z" fill="{body}" stroke="#d8d2c4" stroke-width="3"/>')
        p.append(f'<path d="M{cx-rx+22},{cy+70} C{cx-170},{cy+150} {cx+170},{cy+150} {cx+rx-22},{cy+70}" stroke="{accent}" stroke-width="9" fill="none" opacity=".85"/>')
        p.append(f'<ellipse cx="{cx}" cy="{cy+222}" rx="95" ry="16" fill="{body}" stroke="#d8d2c4" stroke-width="3"/>')
        p.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{body}" stroke="#d8d2c4" stroke-width="3"/>')
        p.append(f'<ellipse cx="{cx}" cy="{cy+4}" rx="{rx-16}" ry="{ry-12}" fill="{liquid}"/>')
        p.append(f'<ellipse cx="{cx-60}" cy="{cy-10}" rx="{rx*.45}" ry="{ry*.25}" fill="#fff" opacity=".12"/>')
        p.append(f'<clipPath id="c"><ellipse cx="{cx}" cy="{cy+4}" rx="{rx-18}" ry="{ry-14}"/></clipPath><g clip-path="url(#c)">')
        p.append(draw_items(r, items, cx, cy + 4, rx - 30, ry - 18))
        p.append('</g>')
    elif vessel == "claypot":
        cx, cy, rx, ry = 400, 280, 240, 95
        p.append(f'<path d="M{cx-rx-10},{cy} L{cx-rx+15},{cy+190} Q{cx},{cy+235} {cx+rx-15},{cy+190} L{cx+rx+10},{cy}Z" fill="#9c5a33" stroke="#6b3a1e" stroke-width="3"/>')
        p.append(f'<path d="M{cx-rx-2},{cy+60} Q{cx},{cy+105} {cx+rx+2},{cy+60}" stroke="#7d4424" stroke-width="6" fill="none"/>')
        for sx in (-1, 1):
            p.append(f'<path d="M{cx+sx*(rx+6)},{cy+30} q{sx*40},5 {sx*34},45" stroke="#7d4424" stroke-width="12" fill="none" stroke-linecap="round"/>')
        p.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx+12}" ry="{ry+6}" fill="#b0683d" stroke="#6b3a1e" stroke-width="3"/>')
        p.append(f'<ellipse cx="{cx}" cy="{cy+4}" rx="{rx-6}" ry="{ry-8}" fill="{liquid}"/>')
        p.append(f'<clipPath id="c"><ellipse cx="{cx}" cy="{cy+4}" rx="{rx-8}" ry="{ry-10}"/></clipPath><g clip-path="url(#c)">')
        p.append(draw_items(r, items, cx, cy + 4, rx - 20, ry - 14))
        p.append('</g>')
    elif vessel == "cup":
        cx, cy, rx, ry = 400, 250, 135, 36
        p.append(f'<ellipse cx="{cx}" cy="520" rx="210" ry="40" fill="{body}" stroke="#d8d2c4" stroke-width="3"/>')
        p.append(f'<path d="M{cx-rx},{cy} L{cx-rx+25},{cy+250} Q{cx},{cy+275} {cx+rx-25},{cy+250} L{cx+rx},{cy}Z" fill="{liquid}" opacity=".9" stroke="#d8d2c4" stroke-width="3"/>')
        p.append(f'<path d="M{cx+rx-8},{cy+60} q75,10 50,95 q-12,30 -60,32" stroke="{body}" stroke-width="16" fill="none"/>')
        p.append(f'<path d="M{cx-rx+12},{cy+20} L{cx-rx+32},{cy+230}" stroke="#fff" stroke-width="10" opacity=".3" stroke-linecap="round"/>')
        p.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{liquid}" stroke="#d8d2c4" stroke-width="3"/>')
        p.append(f'<clipPath id="c"><ellipse cx="{cx}" cy="{cy}" rx="{rx-6}" ry="{ry-5}"/></clipPath><g clip-path="url(#c)">')
        p.append(draw_items(r, items, cx, cy, rx - 15, ry - 6, 1.0))
        p.append('</g>')
    else:  # plate
        cx, cy, rx, ry = 400, 320, 345, 165
        p.append(f'<ellipse cx="{cx}" cy="{cy+10}" rx="{rx}" ry="{ry}" fill="#d8d2c4"/>')
        p.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{body}" stroke="#d8d2c4" stroke-width="3"/>')
        p.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx-34}" ry="{ry-24}" fill="none" stroke="{accent}" stroke-width="5" opacity=".7"/>')
        p.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx-50}" ry="{ry-36}" fill="#000" opacity=".03"/>')
        p.append(draw_items(r, items, cx, cy - 4, rx - 80, ry - 46, 1.6))
        hot = False
    if hot and rid not in COLD:
        p.append(steam())
    p.append('</svg>')
    return "\n".join(p)


def front(text):
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    return dict(re.findall(r"^([a-z_]+):[ \t]*(.*)$", m.group(1), re.M)) if m else {}


def set_field(text, key, value):
    return re.sub(rf"^{key}:.*$", lambda _: f"{key}: {value}", text, count=1, flags=re.M)


def main():
    apply = "--apply" in sys.argv
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    for path in sorted((ROOT / "recipes").glob("*/*.md")):
        text = path.read_text(encoding="utf-8")
        fm = front(text)
        rid = fm.get("id", path.stem)
        if only and rid not in only:
            continue
        if rid not in SPECS:
            print(f"- {rid}: no illustration spec")
            continue
        out = ROOT / "images" / f"{rid}.svg"
        out.write_text(render(rid, fm.get("cuisine", path.parent.name), SPECS[rid]), encoding="utf-8")
        if apply and not fm.get("photo", "").strip():
            text = set_field(text, "photo", f"images/{rid}.svg")
            text = set_field(text, "photo_credit", "Illustration")
            text = set_field(text, "photo_source", "")
            path.write_text(text, encoding="utf-8")
            print(f"+ {rid}: illustration applied")
        else:
            print(f"  {rid}: drawn")


if __name__ == "__main__":
    main()
