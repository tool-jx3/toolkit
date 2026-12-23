"""
替手寫風字型「のたうち」補上中文字，產生可以安裝的完整 TTF，以及網頁用的字型檔（core/fonts/files/notauchi*/）。
平常不用跑，要換原檔、改補字範圍時才跑。

原檔：hakoniwa「のたうち／のたうちまわり／のたうちどっと」https://meola.booth.pm/items/9490608（SIL OFL 1.1，沒有保留字型名稱）。
原檔有假名、英數與 JIS 第 1～4 水準漢字，缺「說、查、夠、啟、踩」等三千多個 Big5 的字、注音與破折號。
原檔的字都是 64 px（點陣版 16、24 px）的點陣描出來的，所以補字也照同樣的做法，不是拿別的字型湊：
1. Noto Sans 最細的字重 → 骨架（每一筆的中心線）。
2. 整個字用同一個平滑的位移場歪扭（每個字的亂數種子＝字碼，重跑結果一樣）。位移的幅度與平滑半徑是量原檔得到的：
   のたうち 標準差 1.1 px、まわり 1.9 px。
3. 畫成 1 px 的線＝Thin；十字形加粗一次＝Regular（3 px）、兩次＝Bold（5 px）。點陣版直接畫在 16、24 px 的格子上。
4. 沿著像素的邊描成輪廓。
原檔已經有的字一律不動（所以「骨、直、角」等字維持日文字形）。改過的字型不沿用原名，改叫 TK Notauchi。

用法：
  pip install fonttools brotli numpy scipy scikit-image pillow
  python notauchi.py <原檔資料夾> <Noto 資料夾> <完整 TTF 的輸出資料夾>
  python notauchi.py web <完整 TTF 的資料夾> <網頁字型的輸出資料夾（../../src/core/fonts/files）>
Noto 資料夾要有 google/fonts 的 NotoSansTC[wght].ttf、NotoSansSC[wght].ttf。
"""

import io
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable
from fontTools.varLib import instancer
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter
from skimage.morphology import skeletonize

EM = 64  # 骨架與位移場的單位：1/64 em
SS = 8  # 取骨架時放大幾倍
W, H = 112, 112  # 畫布（同上單位）
OX, OY = 24, 80  # 原點（左邊界、基線）在畫布上的位置

# 位移場：標準差、平滑半徑（1/64 em）、亂數編號
WOBBLE = {"nota": (1.08, 6.2, 1), "mawari": (1.9, 10.2, 2)}

FILES = [
    # 原檔, 字型名稱, 粗細的名稱, 位移場, 一個 em 幾格, 加粗幾次, 網頁資料夾
    ("Notauchi-Thin", "TK Notauchi", "Thin", "nota", 64, 0, None),
    ("Notauchi-Regular", "TK Notauchi", "Regular", "nota", 64, 1, "notauchi"),
    ("Notauchi-Bold", "TK Notauchi", "Bold", "nota", 64, 2, "notauchi-bold"),
    ("Notauchimawari-Thin", "TK Notauchi Mawari", "Thin", "mawari", 64, 0, None),
    ("Notauchimawari-Regular", "TK Notauchi Mawari", "Regular", "mawari", 64, 1, "notauchi-mawari"),
    ("Notauchimawari-Bold", "TK Notauchi Mawari", "Bold", "mawari", 64, 2, None),
    ("NotauchiDot16", "TK Notauchi Dot 16", "Regular", "nota", 16, 0, "notauchi-dot-16"),
    ("NotauchiDot24", "TK Notauchi Dot 24", "Regular", "nota", 24, 0, "notauchi-dot-24"),
]
LOCAL = {
    "TK Notauchi": "のたうち 中文補字版",
    "TK Notauchi Mawari": "のたうちまわり 中文補字版",
    "TK Notauchi Dot 16": "のたうちどっと16 中文補字版",
    "TK Notauchi Dot 24": "のたうちどっと24 中文補字版",
}

# 字型選單的樣張用的小檔：名單 core/fonts/site.ts 的 label 與 sample 用到的字
PREVIEW = "歪扭手寫體點陣（粗更）16px 24px TK Notauchi Bold Mawari Dot 門後面的人說了什麼？123"


