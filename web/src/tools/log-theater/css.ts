/** 播放畫面的樣式：大小都照畫面的寬（cqw），放大縮小一樣 */
import type { BoxId } from './model';

interface Look {
  bg: string;
  fg: string;
  edge: string;
  radius: string;
  font: string;
  extra?: string;
  name?: string;
}
const SANS = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const SERIF = '"Noto Serif TC","Songti TC","PMingLiU",serif';
const MONO = '"Noto Sans Mono CJK TC",Consolas,Menlo,"Noto Sans TC",monospace';
export const LOOKS: Record<BoxId, Look> = {
  glass: {
    bg: 'linear-gradient(180deg,#0b0e1cbf,#0b0e1cec)',
    fg: '#ffffff',
    edge: '1px solid #ffffff38',
    radius: '1.2cqw',
    font: SANS,
  },
  paper: {
    bg: '#fbf5e6f5',
    fg: '#2c211a',
    edge: '.3cqw double #6d533b',
    radius: '.3cqw',
    font: SERIF,
    name: '#fbf5e6',
  },
  wa: {
    bg: 'linear-gradient(90deg,#1d1511f2,#2b1d16f2)',
    fg: '#f7ead2',
    edge: '.25cqw solid #b98d46',
    radius: '0',
    font: SERIF,
    extra: 'box-shadow:inset 0 0 0 .7cqw #1d1511,inset 0 0 0 .8cqw #b98d4699',
  },
  candy: {
    bg: '#fff7fcf5',
    fg: '#6a3b62',
    edge: '.4cqw solid #ff9fc8',
    radius: '3cqw',
    font: SANS,
    extra: 'box-shadow:0 .5cqw 0 #ff9fc866',
  },
  terminal: {
    bg: '#04110ae8',
    fg: '#8dffb0',
    edge: '1px solid #37c26c',
    radius: '0',
    font: MONO,
    extra:
      'text-shadow:0 0 .5em #37c26c99;background-image:repeating-linear-gradient(0deg,#00000040 0 2px,transparent 2px 4px)',
  },
  film: {
    bg: 'transparent',
    fg: '#ffffff',
    edge: '0',
    radius: '0',
    font: SANS,
    extra: 'text-align:center;text-shadow:0 0 .3em #000,0 .08em .2em #000,0 0 .6em #000',
  },
  gothic: {
    bg: 'linear-gradient(180deg,#16060af0,#2a0b14f0)',
    fg: '#f6e4dc',
    edge: '.2cqw solid #a5364f',
    radius: '.2cqw',
    font: SERIF,
    extra: 'box-shadow:0 0 2cqw #a5364f55,inset 0 0 3cqw #00000088',
  },
};
export const playCss = (s: string): string =>
  `${(Object.keys(LOOKS) as BoxId[])
    .map((k) => {
      const l = LOOKS[k];
      return `${s}.lt-${k}{--fg:${l.fg};--font:${l.font}}\n${s}.lt-${k} .lt-box{background:${l.bg};border:${l.edge};border-radius:${l.radius};${l.extra ?? ''}}`;
    })
    .join('\n')}
${s}{container-type:inline-size;width:100%;max-width:1600px;margin:0 auto;line-height:1.7;color:#fff}
${s} *{box-sizing:border-box}
${s} [hidden]{display:none!important}
${s} button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}
${s} h1,${s} p,${s} ul{margin:0;padding:0;list-style:none;font-weight:inherit}
${s} :focus-visible{outline:3px solid #ffcf4d;outline-offset:-3px}
${s} .lt-stage{position:relative;overflow:hidden;width:100%;background:#07080f;border-radius:clamp(4px,.8cqw,12px);font-family:var(--font);user-select:none;-webkit-user-select:none;cursor:pointer;isolation:isolate}
${s} .lt-back,${s} .lt-people,${s} .lt-fx,${s} .lt-cover,${s} .lt-chapter,${s} .lt-sheet{position:absolute;inset:0}
${s} .lt-back{background:center/cover no-repeat;opacity:0;transition:opacity .8s}
${s} .lt-back.lt-on{opacity:1}
${s} .lt-people{overflow:hidden}
${s} .lt-one{position:absolute;bottom:0;height:92%;transform:translate(-50%,var(--y));transition:left .45s ease,filter .3s;animation:lt-enter .45s ease both}
${s} .lt-one img{display:block;height:100%;width:auto;max-width:none;transform-origin:50% 100%;scale:calc(var(--s)*var(--m)) var(--s)}
${s} .lt-dim{filter:brightness(.55) saturate(.8)}
${s} .lt-out{opacity:0;transition:opacity .4s}
${s} .lt-box{position:absolute;left:5cqw;right:5cqw;bottom:3.2cqw;min-height:15cqw;padding:2.6cqw 4cqw 2cqw;color:var(--fg);z-index:3}
${s} .lt-name{position:absolute;left:3cqw;top:0;transform:translateY(-55%);max-width:80%;padding:.15em 1em;background:var(--c);color:#17131c;font-size:clamp(12px,calc(2cqw*var(--ts)),46px);line-height:1.5;border-radius:.4em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:none}
${s} .lt-words{font-size:clamp(13px,calc(2.25cqw*var(--ts)),54px);white-space:pre-line;overflow-wrap:anywhere}
${s} .lt-tell .lt-words{opacity:.95}
${s} .lt-more{position:absolute;right:2.4cqw;bottom:1cqw;font-style:normal;font-size:1.6cqw;color:var(--ac);opacity:0}
${s} .lt-full .lt-more{animation:lt-blink 1.1s infinite}
${s}.lt-film .lt-name{position:static;display:inline-block;transform:none;background:none;color:var(--c);padding:0;text-shadow:inherit}
${s}.lt-terminal .lt-name{border-radius:0}
${s} .lt-chapter{display:grid;place-items:center;padding:6cqw;background:#000000b8;font-size:clamp(18px,4.6cqw,90px);font-weight:700;letter-spacing:.12em;text-align:center;z-index:4;animation:lt-fade .6s both;overflow-wrap:anywhere}
${s} .lt-line{position:absolute;left:0;top:0;height:3px;background:var(--ac);z-index:5;transition:width .3s}
${s} .lt-bar{position:absolute;right:1.2cqw;top:1.4cqw;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.4em;z-index:6;font:600 clamp(11px,1.25cqw,18px)/1 ${SANS};opacity:.75;transition:opacity .2s}
${s} .lt-bar:hover,${s} .lt-bar:focus-within{opacity:1}
${s} .lt-bar button{min-width:2.6em;min-height:2.3em;padding:0 .8em;border-radius:9em;background:#0a0c16b8;border:1px solid #ffffff3d}
${s} .lt-bar button[aria-pressed=true]{background:var(--ac);color:#17131c}
${s} .lt-cover{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.4cqw;padding:6cqw;text-align:center;background:radial-gradient(90% 90% at 50% 45%,#0000003d,#000000c4);z-index:7;cursor:default;animation:lt-fade .8s both}
${s} .lt-title{font-size:clamp(24px,6.4cqw,120px);font-weight:700;line-height:1.3;letter-spacing:.06em;text-shadow:0 0 .5em #000a,0 .05em .15em #000c;overflow-wrap:anywhere}
${s} .lt-sub{letter-spacing:.32em;font-size:clamp(11px,1.6cqw,26px);color:var(--ac);text-shadow:0 0 .5em #000}
${s} .lt-credit{white-space:pre-line;font-size:clamp(11px,1.5cqw,22px)}
${s} .lt-row{display:flex;flex-wrap:wrap;justify-content:center;gap:1cqw;margin-top:2cqw}
${s} .lt-go{min-height:2.8em;padding:.3em 2em;font-size:clamp(13px,1.7cqw,26px);background:#0a0c16c7;border:1px solid var(--ac);transition:background .2s,color .2s}
${s} .lt-go:hover{background:var(--ac);color:#17131c}
${s} .lt-sheet{z-index:8;overflow:auto;padding:0 6cqw 4cqw;background:#080a14f2;font-size:clamp(12px,1.6cqw,24px);cursor:default}
${s} .lt-sheethead{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;padding:1.6cqw 0;background:#080a14;border-bottom:1px solid #ffffff30}
${s} .lt-x{min-width:2.4em;min-height:2.4em}
${s} .lt-sheet li button{display:flex;gap:1.2em;width:100%;padding:.5em .3em;text-align:left;border-bottom:1px solid #ffffff14}
${s} .lt-sheet li button:hover{background:#ffffff14}
${s} .lt-sheet li b{flex:0 0 7em;overflow-wrap:anywhere}
${s} .lt-sheet li span{flex:1;min-width:0;white-space:pre-line;overflow-wrap:anywhere}
${s} .lt-ch{color:var(--ac);font-weight:700}
${s} .lt-title-on .lt-box,${s} .lt-title-on .lt-bar,${s} .lt-title-on .lt-chapter{visibility:hidden}
${s} .lt-bare .lt-box,${s} .lt-bare .lt-bar{opacity:0;pointer-events:none}
${s} .lt-fx{pointer-events:none;opacity:0;z-index:2}
${s} .lt-flash{background:#fff;animation:lt-burst .6s ease-out}
${s} .lt-black{background:#000;animation:lt-curtain 1.4s ease}
${s} .lt-white{background:#fff;animation:lt-curtain 1.4s ease}
${s} .lt-blood{background:radial-gradient(#b0001800 30%,#b00018d9);animation:lt-burst 1.2s ease-out}
${s} .lt-blur{backdrop-filter:blur(1.2cqw);-webkit-backdrop-filter:blur(1.2cqw);animation:lt-curtain 1.6s ease}
${s} .lt-shake{animation:lt-shake .5s linear}
@keyframes lt-enter{from{opacity:0;translate:0 2cqw}}
@keyframes lt-fade{from{opacity:0}}
@keyframes lt-blink{0%,100%{opacity:1;translate:0 0}50%{opacity:.3;translate:0 .3cqw}}
@keyframes lt-burst{0%{opacity:.95}100%{opacity:0}}
@keyframes lt-curtain{0%{opacity:0}30%,60%{opacity:1}100%{opacity:0}}
@keyframes lt-shake{0%,100%{translate:0 0}15%{translate:-1.2cqw .6cqw}30%{translate:1.1cqw -.7cqw}45%{translate:-.8cqw -.4cqw}60%{translate:.7cqw .5cqw}80%{translate:-.3cqw .2cqw}}
@container (max-width:680px){
${s} .lt-stage{aspect-ratio:3/4!important}
${s} .lt-one{height:70%;bottom:20%}
${s} .lt-box{left:2.5cqw;right:2.5cqw;bottom:2.5cqw;min-height:36cqw;padding:6cqw 5cqw 4cqw}
${s} .lt-words{font-size:calc(4.1cqw*var(--ts))}
${s} .lt-name{font-size:calc(3.8cqw*var(--ts))}
${s} .lt-more{font-size:3.4cqw}
}
@media (prefers-reduced-motion:reduce){${s} *{animation-duration:.01s!important;transition:none!important}${s} .lt-stage{animation:none!important}}`;
