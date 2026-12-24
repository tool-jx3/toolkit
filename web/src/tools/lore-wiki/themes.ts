/** 閱讀畫面的樣式：共用的版面＋十種主題。`&` 會換成這份維基的選擇器 */
import { TINT_COLORS } from '@/core/tiptap/tints';
import { inkOn } from './chart';
import type { FontId, Theme, WikiDoc } from './model';

export const THEME_NAMES: Record<Theme, string> = {
  plain: '白紙',
  night: '夜間',
  parchment: '羊皮紙',
  chart: '海圖',
  dossier: '機密檔案',
  terminal: '終端機',
  sakura: '櫻色',
  stars: '星空',
  gothic: '深紅哥德',
  news: '報紙',
};
export const FONT_NAMES: Record<FontId, string> = {
  theme: '跟著樣式',
  sans: '黑體',
  serif: '明朝',
  mono: '等寬',
};

const SANS =
  '"Noto Sans TC","PingFang TC","Microsoft JhengHei","Hiragino Sans",system-ui,sans-serif';
const SERIF = '"Noto Serif TC","Songti TC","Hiragino Mincho ProN","PMingLiU",serif';
const MONO =
  '"Noto Sans Mono","Cascadia Mono",Consolas,Menlo,"Noto Sans TC","PingFang TC","Microsoft JhengHei",monospace';
const FACES: Record<Exclude<FontId, 'theme'>, string> = { sans: SANS, serif: SERIF, mono: MONO };

