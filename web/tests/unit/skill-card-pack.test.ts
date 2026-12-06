/**
 * 技能卡產生器的素材包（規格 F60～F67、3.5）：用本站自己產生的假素材包（同樣的資料夾結構與檔名規則、程式畫的色塊），
 * 認資料夾（整個 repo 的 ZIP、選 Images 資料夾）、檔名不分大小寫與副檔名、卡片上的位置對到哪個檔、狀態效果的名字、
 * 「我的圖示」（任何結構）、壞檔與上限。
 */
import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { markKey } from '@/tools/skill-card/markup';
import {
  PACK_KEYS,
  type PackManifest,
  packFilesIn,
  packFind,
  packStatusFor,
  packStatusIndex,
  scanPack,
} from '@/tools/skill-card/pack';
import {
  IO_LIMITS,
  PackReadError,
  readLooseFiles,
  readLooseZip,
  readPackFiles,
  readPackZip,
} from '@/tools/skill-card/packio';
import { fakeLooseZip, fakePackFiles, fakePackZip, solidPng } from '../helpers/skillCardPack';

/** 選資料夾拿到的 File（webkitRelativePath 是唯讀的，測試用 defineProperty 補上） */
function folderFiles(prefix: string, files: Record<string, Uint8Array>): File[] {
  return Object.entries(files).map(([p, data]) => {
    const path = `${prefix}${p}`;
    const f = new File([data as Uint8Array<ArrayBuffer>], path.split('/').pop() as string);
    Object.defineProperty(f, 'webkitRelativePath', { value: path });
    return f;
  });
}

/** 讀好的素材包 → 對照表（id 用路徑代替，給 PACK_KEYS 的查詢用） */
function manifestOf(entries: { key: string; stem: string; path: string }[]): PackManifest {
  return {
    source: 'test',
    loadedAt: 0,
    dirs: [],
    files: Object.fromEntries(entries.map((e) => [e.key, { id: e.path, name: e.stem }])),
  };
}

const total = Object.keys(fakePackFiles()).length;

describe('scanPack', () => {
  it('整個 repo 的 ZIP：根目錄＝public/Images，別處的圖不算', () => {
    const paths = Object.keys(fakePackFiles()).map(
      (p) => `limbus-id-creator-main/id-creator/public/Images/${p}`,
    );
    const scan = scanPack([
      'limbus-id-creator-main/README.md',
      'limbus-id-creator-main/id-creator/src/assets/images/Logo.png',
      'limbus-id-creator-main/id-creator/public/icons/icon-192.png',
      ...paths,
    ]);
    expect(scan?.root).toBe('limbus-id-creator-main/id-creator/public/Images');
    expect(scan?.entries).toHaveLength(total);
    expect(scan?.dirs).toEqual([
      'status-effect',
      'skill-frame',
      'sinner-icon',
      'sin-affinity',
      'ego-level',
      'stat',
      'defense',
      'rarity',
      'attack',
      'root',
    ]);
    const coin = scan?.entries.find((e) => e.key === 'root/coin');
    expect(coin?.stem).toBe('Coin');
  });

  it('選 Images 資料夾、Windows 的路徑、只選了 status-effect 資料夾', () => {
    expect(
      scanPack(['Images\\attack\\attackt_Slash.png', 'Images\\Coin.png'])?.entries.map(
        (e) => e.key,
      ),
    ).toEqual(['attack/attackt_slash', 'root/coin']);
    const only = scanPack(['status-effect/Burn.png', 'status-effect/notes.txt']);
    expect(only?.root).toBe('');
    expect(only?.entries.map((e) => e.key)).toEqual(['status-effect/burn']);
  });

  it('檔名不分大小寫、副檔名不拘（舊版的小寫檔名與 .png）；同名不同副檔名取第一個', () => {
    const scan = scanPack([
      'Images/attack/attackt_slash.webp',
      'Images/Sin-Affinity/affinity_wrath_big.PNG',
      'Images/skill-frame/NoneFrame.jpg',
      'Images/skill-frame/NoneFrame.png',
    ]);
    expect(scan?.entries.map((e) => [e.key, e.path])).toEqual([
      ['attack/attackt_slash', 'Images/attack/attackt_slash.webp'],
      ['sin-affinity/affinity_wrath_big', 'Images/Sin-Affinity/affinity_wrath_big.PNG'],
      ['skill-frame/noneframe', 'Images/skill-frame/NoneFrame.jpg'],
    ]);
  });

  it('有好幾個候選時取認得的資料夾最多的', () => {
    const scan = scanPack(['a/stat/x.png', 'b/stat/y.png', 'b/attack/z.png']);
    expect(scan?.root).toBe('b');
    expect(scan?.entries.map((e) => e.path)).toEqual(['b/stat/y.png', 'b/attack/z.png']);
  });

  it('沒有外層資料夾的 ZIP（最上層就是 Images 的內容）：根目錄的檔案（Coin、Sanity…）也算', () => {
    const zip = zipSync(fakePackFiles(), { level: 0 });
    const read = readPackZip(zip);
    expect(read.scan.root).toBe('');
    expect(read.images.size).toBe(total);
    const keys = read.scan.entries.map((e) => e.key);
    expect(keys).toContain('root/coin');
    expect(keys).toContain('root/sanity');
    expect(read.scan.dirs[read.scan.dirs.length - 1]).toBe('root');
    const m = manifestOf(read.scan.entries);
    expect(packFind(m, PACK_KEYS.coin())).toBe('root/coin');
    expect(packFind(m, PACK_KEYS.mind())).toBe('root/sanity');
  });

  it('一個都認不得：null', () => {
    expect(scanPack(['icons/a.png', 'b.png'])).toBeNull();
  });
});

