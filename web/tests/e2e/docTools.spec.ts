/**
 * 「一份文件的工具」共用的部分（DocToolShell、PictureExport）：每個工具各跑一次
 * 改內容 → 復原／重做 → 存成專案檔 → 重設 → 開回來；四種圖檔格式與倍率、複製圖片。
 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { encodeWav } from '../../src/core/audio/pcm';
import { bytesOf, download, openTool } from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
interface Case {
  id: string;
  tab?: string;
  /** 試復原與專案檔用的文字欄；沒有文字欄的工具不給（在各批的 spec 自己測） */
  label?: string;
  /** 畫圖的工具：這一頁預覽的 canvas */
  canvas?: string;
  /** 匯出的是這一種預覽（先切過去再比大小） */
  view?: string;
  /** 圖要算一下的：看到這句話才算畫好 */
  ready?: string;
  /** 有像素加工、不能存 SVG 的 */
  noSvg?: boolean;
}
const CASES: Case[] = [
  { id: 'cipher-maker', tab: '外觀', label: '標題', canvas: 'cipher-canvas' },
  { id: 'jigsaw', tab: '玩法', label: '標題' },
  { id: 'metro-map', tab: '外觀', label: '標題', canvas: 'metro-canvas' },
  { id: 'beam-puzzle', tab: '外觀', label: '標題', canvas: 'beam-canvas' },
  { id: 'star-map', tab: '星域', label: '標題', canvas: 'star-canvas' },
  { id: 'spectro-puzzle', tab: '給玩家', label: '標題' },
  { id: 'lock-maker', tab: '整體', label: '標題' },
  { id: 'terminal-prop', tab: '系統', label: '標題列' },
  { id: 'seal-maker', label: '上面的弧', canvas: 'seal-canvas', noSvg: true },
  { id: 'crest-maker', tab: '盾外', label: '格言', canvas: 'crest-canvas' },
  { id: 'world-calendar', label: '曆法的名字', canvas: 'cal-canvas' },
  /* 2026-12-23 三批 */
  { id: 'logic-grid', tab: '內容', label: '標題', canvas: 'logic-canvas' },
  { id: 'clue-board', tab: '板子', label: '標題', canvas: 'clue-canvas' },
  { id: 'bomb-puzzle', tab: '時間與文字', label: '標題' },
  { id: 'radio-puzzle', tab: '收音機', label: '標題' },
  { id: 'spirit-board', tab: '訊息', label: '標題' },
  { id: 'forensic-match', tab: '嫌疑人', label: '標題', canvas: 'forensic-canvas' },
  { id: 'coin-maker', tab: '硬幣', label: '面額', canvas: 'money-canvas' },
  { id: 'flag-maker', tab: '設計', label: '名稱', canvas: 'flag-canvas' },
  { id: 'glyph-maker', tab: '文字', label: '要寫的話', canvas: 'glyph-canvas' },
  { id: 'fortune-slip', tab: '內容', label: '吉凶', canvas: 'fortune-canvas' },
  { id: 'news-screen', tab: '文字', label: '頭條' },
  { id: 'constellation', tab: '星空', label: '標題', canvas: 'sky-canvas' },
  { id: 'progress-clock', tab: '整張', label: '標題', canvas: 'clock-canvas', view: '玩家看到的' },
  { id: 'recruit-post', tab: '資訊', label: '劇本名稱', canvas: 'recruit-canvas' },
  { id: 'dice-odds', tab: '骰子', label: '算式 1', canvas: 'odds-canvas' },
  { id: 'bingo-card', tab: '畫面', label: '標題', canvas: 'bingo-canvas' },
  { id: 'paper-mini', tab: '棋子', label: '名字', canvas: 'mini-canvas' },
  { id: 'log-stats', tab: '日誌', label: '標題' },
  /* 第六～八批 */
  { id: 'lockpick', tab: '文字與外觀', label: '標題', canvas: 'lock-canvas', view: '解答' },
  { id: 'stereogram', tab: '花紋與大小', label: '下面的字', canvas: 'stereo-canvas' },
  {
    id: 'overlay-cipher',
    tab: '外觀與文字',
    label: '標題',
    canvas: 'overlay-canvas',
  },
  { id: 'light-reveal', tab: '燈與場景', label: '標題', canvas: 'light-canvas' },
  {
    id: 'phone-puzzle',
    tab: '電話與電話簿',
    label: '標題',
    canvas: 'phone-canvas',
    view: '電話簿',
  },
  { id: 'pipe-puzzle', tab: '文字', label: '標題', canvas: 'pipe-canvas', view: '題目的圖' },
  { id: 'tarot-deck', tab: '抽牌', label: '標題', canvas: 'tarot-canvas' },
  { id: 'forum-thread', tab: '版面', label: '標題', canvas: 'forum-canvas' },
  { id: 'instrument-screen', label: '名字' },
  { id: 'treasure-map', tab: '島與紙', label: '標題', canvas: 'map-canvas' },
  { id: 'bottle-label', tab: '標籤', label: '名稱', canvas: 'label-canvas' },
  { id: 'train-timetable', tab: '車站', label: '路線名稱', canvas: 'train-canvas' },
  { id: 'tier-list', tab: '級別與外觀', label: '標題', canvas: 'tier-canvas', view: '匯出的圖' },
  { id: 'phase-timer', tab: '設定', label: '標題', canvas: 'timer-canvas', view: '時程表' },
  { id: 'spin-wheel', tab: '選項', label: '標題' },
  { id: 'solo-oracle', tab: '名單與表', label: '故事的名字' },
  { id: 'hex-flower', tab: '內容', label: '標題', canvas: 'hex-canvas' },
  { id: 'party-bag', tab: '隊員', label: '標題', canvas: 'bag-canvas' },
  /* 第九～十一批（天氣粒子、污漬、那一天的天空沒有固定的文字欄，在 batches-9-11.spec.ts） */
  { id: 'slide-puzzle', tab: '文字', label: '標題', canvas: 'slide-canvas', view: '題目' },
  { id: 'tile-lights', tab: '文字', label: '標題', canvas: 'tile-canvas', view: '題目' },
  { id: 'melody-puzzle', tab: '旋律', label: '標題', canvas: 'melody-canvas', view: '五線譜' },
  { id: 'board-game', tab: '樣子', label: '標題', canvas: 'board-canvas', view: '盤面' },
  { id: 'secret-letter', tab: '樣子', label: '標題', canvas: 'letter-canvas', view: '密碼表' },
  { id: 'balance-puzzle', tab: '題目', label: '標題', canvas: 'balance-canvas', view: '秤法' },
  { id: 'certificate', tab: '內容', label: '標題', canvas: 'certificate-canvas' },
  { id: 'medical-file', tab: '內容', label: '標題', canvas: 'medical-canvas' },
  { id: 'browser-page', tab: '瀏覽器', label: '網站名稱', canvas: 'page-canvas' },
  { id: 'notice-sign', tab: '內容', label: '大字', canvas: 'sign-canvas' },
  { id: 'calendar-prop', tab: '樣子', label: '最下面的字', canvas: 'calendar-canvas' },
  { id: 'book-cover', tab: '內容', label: '書名', canvas: 'book-canvas' },
  { id: 'sound-board', tab: '匯出', label: '名稱' },
  { id: 'npc-sketch', tab: '人物', label: '名字', canvas: 'npc-canvas' },
  { id: 'area-marker', tab: '範圍', label: '名稱', canvas: 'area-canvas' },
  /* 第十二～十四批（剪影背景沒有文字欄，在 batches-12-14.spec.ts） */
  { id: 'truth-puzzle', tab: '文字', label: '標題', canvas: 'truth-canvas', view: '題目' },
  { id: 'hole-letter', tab: '樣子', label: '標題', canvas: 'hole-canvas', view: '疊起來' },
  { id: 'potion-puzzle', tab: '文字', label: '標題', canvas: 'potion-canvas', view: '紀錄' },
  {
    id: 'elevator-panel',
    tab: '樣子',
    label: '電梯的牌子',
    canvas: 'elevator-canvas',
    view: '面板',
  },
  { id: 'maze-walk', tab: '文字', label: '標題', canvas: 'maze-canvas', view: '主持人的地圖' },
  { id: 'jug-puzzle', tab: '文字', label: '標題', canvas: 'jug-canvas', view: '題目' },
  { id: 'ledger-prop', label: '標題', canvas: 'ledger-canvas' },
  { id: 'rule-notice', label: '標題', canvas: 'notice-canvas' },
  { id: 'menu-prop', label: '店名', canvas: 'menu-canvas' },
  { id: 'mail-prop', label: '收件人', canvas: 'mail-canvas', view: '寫字的那面' },
  { id: 'name-card', label: '公司、組織', canvas: 'card-canvas' },
  { id: 'playing-cards', label: '名字', canvas: 'cards-canvas', view: '發牌' },
  { id: 'footprint-trail', canvas: 'trail-canvas' },
  { id: 'title-screen', label: '大字' },
  { id: 'item-card', label: '名字', canvas: 'item-canvas' },
  { id: 'divination', label: '問什麼', canvas: 'fate-canvas' },
  { id: 'time-poll', label: '標題', canvas: 'poll-canvas' },
  { id: 'flat-avatar', label: '名字', canvas: 'avatar-canvas' },
  /* 魔法少女題材（變身演出、魔女結界是動圖，在 magical-girl-tools.spec.ts） */
  { id: 'henshin', tab: '角色', label: '稱號' },
  { id: 'magic-gem', tab: '寶石', label: '名字', canvas: 'gem-canvas' },
  { id: 'magical-girl', tab: '這一位', label: '本名', canvas: 'girl-canvas' },
  { id: 'witch-barrier', tab: '細節', label: '魔女文字' },
  { id: 'witch-file', tab: '檔案', label: '稱號', canvas: 'witch-canvas' },
  /* 預設的風格附了後製，所以沒有 SVG（沒附的在 session-poster.spec.ts） */
  {
    id: 'session-poster',
    tab: '內容',
    label: '劇本名',
    canvas: 'poster-canvas',
    noSvg: true,
  },
  { id: 'x-banner', tab: '預覽', label: '名字' },
  { id: 'block-title', tab: '匯出', label: '檔名' },
  { id: 'slash-logo', label: '標題', canvas: 'slash-canvas' },
  { id: 'anime-title', tab: '文字', label: '作品名', canvas: 'anime-canvas' },
  { id: 'finisher', tab: '招式', label: '招式名' },
  { id: 'focus-zoom', tab: '文字', label: '要放的字' },
  { id: 'evidence-cards', label: '標題', canvas: 'evidence-canvas' },
  { id: 'holo-popup', tab: '內容', label: '標題' },
  { id: 'verdict-cutin', tab: '文字', label: '劇本名' },
  { id: 'mascot-maker', tab: '表情與台詞', label: '名字', canvas: 'mascot-canvas' },
  { id: 'magic-wand', tab: '設定卡', label: '道具的名字', canvas: 'wand-canvas' },
  { id: 'magic-outfit', tab: '說明', label: '稱號', canvas: 'outfit-canvas' },
  { id: 'loop-timeline', tab: '階段與樣子', label: '標題', canvas: 'loop-canvas' },
  { id: 'toy-box', tab: '文字', label: '品名', canvas: 'toy-canvas' },
  /* 《Limbus Company》相關（2026-12-23） */
  {
    id: 'prescript-pager',
    tab: '文字與聲音',
    label: '標題',
    canvas: 'pager-canvas',
    view: '這一則',
  },
  { id: 'coin-clash', tab: '動畫', label: '標題', canvas: 'clash-canvas', view: '勝率表' },
  { id: 'anomaly-file', label: '機構', canvas: 'file-canvas', view: '1 階' },
  { id: 'branch-map', label: '標題', canvas: 'branch-canvas', view: '主持人' },
  { id: 'limbus-sheet', label: '人格', canvas: 'sheet-canvas' },
  { id: 'chart-maker', tab: '資料', label: '標題', canvas: 'chart-canvas', view: '公開的' },
  /* 像素招式（動圖，匯出在 pixel-moves.spec.ts） */
  { id: 'pixel-moves', tab: '內容', label: '按鈕' },
  /* 拼貼場景組（匯出在 collage-set.spec.ts） */
  { id: 'collage-set', tab: '字與圖', label: '標題' },
  { id: 'gacha-pull', tab: '抽取', label: '標題', canvas: 'gacha-canvas', view: '結果' },
  { id: 'event-choice', tab: '場面', label: '場面的名稱', canvas: 'event-canvas' },
  { id: 'work-shift', tab: '對象', label: '編號', canvas: 'shift-canvas', view: '待命' },
  { id: 'combat-page', tab: '左邊', label: '書頁的名稱', canvas: 'page-canvas' },
  { id: 'status-stacks', tab: '樣子', label: '標題', canvas: 'stacks-canvas' },
  { id: 'skill-chain', tab: '屬性', label: '標題', canvas: 'chain-canvas' },
  { id: 'chibi-sticker', tab: '角色', label: '角色的名字', canvas: 'chibi-canvas' },
  { id: 'typing-pet', tab: '角色', label: '桌寵的名字', canvas: 'pet-canvas', view: '這一張' },
  /* 從 X 上找到的一批 */
  { id: 'quote-wall', tab: '句子', label: '標題', canvas: 'quote-canvas' },
  {
    id: 'panel-reveal',
    tab: '每一塊',
    label: '標題',
    canvas: 'panel-canvas',
    view: '主持人的對照',
  },
  { id: 'house-listing', tab: '內容', label: '名稱', canvas: 'house-canvas' },
  { id: 'number-crest', tab: '數字', label: '數字或名字', canvas: 'crest-canvas' },
  { id: 'sort-reveal', tab: '排序', label: '寫什麼', canvas: 'sort-canvas', view: '排到一半' },
  { id: 'pc-roster', tab: '比較', label: '標題', canvas: 'roster-canvas' },
  { id: 'magic-school', tab: '學校', label: '校名', canvas: 'school-canvas' },
  { id: 'holo-card', tab: '文字', label: '名字', canvas: 'holo-canvas', view: '不閃的正面' },
  { id: 'spell-book', tab: '咒文', label: '名稱', canvas: 'book-canvas', view: '攤平的兩頁' },
  { id: 'motion-layers', tab: '圖層', label: '寫什麼' },
  { id: 'image-motion', tab: '文字', label: '寫什麼' },
  { id: 'cinemagraph', tab: '會動的地方', label: '名字' },
  { id: 'video-check', tab: '匯出', label: '作品名稱' },
  { id: 'cursor-maker', tab: '展示圖', label: '標題' },
  { id: 'cute-frame', tab: '照片與文字', label: '檔名', canvas: 'frame-canvas' },
  { id: 'spot-color', tab: '範本', label: '檔名', canvas: 'spot-canvas', noSvg: true },
  { id: 'letter-desk', tab: '信封', label: '收信人', canvas: 'letter-canvas', view: '信封' },
  { id: 'hand-drawn', tab: '筆觸與顏色', label: '檔名', canvas: 'drawn-canvas', noSvg: true },
  { id: 'y2k-kit', tab: '質感與顏色', label: '檔名', canvas: 'y2k-canvas', noSvg: true },
  { id: 'chara-totem', tab: '開始', label: '名字', canvas: 'totem-canvas' },
  { id: 'crayon-art', tab: '背景', label: '檔名', canvas: 'crayon-canvas', noSvg: true },
  { id: 'mineral-garden', tab: '說明', label: '名字' },
  { id: 'parfait-maker', tab: '圖卡', label: '名字' },
  { id: 'rulebook-page', tab: '紙張', label: '書名', canvas: 'rule-canvas' },
  /* 立體人偶（圖片匯出在 pose-doll.spec.ts） */
  { id: 'pose-doll', tab: '匯出', label: '檔名' },
  { id: 'chara-prompt', tab: '現成', label: '名字', canvas: 'chara-canvas' },
  { id: 'toile-maker', tab: '星星與文字', label: '寫什麼', canvas: 'toile-canvas', noSvg: true },
  /* 第二次搜尋找到的一批 */
  { id: 'bgm-maker', tab: '匯出', label: '檔名' },
  { id: 'music-box', tab: '曲子', label: '曲名' },
  { id: 'hand-writing', tab: '寫字', label: '要寫的字' },
  {
    id: 'stained-glass',
    tab: '圖案與光',
    label: '題字',
    canvas: 'stained-glass-canvas',
    view: '只有窗戶',
  },
  { id: 'graffiti-wall', tab: '暗號', label: '檔名用的標題', canvas: 'graffiti-wall-canvas' },
  { id: 'glyph-anime', tab: '匯出', label: '檔名用的標題' },
  { id: 'chara-theater', tab: '角色', label: '名字', canvas: 'theater-canvas', view: '緋村 茜' },
  { id: 'hand-prop', canvas: 'hand-prop-canvas' },
  { id: 'log-theater', tab: '畫面', label: '標題', canvas: 'log-theater-canvas', view: '封面圖' },
  { id: 'voxel-walker', tab: '角色', label: '名字' },
  { id: 'planet-system', label: '名稱' },
  { id: 'slime-squish', label: '名字' },
  { id: 'stream-goods', label: '頻道的名字', canvas: 'goods-canvas', view: '時間表' },
  { id: 'full-figure', label: '名字', canvas: 'figure-canvas' },
  { id: 'hero-mini', label: '名字' },
  { id: 'hand-motion', tab: '匯出', label: '檔名' },
  { id: 'gym-motion', tab: '匯出', label: '檔名' },
  { id: 'gym-plan', tab: '匯出', label: '標題', canvas: 'plan-canvas' },
  { id: 'hair-strands', tab: '匯出', label: '檔名' },
  { id: 'cloth-folds', tab: '匯出', label: '檔名' },
  { id: 'sewing-pattern', label: '名字' },
  { id: 'modeling-terms', tab: '步驟', label: '要做什麼' },
  { id: 'skill-fx', tab: '匯出', label: '檔名用的標題' },
  { id: 'game-vfx', tab: '匯出', label: '檔名用的標題' },
  /* 影片動作捕捉（抓動作、匯出在 motion-capture.spec.ts） */
  { id: 'motion-capture', tab: '匯出', label: '檔名' },
  { id: 'avatar-studio', label: '名字' },
  /* 圖片匯出在 sheet-model.spec.ts */
  { id: 'sheet-model', tab: '動畫', label: '角色的名字' },
  { id: 'animal-booth', label: '名字' },
  { id: 'glass-light', tab: '匯出', label: '檔名' },
  { id: 'birthstone-roll', tab: '匯出', label: '檔名' },
  {
    id: 'talk-sprite',
    tab: '畫面',
    label: '角色的名字',
    canvas: 'talk-canvas',
    view: '圖',
  },
  {
    id: 'picker-maker',
    tab: '網頁',
    label: '標題',
    canvas: 'picker-maker-canvas',
    view: '一開始的樣子',
  },
  /* 2026-12-24「再找一批」 */
  { id: 'gamebook', label: '書名', canvas: 'gamebook-canvas', view: '地圖' },
  { id: 'pixel-icon', tab: '排成一張', label: '標題', canvas: 'icon-canvas', view: '排成一張' },
  { id: 'pixel-planet', tab: '資料卡', label: '名字', canvas: 'planet-canvas', view: '資料卡' },
  { id: 'pixel-walk', label: '名字' },
  { id: 'memory-reel', tab: '文字', label: '存檔用的名字' },
  { id: 'vocal-harmony', tab: '畫面', label: '歌名' },
  { id: 'chara-qa', label: '標題', canvas: 'qa-canvas' },
  { id: 'photofit', tab: '畫像單', label: '對象', canvas: 'fit-canvas', view: '畫像單' },
  /* 每個角度做好之前圖會一直換，圖片匯出在 spin-viewer.spec.ts */
  { id: 'spin-viewer', tab: '畫面', label: '角色的名字' },
  /* 「遊戲開發第二彈」 */
  { id: 'map-grow', tab: '樣子', label: '圖的名字', canvas: 'grow-canvas', ready: '格，存成' },
  {
    id: 'texture-maker',
    tab: '匯出',
    label: '名字',
    canvas: 'texture-canvas',
    ready: '四邊接得起來',
  },
  { id: 'ink-story', tab: '樣子', label: '標題', canvas: 'ink-canvas', view: '每一節的地圖' },
  { id: 'iso-pixel', label: '場景的名字', canvas: 'iso-canvas', ready: '樣東西；存成' },
  { id: 'icon-ring', tab: '匯出', label: '檔名', canvas: 'ring-canvas' },
];