interface Look {
  dark?: boolean;
  /** 底、紙、字、淡字、線、淺底、主色 */
  c: [
    bg: string,
    paper: string,
    ink: string,
    mute: string,
    line: string,
    soft: string,
    accent: string,
  ];
  font?: string;
  radius?: string;
  more?: string;
}
const LOOKS: Record<Theme, Look> = {
  plain: {
    c: ['#eef0f3', '#ffffff', '#23272f', '#626a78', '#d5dae2', '#f4f6f9', '#2f6f9f'],
  },
  night: {
    dark: true,
    c: ['#101318', '#191d24', '#e4e8ee', '#9aa4b3', '#363e4b', '#222832', '#7db4e6'],
  },
  parchment: {
    c: ['#cbb48a', '#f5e9cd', '#3b2b19', '#7a6242', '#c8b083', '#ecdcb7', '#8a3b22'],
    font: SERIF,
    radius: '3px',
    more: `
&{background:radial-gradient(120% 60% at 20% 0,#e2cfa6,transparent),radial-gradient(90% 60% at 100% 100%,#a98b58,transparent),var(--bg)}
& .page{border:1px solid #a5854f;outline:1px solid #c8b083;outline-offset:-7px;box-shadow:0 1px 0 #fff6 inset,0 10px 30px -14px #4a341699;background:radial-gradient(130% 80% at 50% 0,transparent 60%,#d9bf8b66),var(--paper)}
& .sec.l1>.hd,& .home .hd{border:0;justify-content:center;text-align:center;font-size:1.5em}
& .sec.l1>.hd::before,& .sec.l1>.hd::after,& .home .hd::before,& .home .hd::after{content:"";flex:1;height:7px;border:solid var(--accent);border-width:1px 0;opacity:.45}
& .top h1{letter-spacing:.06em}`,
  },
  chart: {
    c: ['#bcd3d4', '#f2f7f3', '#17343f', '#4d6c74', '#aecacb', '#e2eeea', '#1c6a7a'],
    font: SERIF,
    radius: '4px',
    more: `
&{background:repeating-radial-gradient(circle at 12% 18%,transparent 0 38px,#8fb2b455 38px 39px),repeating-radial-gradient(circle at 92% 78%,transparent 0 46px,#8fb2b455 46px 47px),var(--bg)}
& .page{border:6px solid var(--paper);outline:1.5px solid #5d8f98;outline-offset:-3px;box-shadow:0 8px 26px -14px #0b2f3a;background:linear-gradient(#5d8f9814 1px,transparent 1px) 0 0/100% 44px,linear-gradient(90deg,#5d8f9814 1px,transparent 1px) 0 0/44px 100%,var(--paper)}
& .sec.l1>.hd,& .home .hd{border-bottom:0;padding-bottom:.5em;background:repeating-linear-gradient(90deg,var(--ink) 0 26px,transparent 26px 52px) 0 100%/100% 5px no-repeat;box-shadow:0 1px 0 var(--ink)}`,
  },
  dossier: {
    c: ['#b89c6e', '#f6f1e4', '#23211d', '#6b6355', '#c9bfa9', '#e9e1cd', '#a12a22'],
    font: SANS,
    radius: '0',
    more: `
&{background:linear-gradient(100deg,#ffffff10,transparent 30%,#00000014),var(--bg)}
& .page{border-top:14px solid #1f1d1a;box-shadow:0 1px 1px #0004,5px 6px 0 -1px #ece4d0,5px 6px 2px #0004,-4px 11px 0 -2px #e2d8c0,-4px 11px 3px #0004}
& .sec.l1>.hd,& .home .hd{border:0;color:#f6f1e4;background:#23211d;padding:.3em .7em;font-size:1.15em;letter-spacing:.08em}
& .sec.l1>.hd button{color:inherit}
& .sec.l1>.hd .no{color:#e39a80}
& .info header{letter-spacing:.1em}
& .info,& .table table,& .panel{border-width:1.5px;border-color:#23211d}
& .chip:first-child{border:2px solid var(--accent);color:var(--accent);background:none;border-radius:3px;font-weight:700;rotate:-3deg;letter-spacing:.2em}
& .mask:not(.open){background:#161412;color:transparent}`,
  },
  terminal: {
    dark: true,
    c: ['#050c08', '#08130d', '#a9f0bd', '#62a878', '#1f4a30', '#0d2016', '#4fe081'],
    font: MONO,
    radius: '0',
    more: `
&{background:repeating-linear-gradient(#0000 0 2px,#0005 2px 4px),radial-gradient(90% 60% at 50% 0,#0d2a19,var(--bg))}
& .page{border:1px solid var(--accent);background:repeating-linear-gradient(#0000 0 2px,#0003 2px 4px),var(--paper);box-shadow:0 0 34px -10px #4fe08177}
& .top h1,& .hd,& .hero h1{text-shadow:0 0 12px #4fe08188;color:var(--accent)}
& .top h1::before{content:"> "}
& .sec.l1>.hd,& .home .hd{border-bottom:1px dashed var(--accent)}
& .info header{background:var(--accent);color:#04120a}
& img:not(.zoom img){filter:saturate(.75)}`,
  },
  sakura: {
    c: ['#fbdfe6', '#fffafb', '#4d3640', '#8b6472', '#f1c6d2', '#fff0f3', '#b5446a'],
    radius: '16px',
    more: `
&{background:radial-gradient(9px 6px at 30px 34px,#fff 98%,transparent),radial-gradient(6px 9px at 110px 90px,#fff9 98%,transparent),radial-gradient(7px 5px at 150px 20px,#f6bccb 98%,transparent),radial-gradient(5px 7px at 66px 126px,#f6bccb 98%,transparent),var(--bg);background-size:190px 160px}
& .page{border:2px solid #fff;box-shadow:0 0 0 2px var(--line),0 14px 34px -20px #c4557a}
& .sec.l1>.hd,& .home .hd{border:0;background:linear-gradient(90deg,var(--soft),transparent);border-radius:999px;padding:.25em .9em;box-shadow:inset 4px 0 0 var(--accent)}
& .info header,& .chip{border-radius:999px}
& .info header{margin:.45em .45em 0}`,
  },
  stars: {
    dark: true,
    c: ['#0b1026', '#151c3b', '#e8eaf6', '#a3acd2', '#36407a', '#1f2850', '#e6c477'],
    font: SERIF,
    radius: '10px',
    more: `
&{background:radial-gradient(1.4px 1.4px at 24px 40px,#fff,transparent),radial-gradient(1px 1px at 120px 110px,#fff,transparent),radial-gradient(1.6px 1.6px at 190px 60px,#ffe9b8,transparent),radial-gradient(1px 1px at 70px 170px,#cfd8ff,transparent),radial-gradient(1.2px 1.2px at 230px 190px,#fff,transparent),linear-gradient(#0b1026,#1b1c4a 60%,#3a2a5c);background-size:260px 230px,260px 230px,260px 230px,260px 230px,260px 230px,100% 100%}
& .page{border:1px solid #6b6796;box-shadow:0 0 0 4px #151c3b,0 0 0 5px #e6c47766,0 18px 50px -20px #000}
& .top h1,& .hero h1{color:var(--accent)}
& .sec.l1>.hd,& .home .hd{border-bottom:1px solid #e6c47788}
& .sec.l1>.hd::before,& .home .hd::before{content:"✦";color:var(--accent);font-size:.8em}`,
  },
  gothic: {
    dark: true,
    c: ['#12090b', '#1d0f13', '#ecdcd8', '#b3948f', '#54262e', '#2b151b', '#e06670'],
    font: SERIF,
    radius: '2px',
    more: `
&{background:repeating-linear-gradient(45deg,#ffffff05 0 2px,transparent 2px 26px),repeating-linear-gradient(-45deg,#ffffff05 0 2px,transparent 2px 26px),radial-gradient(80% 60% at 50% 0,#3d101a,var(--bg))}
& .page{border:1px solid #7d3a42;outline:3px double #7d3a42;outline-offset:-10px;box-shadow:0 20px 60px -20px #000}
& .top h1,& .hero h1{letter-spacing:.12em;text-shadow:0 2px 0 #000}
& .sec.l1>.hd,& .home .hd{border:0;background:linear-gradient(90deg,#7d1f2c,transparent);padding:.25em .8em;border-left:4px solid var(--accent)}
& .info header{background:linear-gradient(#a52c3a,#6e1622);color:#fbeceb}`,
  },
  news: {
    c: ['#d8d3c6', '#faf7ee', '#1d1b18', '#625d53', '#bdb6a6', '#efeadc', '#1d1b18'],
    font: SERIF,
    radius: '0',
    more: `
& .page{box-shadow:0 2px 12px -6px #0006;border:1px solid var(--line)}
& .top{border-block:1px solid;border-top:5px double;padding:.7em 0;text-align:center}
& .top .meta{justify-content:center}
& .top h1,& .hero h1{font-size:2.5em;font-weight:900;letter-spacing:.04em}
& .hero{border-block:5px double;padding:1.2em 0}
& .sec.l1>.hd,& .home .hd{border-bottom:3px solid;font-weight:900}
& .body p{text-align:justify}
& img:not(.zoom img){filter:grayscale(1) contrast(1.05)}`,
  },
};