describe('讀素材包', () => {
  it('ZIP：只解開認得的圖', () => {
    const read = readPackZip(fakePackZip());
    expect(read.scan.entries).toHaveLength(total);
    expect(read.images.size).toBe(total);
    expect(read.skipped).toBe(0);
  });

  it('資料夾：讀認得的圖（相對路徑）', async () => {
    const read = await readPackFiles([
      ...folderFiles('Images/', fakePackFiles()),
      ...folderFiles('Images/', { 'readme.txt': new TextEncoder().encode('hi') }),
    ]);
    expect(read.scan.root).toBe('Images');
    expect(read.images.size).toBe(total);
  });

  it('副檔名是圖片、內容不是圖片的略過；認得的資料夾只算有圖讀進來的', async () => {
    const read = await readPackFiles(
      folderFiles('Images/', {
        'attack/attackt_Slash.png': solidPng(4, 4, [1, 2, 3, 255]),
        'attack/attackt_Blunt.png': new TextEncoder().encode('<html>'),
        'stat/stat_hp.png': new TextEncoder().encode('not a png'),
      }),
    );
    expect(read.images.size).toBe(1);
    expect(read.skipped).toBe(2);
    expect(read.scan.dirs).toEqual(['attack']);
  });

  it('壞的 ZIP、認不得、太多張', () => {
    const kind = (f: () => unknown) => {
      try {
        f();
      } catch (e) {
        return e instanceof PackReadError ? e.kind : 'other';
      }
      return 'none';
    };
    expect(kind(() => readPackZip(new Uint8Array([1, 2, 3, 4])))).toBe('bad-zip');
    expect(kind(() => readPackZip(zipSync({ 'a/b.png': solidPng(2, 2, [0, 0, 0, 255]) })))).toBe(
      'not-pack',
    );
    const many: Record<string, Uint8Array> = {};
    const tiny = solidPng(1, 1, [0, 0, 0, 255]);
    for (let i = 0; i <= IO_LIMITS.packFiles; i++) many[`Images/status-effect/s${i}.png`] = tiny;
    expect(kind(() => readPackZip(zipSync(many, { level: 0 })))).toBe('too-many');
  });
});

