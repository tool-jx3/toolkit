/**
 * Discord 通話立繪產生器 2026-12-06 跟進原作（max-enterme/obs-tachie-generator c485811）：
 * 嘴型（口パク，規格 F83～F88）與席位（席，規格 F89～F97）的資料、規則與輸出 CSS。
 * 套用後的實際效果（換圖的時間點、輪替）在 e2e 的模擬 DOM 上量。
 */
import { describe, expect, it } from 'vitest';
import { streamkitUserAvatar, streamkitUserSpeaking } from '@/ccfolia';
import { buildSeatCss, buildTachieCss, cssMouthLost, seatActive } from '@/tools/obs-tachie/css';
import { aspectMismatch, CSS_SIZE_WARNING, cssBytes, seatFileName } from '@/tools/obs-tachie/logic';
import {
  createPreset,
  createSeat,
  effectiveSeat,
  mouthCountOf,
  mouthStepMs,
  normalizeData,
  type Preset,
  presetInSeat,
  removePreset,
  removeUser,
  resetPresetOptions,
  seatHasUser,
  seatsOfPreset,
  seatsOfUser,
  type TachieUser,
} from '@/tools/obs-tachie/model';

const A = '111111111111111111';
const B = '222222222222222222';
const C = '333333333333333333';
const AMING: TachieUser = { id: A, memo: '阿明', name: '艾琳' };
const XIAOHUA: TachieUser = { id: B, memo: '小華', name: '凱' };
const RED = 'data:image/png;base64,UkVE';
const BLUE = 'data:image/png;base64,QkxVRQ==';
const NATURAL = { width: 300, height: 600 };

function preset(patch: (p: Preset) => void = () => {}, id = 'p1'): Preset {
  const p = createPreset(id);
  p.name = '平常';
  patch(p);
  return p;
}

