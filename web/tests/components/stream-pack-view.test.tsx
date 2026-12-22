// @vitest-environment jsdom
/**
 * 直播畫面包：畫面的 DOM（使用者的字不會變成 HTML、只換有變的層）、倒數與時鐘、單檔 HTML、預覽的 Shadow DOM。
 */
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { offlineHtml } from '@/tools/stream-pack/exporting';
import { specOf } from '@/tools/stream-pack/model';
import { SceneView } from '@/tools/stream-pack/SceneView';
import { firstPack, SAMPLES } from '@/tools/stream-pack/samples';
import { fitStage } from '@/tools/stream-pack/scene/fit';
import { buildStage, updateStage } from '@/tools/stream-pack/scene/markup';
import { runStage } from '@/tools/stream-pack/scene/run';
import { cleanSpec, LOOK_IDS, SCENE_IDS, type SceneSpec } from '@/tools/stream-pack/scene/spec';

const spec = (scene: SceneSpec['scene'], change: Partial<SceneSpec> = {}): SceneSpec =>
  cleanSpec({ ...specOf(firstPack(), scene), ...change });
const layer = (stage: Element, key: string) => stage.querySelector(`[data-layer="${key}"]`);
const EVIL = '<img src=x onerror=alert(1)>';

describe('畫面的 DOM', () => {
  it('使用者的字只當文字', () => {
    const both = [
      ...SCENE_IDS.map((scene) => [scene, 'tome'] as const),
      ...LOOK_IDS.map((look) => ['opening', look] as const),
    ];
    for (const [scene, look] of both) {
      const stage = buildStage(
        spec(scene, {
          look,
          name: EVIL,
          scenario: EVIL,
          title: EVIL.slice(0, 20),
          line: EVIL,
          cast: [{ role: 'GM', name: '<b>x</b>', pc: '"><i>' }],
          links: [{ kind: 'web', text: EVIL }],
          topics: [{ label: '<b>', text: EVIL }],
          count: { mode: 'minutes', minutes: 1, at: '20:00', done: '<s>完</s>' },
        }),
      );
      expect(stage.querySelectorAll('img,script,s,i i,[onerror]').length, `${scene} ${look}`).toBe(
        0,
      );
      expect(stage.textContent).toContain('<');
    }
  });

  it('只換有變的層；沒有的層拿掉、順序照新的', () => {
    const stage = buildStage(spec('play'));
    const cams = layer(stage, 'cams');
    const chat = layer(stage, 'chat');
    expect(updateStage(stage, spec('play'))).toBe(0);
    expect(updateStage(stage, spec('play', { scenario: '換一個' }))).toBe(1);
    expect(layer(stage, 'cams')).toBe(cams);
    expect(layer(stage, 'chat')).toBe(chat);
    const off = spec('play');
    updateStage(stage, { ...off, live: { ...off.live, chat: false, cover: true } });
    expect(layer(stage, 'chat')).toBeNull();
    expect([...stage.children].map((c) => (c as HTMLElement).dataset.layer)).toEqual([
      'cover',
      'cams',
      'head',
      'topics',
    ]);
  });

  it('執行中的字（時鐘、倒數）變了，不算那一層變了', () => {
    const stage = buildStage(spec('opening'));
    const mid = layer(stage, 'mid');
    runStage(stage, false, fitStage).stop();
    const count = stage.querySelector('[data-count]');
    if (count) count.textContent = '03:21';
    expect(updateStage(stage, spec('opening'))).toBe(0);
    expect(layer(stage, 'mid')).toBe(mid);
  });

  it('名單：開場全部、鏡頭框照順序；頭像放在名單與框裡', () => {
    const open = buildStage(spec('opening'), { faces: ['blob:a'] });
    expect([...open.querySelectorAll('.who b')].map((b) => b.textContent)).toEqual([
      '阿燈',
      '栗子',
      '小滿',
      '貓草',
      '十三',
    ]);
    expect(open.querySelectorAll('img.face')).toHaveLength(1);
    const play = buildStage(spec('play'), {
      faces: ['blob:a', undefined, 'blob:c'],
      facesInFrames: true,
    });
    expect(play.querySelectorAll('.cam')).toHaveLength(5);
    expect(play.querySelectorAll('.plate')).toHaveLength(5);
    expect(play.querySelectorAll('.cam img.shot')).toHaveLength(2);
    expect(buildStage(spec('play'), { faces: ['blob:a'] }).querySelector('img')).toBeNull();
  });

  it('量寬度：放得下用原本的字級，放不下縮小，縮到下限才截斷；看不到的時候不動', () => {
    const size = (chars: number) => {
      const stage = document.createElement('div');
      const line = document.createElement('div');
      line.dataset.fit = '60 20';
      stage.append(line);
      /* 一個字的寬度等於字級，最寬 400 */
      const wide = () => chars * Number.parseFloat(line.style.fontSize);
      Object.defineProperty(stage, 'offsetWidth', { value: 1920 });
      Object.defineProperty(line, 'scrollWidth', { get: wide });
      Object.defineProperty(line, 'clientWidth', { get: () => Math.min(400, wide()) });
      fitStage(stage);
      return [line.style.fontSize, line.classList.contains('cut')];
    };
    expect(size(4)).toEqual(['60px', false]);
    expect(size(9)).toEqual(['44px', false]);
    expect(size(20)).toEqual(['20px', false]);
    expect(size(50)).toEqual(['20px', true]);
    /* jsdom 沒有排版（offsetWidth 是 0），和藏起來的時候一樣 */
    const stage = buildStage(spec('opening'));
    const before = stage.outerHTML;
    fitStage(stage);
    expect(stage.outerHTML).toBe(before);
  });
});

