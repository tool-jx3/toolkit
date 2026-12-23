"""
產生「異形明朝」三套網頁用的字型檔（core/fonts/files/igyou-*/）。平常不用跑，要換原檔或改補字時才跑。

原檔：月面商店「異形明朝」https://booth.pm/ja/items/4647085（SIL OFL 1.1，沒有保留字型名稱）。
原檔只有日文常用漢字與假名，沒有標點、英數和大部分的繁體字，所以：
- 標點、英數、注音：三套都用思源宋體（Noto Serif TC，SIL OFL 1.1）補。
- 第一套（認不得字）：Big5 其他的字借用原檔裡別的字形，反正都認不得，整段文字才會一致。
- 第二、三套（看得出原字）：只差一兩筆的日文字形直接借用（說→説），其他的 Big5 常用字用思源宋體補。
改過的字型不沿用原名，改叫 TK Igyou 1～3。

用法：
  pip install fonttools brotli
  python igyou.py <原檔資料夾> <NotoSerifTC[wght].ttf> [輸出資料夾]
"""

import io
import os
import sys
from concurrent.futures import ProcessPoolExecutor

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable
from fontTools.varLib import instancer

# 繁體字 → 原檔裡只差一兩筆的日文字形（兩兩一組）
NEAR = (
    "說説稅税脫脱悅悦閱閲銳鋭黑黒默黙查査內内每毎步歩涉渉戶戸吳呉娛娯虛虚緣縁綠緑錄録產産顏顔"
    "奧奥溫温淚涙靜静淨浄黃黄橫横德徳隨随髮髪拔抜晚晩卷巻圈圏寬寛增増從従縱縦搜捜插挿榮栄營営"
    "勞労敎教冰氷啟啓污汚沒没歷歴曆暦"
)

# 字型選單的樣張用的小檔（打開選單不用下載整套）：名單 core/fonts/site.ts 的 label 與 sample 用到的字
PREVIEW = "異形明朝（認不得差一點細體）TK Igyou 門後面的人說了什麼？123"

FILES = [
    # 資料夾, 原檔, 字型名稱, 補字的粗細, 認不得字
    ("igyou-1", "IgyouMincho.ttf", "TK Igyou 1", 700, True),
    ("igyou-2", "IgyouMincho2.ttf", "TK Igyou 2", 700, False),
    ("igyou-3", "IgyouMincho3.ttf", "TK Igyou 3", 400, False),
]


def big5(lo, hi):
    out = []
    for a in range(lo >> 8, (hi >> 8) + 1):
        for b in [*range(0x40, 0x7F), *range(0xA1, 0xFF)]:
            if not lo <= (a << 8 | b) <= hi:
                continue
            try:
                out.append(ord(bytes([a, b]).decode("big5")))
            except UnicodeDecodeError:
                pass
    return out


BIG5_COMMON = big5(0xA440, 0xC67E)
BIG5_ALL = BIG5_COMMON + big5(0xC940, 0xF9D5)
SYMBOLS = [
    *range(0x20, 0x7F),
    *range(0x3000, 0x3030),
    *range(0x3105, 0x312A),
    *range(0xFF01, 0xFF5F),
    *map(ord, "·×÷—‘’“”•…※○●◎△▲□■☆★←↑→↓〜・ーˊˇˋ˙"),
]


def donor(path, chars, weight):
    """思源宋體只留需要的字，並固定成一種粗細"""
    opt = subset.Options(layout_features=[], notdef_outline=True, hinting=False)
    font = subset.load_font(path, opt)
    s = subset.Subsetter(opt)
    s.populate(unicodes=chars)
    s.subset(font)
    return instancer.instantiateVariableFont(font, {"wght": weight})