const tints = (i: 0 | 1): string =>
  Object.entries(TINT_COLORS)
    .map(([t, v]) => `& [data-tint=${t}],& [data-marker=${t}]{--k:${v[i]}}`)
    .join('');

const BASE = `
&{container:lw/inline-size;min-height:100%;padding:14px;box-sizing:border-box;background:var(--bg);color:var(--ink);font:16px/1.85 var(--font);overflow-wrap:anywhere;text-align:left;-webkit-text-size-adjust:100%}
& *,& *::before,& *::after{box-sizing:border-box}
& h1,& h2,& h3,& h4,& p,& ul,& ol,& figure,& blockquote{margin:0;padding:0;font:inherit}
& a{color:var(--link);text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--link) 45%,transparent);text-underline-offset:3px}
& ul{list-style:disc}
& ol{list-style:decimal}
& a:hover{text-decoration-color:currentColor}
& a.new{color:var(--none);text-decoration-style:dashed}
& a.ext::after{content:"↗";font-size:.75em;margin-left:.15em}
& button,& input,& summary{font:inherit;color:inherit}
& :focus-visible{outline:2px solid var(--link);outline-offset:2px}
& main:focus-visible{outline:none}
& img{max-width:100%}
& .lost{visibility:hidden}

& .bar{display:flex;align-items:center;gap:12px;max-width:1240px;margin:0 auto 14px;padding:8px 14px;background:var(--paper);border:1px solid var(--line);border-radius:var(--r)}
& .brand{flex:1;min-width:0;font-weight:700;font-size:1.1em;color:var(--ink);text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
& .find{width:min(15em,40%);padding:.25em .8em;background:var(--soft);border:1px solid var(--line);border-radius:var(--r)}
& .menu{padding:.25em .8em;background:var(--soft);border:1px solid var(--line);border-radius:var(--r);cursor:pointer}
& .cols{max-width:1240px;margin:auto}
& .side{display:none;padding:10px 14px;margin-bottom:14px;background:var(--paper);border:1px solid var(--line);border-radius:var(--r);font-size:.92em;line-height:1.6}
& .side.open{display:block}
& .side summary{padding:.35em 0;font-weight:700;cursor:pointer}
& .side summary small{margin-left:.5em;color:var(--mute);font-weight:400}
& .side ul{list-style:none;margin-bottom:.4em}
& .side li a{display:block;padding:.16em .6em;border-left:2px solid var(--line);color:var(--ink);text-decoration:none}
& .side li a:hover{background:var(--soft)}
& .side [aria-current]{border-color:var(--accent);color:var(--link);font-weight:700;background:var(--soft)}
& .tags{display:flex;flex-wrap:wrap;gap:.2em .7em}
@container lw (min-width:62rem){
& .menu{display:none}
& .cols{display:grid;grid-template-columns:220px minmax(0,1fr);gap:14px;align-items:start}
& .side{display:block;position:sticky;top:14px;max-height:calc(100vh - 28px);overflow-y:auto;margin:0}
}

& .page{max-width:1000px;margin:0 auto;padding:22px clamp(16px,4cqi,40px) 30px;background:var(--paper);border:1px solid var(--line);border-radius:var(--r)}
& .page::after,& .body::after{content:"";display:block;clear:both}
& .cover{position:relative;display:grid;place-items:end start;height:var(--h);max-height:70cqi;margin:-22px calc(-1*clamp(16px,4cqi,40px)) 22px;overflow:hidden;background:linear-gradient(120deg,var(--accent),color-mix(in srgb,var(--accent) 45%,#0b0d12));color:#fff}
& .cover:not(.plain)::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent,#000) 0 0/100% 130%;opacity:var(--dim)}
& .cover::before{content:"";position:absolute;z-index:1;inset:9px;border:1px solid #fff7;pointer-events:none}
& .cover>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
& .ct{position:relative;z-index:1;display:grid;gap:.1em;padding:24px clamp(24px,5cqi,48px);text-shadow:0 1px 3px #000a,0 0 18px #0008}
& .ct small{letter-spacing:.18em}
& .ct strong{font-size:clamp(1.7em,5.2cqi,2.9em);line-height:1.3;letter-spacing:.04em}
& .top{margin-bottom:16px}
& .top h1,& .hero h1{font-size:2em;font-weight:700;line-height:1.35}
& .meta{display:flex;flex-wrap:wrap;align-items:center;gap:.3em .8em;margin-top:.45em;font-size:.86em;color:var(--mute)}
& .chip{padding:.05em .85em;border-radius:var(--r);background:var(--accent);color:var(--accent-ink);text-decoration:none}
& .chip.lock{background:none;border:1px dashed var(--mute);color:var(--mute)}
& .tag{text-decoration:none}
& .date{margin-left:auto}

& .body>*+*,& .in>*+*,& .panel>div>*+*,& td>*+*,& li>*+*,& .about>*+*,& blockquote>*+*{margin-top:.7em}
& .hd{display:flex;align-items:center;gap:.5em;font-weight:700;line-height:1.5;scroll-margin-top:1em}
& .sec{margin-top:1.7em;scroll-margin-top:1em}
& .sec.l1>.hd,& .home .hd{padding-bottom:.25em;border-bottom:2px solid var(--accent);font-size:1.38em}
& .page>section{margin-top:1.9em;clear:both}
& .sec.l2>.hd{font-size:1.16em;border-bottom:1px solid var(--line)}
& .sec.l3>.hd{color:var(--mute)}
& .in{margin-top:.75em}
& .hd button{order:9;margin-left:auto;width:1.7em;height:1.7em;padding:0;background:none;border:0;border-radius:var(--r);color:var(--mute);cursor:pointer;font-size:.7em}
& .hd button::before{content:"";display:block;width:.55em;height:.55em;margin:-.25em auto 0;border:solid;border-width:0 2px 2px 0;rotate:45deg}
& .shut>.hd button::before{rotate:-45deg}
& .shut>.in{display:none}
& .no{color:var(--link);font-variant-numeric:tabular-nums}
& .toc{display:table;max-width:100%;margin:1em 0;padding:.6em 1.3em .7em 1em;background:var(--soft);border:1px solid var(--line);border-radius:var(--r);font-size:.94em}
& .toc summary{font-weight:700;cursor:pointer}
& .toc ol{list-style:none;padding-left:1em}
& .toc .no{margin-right:.6em}
& .toc ol ol{margin:0}
& .toc a{text-decoration:none}

& .info{width:100%;margin:0 0 20px;border:1px solid var(--line);border-radius:var(--r);background:var(--soft);font-size:.92em;line-height:1.65;overflow:hidden}
& .info header{display:grid;padding:.5em .8em;text-align:center;background:var(--head,var(--accent));color:var(--head-ink,var(--accent-ink))}
& .info header b{font-size:1.16em;letter-spacing:.05em}
& .info header small{opacity:.9}
& .info figure{padding:.5em;text-align:center}
& .info img{display:block;width:100%;height:auto;margin:auto;border-radius:calc(var(--r)*.6);cursor:zoom-in}
& .info figcaption,& .pic figcaption{margin-top:.3em;font-size:.88em;color:var(--mute)}
& .info table{width:100%;border-collapse:collapse}
& .info th,& .info td{padding:.4em .75em;border-top:1px solid var(--line);text-align:left;vertical-align:top}
& .info th{color:var(--mute);font-weight:700}
& .info .sub{text-align:center;color:var(--ink);background:color-mix(in srgb,var(--accent) 16%,var(--soft))}
& .info td>b{display:block;font-size:.9em;color:var(--mute)}
@container lw (min-width:40rem){
& .info.right{float:right;width:min(310px,42%);margin:0 0 18px 26px}
& .info.left{float:left;width:min(310px,42%);margin:0 26px 18px 0}
& .info.top figure img{width:auto;max-height:420px}
}

& .body ul,& .body ol:not(.time),& .notes ol{padding-left:1.6em}
& .toc ol{padding-left:1em!important}
& blockquote{padding:.1em 0 .1em 1.1em;border-left:4px solid var(--accent);color:color-mix(in srgb,var(--ink) 82%,var(--mute))}
& hr{margin:1.8em 0;border:0;border-top:1px solid var(--line)}
& .table{overflow-x:auto}
& .table table{width:100%;border-collapse:collapse;font-size:.95em}
& .table th,& .table td{min-width:4.5em;padding:.4em .75em;border:1px solid var(--line);text-align:left;vertical-align:top}
& .table th{background:var(--soft);font-weight:700}
& .pic{max-width:100%}
& .pic img{display:block;width:100%;height:auto;border-radius:var(--r);cursor:zoom-in}
& .pic figcaption{text-align:center}
& .pic.center{margin-inline:auto}
@container lw (min-width:34rem){
& .pic.left{float:left;margin:.3em 1.3em .8em 0}
& .pic.right{float:right;margin:.3em 0 .8em 1.3em}
}
@container lw (max-width:34rem){& .pic{width:100%!important}}
& .panel{border:1px solid color-mix(in srgb,var(--k) 48%,var(--line));border-radius:var(--r);background:color-mix(in srgb,var(--k) 7%,var(--paper));display:flow-root}
& [data-tint=none]{--k:var(--mute)}
& .panel>header,& .panel>summary{padding:.45em 1em;color:var(--k);filter:saturate(1.1)}
& .panel>summary{cursor:pointer}
& .panel small{margin-left:.8em;color:var(--mute)}
& .panel>div{padding:.2em 1em .8em}
& .panel>div:first-child{padding-top:.7em}
& .panel[open]>summary{border-bottom:1px dashed color-mix(in srgb,var(--k) 40%,transparent);margin-bottom:.5em}
& .secret{--k:var(--mute);border-style:dashed}
& span[data-tint]:not([data-tint=none]){color:var(--k)}
& span[data-marker]{padding:0 .1em;border-radius:2px;background:color-mix(in srgb,var(--k) 30%,transparent)}
& .t-sm{font-size:.82em}& .t-lg{font-size:1.3em}& .t-xl{font-size:1.8em;line-height:1.4}
& rt{font-size:.55em}
& .mask{border-radius:2px;cursor:pointer;transition:background .15s}
& .mask:not(.open){background:var(--ink);color:transparent;user-select:none}
& .mask:not(.open) *{color:transparent!important;background:none!important;text-decoration:none;pointer-events:none}
& .mask.open{background:color-mix(in srgb,var(--ink) 12%,transparent)}
& .todo{color:var(--mute);font-style:normal;opacity:.85}
& sup{position:relative;font-size:.72em;line-height:0}
& sup a{padding:0 .25em;text-decoration:none}
& sup a::before{content:"["}& sup a::after{content:"]"}
& .pop{position:absolute;z-index:5;bottom:1.4em;left:-1em;width:max-content;max-width:min(20em,70cqi);padding:.6em .9em;border:1px solid var(--line);border-radius:var(--r);background:var(--paper);box-shadow:0 8px 24px -8px #000a;color:var(--ink);font-size:1.25em;line-height:1.6}
& .notes{margin-top:2em;padding-top:.6em;border-top:1px solid var(--line);font-size:.9em;color:var(--mute)}
& .notes h2,& .rel h2{font-weight:700}
& .rel{display:grid;gap:.6em;clear:both;margin-top:2em;padding:.9em 1.1em;border-radius:var(--r);background:var(--soft);font-size:.92em}
@container lw (min-width:40rem){& .rel{grid-auto-flow:column;grid-auto-columns:1fr}}

& .time b{color:var(--link);text-align:right;max-width:9em}
& .time{display:grid;grid-template-columns:auto 1fr;list-style:none;padding-left:.4em}
& .time li{display:grid;margin:0;padding-bottom:.9em;grid-column:1/-1;grid-template-columns:subgrid;column-gap:2em}
& .time span{position:relative;margin:0}
& .time li>span::before{content:"";position:absolute;left:-1.32em;top:.6em;width:.62em;height:.62em;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px var(--paper)}
& .time li>span::after{content:"";position:absolute;left:-1.05em;top:1.3em;bottom:-1.3em;width:1.5px;background:var(--line)}
& .time li:last-child>span::after{display:none}

& .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,235px),1fr));gap:10px;margin-top:.9em}
& .card{display:flex;align-items:center;gap:12px;min-width:0;padding:9px;border:1px solid var(--line);border-radius:var(--r);background:var(--soft);color:var(--ink);text-decoration:none;line-height:1.45;transition:border-color .15s,translate .15s}
& .card:hover{border-color:var(--accent);translate:0 -2px}
& .th{flex:none;display:grid;place-items:center;width:64px;height:64px;overflow:hidden;border-radius:calc(var(--r)*.7);background:color-mix(in srgb,var(--accent) 20%,var(--paper))}
& .th img{width:100%;height:100%;object-fit:cover}
& .th.no{font-size:1.7em;font-weight:700;color:var(--link)}
& .ci{min-width:0;display:grid}
& .ci b{overflow:hidden;text-overflow:ellipsis}
& .ci small{color:var(--mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
& .groups{display:grid;grid-template-columns:minmax(0,1fr);gap:1.9em 28px;margin-top:1.9em}
@container lw (min-width:46rem){& .groups{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:dense}& .groups section:not(.half){grid-column:1/-1}}
& .hero{padding:.6em 0 1em;text-align:center}
& .hero h1{font-size:clamp(1.8em,6cqi,2.8em)}
& .hero p{color:var(--mute)}
& .about{max-width:46em;margin:0 auto}
& .more{display:inline-block;margin-top:.7em}
& button.more{margin:0;padding:0;background:none;border:0;color:var(--link);cursor:pointer;text-decoration:underline;text-underline-offset:3px}
& .recent,& .hits{list-style:none;margin-top:.7em}
& .recent li{display:flex;gap:1em;justify-content:space-between;padding:.25em 0;border-bottom:1px dotted var(--line)}
& .recent small,& .hits small{color:var(--mute)}
& .hits li{display:grid;padding:.6em 0;border-bottom:1px solid var(--line)}
& mark{background:color-mix(in srgb,var(--accent) 35%,transparent);color:inherit}
& .maps{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:12px;margin-top:.9em}
& .maps a{display:grid;padding:8px;border:1px solid var(--line);border-radius:var(--r);background:var(--soft);color:var(--ink);text-decoration:none}
& .maps a:hover{border-color:var(--accent)}
& .maps span{display:block;overflow:hidden;border-radius:calc(var(--r)*.7);pointer-events:none}
& .maps small{color:var(--mute)}
& svg{display:block;width:100%;height:auto}

& .chart{clear:both;margin-top:.8em}
& .pan{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r)}
@container lw (max-width:40rem){& .pan svg{width:auto;height:min(60vh,540px);max-width:none}}
& .chart figcaption{display:flex;flex-wrap:wrap;gap:0 1em;margin-top:.4em;font-weight:700}
& .only .chart figcaption b{display:none}
& .chart figcaption small{color:var(--mute);font-weight:400}
& .n,& .e{transition:opacity .2s}
& .n{cursor:pointer;outline:none}
& .n:focus-visible{filter:drop-shadow(0 0 5px var(--link)) drop-shadow(0 0 2px var(--link))}
& .dim{opacity:.13}
& .who:not(:empty){margin-top:.6em;padding:.7em 1em;border:1px solid var(--line);border-radius:var(--r);background:var(--soft)}
& .who p{display:flex;flex-wrap:wrap;align-items:center;gap:.2em 1.2em}
& .who .more{margin:0;font-size:.92em}
& .who ul{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:.1em 1em}
& .who i{font-style:normal;display:inline-block;width:1.6em;color:var(--mute)}
& .who small{margin-left:.7em;color:var(--mute)}

& .abi{display:flow-root;max-width:420px;margin-inline:auto;padding:.7em 1em;border:1px solid var(--line);border-radius:var(--r);background:var(--soft)}
& .abi figcaption{text-align:center;font-weight:700}
& .abi text{fill:var(--ink);font-size:15px;font-family:var(--font)}
& .abi .v{fill:var(--link);font-weight:700}
& .ring{fill:none;stroke:var(--line)}
& .rim{fill:var(--paper);stroke:var(--mute)}
& .bars{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.3em .8em;margin-top:.4em}
& .bt{display:grid;gap:2px;padding:2px;border-radius:99px;background:var(--paper);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden}
& .bt i{display:block;height:9px;border-radius:99px}
& .bv{color:var(--link);font-weight:700;font-variant-numeric:tabular-nums}
& .key{display:flex;flex-wrap:wrap;justify-content:center;gap:.2em 1.2em;margin-top:.3em!important;font-size:.9em}
& .key i{display:inline-block;width:.8em;height:.8em;margin-right:.4em;border-radius:2px}

& .zoom{max-width:94vw;max-height:94vh;margin:auto;padding:0;border:0;background:none;overflow:visible}
& .zoom::backdrop{background:#000c}
& .zoom img{display:block;max-width:92vw;max-height:86vh;border-radius:6px}
& .zoom button{display:block;margin:10px auto 0;padding:.3em 1.4em;border:1px solid #fff8;border-radius:99px;background:#111;color:#fff;cursor:pointer}
@media (prefers-reduced-motion:reduce){& *{transition:none!important}}
@media print{&{background:none!important;padding:0}& .bar,& .side,& .hd button{display:none!important}& .page{border:0;box-shadow:none;max-width:none}& .shut>.in{display:block}}
`;

