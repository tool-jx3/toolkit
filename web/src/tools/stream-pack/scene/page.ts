/**
 * 畫面頁（scene.html）：給 OBS 的瀏覽器來源開的頁面。讀網址「#」後面的設定 → 畫出來 → 跑倒數與時鐘。
 * 只載入 `scene/` 的程式（沒有 React、共用元件與介面的樣式；規格 D3）。
 */
import { readAddress } from './address';
import { fitStage } from './fit';
import { fontSheetUrl } from './looks';
import { buildStage } from './markup';
import { runStage, type StageRun } from './run';
import { sceneCss } from './sheet';
import { ADDRESS_WORDS } from './words';

const PAGE_CSS =
  'html,body{margin:0;padding:0;overflow:hidden;background:transparent}' +
  '.note{margin:40px;padding:24px 30px;max-width:900px;border-radius:12px;background:#1c1a22;color:#f4f1ea;font:500 28px/1.6 "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif}';

let running: StageRun | null = null;

function present(): void {
  running?.stop();
  running = null;
  const style = document.createElement('style');
  const read = readAddress(location.hash);
  if (!read.ok) {
    style.textContent = PAGE_CSS;
    const note = document.createElement('p');
    note.className = 'note';
    note.textContent = ADDRESS_WORDS[read.reason];
    document.head.replaceChildren(...keep(), style);
    document.body.replaceChildren(note);
    return;
  }
  style.textContent = PAGE_CSS + sceneCss(read.spec);
  const sheet = fontSheetUrl(read.spec);
  const fonts = document.createElement('link');
  fonts.rel = 'stylesheet';
  if (sheet) fonts.href = sheet;
  document.head.replaceChildren(...keep(), ...(sheet ? [fonts] : []), style);
  const stage = buildStage(read.spec);
  document.body.replaceChildren(stage);
  running = runStage(stage, true, fitStage);
}

/** <head> 裡原本的東西（換網址重畫時留著，只換自己加的） */
const original = Array.from(document.head.children);
const keep = () => original;

present();
/* 在 OBS 改了網址的「#」後面時瀏覽器不會重新載入，自己重畫 */
window.addEventListener('hashchange', present);
