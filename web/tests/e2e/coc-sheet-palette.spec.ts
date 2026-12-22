/**
 * CoC 調查員角色卡：整形聊天面板（2026-12-10，規格 F89～F96）。
 * 貼上いあきゃら格式的全技能聊天面板 → 預覽 → 複製；開關、語言、段落標題、MA／武道、武器；選項記在瀏覽器（和預設相同時不寫）；
 * 目前的角色卡（6 版）當來源、複製換了聊天面板的 CCFOLIA 角色資料；角色卡不變；鍵盤與 390／320 寬。
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const URL = `/${outputDir(getTool('coc-sheet') ?? { id: 'coc-sheet', status: 'next' })}/`;

/** いあきゃら格式的範例（本站自己寫的調查員） */
const IA = [
  '1d100<={SAN} 【正気度ロール】',
  'CCB<=80 【アイデア】',
  'CCB<=70 【幸運】',
  'CCB<=85 【知識】',
  'CCB<=26 【回避】',
  'CCB<=25 【キック】',
  'CCB<=50 【こぶし（パンチ）】',
  'CCB<=31 【マーシャルアーツ】',
  'CCB<=50 【拳銃】',
  'CCB<=30 【応急手当】',
  'CCB<=60 【聞き耳】',
  'CCB<=25 【図書館】',
  'CCB<=７５ 【目星】',
  'CCB<=105 【説得】',
  'CCB<=45 【芸術（絵画）】',
  'CCB<=20 【歴史】',
  'CBR(75,60) 【目星&聞き耳】',
  '1d3+1d4 【ダメージ判定】',
  '1d6+1d4 【ダメージ判定】',
  'CCB<=13*5 【DEX × 5】',
  'CCB<=17*5 【EDU × 5】',
].join('\n');

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: 'CoC 調查員角色卡' })).toBeVisible();
  return errors;
}

const btn = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true });
const dialog = (page: Page) => page.getByRole('dialog', { name: '整形聊天面板' });
const output = (page: Page) => dialog(page).getByRole('textbox', { name: '整形後的聊天面板' });
const check = (page: Page, name: string) =>
  dialog(page).getByRole('checkbox', { name, exact: true });
const outputLines = async (page: Page) => (await output(page).inputValue()).split('\n');

async function openDialog(page: Page) {
  await btn(page, '整形聊天面板…').click();
  await expect(dialog(page)).toBeVisible();
}