describe('卡片上的位置 → 素材包的檔', () => {
  const read = readPackZip(fakePackZip());
  const m = manifestOf(read.scan.entries);

  it('屬性、技能框（等級→沒有時 Frame→無屬性）、攻擊與防禦類型、數值、稀有度、等級、硬幣、精神', () => {
    expect(packFind(m, PACK_KEYS.attr('wrath'))).toBe('sin-affinity/affinity_wrath_big');
    expect(packFind(m, PACK_KEYS.frame('wrath', 2))).toBe('skill-frame/wrath2');
    expect(packFind(m, PACK_KEYS.frame('sloth', 3))).toBe('skill-frame/slothframe');
    expect(packFind(m, PACK_KEYS.frame('lust', 1))).toBeNull();
    expect(packFind(m, PACK_KEYS.frame('none', 1))).toBe('skill-frame/noneframe');
    expect(packFind(m, PACK_KEYS.attack('pierce'))).toBe('attack/attackt_pierce');
    expect(packFind(m, PACK_KEYS.defense('evade'))).toBe('defense/defense_dodge');
    /* 可對抗的反擊：沒有 ClashableCounter 時用 Counter */
    expect(packFind(m, PACK_KEYS.defense('clash-counter'))).toBe('defense/defense_counter');
    expect(packFind(m, PACK_KEYS.defense('clash-guard'))).toBe('defense/defense_block');
    expect(packFind(m, PACK_KEYS.hp())).toBe('stat/stat_hp');
    expect(packFind(m, PACK_KEYS.defenseLevel())).toBe('stat/stat_def');
    expect(packFind(m, PACK_KEYS.attackSkillLevel())).toBe('stat/stat_attack');
    expect(packFind(m, PACK_KEYS.defenseSkillLevel())).toBe('stat/stat_defense');
    expect(packFind(m, PACK_KEYS.rarity(3))).toBe('rarity/idnumber3');
    expect(packFind(m, PACK_KEYS.grade(1))).toBe('ego-level/zayin_level');
    expect(packFind(m, PACK_KEYS.grade(5))).toBeNull();
    expect(packFind(m, PACK_KEYS.grade(0))).toBe('ego-level/undef');
    expect(packFind(m, PACK_KEYS.coin())).toBe('root/coin');
    expect(packFind(m, PACK_KEYS.coinMark(2))).toBe('status-effect/coin_effect_2');
    expect(packFind(m, PACK_KEYS.mind())).toBe('root/sanity');
    expect(packFind(null, PACK_KEYS.coin())).toBeNull();
  });

  it('狀態效果：名字是檔名（底線換成空白），比對不分大小寫', () => {
    const idx = packStatusIndex(m);
    expect(idx.get(markKey('shield up'))).toEqual({
      key: 'status-effect/shield_up',
      name: 'Shield Up',
    });
    expect(packStatusFor(m, 'EMBER MARK')).toBe('status-effect/ember_mark');
    expect(packStatusFor(m, '燃燒')).toBeNull();
    expect(packStatusIndex(null).size).toBe(0);
  });

  it('某個資料夾的圖（角色圖示的清單）', () => {
    expect(packFilesIn(m, 'sinner-icon').map((f) => f.name)).toEqual(['Other_Icon', 'Test_Icon']);
  });
});

describe('我的圖示（任何結構）', () => {
  it('ZIP：所有子資料夾的圖，名字是檔名；不是圖片的、__MACOSX 略過', () => {
    const r = readLooseZip(fakeLooseZip(), 10);
    expect(r.images.map((i) => i.name)).toEqual(['fire', 'water']);
    expect(r.overflow).toBe(0);
  });

  it('上限：多的不讀', () => {
    const r = readLooseZip(fakeLooseZip(), 1);
    expect(r.images.map((i) => i.name)).toEqual(['fire']);
    expect(r.overflow).toBe(1);
  });

  it('資料夾', async () => {
    const r = await readLooseFiles(
      folderFiles('pics/', {
        'a.png': solidPng(2, 2, [9, 9, 9, 255]),
        'b.txt': new Uint8Array([1]),
      }),
      10,
    );
    expect(r.images.map((i) => i.name)).toEqual(['a']);
  });

  it('沒有圖：no-images', () => {
    expect(() => readLooseZip(zipSync({ 'a.txt': new Uint8Array([1]) }), 10)).toThrowError(
      PackReadError,
    );
  });
});