# ── 補哪些字 ──────────────────────────────────────────────


def codec(name, lead, trail):
    out = set()
    for a in lead:
        for b in trail:
            try:
                s = bytes([a, b]).decode(name)
            except UnicodeDecodeError:
                continue
            if len(s) == 1 and not 0xE000 <= ord(s) < 0xF900:
                out.add(ord(s))
    return out


def is_han(c):
    return 0x3400 <= c <= 0x9FFF or 0xF900 <= c <= 0xFAFF or c >= 0x20000


BIG5_TRAIL = [*range(0x40, 0x7F), *range(0xA1, 0xFF)]
BIG5_COMMON = codec("big5", range(0xA4, 0xC7), BIG5_TRAIL)
BIG5 = codec("big5", range(0xA1, 0xFA), BIG5_TRAIL)
HKSCS = {c for c in codec("big5hkscs", range(0x87, 0xFF), BIG5_TRAIL) if is_han(c)}
GB2312 = {c for c in codec("gb2312", range(0xB0, 0xF8), range(0xA1, 0xFF)) if is_han(c)}
BOPOMOFO = {*range(0x3105, 0x3130), *range(0x31A0, 0x31C0), 0x2CA, 0x2C7, 0x2CB, 0x2D9}
EXTRA = set(map(ord, "祂喆堃"))  # 臺灣常用但不在 Big5 裡的字
WANT = BIG5 | HKSCS | GB2312 | BOPOMOFO | EXTRA

# 網頁版只留繁體中文、日文會用到的字，檔案才不會太大
WEB_RANGES = [(0x20, 0x7E), (0xA0, 0xFF), (0x2010, 0x2027), (0x2190, 0x2193), (0x2460, 0x2473),
              (0x25A0, 0x25FF), (0x2600, 0x266F), (0x3000, 0x30FF), (0xFF01, 0xFF5E)]  # fmt: skip
WEB = BIG5 | BOPOMOFO | EXTRA | {c for a, b in WEB_RANGES for c in range(a, b + 1)}


# ── 畫一個字 ──────────────────────────────────────────────


def field(cp, kind):
    """整個字共用的位移場：平滑過的亂數，(2, H, W)，順序是 y、x"""
    amp, s, seed = WOBBLE[kind]
    pad = int(4 * s)
    n = np.random.default_rng([seed, cp]).standard_normal((2, H + 2 * pad, W + 2 * pad))
    n = gaussian_filter(n, (0, s, s))[:, pad:-pad, pad:-pad]
    return n * (amp * 2 * s * np.pi**0.5)


AROUND = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]


def trace_lines(sk):
    """骨架的像素 → 一條條折線；線頭的短毛邊去掉"""
    px = set(zip(*(a.tolist() for a in np.where(sk))))

    def near(p):
        y, x = p
        for dy, dx in AROUND:
            q = (y + dy, x + dx)
            if q in px and not (dy and dx and ((y + dy, x) in px or (y, x + dx) in px)):
                yield q

    adj = {p: list(near(p)) for p in px}
    nodes = {p for p in px if len(adj[p]) != 2}
    out, done = [], set()
    for n in sorted(nodes):
        if not adj[n]:
            out.append([n])
        for q in adj[n]:
            if (n, q) in done:
                continue
            path = [n, q]
            while path[-1] not in nodes:
                nxt = [v for v in adj[path[-1]] if v != path[-2]]
                if not nxt:
                    break
                path.append(nxt[0])
            done |= {(n, q), (path[-1], path[-2])}
            out.append(path)
    seen = nodes | {p for path in out for p in path}
    for p in sorted(px - seen):  # 沒有端點的圈
        if p in seen:
            continue
        path = [p]
        seen.add(p)
        while nxt := [v for v in adj[path[-1]] if v not in seen]:
            path.append(nxt[0])
            seen.add(nxt[0])
        out.append([*path, p])
    ends = {}
    for path in out:
        for e in (path[0], path[-1]):
            ends[e] = ends.get(e, 0) + 1
    return [p for p in out if len(p) >= 1.6 * SS or (ends[p[0]] == 1) == (ends[p[-1]] == 1)]


