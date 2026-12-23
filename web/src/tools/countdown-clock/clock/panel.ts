/**
 * 控制面板（clock.html#panel）：放在 OBS 的停駐視窗，不會出現在直播畫面上。
 * 和時鐘用 BroadcastChannel 溝通，所以兩邊都要在 OBS 裡、都從本站的網址開。
 */
import type { Order, Report } from './run';
import { LIMITS } from './spec';
import { CHANNEL, PANEL } from './words';

const CSS = `
html{background:#101318;color:#e9edf2;font:500 15px/1.6 "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif}
body{margin:0;padding:14px;display:grid;gap:14px;max-width:420px}
h1,h2,p{margin:0}h1{font-size:17px}h2{font-size:15px}
section{display:grid;gap:8px;padding:12px;border-radius:10px;background:#191d23}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
button{font:inherit;color:inherit;padding:6px 14px;min-height:40px;border-radius:8px;border:1px solid #747e8c;background:#22272f;cursor:pointer}
button:hover{background:#2d343e}button:disabled{opacity:.45;cursor:default}
button:focus-visible{outline:3px solid #b5d3f6;outline-offset:2px}
.back{background:#8cb8ea;border-color:#8cb8ea;color:#0d1a29}.back:hover{background:#a9cbf2}
.time{font-size:28px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.2}
.note{color:#a3acb8;font-size:13px}.on{color:#f2877e}
.early{min-width:3.5em;text-align:center;font-weight:700}
`;

export function showPanel(): () => void {
  const wire = new BroadcastChannel(CHANNEL);
  const clocks = new Map<string, Report & { seen: number }>();
  /** 在這裡改過的提早秒數；沒改過時照時鐘自己的 */
  let early: number | null = null;
  const send = (o: Order) => wire.postMessage(o);

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => {
    const el = document.createElement(tag);
    el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const push = (text: string, act: () => void, cls = '') => {
    const b = make('button', text, cls);
    b.type = 'button';
    b.onclick = act;
    return b;
  };
  const block = (...kids: Node[]) => {
    const s = make('section');
    s.append(...kids);
    return s;
  };
  const row = (...kids: Node[]) => {
    const d = make('div', '', 'row');
    d.append(...kids);
    return d;
  };

  const status = make('p');
  status.setAttribute('role', 'status');
  const time = make('p', '', 'time');
  const back = push(PANEL.back, () => send({ to: 'clock', act: 'live' }), 'back');
  const shown = make('span', '', 'early');
  const nudge = (by: number) => () => {
    const now = early ?? first()?.early ?? 0;
    const [lo, hi] = LIMITS.early;
    early = Math.min(hi, Math.max(lo, now + by));
    send({ to: 'clock', act: 'early', value: early });
    render();
  };
  const less = push('−', nudge(-1));
  less.ariaLabel = PANEL.less;
  const more = push('＋', nudge(1));
  more.ariaLabel = PANEL.more;
  const tests = [
    push(PANEL.fromRise, () => send({ to: 'clock', act: 'test', left: 70 })),
    push(PANEL.fromFinal, () => send({ to: 'clock', act: 'test', left: 15 })),
    push(PANEL.zero, () => send({ to: 'clock', act: 'test', left: 1 })),
  ];
  const first = () => clocks.values().next().value;

  function render(): void {
    const one = first();
    const testing = [...clocks.values()].some((c) => c.test);
    status.textContent = one
      ? `${PANEL.found(clocks.size)}：${testing ? PANEL.test : PANEL.live}`
      : PANEL.waiting;
    status.className = testing ? 'on' : '';
    const left = Math.max(0, Math.ceil(one?.left ?? 0));
    const two = (n: number) => String(n).padStart(2, '0');
    const days = Math.floor(left / 86400);
    time.textContent = one
      ? `${days ? `${days} 天 ` : ''}${two(Math.floor(left / 3600) % 24)}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}`
      : '--:--:--';
    for (const b of [...tests, less, more]) b.disabled = !one;
    back.disabled = !testing;
    shown.textContent = `${early ?? one?.early ?? 0} ${PANEL.seconds}`;
  }

  wire.onmessage = (e: MessageEvent<Report>) => {
    const r = e.data;
    if (r?.to !== 'panel' || typeof r.id !== 'string') return;
    if (r.state === 'gone') clocks.delete(r.id);
    else clocks.set(r.id, { ...r, seen: Date.now() });
    /* 時鐘重新整理過：把這裡改過的再送一次 */
    if (r.state === 'open' && early !== null) send({ to: 'clock', act: 'early', value: early });
    render();
  };
  const sweep = window.setInterval(() => {
    for (const [id, c] of clocks) if (Date.now() - c.seen > 4000) clocks.delete(id);
    render();
  }, 1000);

  const style = make('style', CSS);
  document.head.append(style);
  document.title = PANEL.title;
  document.body.replaceChildren(
    make('h1', PANEL.title),
    block(status, time),
    block(make('h2', PANEL.testTitle), row(...tests), row(back), make('p', PANEL.note, 'note')),
    block(make('h2', PANEL.earlyTitle), row(less, shown, more), make('p', PANEL.earlyNote, 'note')),
  );
  render();
  send({ to: 'clock', act: 'hello' });
  return () => {
    window.clearInterval(sweep);
    wire.close();
    style.remove();
  };
}
