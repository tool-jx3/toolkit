/** 給 OBS 開的頁面（clock.html）：讀網址「#」後面的設定，跑時鐘；`#panel` 是控制面板 */
import { PANEL_HASH, readAddress } from './address';
import { drawClock } from './draw';
import { makeKit } from './kit';
import { showPanel } from './panel';
import { goalOf, runClock } from './run';
import { PAINTERS } from './scenes';
import { fontSheetUrl, lookOf, SHAPES } from './spec';
import { ADDRESS_WORDS, CHANNEL } from './words';

const CSS =
  'html,body{margin:0;overflow:hidden;background:transparent}canvas{display:block;width:100vw;height:100vh}' +
  '.note{margin:20px;padding:16px 20px;border-radius:10px;background:#1d1c22;color:#f1eef6;font:500 18px/1.6 "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif}';

let stop: (() => void) | null = null;
const added: Element[] = [];

function show(): void {
  stop?.();
  stop = null;
  for (const el of added.splice(0)) el.remove();
  if (location.hash === PANEL_HASH) {
    stop = showPanel();
    return;
  }
  const style = document.createElement('style');
  style.textContent = CSS;
  added.push(style);
  document.head.append(style);
  const read = readAddress(location.hash);
  if (!read.ok) {
    const note = document.createElement('p');
    note.className = 'note';
    note.textContent = ADDRESS_WORDS[read.reason];
    document.body.replaceChildren(note);
    return;
  }
  const { spec } = read;
  const canvas = document.createElement('canvas');
  document.body.replaceChildren(canvas);
  const start = () => {
    stop = runClock(canvas, spec, {
      size: SHAPES[spec.shape],
      look: lookOf(spec),
      kit: makeKit(),
      paint: PAINTERS[spec.scene],
      draw: drawClock,
      goal: goalOf,
      channel: CHANNEL,
    });
  };
  const sheet = fontSheetUrl(spec);
  if (sheet) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = sheet;
    /* 樣式表載好之後才指得到字型 */
    link.onload = () => {
      const l = lookOf(spec).font;
      void document.fonts.load(
        `${l.weight} 40px "${l.family}"`,
        `0123456789${spec.label}${spec.big}${spec.sub}天小時分秒現在`,
      );
    };
    added.push(link);
    document.head.append(link);
  }
  start();
}

show();
/* 在 OBS 改了「#」後面的內容時瀏覽器不會重新載入，自己重畫 */
window.addEventListener('hashchange', show);