describe('倒數、時鐘、輪播', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 22, 19, 58, 30));
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const countOf = (stage: Element) => stage.querySelector('[data-count]')?.textContent;
  const start = (count: Partial<SceneSpec['count']>) => {
    const stage = buildStage(
      spec('opening', {
        count: { mode: 'minutes', minutes: 1, at: '20:00', done: '開始了', ...count },
      }),
    );
    return { stage, run: runStage(stage, false, fitStage) };
  };

  it('幾分鐘：從載入的當下開始，到 0 顯示時間到的字', () => {
    const { stage, run } = start({});
    expect(countOf(stage)).toBe('01:00');
    vi.advanceTimersByTime(1000);
    expect(countOf(stage)).toBe('00:59');
    vi.advanceTimersByTime(58_000);
    expect(countOf(stage)).toBe('00:01');
    vi.advanceTimersByTime(1000);
    expect(countOf(stage)).toBe('開始了');
    expect(stage.querySelector('.count.done')).not.toBeNull();
    run.stop();
    const long = start({ minutes: 90, done: '' });
    expect(countOf(long.stage)).toBe('1:30:00');
    vi.advanceTimersByTime(90 * 60_000);
    expect(countOf(long.stage)).toBe('00:00');
    long.run.stop();
  });

  it('到幾點：當地時間；剛過的算過了，隔天的算明天', () => {
    const at = (time: string) => {
      const { stage, run } = start({ mode: 'clock', at: time });
      run.stop();
      return countOf(stage);
    };
    expect(at('20:00')).toBe('01:30');
    expect(at('19:58')).toBe('開始了');
    expect(at('14:30')).toBe('開始了');
    expect(at('00:10')).toBe('4:11:30');
    vi.setSystemTime(new Date(2026, 11, 23, 0, 5, 0));
    expect(at('23:50')).toBe('開始了');
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0, 0));
    expect(at('20:00')).toBe('11:00:00');
  });

  it('預覽停在開始、一半、結束', () => {
    const { stage, run } = start({ minutes: 10 });
    const hold = (v: string) => {
      stage.dataset.hold = v;
      run.redraw();
      return countOf(stage);
    };
    expect(hold('mid')).toBe('05:00');
    expect(hold('end')).toBe('開始了');
    expect(hold('start')).toBe('10:00');
    expect(stage.querySelector('.count.done')).toBeNull();
    run.stop();
  });

  it('時鐘的寫法；社群每 7 秒換一個', () => {
    const play = spec('play');
    const clockOf = (clock: Partial<SceneSpec['clock']>) => {
      const stage = buildStage({ ...play, clock: { ...play.clock, ...clock } });
      runStage(stage, false, fitStage).stop();
      return stage.querySelector('.clock')?.textContent;
    };
    expect(clockOf({})).toBe('19:58');
    expect(clockOf({ h12: true, seconds: true, date: true })).toBe('12/22（二） 下午7:58:30');
    const stage = buildStage(play);
    const run = runStage(stage, false, fitStage);
    const now = () => stage.querySelector('.turns .on span:last-child')?.textContent;
    expect(now()).toBe('saltfog_inn');
    vi.advanceTimersByTime(7000);
    expect(now()).toBe('@saltfog-inn');
    vi.advanceTimersByTime(14_000);
    expect(now()).toBe('saltfog_inn');
    expect(stage.querySelectorAll('.turns .on')).toHaveLength(1);
    run.stop();
  });
});