def smooth(a, k=5):
    if len(a) <= 8:
        return a
    q = np.vstack([np.repeat(a[:1], k, 0), a, np.repeat(a[-1:], k, 0)])
    cs = np.vstack([[0, 0], q.cumsum(0)])
    mid = (cs[2 * k + 1 :] - cs[: -2 * k - 1]) / (2 * k + 1)
    return np.vstack([a[:1], mid[1:-1], a[-1:]])


def ink(ch, font):
    im = Image.new("L", (W * SS, H * SS), 0)
    ImageDraw.Draw(im).text((OX * SS, OY * SS), ch, font=font, fill=255, anchor="ls")
    return np.array(im) > 127


def center_lines(m, han):
    """每一筆的中心線（1/64 em）。標點、符號裡有粗的部分時改描外框，和原檔的 ■、『 一樣"""
    if not m.any():
        return []
    rows, cols = np.where(m.any(1))[0], np.where(m.any(0))[0]
    y0, x0 = rows[0] - 2, cols[0] - 2
    m = m[y0 : rows[-1] + 3, x0 : cols[-1] + 3]
    depth = distance_transform_edt(m)
    thin = m & (depth <= 1) if not han and depth.max() > 2.2 * SS else m
    return [
        (smooth(np.array(p, float) + (y0, x0)) + 0.5) / SS for p in trace_lines(skeletonize(thin))
    ]


def draw(lines, disp, grid):
    """歪扭後畫成 1 px 的線"""
    k = grid / EM
    bias = 0.35 if grid == EM else 0.45
    b = np.zeros((int(H * k) + 2, int(W * k) + 2), bool)
    for a in lines:
        yi = np.clip(a[:, 0].astype(int), 0, H - 1)
        xi = np.clip(a[:, 1].astype(int), 0, W - 1)
        q = np.floor((a + disp[:, yi, xi].T) * k + bias).astype(int)
        q = q[np.r_[True, (np.diff(q, axis=0) != 0).any(1)]].tolist()
        path = []
        for p in q:  # 拿掉樓梯的直角，線才會是一格寬
            while len(path) >= 2 and max(abs(path[-2][0] - p[0]), abs(path[-2][1] - p[1])) <= 1:
                path.pop()
            path.append(p)
        for y, x in path:
            b[y, x] = True
    return b


CROSS = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)


def outline(b, ox, oy, cell):
    """像素 → 沿著邊的輪廓（外圈順時針、內圈逆時針；斜角相接的像素連成同一圈）"""
    b = np.pad(b, 1)
    ox, oy = ox + 1, oy + 1
    edge = {}

    def add(mask, start, step):
        for r, c in zip(*(a.tolist() for a in np.where(mask))):
            edge.setdefault((c + start[0], r + start[1]), []).append(step)

    up, down = np.roll(b, 1, 0), np.roll(b, -1, 0)
    left, right = np.roll(b, 1, 1), np.roll(b, -1, 1)
    add(b & ~up, (0, 0), (1, 0))
    add(b & ~right, (1, 0), (0, 1))
    add(b & ~down, (1, 1), (-1, 0))
    add(b & ~left, (0, 1), (0, -1))
    out = []
    while edge:
        start = p = next(iter(edge))
        d, pts = None, []
        while p in edge:
            steps = edge[p]
            # 斜角相接的地方有兩條路：左轉才會走到另一格
            i = steps.index((d[1], -d[0])) if d and len(steps) > 1 else 0
            s = steps.pop(i)
            if not steps:
                del edge[p]
            if s != d:
                pts.append(p)
            d, p = s, (p[0] + s[0], p[1] + s[1])
        assert p == start
        if len(pts) > 1 and (pts[0][0] == pts[1][0]) == (pts[-1][0] == pts[0][0]):
            pts.pop(0)
        out.append([((x - ox) * cell, (oy - y) * cell) for x, y in pts])
    return out


def glyph(contours):
    pen = TTGlyphPen(None)
    for pts in contours:
        pen.moveTo(pts[0])
        for p in pts[1:]:
            pen.lineTo(p)
        pen.closePath()
    return pen.glyph()


# ── 補字 ─────────────────────────────────────────────────

SOURCES = ("TC", "SC")