/** 存成專案檔 → 重設（reset 檢查真的重設了）→ 開回來；回傳檔名 */
async function roundTrip(page: Page, reset: () => Promise<void>): Promise<string> {
  const menu = page.getByRole('button', { name: '專案', exact: true });
  await menu.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const buffer = await readFile(await file.path());
  await menu.click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await reset();
  await menu.click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  const name = file.suggestedFilename();
  await chooser.setFiles({ name, mimeType: 'application/octet-stream', buffer });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  return name;
}

for (const c of CASES.filter((v) => v.label))
  test(`${c.id}：復原、重做、專案檔存了再開`, async ({ page }) => {
    const errors = await openTool(page, c.id);
    if (c.tab) await tab(page, c.tab);
    const field = page.getByRole('textbox', { name: c.label, exact: true });
    const before = await field.inputValue();
    await field.fill('存檔測試');
    await field.blur();
    await page.getByRole('button', { name: '復原' }).click();
    await expect(field).toHaveValue(before);
    await page.getByRole('button', { name: '重做' }).click();
    await expect(field).toHaveValue('存檔測試');

    await roundTrip(page, () => expect(field).toHaveValue(before));
    await expect(field).toHaveValue('存檔測試');
    expect(errors).toEqual([]);
  });

test('voice-fx：專案檔含錄音，存了再開', async ({ page }) => {
  const errors = await openTool(page, 'voice-fx');
  const pcm = Float32Array.from({ length: 44100 }, (_, i) => Math.sin(i * 0.06) * 0.5);
  const region = page.getByRole('region', { name: '原本的聲音' });
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '留言.wav',
      mimeType: 'audio/wav',
      buffer: Buffer.from(encodeWav({ sampleRate: 44100, channels: [pcm] })),
    });
  await expect(region).toContainText('留言.wav');
  await tab(page, '效果');
  await page.getByRole('button', { name: '怪物' }).click();
  const file = await roundTrip(page, () => expect(region).not.toContainText('留言.wav'));
  expect(file).toMatch(/\.zip$/);
  await expect(region).toContainText('留言.wav，0:01');
  await tab(page, '匯出');
  await expect(page.getByTestId('voice-download')).toBeEnabled({ timeout: 20_000 });
  const mp3 = await download(page, () => page.getByTestId('voice-download').click());
  expect(mp3.suggestedFilename()).toBe('留言-怪物.mp3');
  expect(errors).toEqual([]);
});