test.describe('整形聊天面板', () => {
  test.use({
    permissions: ['clipboard-read', 'clipboard-write'],
    viewport: { width: 1280, height: 900 },
  });

  test('貼上試算表公式拼出來的壞 JSON：修補後整形，貼上欄下面講修了什麼', async ({ page }) => {
    const errors = await open(page);
    await openDialog(page);
    const box = dialog(page).getByLabel('聊天面板', { exact: true });
    await box.fill(
      '{"kind":"character","data":{"name":"林晴","commands":"CCB<=75 【目星】\nCCB<=60 【聞き耳】",}}',
    );
    await expect(dialog(page).getByTestId('palette-repaired')).toHaveText(
      '原本的 JSON 有錯，修補後讀入：文字裡直接的換行或 Tab、多的逗號。請核對內容。',
    );
    expect(await outputLines(page)).toContain('CCB<=60 【聞き耳】');
    await box.fill('CCB<=75 【目星】');
    await expect(dialog(page).getByTestId('palette-repaired')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('貼上 → 預覽 → 複製；開關、語言、段落標題、MA、武器；選項記在瀏覽器；角色卡不變', async ({
    page,
  }) => {
    /* 對話框的程式按下入口才載入（D44） */
    const chunks: string[] = [];
    page.on('request', (r) => {
      if (/PaletteFormatDialog-[^/]*\.js$/.test(r.url())) chunks.push(r.url());
    });
    const errors = await open(page);
    const sheetsBefore = await page.evaluate(() => localStorage.getItem('trpg-toolkit:coc-sheet'));
    expect(chunks).toEqual([]);
    await openDialog(page);
    await dialog(page).getByLabel('聊天面板', { exact: true }).fill(IA);
    /* 預覽：日文的標題（跟著輸入）、全形數字讀得懂、100 以上寫成 99、看不懂的行在「その他」 */
    await expect(output(page)).toHaveValue(
      /^──── 固定 ────\n1d100<=\{SAN\} 【正気度ロール】\n:SAN-\n/,
    );
    let lines = await outputLines(page);
    expect(lines).toContain('CCB<=75 【目星】');
    expect(lines).toContain('CCB<=99 【説得】');
    expect(lines).toContain('CBRB(50,31) 【こぶし（パンチ）＋MA】');
    expect(lines).toContain('2d3+1d4 【こぶし（パンチ）＋MAダメージ】');
    expect(lines.slice(lines.indexOf('──── その他 ────') + 1)).toEqual([
      'CBR(75,60) 【目星&聞き耳】',
    ]);
    expect(chunks).toHaveLength(1);
    await expect(dialog(page).getByTestId('palette-warnings')).toContainText('有 1 行看不懂');
    await expect(dialog(page).getByTestId('palette-warnings')).toContainText(
      '1 個技能值由 100 以上寫成 99。',
    );
    await expect(dialog(page).getByRole('radio', { name: '跟著輸入（日文）' })).toBeChecked();

    /* 複製 */
    await btn(dialog(page), '複製聊天面板').click();
    await expect(page.getByText('已複製聊天面板').first()).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await output(page).inputValue(),
    );

    /* 開關 */
    await check(page, '只列變更過的技能').click();
    await expect(output(page)).not.toHaveValue(/初期値の技能/);
    await check(page, '不定的狂氣（:SAN.max={SAN}）').click();
    await expect(output(page)).not.toHaveValue(/SAN\.max/);
    await check(page, '技能值 100 以上寫成 99').click();
    await expect(output(page)).toHaveValue(/CCB<=105 【説得】/);
    await check(page, '對抗擲骰（RESB）').click();
    await expect(output(page)).toHaveValue(/RESB\(自分-相手\) 【対抗ロール】/);

    /* 語言：繁中 */
    await dialog(page).getByRole('radio', { name: '繁中', exact: true }).click();
    await expect(output(page)).toHaveValue(/^──── 固定項目 ────/);
    await expect(output(page)).toHaveValue(/RESB\(自己-對方\) 對抗擲骰/);

    /* 段落標題：改、清空 */
    const fixedTitle = dialog(page).getByLabel('固定項目', { exact: true });
    await fixedTitle.fill('常用');
    await expect(output(page)).toHaveValue(/^──── 常用 ────/);
    await dialog(page).getByLabel('戰鬥', { exact: true }).fill('');
    await expect(output(page)).not.toHaveValue(/──── 戰鬥 ────/);

    /* MA：不用 */
    await dialog(page).getByRole('combobox', { name: 'MA／武道' }).click();
    await page.getByRole('option', { name: '不用' }).click();
    await expect(output(page)).not.toHaveValue(/CBRB/);

    /* 武器：拳銃、1D10、加 DB、故障 98 */
    await btn(dialog(page), '新增武器').click();
    await dialog(page).getByLabel('名稱（武器 1）').fill('ベレッタ');
    await dialog(page).getByRole('combobox', { name: '使用的技能（ベレッタ）' }).click();
    await page.getByRole('option', { name: '拳銃（50）' }).click();
    await dialog(page).getByLabel('傷害（ベレッタ）').fill('1D10');
    await dialog(page).getByLabel('故障（ベレッタ）').fill('98');
    await dialog(page)
      .getByRole('checkbox', { name: /^加上 DB\s*（ベレッタ）$/ })
      .click();
    lines = await outputLines(page);
    expect(lines).toContain('CCB(98)<=50 ベレッタ');
    expect(lines).toContain('1D10+1d4 ベレッタ（傷害）');
    expect(lines).not.toContain('CCB<=50 【拳銃】');

    /* 選項記在瀏覽器（預覽的設定）；重新整理後還在 */
    const saved = await page.evaluate(
      () => JSON.parse(localStorage.getItem('trpg-toolkit:coc-sheet:preview') ?? '{}').state.data,
    );
    expect(saved.paletteFormat).toMatchObject({
      lang: 'zh',
      changedOnly: true,
      indefinite: false,
      cap99: false,
      opposed: true,
      titles: { fixed: '常用', combat: '' },
    });
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(btn(page, '整形聊天面板…')).toBeFocused();
    await page.reload();
    await openDialog(page);
    await expect(check(page, '只列變更過的技能')).toBeChecked();
    await expect(dialog(page).getByLabel('固定項目', { exact: true })).toHaveValue('常用');
    /* 回到預設：預覽的設定裡沒有這個欄位 */
    await btn(dialog(page), '選項回到預設').click();
    await expect(check(page, '只列變更過的技能')).not.toBeChecked();
    expect(
      await page.evaluate(
        () =>
          'paletteFormat' in
          JSON.parse(localStorage.getItem('trpg-toolkit:coc-sheet:preview') ?? '{}').state.data,
      ),
    ).toBe(false);
    /* 角色卡沒有變 */
    expect(await page.evaluate(() => localStorage.getItem('trpg-toolkit:coc-sheet'))).toBe(
      sheetsBefore,
    );
    expect(errors).toEqual([]);
  });

  test('目前的角色卡（6 版）當來源：複製換了聊天面板的 CCFOLIA 角色資料；7 版時不能選', async ({
    page,
  }) => {
    const errors = await open(page);
    await page.getByLabel('姓名', { exact: true }).fill('林子安');
    await openDialog(page);
    await expect(dialog(page).getByRole('radio', { name: '目前的角色卡' })).toBeDisabled();
    await expect(dialog(page)).toContainText('目前的角色卡是 7 版');
    await page.keyboard.press('Escape');
    await page.getByRole('radio', { name: '6 版' }).click();
    await page.getByRole('tab', { name: '屬性與狀態', exact: true }).click();
    for (const [k, v] of Object.entries({
      STR: 12,
      CON: 13,
      POW: 14,
      DEX: 11,
      SIZ: 15,
      INT: 16,
      EDU: 15,
    }))
      await page.getByLabel(`${k} 基本`, { exact: true }).fill(String(v));
    await page.getByLabel('EDU 基本', { exact: true }).press('Tab');
    await openDialog(page);
    await dialog(page).getByRole('radio', { name: '目前的角色卡' }).click();
    await expect(output(page)).toHaveValue(/^──── 固定項目 ────\nCC<=\{SAN\} 理智檢定/);
    const lines = await outputLines(page);
    expect(lines).toContain('CC<=22 閃避');
    expect(lines.at(-1)).toBe('//EDU=15');
    await btn(dialog(page), '複製 CCFOLIA 角色資料（換成整形後的聊天面板）').click();
    await expect(page.getByText('已複製 CCFOLIA 角色資料').first()).toBeVisible();
    const json = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
    expect(json.kind).toBe('character');
    expect(json.data.name).toBe('林子安');
    expect(json.data.commands).toBe(await output(page).inputValue());
    expect(json.data.params[0]).toEqual({ label: 'STR', value: '12' });
    expect(errors).toEqual([]);
  });
});

test.describe('整形聊天面板：窄畫面', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  for (const width of [390, 320]) {
    test(`${width} 寬沒有橫向捲動，按鈕與文字不溢出`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const errors = await open(page);
      await openDialog(page);
      await dialog(page).getByLabel('聊天面板', { exact: true }).fill(IA);
      await btn(dialog(page), '新增武器').click();
      await expect(output(page)).toHaveValue(/──── 固定 ────/);
      const over = await page.evaluate(() => {
        const d = document.querySelector('[role=dialog]') as HTMLElement;
        const out: string[] = [];
        const box = d.getBoundingClientRect();
        for (const el of d.querySelectorAll<HTMLElement>(
          'button, input, textarea, label, legend, p',
        )) {
          const r = el.getBoundingClientRect();
          if (r.width && (r.right > box.right + 0.5 || r.left < box.left - 0.5))
            out.push(el.textContent?.slice(0, 20) ?? el.tagName);
        }
        const scroller = d.querySelector('.overflow-auto') as HTMLElement;
        return {
          out,
          inner: scroller.scrollWidth - scroller.clientWidth,
          page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      expect(over).toEqual({ out: [], inner: 0, page: 0 });
      expect(errors).toEqual([]);
    });
  }
});
