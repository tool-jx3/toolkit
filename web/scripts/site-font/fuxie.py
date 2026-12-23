"""
產生「複寫手寫體」（TK Fuxie）網頁用的字型檔（core/fonts/files/fuxie/）。平常不用跑，換原檔時才跑。

原檔：辰宇落雁體 2.0 細體 https://github.com/Chenyu-otf/chenyuluoyan_thin（SIL OFL 1.1）。
「辰宇落雁」「Chenyuluoyan」是它的保留字型名稱：只要取了部分的字，就不能再叫這個名字，所以改名 TK Fuxie。
字形完全沒有改，只留繁體中文（Big5）、假名、注音、英數與符號，並拿掉螢幕上用不到的微調指令，檔案小一點。

用法：
  pip install fonttools brotli
  python fuxie.py <ChenYuluoyan-2.0-Thin.ttf> [輸出資料夾]
"""

import io
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

from igyou import BIG5_ALL

NAME = "TK Fuxie"
# 字型選單的樣張用的小檔：名單 core/fonts/site.ts 的 label 與 sample 用到的字
PREVIEW = "複寫手寫體（細）TK Fuxie 這封信，是昨天晚上寫的。123"


def save(font, chars, dest):
    opt = subset.Options(
        layout_features=["kern", "vert", "ccmp", "liga"],
        notdef_outline=True,
        name_IDs=["*"],
        hinting=False,
    )
    s = subset.Subsetter(opt)
    s.populate(unicodes=chars)
    s.subset(font)
    font.flavor = "woff2"
    font.save(dest)
    print(dest, os.path.getsize(dest), "bytes,", len(font.getBestCmap()), "chars")


if __name__ == "__main__":
    src = sys.argv[1]
    here = os.path.dirname(os.path.abspath(__file__))
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, "../../src/core/fonts/files/fuxie")
    font = TTFont(src)
    if "DSIG" in font:
        del font["DSIG"]
    font["name"].names = []
    for i, text in {
        0: "Copyright (c) 2022, Wang, Li-Yu and Liu, Wei-Chen. Subset and renamed by TRPG Toolkit, 2026.",
        1: NAME,
        2: "Regular",
        3: "TRPG Toolkit : TKFuxie : 2026",
        4: NAME,
        5: "Version 2.100",
        6: "TKFuxie",
        13: "This Font Software is licensed under the SIL Open Font License, Version 1.1.",
        14: "https://openfontlicense.org",
    }.items():
        font["name"].setName(text, i, 3, 1, 0x409)
        font["name"].setName(text, i, 1, 0, 0)
    cmap = font.getBestCmap()
    big5 = set(BIG5_ALL)
    keep = [c for c in cmap if c in big5 or (c <= 0xFFFF and not 0x3400 <= c <= 0x9FFF)]
    buf = io.BytesIO()
    font.save(buf)
    os.makedirs(out, exist_ok=True)
    for file, chars in (("TKFuxie.woff2", keep), ("preview.woff2", [ord(c) for c in PREVIEW])):
        buf.seek(0)
        save(TTFont(buf), chars, os.path.join(out, file))