def thin_noto(folder, lang):
    font = TTFont(os.path.join(folder, f"NotoSans{lang}[wght].ttf"))
    buf = io.BytesIO()
    instancer.instantiateVariableFont(font, {"wght": 100}).save(buf)
    return buf.getvalue()


def init(data):
    global NOTO
    NOTO = {
        k: ImageFont.truetype(io.BytesIO(v), EM * SS, layout_engine=ImageFont.Layout.BASIC)
        for k, v in data.items()
    }


def make(job):
    """一個字 → 每一套的輪廓"""
    c, lang = job
    m = ink(chr(c), NOTO[lang])
    block, box = 0x2580 <= c <= 0x2595, 0x2500 <= c <= 0x257F
    lines = [] if block else center_lines(m, is_han(c))
    still = np.zeros((2, H, W))
    disp = {k: still if box else field(c, k) for k in WOBBLE}
    out, base = [], {}
    for _, _, _, kind, grid, bold, _ in FILES:
        k = grid / EM
        if (kind, grid) not in base:
            if block:  # █ 這類方塊拿來拼進度條，照原樣塗滿
                yy = ((np.arange(int(H * k)) + 0.5) / k * SS).astype(int)
                xx = ((np.arange(int(W * k)) + 0.5) / k * SS).astype(int)
                base[kind, grid] = m[np.ix_(yy, xx)]
            else:
                base[kind, grid] = draw(lines, disp[kind], grid)
        b = base[kind, grid]
        if bold and not block:
            b = binary_dilation(b, CROSS, bold)
        out.append(outline(b, int(OX * k), int(OY * k), 16 if grid == EM else 64))
    return c, out


def save_font(i, src, made, advance, out):
    file, family, style = FILES[i][:3]
    font = TTFont(os.path.join(src, file + ".ttf"), recalcTimestamp=False)
    glyf, hmtx, vmtx = font["glyf"], font["hmtx"], font["vmtx"]
    em = font["head"].unitsPerEm
    cmap = dict(font.getBestCmap())
    order = list(font.getGlyphOrder())
    han_top = vmtx[cmap[0x4E00]][1] + glyf[cmap[0x4E00]].yMax  # 直排時字的上緣
    for c, shapes in made:
        name = f"zh{c:04X}"
        order.append(name)
        glyf[name] = g = glyph(shapes[i])
        g.recalcBounds(glyf)
        hmtx[name] = (round(advance[c] * em), getattr(g, "xMin", 0))
        vmtx[name] = (em, han_top - getattr(g, "yMax", 0))
        cmap[c] = name
    font.setGlyphOrder(order)
    glyf.glyphOrder = order
    # 直排的破折號
    for lookup in font["GSUB"].table.LookupList.Lookup:
        for st in lookup.SubTable:
            if hasattr(st, "mapping"):
                st.mapping[cmap[0x2014]] = cmap[0xFE31]

    font["cmap"] = table = newTable("cmap")
    table.tableVersion = 0
    table.tables = []
    bmp = {c: g for c, g in cmap.items() if c <= 0xFFFF}
    for plat, enc, fmt, m in ((0, 3, 4, bmp), (3, 1, 4, bmp), (3, 10, 12, cmap)):
        t = CmapSubtable.newSubtable(fmt)
        t.platformID, t.platEncID, t.language, t.cmap = plat, enc, 0, dict(m)
        table.tables.append(t)
    os2 = font["OS/2"]
    os2.ulCodePageRange1 |= 1 << 18 | 1 << 20  # 簡體、繁體中文
    os2.ulUnicodeRange2 |= 1 << 19  # 注音

    old = font["name"].getDebugName(0)
    ps = family.replace(" ", "")
    group = family if style != "Thin" else f"{family} Thin"
    sub = style if style != "Thin" else "Regular"
    local = LOCAL[family]
    names = {
        0: f"{old} / Notauchi by hakoniwa (https://x.com/8co28). "
        "Missing Chinese characters: modified from Noto Sans TC / SC, (c) 2014-2021 Adobe. "
        "Modified by TRPG Toolkit, 2026.",
        1: group,
        2: sub,
        3: f"TRPG Toolkit : {ps}-{style} : 2026",
        4: group if sub == "Regular" else f"{group} {sub}",
        5: "Version 1.000",
        6: f"{ps}-{style}",
        13: "This Font Software is licensed under the SIL Open Font License, Version 1.1.",
        14: "https://openfontlicense.org",
        16: family,
        17: style,
    }
    font["name"].names = []
    for n, text in names.items():
        font["name"].setName(text, n, 3, 1, 0x409)
        if text.isascii():
            font["name"].setName(text, n, 1, 0, 0)
    tail = " Thin" if style == "Thin" else ""
    for n, text in {1: local + tail, 4: local + tail + (" Bold" if sub == "Bold" else ""), 16: local}.items():  # fmt: skip
        for lang in (0x404, 0x411, 0x804):
            font["name"].setName(text, n, 3, 1, lang)

    os.makedirs(out, exist_ok=True)
    buf = io.BytesIO()
    font.save(buf)
    dest = os.path.join(out, f"{ps}-{style}.ttf")
    with open(dest, "wb") as f:
        f.write(buf.getvalue())
    print(dest, os.path.getsize(dest), "bytes", len(cmap), "chars")