/** 取出某個選擇器（完全相同）的宣告區塊 */
function block(text: string, selector: string): string {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(?:^|\\n)${esc} \\{\\n([\\s\\S]*?)\\n\\}`).exec(text);
  if (!m) throw new Error(`找不到 ${selector}\n${text}`);
  return m[1];
}

describe('嘴型的資料（F83～F86）', () => {
  it('每個週期張嘴幾次：1～4 的整數，其他當 2', () => {
    expect(mouthCountOf({})).toBe(2);
    for (const n of [1, 2, 3, 4]) expect(mouthCountOf({ mouthCount: n })).toBe(n);
    for (const n of [0, 5, 1.5, Number.NaN, -1]) expect(mouthCountOf({ mouthCount: n })).toBe(2);
  });

  it('閉嘴→張嘴一次的時間＝週期 ÷ 次數（不四捨五入），至少 50ms（原作的數值）', () => {
    expect(mouthStepMs({ period: 750 })).toBe(375);
    expect(mouthStepMs({ period: 600, mouthCount: 3 })).toBe(200);
    expect(mouthStepMs({ period: 750, mouthCount: 4 })).toBe(187.5);
    expect(mouthStepMs({ period: 1000, mouthCount: 3 })).toBeCloseTo(333.333, 3);
    expect(mouthStepMs({ period: 100, mouthCount: 4 })).toBe(50);
    /* 和輸出的說話效果週期（整數毫秒）一致 */
    expect(mouthStepMs({ period: 750.4, mouthCount: 2 })).toBe(375);
  });

  it('新預設集沒有嘴型的欄位；讀回時只留合格的值', () => {
    expect('mouth' in createPreset('x')).toBe(false);
    expect('mouthCount' in createPreset('x')).toBe(false);
    const d = normalizeData({
      presets: [
        { id: 'a', mouth: 'k1', mouthCount: 3 },
        { id: 'b', mouth: '', mouthCount: 0 },
        { id: 'c', mouth: 5, mouthCount: 1.5 },
        { id: 'd' },
      ],
    });
    expect(d.presets[0]).toMatchObject({ mouth: 'k1', mouthCount: 3 });
    for (const p of d.presets.slice(1)) {
      expect('mouth' in p).toBe(false);
      expect('mouthCount' in p).toBe(false);
    }
  });

  it('選項恢復預設：張嘴的圖保留（是圖片），次數回到預設', () => {
    const p = preset((x) => {
      x.image = 'k0';
      x.mouth = 'k1';
      x.mouthCount = 4;
      x.bounce = false;
    });
    const r = resetPresetOptions(p);
    expect(r).toMatchObject({ image: 'k0', mouth: 'k1', bounce: true });
    expect('mouthCount' in r).toBe(false);
    /* 沒有嘴型時和以前相同（沒有多的欄位） */
    expect('mouth' in resetPresetOptions(preset())).toBe(false);
  });

  it('長寬比差超過 1% 才提醒；量不到時不提醒', () => {
    expect(aspectMismatch({ width: 600, height: 900 }, { width: 300, height: 450 })).toBe(false);
    expect(aspectMismatch({ width: 600, height: 900 }, { width: 600, height: 905 })).toBe(false);
    expect(aspectMismatch({ width: 600, height: 900 }, { width: 600, height: 600 })).toBe(true);
    expect(aspectMismatch(null, { width: 600, height: 900 })).toBe(false);
    expect(aspectMismatch({ width: 600, height: 900 }, null)).toBe(false);
  });
});

describe('嘴型的輸出 CSS（F87、F88）', () => {
  const css = (patch: (p: Preset) => void = () => {}, natural: typeof NATURAL | null = NATURAL) =>
    buildTachieCss({ user: AMING, preset: preset(patch), image: RED, natural, mouth: BLUE });

  it('說話時再播一組 keyframes：前半週期是立繪（不寫，用 #root 本來的圖），後半換成張嘴的圖、縮放到範圍裡置中', () => {
    const t = css();
    expect(block(t, '@keyframes tk-tachie-mouth')).toBe(
      `  50% {\n    content: url("${BLUE}");\n    object-fit: contain;\n  }`,
    );
    /* 和說話效果同一條規則一起開始；steps 直接切換、不淡入淡出 */
    const speaking = block(t, `#root:has(${streamkitUserSpeaking(A)})`);
    expect(speaking).toBe(
      '  animation: tk-tachie-talk 750ms ease-in-out infinite, tk-tachie-mouth 375ms steps(1, end) infinite !important;',
    );
    expect(css((p) => (p.mouthCount = 4))).toContain('tk-tachie-mouth 187.5ms steps(1, end)');
    expect(
      css((p) => {
        p.period = 1000;
        p.mouthCount = 3;
      }),
    ).toContain('tk-tachie-mouth 333.333ms steps(1, end)');
  });

  it('立繪的 content 與 object-fit 不加 !important（動畫才換得了圖），也不提高權重（隱藏規則要蓋得過）', () => {
    const t = css((p) => (p.hideAway = true));
    const root = block(t, '#root');
    expect(root).toContain(`  content: url("${RED}");`);
    expect(root).toContain('  object-fit: fill;');
    expect(root).toContain('  display: block !important;');
    expect(t).toContain(
      `#root:not(:has(${streamkitUserAvatar(A)})) {\n  display: none !important;`,
    );
  });

  it('說話效果全關也照樣換圖；開頭說明列入「說話偵測」並說明週期', () => {
    const t = css((p) => {
      p.bounce = false;
      p.glow = false;
    });
    expect(t).not.toContain('tk-tachie-talk');
    expect(block(t, `#root:has(${streamkitUserSpeaking(A)})`)).toBe(
      '  animation: tk-tachie-mouth 375ms steps(1, end) infinite !important;',
    );
    expect(t).toContain('需要 OBS 31 以上：說話偵測');
    expect(t).toContain('每 375ms 閉嘴→張嘴一次（每 750ms 的週期 2 次）');
  });

  it('量不到立繪的尺寸時不加嘴型（換圖時大小會變），警告用的判斷', () => {
    const t = css(() => {}, null);
    expect(t).not.toContain('tk-tachie-mouth');
    expect(t).not.toContain(BLUE);
    expect(block(t, '#root')).toContain('content: url("data:image/png;base64,UkVE") !important;');
    expect(cssMouthLost(preset(), RED, BLUE, null)).toBe(true);
    expect(cssMouthLost(preset(), RED, BLUE, NATURAL)).toBe(false);
    expect(cssMouthLost(preset(), RED, null, null)).toBe(false);
    /* 沒有立繪時也沒有嘴型 */
    expect(
      buildTachieCss({ user: AMING, preset: preset(), image: null, natural: null, mouth: BLUE }),
    ).not.toContain('tk-tachie-mouth');
  });

  it('沒有張嘴的圖時和以前逐字相同', () => {
    for (const patch of [
      () => {},
      (p: Preset) => (p.dim = true),
      (p: Preset) => {
        p.hideAway = true;
        p.label.show = true;
      },
    ]) {
      const a = buildTachieCss({
        user: AMING,
        preset: preset(patch),
        image: RED,
        natural: NATURAL,
      });
      const b = buildTachieCss({
        user: AMING,
        preset: preset(patch),
        image: RED,
        natural: NATURAL,
        mouth: null,
      });
      expect(b).toBe(a);
    }
  });
});