def build(src, noto, folder, name, weight, unreadable, out):
    font = TTFont(src)
    for tag in ("FFTM", "GDEF", "cvt ", "gasp"):
        if tag in font:
            del font[tag]
    glyf, hmtx = font["glyf"], font["hmtx"]
    cmap = {c: g for c, g in font.getBestCmap().items() if c == 0x20 or c > 0x7E}
    # 原檔裡空白的字形不算有這個字；基本平面以外的（只有𠮟）不要，cmap 用格式 4 就好
    cmap = {c: g for c, g in cmap.items() if c <= 0xFFFF and glyf[g].numberOfContours != 0}
    for old, new in zip(NEAR[::2], NEAR[1::2]):
        if ord(old) not in cmap and ord(new) in cmap:
            cmap[ord(old)] = cmap[ord(new)]

    want = set(SYMBOLS)
    if unreadable:
        kanji = [cmap[c] for c in sorted(cmap) if 0x4E00 <= c <= 0x9FFF]
        for c in BIG5_ALL:
            if c not in cmap:
                cmap[c] = kanji[(c * 2654435761 >> 7) % len(kanji)]
    else:
        want |= set(BIG5_COMMON)
    want -= set(cmap)

    don = donor(noto, want, weight)
    glyphs, scale = don.getGlyphSet(), font["head"].unitsPerEm / don["head"].unitsPerEm
    order = list(font.getGlyphOrder())
    added = {}
    for c, g in sorted(don.getBestCmap().items()):
        if c not in want:
            continue
        if g not in added:
            rec = DecomposingRecordingPen(glyphs)
            glyphs[g].draw(rec)
            pen = TTGlyphPen(None)
            rec.replay(TransformPen(pen, (scale, 0, 0, scale, 0, 0)))
            added[g] = new = f"noto{c:04X}"
            order.append(new)
            glyf[new] = pen.glyph()
            glyf[new].recalcBounds(glyf)
            hmtx[new] = (round(glyphs[g].width * scale), getattr(glyf[new], "xMin", 0))
        cmap[c] = added[g]
    font.setGlyphOrder(order)
    glyf.glyphOrder = order

    font["cmap"] = table = newTable("cmap")
    table.tableVersion = 0
    table.tables = []
    for plat, enc in ((0, 3), (3, 1)):
        t = CmapSubtable.newSubtable(4)
        t.platformID, t.platEncID, t.language, t.cmap = plat, enc, 0, dict(cmap)
        table.tables.append(t)

    copyright = (
        "Copyright (c) 2023, Mikanixonable (Igyou Mincho). "
        "Punctuation, Latin and missing characters: Noto Serif TC, (c) 2017-2024 Adobe. "
        "Modified by TRPG Toolkit, 2026."
    )
    ps = name.replace(" ", "")
    font["name"].names = []
    for i, text in {
        0: copyright,
        1: name,
        2: "Regular",
        3: f"TRPG Toolkit : {ps} : 2026",
        4: name,
        5: "Version 1.000",
        6: ps,
        13: "This Font Software is licensed under the SIL Open Font License, Version 1.1.",
        14: "https://openfontlicense.org",
    }.items():
        font["name"].setName(text, i, 3, 1, 0x409)
        font["name"].setName(text, i, 1, 0, 0)

    buf = io.BytesIO()
    font.save(buf)
    os.makedirs(os.path.join(out, folder), exist_ok=True)
    for file, chars in ((ps + ".woff2", cmap), ("preview.woff2", map(ord, PREVIEW))):
        opt = subset.Options(
            layout_features=[], notdef_outline=True, name_IDs=["*"], hinting=False, flavor="woff2"
        )
        s = subset.Subsetter(opt)
        s.populate(unicodes=chars)
        buf.seek(0)
        font = TTFont(buf)
        s.subset(font)
        font.flavor = "woff2"
        dest = os.path.join(out, folder, file)
        font.save(dest)
        print(dest, os.path.getsize(dest), "bytes")
    print(len(cmap), "chars,", len(added), "from Noto")


if __name__ == "__main__":
    src, noto = sys.argv[1:3]
    here = os.path.dirname(os.path.abspath(__file__))
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(here, "../../src/core/fonts/files")
    with ProcessPoolExecutor() as pool:
        jobs = [pool.submit(build, os.path.join(src, f[1]), noto, f[0], *f[2:], out) for f in FILES]
        for job in jobs:
            job.result()