def save_web(i, out, web):
    """完整 TTF → 網頁用的 woff2（只留 WEB 的字）與選單樣張的小檔"""
    _, family, style, _, _, _, folder = FILES[i]
    ps = family.replace(" ", "")
    os.makedirs(os.path.join(web, folder), exist_ok=True)
    # 網頁上每一套各用一個名稱（和 core/fonts/site.ts 的 family 一致）
    name = family if style == "Regular" else f"{family} {style}"
    for file, chars in ((name.replace(" ", "") + ".woff2", WEB), ("preview.woff2", map(ord, PREVIEW))):
        opt = subset.Options(
            layout_features=["vert", "vrt2"],
            notdef_outline=True,
            name_IDs=["*"],
            hinting=False,
            flavor="woff2",
        )
        s = subset.Subsetter(opt)
        s.populate(unicodes=chars)
        f = TTFont(os.path.join(out, f"{ps}-{style}.ttf"), recalcTimestamp=False)
        for n, text in {1: name, 2: "Regular", 4: name, 16: name, 17: "Regular"}.items():
            f["name"].removeNames(nameID=n)
            f["name"].setName(text, n, 3, 1, 0x409)
        s.subset(f)
        f.flavor = "woff2"
        dest = os.path.join(web, folder, file)
        f.save(dest)
        print(dest, os.path.getsize(dest), "bytes")


def build_all(src, noto, out):
    have = set(TTFont(os.path.join(src, FILES[0][0] + ".ttf")).getBestCmap())
    data = {k: thin_noto(noto, k) for k in SOURCES}
    fonts = {k: TTFont(io.BytesIO(v)) for k, v in data.items()}
    maps = {k: f.getBestCmap() for k, f in fonts.items()}
    # 只有簡體字才用簡體的字形
    jobs, advance = [], {}
    for c in sorted(WANT - have):
        prefer = ("SC", "TC") if c in GB2312 and c not in BIG5 | HKSCS else SOURCES
        lang = next((k for k in prefer if c in maps[k]), None)
        if lang:
            jobs.append((c, lang))
            advance[c] = fonts[lang]["hmtx"][maps[lang][c]][0] / fonts[lang]["head"].unitsPerEm
    skipped = WANT - have - {c for c, _ in jobs}
    print(len(jobs), "chars to add; no source:", "".join(map(chr, sorted(skipped))))
    with ProcessPoolExecutor(initializer=init, initargs=(data,)) as pool:
        made = list(pool.map(make, jobs, chunksize=32))
    empty = [chr(c) for c, shapes in made if not all(shapes)]
    print("empty:", empty)
    with ProcessPoolExecutor(2) as pool:
        for f in [pool.submit(save_font, i, src, made, advance, out) for i in range(len(FILES))]:
            f.result()


def main():
    if sys.argv[1] != "web":
        build_all(*sys.argv[1:4])
        return
    out, web = sys.argv[2:4]
    with ProcessPoolExecutor(4) as pool:
        for f in [pool.submit(save_web, i, out, web) for i in range(len(FILES)) if FILES[i][6]]:
            f.result()


if __name__ == "__main__":
    main()