export function wikiCss(selector: string, d: Pick<WikiDoc, 'theme' | 'accent' | 'font'>): string {
  const t = LOOKS[d.theme];
  const [bg, paper, ink, mute, line, soft, own] = t.c;
  const accent = d.accent || own;
  /* 自己挑的主色拿來當字的顏色時，往字的顏色靠一點，才看得清楚 */
  const link = d.accent ? `color-mix(in srgb,${accent} 58%,${ink})` : accent;
  const font = d.font === 'theme' ? (t.font ?? SANS) : FACES[d.font];
  const vars = `&{color-scheme:${t.dark ? 'dark' : 'light'};--bg:${bg};--paper:${paper};--ink:${ink};--mute:${mute};--line:${line};--soft:${soft};--accent:${accent};--accent-ink:${inkOn(accent)};--link:${link};--none:${t.dark ? '#ff8f86' : '#b3261e'};--font:${font};--r:${t.radius ?? '6px'}}`;
  return `${vars}${BASE}${tints(t.dark ? 0 : 1)}${t.more ?? ''}`.replaceAll('&', selector);
}
/** 挑樣式時的小樣 */
export const themeSwatch = (
  t: Theme,
): { bg: string; paper: string; ink: string; accent: string; font: string } => {
  const [bg, paper, ink, , , , accent] = LOOKS[t].c;
  return { bg, paper, ink, accent, font: LOOKS[t].font ?? SANS };
};
/** 匯出的網頁整頁的底色 */
export const pageCss = (d: Pick<WikiDoc, 'theme'>): string =>
  `html,body{margin:0;min-height:100%}body{background:${LOOKS[d.theme].c[0]}}body>div{min-height:100vh}`;
