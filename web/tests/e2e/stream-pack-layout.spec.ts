/**
 * 直播畫面包：排版掃描。九種樣子 × 幾組極端的文字 × 四個畫面，量每一塊的位置：
 * 不超出畫面、互不重疊、字不超出自己的那一塊、每段字至少看得到開頭；標題先縮小、縮到下限才截斷。
 * 改了樣式、字級或版面之後跑這一支。字型擋掉（用電腦上的備用字型）：版面是量出來的，不靠某一套字型的寬度。
 */
import { expect, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';
import { addressHash } from '../../src/tools/stream-pack/scene/address';
import {
  cleanSpec,
  LIVE_DEFAULT,
  LOOK_IDS,
  type LookId,
  MAX,
  type SceneSpec,
} from '../../src/tools/stream-pack/scene/spec';

const PAGE_URL = `/${outputDir(getTool('stream-pack') ?? { id: 'stream-pack', status: 'next' })}/scene.html`;
/* 21:05：倒數到 21:00 的場景已經是「時間到」 */
const NOW = new Date('2026-12-22T21:05:00+08:00');

/** 每一欄都用 write(字數上限) 填滿 */
const filled = (write: (n: number) => string): Partial<SceneSpec> => ({
  name: write(MAX.name),
  scenario: write(MAX.scenario),
  system: write(MAX.system),
  title: write(MAX.title),
  line: write(MAX.line),
  count: { mode: 'clock', minutes: MAX.minutes, at: '21:00', done: write(MAX.done) },
  cast: Array.from({ length: MAX.cast }, (_, i) => ({
    role: i ? '來賓' : 'GM',
    name: write(MAX.person),
    pc: write(MAX.person),
  })),
  links: Array.from({ length: MAX.links }, () => ({ kind: 'instagram', text: write(MAX.link) })),
  topics: Array.from({ length: MAX.topics }, () => ({
    label: write(MAX.topicLabel),
    text: write(MAX.topicText),
  })),
});
const cycle = (from: string) => (n: number) => {
  const chars = Array.from(from);
  return Array.from({ length: n }, (_, i) => chars[i % chars.length]).join('');
};

const TEXTS: Record<string, Partial<SceneSpec>> = {
  最寬的拉丁字: filled(cycle('W')),
  全形字: filled(cycle('驚濤駭浪的守燈人')),
  表情符號: filled(cycle('🎲')),
  網址樣的小寫: filled(cycle('https://example.com/the-lighthouse-keeper_')),
  /* 驗證時會疊在一起的長度：長的團名與劇本名、社群、最長的時鐘 */
  長團名與劇本名: {
    name: '星期三晚上七點半在海邊旅社地下室集合的調查員同好會',
    scenario: '第七夜的守燈人與沒有回來的最後一班渡輪的乘客名冊',
    system: 'CoC 7 版',
    title: '即將開始',
    line: '泡杯熱茶，檢查一下 SAN 值，我們馬上開始',
    count: { mode: 'clock', minutes: 10, at: '21:00', done: '馬上開始' },
    cast: ['阿燈', '栗子', '小滿', '貓草', '十三'].map((name, i) => ({
      role: i ? 'PL' : 'KP',
      name,
      pc: i ? '沈月琴' : '',
    })),
    links: [
      { kind: 'twitch', text: 'saltfog_inn' },
      { kind: 'youtube', text: '@saltfog-inn-channel' },
    ],
    topics: [{ label: '現在', text: '第二幕・退潮之後的石階' }],
  },
};

const SCENES: Record<string, Partial<SceneSpec>> = {
  '開場（時間到）': { scene: 'opening' },
  '休息（倒數中）': { scene: 'break' },
  '跑團中（下排六格）': {
    scene: 'play',
    live: { ...LIVE_DEFAULT, cams: 6, plan: 'bottom', board: true },
  },
  '雜談（側欄六格、聊天區在左邊）': {
    scene: 'talk',
    live: { ...LIVE_DEFAULT, cams: 6, plan: 'side', left: true, topics: true },
  },
};

function specFor(look: LookId, text: string, scene: string): SceneSpec {
  const words = TEXTS[text];
  const spec = { ...words, ...SCENES[scene], look, showCast: true };
  if (spec.scene === 'break' && spec.count)
    spec.count = { ...spec.count, mode: 'minutes', minutes: MAX.minutes };
  return cleanSpec({ ...spec, clock: { h12: true, seconds: true, date: true } });
}

/** 換成這個設定（「#」後面），量完回傳找到的問題 */
function scan(page: Page, hash: string): Promise<string[]> {
  return page.evaluate(async (h) => {
    if (location.hash !== h)
      await new Promise<void>((done) => {
        addEventListener('hashchange', () => done(), { once: true });
        location.hash = h;
      });
    const stage = document.querySelector<HTMLElement>('.tks');
    if (!stage) return ['沒有畫面'];
    stage.dataset.settled = '';
    stage.dataset.motion = 'off';
    const found: string[] = [];
    interface Rect {
      l: number;
      t: number;
      r: number;
      b: number;
    }
    const box = (e: Element): Rect => {
      const { left, top, right, bottom } = e.getBoundingClientRect();
      return { l: left, t: top, r: right, b: bottom };
    };
    const meet = (a: Rect, b: Rect): Rect => ({
      l: Math.max(a.l, b.l),
      t: Math.max(a.t, b.t),
      r: Math.min(a.r, b.r),
      b: Math.min(a.b, b.b),
    });
    const show = (r: Rect) => [r.l, r.t, r.r, r.b].map(Math.round).join(',');
    const nameOf = (e: Element) => `.${e.className.toString().replace(/\s+/g, '.')}`;

    /* 一塊一塊：在畫面裡、互不重疊 */
    const blocks = [
      ...stage.querySelectorAll(
        '.kick,.title,.rule,.meter,.about,.line,.count,.who,.stamp,.foot .link,.tag,.clock,.turns .link.on,.topic,.cam,.plate,.chat,.board',
      ),
    ].map((e) => ({ e, r: box(e) }));
    for (const { e, r } of blocks)
      if (r.l < 8 || r.t < 8 || r.r > 1912 || r.b > 1072)
        found.push(`${nameOf(e)} 超出畫面 ${show(r)}`);
    blocks.forEach((a, i) => {
      for (const b of blocks.slice(i + 1)) {
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
        const m = meet(a.r, b.r);
        if (m.r - m.l > 1 && m.b - m.t > 1)
          found.push(`${nameOf(a.e)} 和 ${nameOf(b.e)} 重疊 ${show(m)}`);
      }
    });

    /* 一段一段的字：不超出自己的那一塊，至少看得到開頭的一個字 */
    const walk = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const from = n.parentElement as HTMLElement;
      if (!n.textContent?.trim() || from.closest('.tape,.turns .link:not(.on),[hidden]')) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      let r = box(range as unknown as Element);
      for (let up: HTMLElement | null = from; up && up !== stage; up = up.parentElement)
        if (getComputedStyle(up).overflowX !== 'visible') r = meet(r, box(up));
      const label = `${nameOf(from)}「${Array.from(n.textContent).slice(0, 5).join('')}」`;
      if (r.r - r.l < 12) found.push(`${label} 看不到 ${show(r)}`);
      const own = blocks.find((x) => x.e.contains(from));
      if (own && (r.l < own.r.l - 2 || r.r > own.r.r + 2))
        found.push(`${label} 超出 ${nameOf(own.e)} ${show(r)}／${show(own.r)}`);
      if (r.l < 0 || r.r > 1920 || r.t < 0 || r.b > 1080) found.push(`${label} 出界 ${show(r)}`);
    }

    /* 標題縮到下限（48 px）才可以截斷 */
    const title = stage.querySelector<HTMLElement>('.title');
    if (title?.classList.contains('cut') && getComputedStyle(title).fontSize !== '48px')
      found.push(`標題還沒縮到下限就截斷 ${getComputedStyle(title).fontSize}`);
    return found;
  }, hash);
}

test('排版掃描：九種樣子 × 極端的文字，不出界、不重疊', async ({ browser }) => {
  test.setTimeout(120_000);
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    timezoneId: 'Asia/Taipei',
  });
  const page = await ctx.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.clock.install({ time: NOW });
  const problems: string[] = [];
  let count = 0;
  await page.goto(PAGE_URL + addressHash(cleanSpec({})));
  for (const look of LOOK_IDS)
    for (const text of Object.keys(TEXTS))
      for (const scene of Object.keys(SCENES)) {
        const found = await scan(page, addressHash(specFor(look, text, scene)));
        if (found.length) problems.push(`${look}｜${text}｜${scene}：${found.join('；')}`);
        count++;
      }
  expect(count).toBe(LOOK_IDS.length * Object.keys(TEXTS).length * Object.keys(SCENES).length);
  expect(problems).toEqual([]);
  await ctx.close();
});