describe('席位的資料（F89～F92）', () => {
  const base = () =>
    normalizeData({
      users: [AMING, XIAOHUA, { id: C, memo: '', name: '' }],
      presets: [{ id: 'p1' }, { id: 'p2' }],
      saved: [],
      current: {},
    });

  it('新席位：左下、0、沒有候選人；沒有席位時資料沒有 seats 欄位', () => {
    expect(createSeat('s1')).toEqual({
      id: 's1',
      name: '',
      anchor: 'bottom-left',
      offsetX: 0,
      offsetY: 0,
      candidates: [],
    });
    expect('seats' in base()).toBe(false);
    expect('seats' in normalizeData({ ...base(), seats: [] })).toBe(false);
    expect('seats' in normalizeData({ ...base(), seats: {} })).toBe(false);
  });

  it('讀回時：候選人只留使用者與預設集都在的、同一個人只留第一筆；位置不合格時左下、0', () => {
    const d = normalizeData({
      ...base(),
      seats: [
        {
          id: 's1',
          name: '嘉賓席',
          anchor: 'nowhere',
          offsetX: 'a',
          offsetY: Number.NaN,
          candidates: [
            { userId: A, presetId: 'p1' },
            { userId: '9', presetId: 'p1' },
            { userId: B, presetId: 'x' },
            { userId: A, presetId: 'p2' },
            5,
            { userId: B, presetId: 'p2' },
          ],
        },
        null,
        { id: 's1', name: 3, anchor: 'top-right', offsetX: 12, offsetY: -5 },
      ],
    });
    expect(d.seats).toHaveLength(2);
    expect(d.seats?.[0]).toEqual({
      id: 's1',
      name: '嘉賓席',
      anchor: 'bottom-left',
      offsetX: 0,
      offsetY: 0,
      candidates: [
        { userId: A, presetId: 'p1' },
        { userId: B, presetId: 'p2' },
      ],
    });
    /* 同一個 id 的席位換一個新的 id */
    expect(d.seats?.[1]).toMatchObject({ name: '', anchor: 'top-right', offsetX: 12, offsetY: -5 });
    expect(d.seats?.[1].id).not.toBe('s1');
  });

  it('刪除使用者／預設集：連帶拿掉席位的候選人；沒有席位時不加欄位', () => {
    const d = {
      ...base(),
      seats: [
        {
          ...createSeat('s1'),
          candidates: [
            { userId: A, presetId: 'p1' },
            { userId: B, presetId: 'p2' },
          ],
        },
      ],
    };
    expect(seatsOfUser(d, A).map((s) => s.id)).toEqual(['s1']);
    expect(seatsOfPreset(d, 'p2').map((s) => s.id)).toEqual(['s1']);
    expect(removeUser(d, A).seats?.[0].candidates).toEqual([{ userId: B, presetId: 'p2' }]);
    expect(removePreset(d, 'p2').seats?.[0].candidates).toEqual([{ userId: A, presetId: 'p1' }]);
    expect('seats' in removeUser(base(), A)).toBe(false);
    expect('seats' in removePreset(base(), 'p1')).toBe(false);
  });

  it('候選人用的預設集：位置換成席位的，「不在頻道時隱藏」不用，其他照預設集', () => {
    const p = preset((x) => {
      x.anchor = 'center';
      x.offsetX = 100;
      x.width = 150;
      x.hideAway = true;
      x.mouth = 'k1';
    });
    const s = presetInSeat(p, { anchor: 'top-right', offsetX: 40, offsetY: 30 });
    expect(s).toMatchObject({
      anchor: 'top-right',
      offsetX: 40,
      offsetY: 30,
      hideAway: false,
      width: 150,
      mouth: 'k1',
    });
    expect(p.anchor).toBe('center');
  });

  it('同一個人只能一次；編輯中的席位找不到時用第一個；下載檔名', () => {
    const seat = { ...createSeat('s1'), candidates: [{ userId: A, presetId: 'p1' }] };
    expect(seatHasUser(seat, A)).toBe(true);
    expect(seatHasUser(seat, B)).toBe(false);
    const d = { seats: [seat, createSeat('s2')] };
    expect(effectiveSeat(d, 's2')?.id).toBe('s2');
    expect(effectiveSeat(d, 'gone')?.id).toBe('s1');
    expect(effectiveSeat({}, null)).toBeNull();
    expect(seatFileName('嘉賓席')).toBe('streamkit-席位-嘉賓席.css');
    expect(seatFileName('  ')).toBe('streamkit-席位-未命名.css');
    expect(seatFileName('a b/c')).toBe('streamkit-席位-a_b_c.css');
  });
});