for (const c of CASES)
  if (c.canvas)
    test(`${c.id}：PNG、JPEG、WebP、SVG 與 2 倍`, async ({ page }) => {
      const errors = await openTool(page, c.id);
      if (c.view) await page.getByRole('radio', { name: c.view, exact: true }).click();
      if (c.ready) await expect(page.getByText(c.ready).first()).toBeVisible({ timeout: 20_000 });
      await tab(page, '匯出');
      const size = await page.getByTestId(c.canvas as string).evaluate((e) => {
        const r = e as HTMLCanvasElement;
        return { ratio: r.width / r.height };
      });
      for (const [format, head] of [
        ['PNG', '89504e47'],
        ['JPEG', 'ffd8ff'],
        ['WebP', '52494646'],
        ['SVG', '3c'],
      ] as const) {
        const option = page.getByRole('radio', { name: format, exact: true });
        if (format === 'SVG' && c.noSvg) {
          await expect(option).toHaveCount(0);
          continue;
        }
        await option.click();
        await page.getByRole('button', { name: `匯出 ${format}`, exact: true }).click();
        const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
        /* 畫面閒著時 Chromium 會把 PNG 的編碼排到空檔做，偶爾要等幾秒 */
        await expect(link).toHaveAttribute('download', new RegExp(`\\.${ext(format)}$`), {
          timeout: 20_000,
        });
        const bytes = await bytesOf(await download(page, () => link.click()));
        expect(bytes.subarray(0, 4).toString('hex').startsWith(head), format).toBe(true);
        if (format === 'PNG')
          expect(bytes.readUInt32BE(16) / bytes.readUInt32BE(20)).toBeCloseTo(size.ratio, 1);
        if (format === 'SVG') {
          const ok = await page.evaluate(
            (t) =>
              !new DOMParser().parseFromString(t, 'image/svg+xml').querySelector('parsererror'),
            bytes.toString('utf8'),
          );
          expect(ok).toBe(true);
        }
      }
      expect(errors).toEqual([]);
    });
