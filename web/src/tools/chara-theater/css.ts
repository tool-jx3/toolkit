/** 玩家網頁的樣式：版面用容器寬度（cqw），放大縮小都一樣；窄的時候改成直的 */
import type { ThemeId } from './model';

interface Look {
  /** 底、紙、字、淡字 */
  bg: string;
  panel: string;
  fg: string;
  mute: string;
  line: string;
  serif: boolean;
  /** 背景的花紋 */
  pattern: string;
}
export const LOOKS: Record<ThemeId, Look> = {
  night: {
    bg: 'radial-gradient(120% 90% at 70% 20%,#2c3566,#141831 55%,#090b18)',
    panel: '#0e1226d9',
    fg: '#f2f1fa',
    mute: '#a9adcf',
    line: '#ffffff2b',
    serif: true,
    pattern:
      'radial-gradient(#ffffffb0 1px,transparent 1.6px) 0 0/97px 83px,radial-gradient(#ffffff66 1px,transparent 1.4px) 31px 47px/61px 71px',
  },
  paper: {
    bg: 'linear-gradient(115deg,#f6f1e6 0 58%,#e8dfcc 58%)',
    panel: '#fffdf6ee',
    fg: '#241d1a',
    mute: '#7b6c5f',
    line: '#2a201a33',
    serif: true,
    pattern: 'repeating-linear-gradient(0deg,#8a705014 0 1px,transparent 1px 26px)',
  },
  tech: {
    bg: 'linear-gradient(135deg,#dfe7ee,#b9c9d6 60%,#93a9bb)',
    panel: '#f4f8fbe8',
    fg: '#14222e',
    mute: '#51697b',
    line: '#14304533',
    serif: false,
    pattern:
      'linear-gradient(#2a4a6218 1px,transparent 1px) 0 0/40px 40px,linear-gradient(90deg,#2a4a6218 1px,transparent 1px) 0 0/40px 40px',
  },
  gothic: {
    bg: 'radial-gradient(100% 100% at 65% 30%,#4a0f1b,#1c070c 60%,#080204)',
    panel: '#12060ae0',
    fg: '#f3e6df',
    mute: '#b99a94',
    line: '#e7c6a044',
    serif: true,
    pattern:
      'repeating-linear-gradient(45deg,#ffffff08 0 2px,transparent 2px 22px),repeating-linear-gradient(-45deg,#ffffff08 0 2px,transparent 2px 22px)',
  },
  candy: {
    bg: 'linear-gradient(135deg,#ffe3f0,#e9e4ff 55%,#dff3ff)',
    panel: '#fffffff0',
    fg: '#5a3558',
    mute: '#8d6390',
    line: '#d982b444',
    serif: false,
    pattern:
      'radial-gradient(#ffffffcc 5px,transparent 5.6px) 0 0/54px 54px,radial-gradient(#ff9fc83d 5px,transparent 5.6px) 27px 27px/54px 54px',
  },
};
export const theaterCss = (s: string): string => {
  const vars = (Object.keys(LOOKS) as ThemeId[])
    .map((k) => {
      const l = LOOKS[k];
      return `${s}.ct-${k}{--bg:${l.bg};--panel:${l.panel};--fg:${l.fg};--mute:${l.mute};--halo:${l.panel.slice(0, 7)};--line:${l.line};--pattern:${l.pattern};--head:${
        l.serif
          ? '"Noto Serif TC","Songti TC","PMingLiU",serif'
          : '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'
      }}`;
    })
    .join('\n');
  return `${vars}
${s}{container-type:inline-size;width:100%;max-width:1600px;margin:0 auto;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;color:var(--fg);line-height:1.6}
${s} *{box-sizing:border-box}
${s} [hidden]{display:none!important}
${s} button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}
${s} :focus-visible{outline:3px solid #ffcf4d;outline-offset:2px}
${s} h1,${s} h2,${s} h3,${s} p,${s} ul,${s} dl,${s} dd{margin:0;padding:0;list-style:none}
${s} .ct-stage{position:relative;overflow:hidden;width:100%;aspect-ratio:16/9;border-radius:clamp(6px,1cqw,14px);background:var(--bg);font-size:clamp(10px,1.3cqw,20px);isolation:isolate}
${s} .ct-stage::before{content:"";position:absolute;inset:0;background:var(--pattern);z-index:-1}
${s} .ct-back,${s} .ct-shade,${s} .ct-scene{position:absolute;inset:0}
${s} .ct-back{background:center/cover no-repeat}
${s} .ct-shade{background:#05060c}
${s} .ct-icon{display:inline-flex;width:1.5em;height:1.5em;color:var(--c)}${s} .ct-icon svg{width:100%;height:100%}
${s} .ct-stars{color:#f4b93c;letter-spacing:.08em;text-shadow:0 1px 2px #0006}
${s} .ct-head{display:flex;align-items:flex-start;justify-content:space-between;padding:3cqw 4cqw 0}
${s} .ct-sub{color:var(--mute);letter-spacing:.35em;font-size:.85em}
${s} .ct-head,${s} .ct-love,${s} .ct-latin,${s} .ct-voice{text-shadow:0 0 .2em var(--halo),0 0 .4em var(--halo),0 0 .8em var(--halo)}
${s} .ct-title{font:700 2.7em/1.25 var(--head)}
${s} .ct-row{display:flex;justify-content:safe center;gap:1.3cqw;align-items:stretch;height:35cqw;margin-top:2cqw;padding:.6cqw 5cqw 1cqw;overflow-x:auto;scrollbar-width:thin}
${s} .ct-card{position:relative;flex:0 0 clamp(14cqw,calc(84cqw/var(--k)),21cqw);height:100%;overflow:hidden;border:2px solid var(--line);border-radius:.6cqw;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 30%,var(--panel)),var(--panel));transform:skewX(-6deg);transition:border-color .2s,filter .2s;animation:ct-in .5s both;animation-delay:calc(var(--n)*60ms)}
${s} .ct-card:hover,${s} .ct-card:focus-visible{border-color:var(--c);filter:brightness(1.12)}
${s} .ct-crop{position:absolute;inset:0;overflow:hidden}
${s} .ct-card .ct-crop{inset:0 -2cqw;transform:skewX(6deg)}
${s} .ct-card .ct-art{position:absolute;left:50%;top:4%;height:175%;width:auto;max-width:none;transform:translate(-50%,calc(var(--f)*-1%))}
${s} .ct-plate{position:absolute;inset:auto 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:0 .5em;padding:.6em 1em;background:var(--panel);border-top:3px solid var(--c);text-align:left}
${s} .ct-plate b{flex:1;min-width:0;font:700 1.25em/1.3 var(--head);overflow-wrap:anywhere}
${s} .ct-plate .ct-stars{flex-basis:100%;font-size:.85em}
${s} .ct-big{position:absolute;left:2cqw;bottom:-1.5cqw;font:900 13cqw/1 var(--head);white-space:nowrap;color:transparent;-webkit-text-stroke:.12cqw color-mix(in srgb,var(--c) 55%,transparent);opacity:.7;letter-spacing:-.02em;pointer-events:none}
${s} .ct-ring{position:absolute;left:50%;top:50%;width:46cqw;height:46cqw;transform:translate(-62%,-50%);border-radius:50%;border:.25cqw solid color-mix(in srgb,var(--c) 60%,transparent);background:radial-gradient(circle,color-mix(in srgb,var(--c) 34%,transparent),transparent 68%);pointer-events:none}
${s} .ct-ring .ct-icon{position:absolute;inset:18%;width:auto;height:auto;opacity:.16}
${s} .ct-body{position:absolute;left:43cqw;top:0;height:100%;width:auto;transform:translate(calc(-50% + var(--x)),calc(4% + var(--y)));display:block}
${s} .ct-body:focus-visible{outline-offset:-6px}
${s} .ct-body .ct-art{display:block;height:100%;width:auto;max-width:none;transform-origin:50% 8%;scale:calc(var(--s)*var(--m)) var(--s);filter:drop-shadow(0 .6cqw .9cqw #0007);animation:ct-rise .55s cubic-bezier(.2,.8,.2,1) both}
${s} .ct-body .ct-hop{animation:ct-hop .38s ease-out}
${s} .ct-id{position:absolute;left:4cqw;bottom:4.2cqw;width:31cqw;pointer-events:none;transition:opacity .2s}
${s} .ct-role{display:inline-block;margin:.3em 0 .1em;padding:.05em .9em;background:var(--c);color:#fff;font-weight:700;text-shadow:0 1px 2px #0007;clip-path:polygon(.5em 0,100% 0,calc(100% - .5em) 100%,0 100%)}
${s} .ct-name{font:900 3.4em/1.2 var(--head);text-shadow:0 0 .12em var(--halo),0 0 .3em var(--halo);overflow-wrap:anywhere}
${s} .ct-latin{letter-spacing:.28em;font-size:.95em;color:var(--mute)}
${s} .ct-quote{margin-top:.7em;padding-left:.8em;border-left:3px solid var(--c);font:500 1.12em/1.7 var(--head);text-shadow:0 0 .3em var(--halo),0 0 .3em var(--halo),0 0 .6em var(--halo)}
${s} .ct-voice{margin-top:.5em;font-size:.85em;color:var(--mute)}
${s} .ct-love{position:absolute;left:4cqw;top:7.4cqw;width:22cqw;display:flex;align-items:center;gap:.7em;font-size:.9em}
${s} .ct-meter{flex:1;height:.55em;border-radius:9em;background:color-mix(in srgb,var(--fg) 16%,transparent);overflow:hidden}
${s} .ct-meter i{display:block;height:100%;border-radius:inherit;background:var(--c);transition:width .5s}
${s} .ct-nav{position:absolute;right:2cqw;top:7.2cqw;display:flex;flex-direction:column;gap:.7em;z-index:2}
${s} .ct-nav button{min-width:5.6em;min-height:2.5em;padding:.2em 1em;background:var(--panel);border:1px solid var(--line);border-right:.4em solid var(--c);font-weight:700;transition:transform .2s,background .2s}
${s} .ct-nav button:hover{transform:translateX(-.4em)}
${s} .ct-nav button[aria-pressed=true]{background:var(--c);color:#fff;text-shadow:0 1px 2px #0007;transform:translateX(-.6em)}
${s} .ct-panel{position:absolute;right:11.5cqw;top:5cqw;bottom:4cqw;width:30cqw;padding:1.3em 1.5em;overflow:auto;background:var(--panel);border:1px solid var(--line);border-top:.35em solid var(--c);animation:ct-slide .3s both;scrollbar-width:thin}
${s} .ct-panel h2{margin-bottom:.5em;font:700 1.5em/1.3 var(--head)}
${s} .ct-facts>div{display:flex;gap:1em;padding:.42em 0;border-bottom:1px solid var(--line)}
${s} .ct-facts dt{flex:0 0 5.5em;color:var(--mute)}${s} .ct-facts dd{flex:1;min-width:0;overflow-wrap:anywhere;white-space:pre-line}
${s} .ct-stats{margin-top:1em}${s} .ct-stats li{display:flex;align-items:center;gap:.8em;padding:.25em 0}${s} .ct-stats li>span:first-child{flex:0 0 5em}${s} .ct-stats b{min-width:2em;text-align:right}
${s} .ct-story{margin-bottom:.7em;border:1px solid var(--line)}${s} .ct-story summary{padding:.55em .9em;font-weight:700;cursor:pointer;background:color-mix(in srgb,var(--c) 16%,transparent)}${s} .ct-story p{padding:.8em 1em;white-space:pre-line;overflow-wrap:anywhere;line-height:1.85}${s} .ct-story[data-locked] {opacity:.65}
${s} .ct-skill{display:flex;gap:1em;padding:.8em 0;border-bottom:1px solid var(--line)}${s} .ct-skill>.ct-icon{flex:0 0 3em;width:3em;height:3em;padding:.45em;border-radius:50%;background:var(--c);color:#fff}${s} .ct-skill>div{min-width:0}${s} .ct-skill h3{font-size:1.1em}${s} .ct-skill small{margin-left:.7em;padding:.05em .6em;border:1px solid var(--c);border-radius:9em;font-size:.72em;font-weight:500}${s} .ct-skill p{white-space:pre-line;overflow-wrap:anywhere}
${s} .ct-lines button{display:flex;width:100%;align-items:center;justify-content:space-between;gap:1em;min-height:2.6em;padding:.3em .8em;border-bottom:1px solid var(--line);text-align:left}${s} .ct-lines button:hover:not(:disabled){background:color-mix(in srgb,var(--c) 22%,transparent)}${s} .ct-lines button:disabled{opacity:.55;cursor:default}${s} .ct-lines small{color:var(--mute);font-size:.8em;text-align:right}
${s} .ct-poses{display:grid;grid-template-columns:repeat(auto-fill,minmax(7em,1fr));gap:.8em}${s} .ct-pose{border:2px solid var(--line);background:color-mix(in srgb,var(--c) 14%,transparent);padding-bottom:.3em}${s} .ct-pose[aria-pressed=true]{border-color:var(--c)}${s} .ct-pose .ct-crop{position:relative;display:block;inset:auto;aspect-ratio:3/4;margin-bottom:.3em}${s} .ct-pose img{position:absolute;left:50%;top:4%;height:165%;width:auto;max-width:none;transform:translate(-50%,calc(var(--f)*-1%))}
${s} .ct-note{margin-top:.8em;white-space:pre-line}
${s} .ct-talk .ct-id{opacity:0}
${s} .ct-say{position:absolute;left:4cqw;bottom:3cqw;width:52cqw;min-height:7.6em;padding:1.5em 1.8em 1.1em;background:var(--panel);border:1px solid var(--line);border-left:.45em solid var(--c);font-size:1.12em;cursor:pointer;z-index:3;animation:ct-pop .2s both}
${s} .ct-who{position:absolute;left:1em;top:-.95em;padding:.1em 1em;background:var(--c);color:#fff;text-shadow:0 1px 2px #0007}
${s} .ct-words{white-space:pre-line;overflow-wrap:anywhere}
${s} .ct-tools{position:absolute;left:2cqw;top:2cqw;display:flex;gap:.6em;z-index:4}
${s} .ct-pill,${s} .ct-round{min-width:2.5em;height:2.5em;padding:0 .9em;border-radius:9em;background:var(--panel);border:1px solid var(--line);font-weight:700}${s} .ct-round{padding:0}${s} .ct-round[aria-pressed=true]{background:var(--c);color:#fff}
${s} .ct-bare .ct-love,${s} .ct-bare .ct-id,${s} .ct-bare .ct-nav,${s} .ct-bare .ct-panel,${s} .ct-bare .ct-say{display:none}
@keyframes ct-in{from{opacity:0;translate:0 2cqw}}
@keyframes ct-rise{from{opacity:0;translate:3cqw 0}}
@keyframes ct-hop{0%{translate:0 0}40%{translate:0 -1.4cqw}100%{translate:0 0}}
@keyframes ct-slide{from{opacity:0;translate:2cqw 0}}
@keyframes ct-pop{from{opacity:0;translate:0 .8cqw}}
@container (max-width:680px){
${s} .ct-stage{aspect-ratio:9/17;font-size:clamp(12px,3.5cqw,17px)}
${s} .ct-row{height:auto;flex-wrap:wrap;justify-content:center;gap:3cqw;max-height:142cqw;padding:3cqw 5cqw;overflow:auto}
${s} .ct-card,${s} .ct-card:hover,${s} .ct-card:focus-visible{flex:0 0 42cqw;height:58cqw}
${s} .ct-ring{width:110cqw;height:110cqw;transform:translate(-50%,-78%)}
${s} .ct-big{font-size:26cqw;bottom:auto;top:78cqw}
${s} .ct-body{left:50%;height:58%;top:8%}
${s} .ct-id{left:5cqw;right:5cqw;width:auto;top:77cqw;bottom:auto}
${s} .ct-love{left:5cqw;top:14cqw;width:46cqw}
${s} .ct-name{font-size:2.1em}${s} .ct-quote{margin-top:.3em;font-size:1em}
${s} .ct-nav{left:3cqw;right:3cqw;top:118cqw;flex-direction:row;gap:1.2cqw}
${s} .ct-nav button,${s} .ct-nav button[aria-pressed=true],${s} .ct-nav button:hover{flex:1;min-width:0;padding:.2em;border-right-width:1px;border-bottom:.25em solid var(--c);transform:none}
${s} .ct-panel{left:3cqw;right:3cqw;top:131cqw;bottom:3cqw;width:auto;padding:1em}
${s} .ct-panel h2{display:none}
${s} .ct-say{left:4cqw;right:4cqw;width:auto;bottom:auto;top:84cqw}
}
@media (prefers-reduced-motion:reduce){${s} *{animation:none!important;transition:none!important}}`;
};