describe('席位的輸出 CSS（F93～F97）', () => {
  const cand = (
    user: TachieUser,
    patch: (p: Preset) => void = () => {},
    image: string | null = RED,
  ) => ({
    user,
    preset: presetInSeat(preset(patch, `p-${user.id}`), {
      anchor: 'bottom-right',
      offsetX: 0,
      offsetY: 0,
    }),
    image,
    natural: NATURAL,
    presetLabel: '平常',
  });
  const avA = streamkitUserAvatar(A);
  const avB = streamkitUserAvatar(B);
  const avC = streamkitUserAvatar(C);

  it('候選人顯示的條件：他在頻道裡，而且上面的都不在（互斥）', () => {
    expect(seatActive([avA, avB, avC], 0)).toBe(`:has(${avA})`);
    expect(seatActive([avA, avB, avC], 1)).toBe(`:has(${avB}):not(:has(${avA}))`);
    expect(seatActive([avA, avB, avC], 2)).toBe(`:has(${avC}):not(:has(${avA})):not(:has(${avB}))`);
  });

  it('平常不顯示；每位候選人各自的立繪、位置是席位的', () => {
    const t = buildSeatCss({
      name: '嘉賓席',
      candidates: [cand(AMING), cand(XIAOHUA, () => {}, BLUE)],
    });
    expect(t.startsWith('/*\n * Discord 通話立繪・席位「嘉賓席」：候選人 2 位')).toBe(true);
    expect(block(t, '#root')).toBe('  display: none !important;');
    const a = block(t, `#root:has(${avA})`);
    expect(a).toContain(`content: url("${RED}") !important;`);
    expect(a).toContain('right: 0px !important;');
    expect(a).toContain('bottom: 0px !important;');
    const b = block(t, `#root:has(${avB}):not(:has(${avA}))`);
    expect(b).toContain(`content: url("${BLUE}") !important;`);
    /* 較舊的 OBS 什麼都不顯示，寫在說明裡 */
    expect(t).toContain(
      '需要 OBS 31 以上（用到 CSS 的 :has()）：較舊的 OBS 這個席位什麼都不會顯示。',
    );
    expect(t).not.toContain('其他照常顯示');
  });

  it('說話效果與變暗只跟著正在顯示的那一位；效果不同時 keyframes 各自命名、相同時共用', () => {
    const t = buildSeatCss({
      name: '',
      candidates: [cand(AMING, (p) => (p.dim = true)), cand(XIAOHUA, (p) => (p.bounceHeight = 40))],
    });
    const sa = `#root:has(${avA})`;
    const sb = `#root:has(${avB}):not(:has(${avA}))`;
    expect(block(t, `${sa}:has(${streamkitUserSpeaking(A)})`)).toContain('tk-tachie-talk 750ms');
    expect(block(t, `${sb}:has(${streamkitUserSpeaking(B)})`)).toContain('tk-tachie-talk-2 750ms');
    expect(t).toContain(
      `${sa}:not(:has(${streamkitUserSpeaking(A)})):not(#tk-x) {\n  filter: brightness(0.5);`,
    );
    expect(t).not.toContain(`${sb}:not(:has(${streamkitUserSpeaking(B)}))`);
    const same = buildSeatCss({ name: '', candidates: [cand(AMING), cand(XIAOHUA)] });
    expect(same).toContain('@keyframes tk-tachie-talk {');
    expect(same).not.toContain('tk-tachie-talk-2');
  });

  it('名字只畫正在顯示的那一位的；「不在頻道時隱藏」沒有規則', () => {
    const t = buildSeatCss({
      name: '',
      candidates: [
        cand(AMING, (p) => (p.label.show = true)),
        cand(XIAOHUA, (p) => (p.label.show = true)),
      ],
    });
    expect(block(t, `body:has(${avA})::after`)).toContain('content: "艾琳" !important;');
    expect(block(t, `body:has(${avB}):not(:has(${avA}))::after`)).toContain(
      'content: "凱" !important;',
    );
    expect(t).not.toMatch(
      /:not\(:has\(img\[class\*="Voice_avatar__"\]\[src\*="\/avatars\/\d+\/"\]\)\) \{\n {2}display: none/,
    );
  });

  it('嘴型：量得到尺寸的候選人才加', () => {
    const t = buildSeatCss({
      name: '',
      candidates: [
        {
          ...cand(AMING, (p) => {
            p.bounce = false;
            p.glow = false;
          }),
          mouth: BLUE,
        },
        { ...cand(XIAOHUA), natural: null, mouth: BLUE },
      ],
    });
    expect(block(t, `#root:has(${avA}):has(${streamkitUserSpeaking(A)})`)).toBe(
      '  animation: tk-tachie-mouth 375ms steps(1, end) infinite !important;',
    );
    expect(t.match(/tk-tachie-mouth/g)).toHaveLength(2);
  });

  it('沒有候選人時一行說明；沒有立繪的候選人只寫說明（平常不顯示的規則讓他與下面的人都不顯示）；名稱進註解時跳脫', () => {
    expect(buildSeatCss({ name: 'a*/b', candidates: [] })).toBe(
      '/* 席位「a* /b」還沒有候選人：請在「Discord 通話立繪產生器」第 3 步的「席位（輪替）」加入候選人。 */\n',
    );
    const t = buildSeatCss({ name: '', candidates: [cand(AMING, () => {}, null), cand(XIAOHUA)] });
    expect(t).toContain('候選人 1：阿明（111111111111111111） × 平常。這個預設集還沒有立繪圖片');
    expect(t).not.toContain(`#root:has(${avA}) {`);
    expect(t).toContain(`#root:has(${avB}):not(:has(${avA})) {`);
    expect(t).toContain('席位「未命名」');
  });
});

describe('CSS 的大小（F98、D19）', () => {
  it('UTF-8 位元組；提醒的門檻 2 MB（1 MB＝10⁶）', () => {
    expect(cssBytes('abc')).toBe(3);
    expect(cssBytes('席位')).toBe(6);
    expect(CSS_SIZE_WARNING).toBe(2_000_000);
  });
});