const ext = (f: string) => (f === 'JPEG' ? 'jpg' : f.toLowerCase());

test('複製圖片：剪貼簿裡是 PNG', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openTool(page, 'star-map');
  await tab(page, '匯出');
  await page.getByRole('button', { name: '複製圖片' }).click();
  await expect(page.getByText('已複製圖片').first()).toBeVisible();
  const types = await page.evaluate(async () =>
    (await navigator.clipboard.read()).flatMap((i) => [...i.types]),
  );
  expect(types).toContain('image/png');
});

/** 整組打包：[工具, 裡面至少幾個檔, 匯出前要先做的事] */
const BUNDLES: [string, number, ((page: Page) => Promise<unknown>)?][] = [
  ['witch-barrier', 2],
  ['logic-grid', 2],
  ['clue-board', 2],
  ['evidence-cards', 12],
  ['bomb-puzzle', 5],
  ['forensic-match', 2],
  ['coin-maker', 6],
  ['coin-maker', 2, (page) => page.getByRole('radio', { name: '鈔票', exact: true }).click()],
  [
    'flag-maker',
    12,
    (page) => page.getByRole('radio', { name: '一次 12 面', exact: true }).click(),
  ],
  ['glyph-maker', 3],
  ['fortune-slip', 20],
  ['fortune-slip', 6, (page) => page.getByRole('radio', { name: '符咒', exact: true }).click()],
  ['constellation', 2],
  ['progress-clock', 9],
  ['recruit-post', 3],
  ['bingo-card', 6],
  /* 內建的七個排得進一頁，多印幾份才有第二頁 */
  [
    'paper-mini',
    2,
    async (page) => {
      const copies = page.getByRole('spinbutton', { name: '幾份' });
      await copies.fill('30');
      await copies.press('Enter');
    },
  ],
  ['stereogram', 2],
  ['overlay-cipher', 2],
  ['light-reveal', 2],
  ['phone-puzzle', 2],
  ['pipe-puzzle', 2],
  ['tarot-deck', 23],
  ['forum-thread', 6],
  [
    'treasure-map',
    4,
    async (page) => {
      await tab(page, '島與紙');
      await page.getByRole('radio', { name: '4', exact: true }).click();
    },
  ],
  ['bottle-label', 2],
  ['train-timetable', 4],
  ['hex-flower', 2],
  ['slide-puzzle', 2],
  ['tile-lights', 2],
  ['melody-puzzle', 4],
  ['board-game', 2],
  ['secret-letter', 4],
  ['balance-puzzle', 2],
  ['book-cover', 4],
  ['sound-board', 20],
  ['stain-maker', 6],
  ['sky-almanac', 2],
  ['area-marker', 8],
  ['truth-puzzle', 2],
  ['hole-letter', 3],
  ['potion-puzzle', 2],
  ['elevator-panel', 2],
  ['maze-walk', 2],
  ['jug-puzzle', 2],
  ['mail-prop', 2],
  ['name-card', 3],
  ['playing-cards', 53],
  ['scene-backdrop', 6],
  ['item-card', 6],
  ['magic-gem', 5],
  ['magical-girl', 6],
  ['witch-file', 3],
  ['anime-title', 5],
  ['mascot-maker', 10],
  ['magic-wand', 11],
  ['magic-outfit', 4],
  ['loop-timeline', 4],
  ['toy-box', 3],
  [
    'prescript-pager',
    4,
    (page) => page.getByRole('radio', { name: '這一則', exact: true }).click(),
  ],
  ['coin-clash', 2, (page) => page.getByRole('radio', { name: '勝率表', exact: true }).click()],
  ['anomaly-file', 5, (page) => page.getByRole('radio', { name: '1 階', exact: true }).click()],
  ['branch-map', 2, (page) => page.getByRole('radio', { name: '主持人', exact: true }).click()],
  ['limbus-sheet', 2],
  ['gacha-pull', 2, (page) => page.getByRole('radio', { name: '結果', exact: true }).click()],
  ['event-choice', 3],
  ['work-shift', 3, (page) => page.getByRole('radio', { name: '待命', exact: true }).click()],
  ['combat-page', 3],
  ['status-stacks', 10],
  ['skill-chain', 2],
  ['session-poster', 3],
  ['magic-school', 7],
  ['cute-frame', 6],
  ['letter-desk', 2, (page) => page.getByRole('radio', { name: '信封', exact: true }).click()],
  ['hand-drawn', 20],
  ['y2k-kit', 18],
  [
    'chara-totem',
    2,
    async (page) => {
      await page.getByTestId('totem-keep').click();
      await page.getByTestId('totem-roll').click();
      await page.getByTestId('totem-keep').click();
    },
  ],
  ['crayon-art', 1],
  ['rulebook-page', 4],
  ['toile-maker', 5],
];
for (const [i, [id, least, before]] of BUNDLES.entries())
  test(`${id}：整組打包成 ZIP（${i + 1}）`, async ({ page }) => {
    const errors = await openTool(page, id);
    await before?.(page);
    await tab(page, '匯出');
    const zip = await download(page, () => page.getByRole('button', { name: /ZIP/ }).click());
    const files = Object.entries(unzipSync(new Uint8Array(await bytesOf(zip)))).map(
      ([name, data]) => ({ name, data }),
    );
    expect(files.length).toBeGreaterThanOrEqual(least);
    expect(new Set(files.map((f) => f.name)).size).toBe(files.length);
    /* 每一張都不一樣，也都不是空的 */
    expect(new Set(files.map((f) => Buffer.from(f.data).toString('base64'))).size).toBe(
      files.length,
    );
    for (const f of files) expect(f.data.length, f.name).toBeGreaterThan(200);
    expect(errors).toEqual([]);
  });

test('log-stats：戰績圖與分布圖的四種格式', async ({ page }) => {
  const errors = await openTool(page, 'log-stats');
  await page.getByTestId('log-sample').click();
  await tab(page, '匯出');
  for (const format of ['PNG', 'JPEG', 'WebP', 'SVG']) {
    await page.getByRole('radio', { name: format, exact: true }).click();
    await page.getByRole('button', { name: `匯出 ${format}`, exact: true }).click();
    await expect(
      page.getByTestId('export-result').getByRole('link', { name: '下載' }),
    ).toHaveAttribute('download', new RegExp(`\\.${ext(format)}$`), { timeout: 20_000 });
  }
  expect(errors).toEqual([]);
});