describe('單檔 HTML', () => {
  it('runStage、fitStage 自給自足：只靠函式的原始碼就能跑（離線包把它們放進 <script>）', () => {
    const alone = new Function(`return (${runStage.toString()})`)() as typeof runStage;
    const measure = new Function(`return (${fitStage.toString()})`)() as typeof fitStage;
    const opening = buildStage(spec('opening'));
    Object.defineProperty(opening, 'offsetWidth', { value: 1920 });
    expect(() => measure(opening)).not.toThrow();
    const stage = buildStage(spec('play'));
    const run = alone(stage, true, measure);
    expect(stage.querySelector('.clock b')?.textContent).toMatch(/^\d\d:\d\d$/);
    run.stop();
  });

  it('整頁都在一個檔：沒有外部的檔案，字照樣跳脫', () => {
    for (const s of SAMPLES)
      for (const scene of SCENE_IDS) {
        const html = offlineHtml(specOf(s.pack, scene), {}, { css: '', missing: false });
        expect(html).toMatch(/^<!doctype html>/);
        expect(html).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
        expect(html.match(/<script>/g)).toHaveLength(1);
      }
    const html = offlineHtml(
      spec('opening', { name: '</style><script>x' }),
      {},
      { css: '', missing: false },
    );
    expect(html).toContain('&lt;/style&gt;&lt;script&gt;x');
    expect(html).toContain('<title>開場｜&lt;/style&gt;&lt;script&gt;x</title>');
    const linked = offlineHtml(spec('opening'), {}, { css: '', missing: true });
    expect(linked).toContain(
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=',
    );
  });
});

describe('SceneView：預覽', () => {
  const root = (c: HTMLElement) =>
    c.querySelector<HTMLElement>('[data-scene-view]')?.shadowRoot as ShadowRoot;

  it('放在 Shadow DOM；改字不重建舞台，換場景、重新播放才重建', () => {
    const props = { images: {}, hold: 'start' as const, label: '開場的畫面' };
    const { container, rerender, unmount } = render(
      <SceneView {...props} spec={spec('opening')} replayKey={0} />,
    );
    const stage = root(container).querySelector('.tks') as HTMLElement;
    expect(stage.dataset).toMatchObject({ look: 'abyss', hold: 'start' });
    expect(stage.dataset.settled).toBeUndefined();
    act(() =>
      rerender(<SceneView {...props} spec={spec('opening', { name: '新的團名' })} replayKey={0} />),
    );
    expect(root(container).querySelector('.tks')).toBe(stage);
    expect(stage.dataset.settled).toBe('');
    expect(root(container).querySelector('.kick')?.textContent).toBe('新的團名');
    act(() => rerender(<SceneView {...props} spec={spec('opening')} replayKey={1} />));
    expect(root(container).querySelector('.tks')).not.toBe(stage);
    act(() => rerender(<SceneView {...props} hold="run" spec={spec('play')} replayKey={1} />));
    expect((root(container).querySelector('.tks') as HTMLElement).dataset.scene).toBe('play');
    unmount();
  });
});
