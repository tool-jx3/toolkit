/**
 * 場景畫面的樣式：共同的排版＋目前風格的那一段。全部以 `.tks`（1920 × 1080 的舞台）為範圍，畫面頁、離線包、預覽（Shadow DOM）、
 * PNG 用的是同一份字串。
 *
 * - 進場的動畫只放在 `.in`；舞台有 `data-settled` 時不跑（預覽改字時不會每個字都重跑一次進場）。
 * - 舞台 `data-motion="off"` 時全部的動畫都不跑；所以每個元素沒有動畫時就是完成的樣子。
 *   不看系統設定的「減少動態」：畫面是給觀眾看的，不跟主播的電腦（規格 D16；預覽照系統設定，在 Preview.tsx）。
 * - 一行的字都有最大寬度；放不下時由 fit.ts 縮小。上面那一列左右兩邊平分剩下的寬度，短的那邊用不到的給另一邊。
 * - 不用 color-mix、:has()、巢狀的寫法（OBS 30 以前的瀏覽器核心看不懂；規格 D4）。
 */
import { groundCss, magicalPin } from './art';
import { blend, contrast, facesOf, familyList, LOOKS, type Paint, paintOf, veil } from './looks';
import type { LookId, SceneSpec } from './spec';

const COMMON_CSS = `
.tks{position:relative;width:1920px;height:1080px;overflow:hidden;color:var(--ink);font:var(--wb) 28px/1.3 var(--fb);letter-spacing:0;text-align:left;-webkit-font-smoothing:antialiased}
.tks *,.tks *::before,.tks *::after{box-sizing:border-box;margin:0;padding:0}
.tks .ly{position:absolute;left:0;top:0;width:1920px;height:1080px}
.tks .one,.tks .cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tks .art,.tks .photo{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden}
.tks .photo{object-fit:cover}
.tks .back,.tks .cover{background:var(--back);overflow:hidden}
.tks .glow{position:absolute;width:1300px;height:1300px;border-radius:50%;animation:tksDrift 19s ease-in-out infinite alternate}
.tks .glow.late{animation-duration:25s;animation-direction:alternate-reverse}
.tks .mid{position:absolute;left:0;top:0;width:1920px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;text-align:center}
.tks .mid>*{flex:none}
.tks .kick{font:var(--wb) 36px/1.3 var(--fb);max-width:var(--room);letter-spacing:.24em;margin-right:-.24em;color:var(--sub-ink)}
.tks .title{max-width:var(--room);font-family:var(--ft);font-weight:var(--wt);line-height:1.16;white-space:nowrap;color:var(--ink)}
.tks .about{display:flex;align-items:baseline;gap:.5em;max-width:var(--room)}
.tks .about>*{flex:none}
.tks .about.cut>.one{flex:0 1 auto;min-width:0}
.tks .about small{font-size:.7222em;color:var(--soft)}
.tks .about i{width:2px;height:.78em;background:var(--sub);align-self:center}
.tks .line{color:var(--soft);max-width:var(--room)}
.tks .count{max-width:var(--room);font-family:var(--fd);font-weight:var(--wd);line-height:1.1;font-variant-numeric:lining-nums tabular-nums;color:var(--ink);white-space:nowrap}
.tks .count.done{font-family:var(--ft);font-weight:var(--wt);color:var(--main-ink);animation:tksPulse 1.8s ease-in-out infinite}
.tks .cast{display:flex;flex-wrap:wrap;justify-content:center;gap:14px 16px;width:min(1600px,calc(var(--room) + 120px));margin-top:10px}
.tks .who{display:flex;align-items:center;gap:14px;min-width:200px;max-width:376px;padding:10px 20px 10px 12px;text-align:left;background:var(--plate);border:2px solid var(--edge);border-radius:var(--r)}
.tks .who>div{min-width:0}
.tks .who b,.tks .plate b{display:block;font-weight:var(--wb);line-height:1.25}
.tks .who small{display:block;font-size:20px;line-height:1.3;color:var(--soft)}
.tks .face{flex:none;width:64px;height:64px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:3px solid var(--main)}
.tks .role{flex:none;padding:3px 10px;border-radius:var(--rs);background:var(--sub);color:var(--on-sub);font:var(--wb) 20px/1.3 var(--fb);letter-spacing:.04em}
.tks .role.lead{background:var(--main);color:var(--on-main)}
.tks .foot{position:absolute;left:120px;right:120px;bottom:52px;display:flex;flex-wrap:wrap;justify-content:center;gap:12px 16px}
.tks .link{display:inline-flex;align-items:center;gap:12px;height:50px;padding:0 20px;border-radius:var(--r);background:var(--plate);border:2px solid var(--edge);font-size:25px;white-space:nowrap}
.tks .link svg{flex:none;width:26px;height:26px;color:var(--main-ink)}
.tks .link small{flex:none;font-size:19px;color:var(--soft)}
.tks .link span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.tks .foot .link{max-width:calc(50% - 12px)}
.tks .deco>svg{display:block}
.tks .meter{display:flex;align-items:flex-end;gap:7px;height:44px}
.tks .meter i{width:9px;border-radius:5px;background:linear-gradient(var(--sub),var(--main));transform-origin:50% 100%;animation:tksMeter 1s ease-in-out infinite alternate}
.tks .box{position:absolute;border:4px solid var(--main);border-radius:var(--r)}
.tks .box>.shot{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%;border-radius:calc(var(--r) - 4px)}
.tks .k{position:absolute;display:none;width:36px;height:36px;border:0 solid var(--sub)}
.tks .plate{position:absolute;display:flex;align-items:center;gap:10px;padding:0 12px;background:var(--plate);border-radius:var(--rs);overflow:hidden}
.tks .plate>div{min-width:0;flex:1}
.tks .plate small{display:block;line-height:1.25;color:var(--soft)}
.tks .plate .role{padding:2px 7px;font-size:17px}
.tks .chat{background:var(--pane)}
.tks .chat h2{position:absolute;left:0;top:0;right:0;height:40px;padding:0 16px;font:var(--wb) 21px/40px var(--fb);letter-spacing:.1em;color:var(--on-main);background:var(--main);border-radius:calc(var(--r) - 4px) calc(var(--r) - 4px) 0 0}
.tks .board{border-width:3px;border-color:var(--edge2)}
.tks .head{position:absolute;display:flex;gap:24px}
.tks .head>*,.tks .tag>.one{flex:1 1 0;min-width:0;max-width:max-content}
.tks .tag{height:60px;display:flex;align-items:center;gap:16px;padding:0 26px 0 14px;background:var(--plate);border:2px solid var(--edge);border-radius:var(--r);font-size:28px;white-space:nowrap}
.tks .tag.plain{padding-left:24px}
.tks .tag b{font-family:var(--ft);font-weight:var(--wt)}
.tks .tag i{flex:none;width:2px;height:26px;background:var(--sub)}
.tks .tag span{font-size:25px}
.tks .air{flex:none;display:inline-flex;align-items:center;gap:8px;padding:0 13px;height:36px;border-radius:var(--rs);background:#c81e2c;color:#fff;font:700 21px/36px 'Noto Sans TC',sans-serif;letter-spacing:.06em}
.tks .air::before{content:'';width:11px;height:11px;border-radius:50%;background:#fff;animation:tksPulse 2s ease-in-out infinite}
.tks .right{height:60px;margin-left:auto;display:flex;gap:14px;align-items:center;justify-content:flex-end}
.tks .turns{display:grid;grid-template-columns:minmax(0,auto);justify-items:end;min-width:0}
.tks .turns .link{grid-area:1/1;max-width:100%;height:60px;opacity:0;visibility:hidden}
.tks .turns .link.on{opacity:1;visibility:visible;animation:tksSwap .5s ease-out both}
.tks .clock{flex:none;height:60px;display:flex;align-items:center;gap:12px;padding:0 22px;background:var(--plate);border:2px solid var(--edge);border-radius:var(--r);white-space:nowrap}
.tks .clock b{font-family:var(--fd);font-weight:var(--wd);font-size:34px;font-variant-numeric:lining-nums tabular-nums;line-height:1}
.tks .clock small{font-size:21px;color:var(--soft)}
.tks .topic{position:absolute;display:flex;align-items:stretch;border-radius:var(--rs);overflow:hidden;background:var(--plate);white-space:nowrap;font-size:26px;line-height:46px}
.tks .topic b{flex:none;padding:0 16px;background:var(--sub);color:var(--on-sub);font-weight:var(--wb)}
.tks .topic span{padding:0 22px 0 16px}
.tks .in{animation:tksIn .8s cubic-bezier(.2,.8,.2,1) both}
.tks .d1{animation-delay:.1s}.tks .d2{animation-delay:.2s}.tks .d3{animation-delay:.3s}.tks .d4{animation-delay:.4s}
.tks[data-settled] .in{animation:none}
@keyframes tksIn{from{opacity:0;transform:translateY(34px)}}
@keyframes tksSwap{from{opacity:0;transform:translateY(14px)}}
@keyframes tksPulse{50%{opacity:.35}}
@keyframes tksMeter{from{transform:scaleY(.18)}}
@keyframes tksDrift{to{transform:translate(300px,190px) scale(1.12)}}
`;

const STILL = `
.tks[data-motion="off"] *,.tks[data-motion="off"] *::before,.tks[data-motion="off"] *::after{animation:none!important}
`;

/** 四個角的裝飾：顯示、離框的距離、線的粗細 */
const corners = (off: number, w: number, size: number, extra = '') => `
.tks .k{display:block;width:${size}px;height:${size}px;${extra}}
.tks .k.tl{left:${off}px;top:${off}px;border-left-width:${w}px;border-top-width:${w}px}
.tks .k.tr{right:${off}px;top:${off}px;border-right-width:${w}px;border-top-width:${w}px}
.tks .k.bl{left:${off}px;bottom:${off}px;border-left-width:${w}px;border-bottom-width:${w}px}
.tks .k.br{right:${off}px;bottom:${off}px;border-right-width:${w}px;border-bottom-width:${w}px}`;

/** 各風格自己的樣式。調查檔案的標題要窄一點：左上有迴紋針、右上有印章 */
function lookCss(look: LookId, p: Paint): string {
  switch (look) {
    case 'tome':
      return `
.tks .title{color:${blend(p.ink, p.main, 0.35)};letter-spacing:.05em;margin-right:-.05em;text-shadow:0 2px 0 ${veil('#ffffff', 0.5)}}
.tks .count{color:var(--main-ink)}
.tks .foot{bottom:92px;left:220px;right:220px}
.tks .turn{position:absolute;animation:tksTurn 160s linear infinite}
.tks .box{border:9px double ${blend(p.sub, p.ground, 0.12)}}
.tks .who,.tks .link,.tks .clock,.tks .tag{border:5px double var(--edge2)}
.tks .board{border:7px double var(--edge2)}
${corners(-13, 0, 15, `background:${p.main};transform:rotate(45deg);border-radius:0`)}
.tks .chat h2{color:var(--main-ink);background:none;border-bottom:2px solid var(--edge2);border-radius:0;text-align:center}
.tks .plate{border:1px solid var(--edge2);border-top:0}
@keyframes tksTurn{to{transform:rotate(360deg)}}`;
    case 'abyss':
      return `
.tks .title{letter-spacing:.08em;margin-right:-.08em;text-shadow:0 0 34px ${veil(p.main, 0.5)}}
.tks .count{letter-spacing:.04em;margin-right:-.04em}
.tks .shaft{position:absolute;top:0;opacity:.9;animation:tksShaft 9s ease-in-out infinite alternate}
.tks .bubble{position:absolute;border:2px solid ${veil(p.ink, 0.4)};border-radius:50%;background:radial-gradient(circle at 34% 34%,${veil(p.ink, 0.6)} 0 13%,transparent 16%);animation:tksRise 14s linear infinite}
.tks .weed{position:absolute;bottom:-10px;transform-origin:50% 100%;animation:tksSway 9s ease-in-out infinite alternate}
.tks .weed.west{left:-10px}
.tks .weed.east{right:-10px;animation-delay:-4s}
.tks .rings{position:absolute;left:428px;top:-32px;opacity:.3;animation:tksRing 7s ease-in-out infinite}
.tks .tide{width:320px;height:24px;overflow:hidden;display:flex}
.tks .tide svg{flex:none;animation:tksTide 9s linear infinite}
.tks .box{border-width:2px;box-shadow:0 0 0 6px ${veil(p.ground, 0.55)},0 0 0 8px ${veil(p.sub, 0.75)}}
.tks .board{box-shadow:none}
.tks .plate{margin-top:9px}
.tks .chat h2{color:var(--main-ink);background:${veil(p.main, 0.16)};border-bottom:2px solid ${veil(p.main, 0.6)}}
@keyframes tksShaft{from{opacity:.3}to{opacity:1;transform:translateX(36px)}}
@keyframes tksRise{0%{opacity:0;transform:translateY(120px)}15%{opacity:1}80%{opacity:.8}100%{opacity:0;transform:translateY(-560px)}}
@keyframes tksSway{from{transform:skewX(-3deg)}to{transform:skewX(3deg)}}
@keyframes tksRing{50%{opacity:.12}}
@keyframes tksTide{to{transform:translateX(-480px)}}`;
    case 'terminal':
      return `
.tks .mid{align-items:flex-start;text-align:left;padding-left:150px;transform-origin:150px 50%}
.tks .kick{letter-spacing:.06em;margin:0}
.tks .kick::before{content:'> ';color:var(--main)}
.tks .title{color:var(--main-ink);text-shadow:0 0 26px ${veil(p.main, 0.55)}}
.tks .title::after{content:'';display:inline-block;width:.52em;height:.86em;margin-left:.16em;vertical-align:-.08em;background:var(--main);animation:tksCaret 1.1s steps(1) infinite}
.tks .count{color:var(--sub-ink);text-shadow:0 0 22px ${veil(p.sub, 0.45)}}
.tks .cast{justify-content:flex-start;gap:12px 14px}
.tks .foot{left:150px;justify-content:flex-start}
.tks .load{display:flex;gap:6px}
.tks .load i{width:16px;height:22px;background:var(--main);animation:tksLoad 7.2s steps(1) infinite}
.tks .blip{animation:tksPulse 3.1s steps(2) infinite}
.tks .back::after{content:'';position:absolute;left:0;top:0;width:100%;height:100%;background:repeating-linear-gradient(0deg,rgba(0,0,0,.3) 0 2px,transparent 2px 5px)}
.tks .beam{position:absolute;left:0;top:0;width:1920px;height:190px;background:linear-gradient(180deg,transparent,${veil(p.main, 0.09)});animation:tksBeam 8s linear infinite}
.tks .box{border-width:2px;border-color:${veil(p.main, 0.55)}}
${corners(-4, 6, 30, 'border-color:var(--main)')}
.tks .chat h2{color:var(--main-ink);background:none;border-bottom:2px solid ${veil(p.main, 0.55)};letter-spacing:.04em}
.tks .chat h2::before{content:'> '}
.tks .role{background:none;color:var(--sub-ink);padding:0;letter-spacing:0}
.tks .role::before{content:'['}.tks .role::after{content:']'}
.tks .role.lead{background:none;color:var(--main-ink)}
.tks .plate .role{padding:0}
.tks .topic b{background:none;color:var(--sub-ink);padding-right:0}
.tks .topic b::after{content:' >'}
@keyframes tksCaret{50%{opacity:0}}
@keyframes tksLoad{0%{opacity:.18}8%{opacity:1}92%{opacity:1}100%{opacity:.18}}
@keyframes tksBeam{from{transform:translateY(-200px)}to{transform:translateY(1090px)}}`;
    case 'dossier':
      return `
.tks .mid{padding:46px 60px 0 150px}
.tks .kick{position:absolute;left:108px;top:56px;max-width:512px;letter-spacing:.06em;margin:0;color:var(--ink)}
.tks .title{max-width:1040px;letter-spacing:.03em;margin-right:-.03em}
.tks .count{color:${blend(p.ink, p.sub, 0.6)}}
.tks .who,.tks .link{background:none;border:0;border-bottom:3px solid var(--edge2);border-radius:0}
.tks .foot{bottom:112px;left:300px;right:220px}
.tks .link{height:44px;padding:0 10px}
.tks .right .link{padding:0 18px;background:var(--plate);border:2px solid var(--edge);border-radius:4px}
.tks .face{border-radius:3px;border:4px solid #fffdf6;box-shadow:0 2px 8px rgba(0,0,0,.35)}
.tks .stamp{position:absolute;right:214px;top:166px;padding:5px 20px 7px;border:6px solid ${p.main};border-radius:14px;color:${p.main};font:900 46px/1.15 'Noto Serif TC',serif;letter-spacing:.16em;transform:rotate(9deg);opacity:.72}
.tks .box{border:9px solid #fbf6e8;border-radius:4px;box-shadow:0 5px 16px rgba(0,0,0,.45)}
.tks .box::before{content:'';position:absolute;left:50%;top:-25px;width:112px;height:32px;margin-left:-56px;background:rgba(238,224,170,.86);transform:rotate(-2.4deg);box-shadow:0 1px 4px rgba(0,0,0,.25)}
.tks .board{border:6px solid #fbf6e8}
.tks .board::before{display:none}
.tks .plate{background:#fbf6e8;border-radius:0 0 4px 4px}
.tks .chat{box-shadow:0 5px 16px rgba(0,0,0,.35)}
.tks .chat h2{color:var(--main-ink);background:none;border-bottom:2px solid ${veil(p.main, 0.5)};border-radius:0}
.tks .box>.shot{border-radius:0}`;
    case 'neon':
      return `
.tks .title{background:linear-gradient(100deg,${p.ink} 18%,${p.main} 50%,${p.ink} 82%) 60% 0/250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;animation:tksShine 7s linear infinite}
.tks .title.in{animation:tksIn .8s cubic-bezier(.2,.8,.2,1) both,tksShine 7s linear infinite}
.tks[data-settled] .title.in{animation:tksShine 7s linear infinite}
.tks .count{text-shadow:0 0 38px ${veil(p.main, 0.8)}}
.tks .box{box-shadow:0 0 0 2px ${veil(p.ground, 0.7)},0 0 34px ${veil(p.main, 0.7)},inset 0 0 26px ${veil(p.main, 0.35)}}
.tks .board{box-shadow:0 0 22px ${veil(p.main, 0.4)}}
.tks .cam::after{content:'';position:absolute;left:-4px;top:-4px;right:-4px;bottom:-4px;border:4px solid var(--sub);border-radius:var(--r);box-shadow:0 0 40px ${veil(p.sub, 0.7)};animation:tksGlow 4s ease-in-out infinite alternate;opacity:0}
${corners(-11, 5, 28, 'border-color:var(--ink)')}
.tks .plate{margin-top:14px}
@keyframes tksShine{from{background-position:100% 0}to{background-position:-150% 0}}
@keyframes tksGlow{to{opacity:1}}`;
    case 'sunset':
      return `
.tks .title{background:linear-gradient(100deg,${p.sub},${p.main} 52%,${p.sub});-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
.tks .cloud{position:absolute;height:16px;border-radius:8px;background:${veil(blend(p.main, '#ffffff', 0.35), 0.28)};animation:tksCloud 24s ease-in-out infinite alternate}
.tks .box{border-color:${p.main};box-shadow:0 0 0 4px ${veil(p.ground, 0.45)},0 0 30px ${veil(p.sub, 0.5)}}
.tks .cam::after{content:'';position:absolute;left:24px;right:24px;bottom:-4px;height:4px;background:${p.sub}}
.tks .board{box-shadow:none}
.tks .plate{margin-top:8px;border-radius:14px}
@keyframes tksCloud{to{transform:translateX(150px)}}`;
    case 'mono':
      return `
.tks .title{letter-spacing:.02em;margin-right:-.02em}
.tks .meter i{background:var(--ink);border-radius:0}
.tks .tape{position:absolute;left:-30px;width:1980px;height:62px;overflow:hidden;background:var(--main);color:var(--on-main);font:var(--wt) 32px/62px var(--ft);white-space:nowrap}
.tks .tape.a{top:64px;transform:rotate(-1.6deg)}
.tks .tape.b{bottom:-14px;transform:rotate(1deg)}
.tks .tape span{display:inline-block;padding-right:56px;animation:tksTape 46s linear infinite}
.tks .tape.b span{animation-direction:reverse}
.tks .foot{bottom:84px}
.tks .who,.tks .link,.tks .clock,.tks .tag{border-color:var(--main)}
@keyframes tksTape{to{transform:translateX(-100%)}}`;
    case 'retro':
      return `
.tks .title{color:var(--main);text-shadow:7px 7px 0 ${blend(p.sub, p.ground, 0.15)}}
.tks .count{color:var(--sub-ink)}
.tks .blink{animation:tksCaret 2.6s steps(1) infinite}
.tks .meter i{border-radius:0;background:var(--main)}
.tks .back::after{content:'';position:absolute;left:0;top:0;width:100%;height:100%;background:repeating-linear-gradient(0deg,rgba(0,0,0,.25) 0 2px,transparent 2px 5px)}
.tks .box,.tks .who,.tks .link,.tks .clock,.tks .tag{border:0;border-radius:0;box-shadow:0 -6px 0 0 var(--main),0 6px 0 0 var(--main),-6px 0 0 0 var(--main),6px 0 0 0 var(--main)}
.tks .who,.tks .link,.tks .clock,.tks .tag{box-shadow:0 -4px 0 0 var(--edge2),0 4px 0 0 var(--edge2),-4px 0 0 0 var(--edge2),4px 0 0 0 var(--edge2)}
.tks .cast{gap:22px 24px}
.tks .foot{gap:20px 24px;bottom:120px}
.tks .plate{margin-top:10px}
.tks .face{border-radius:0}
.tks .clock b{font-size:26px}
.tks .foot .link,.tks .who{background:${p.ground}}
@keyframes tksCaret{50%{opacity:0}}`;
    case 'magical':
      return `
.tks .title{color:var(--main-ink);letter-spacing:.03em;margin-right:-.03em;text-shadow:-5px 0 0 #fff,5px 0 0 #fff,0 -5px 0 #fff,0 5px 0 #fff,-4px -4px 0 #fff,4px -4px 0 #fff,-4px 4px 0 #fff,4px 4px 0 #fff,0 11px 0 ${veil(p.sub, 0.45)}}
.tks .count{color:var(--sub-ink);text-shadow:-4px 0 0 #fff,4px 0 0 #fff,0 -4px 0 #fff,0 4px 0 #fff}
.tks .foot{bottom:78px;left:150px;right:150px}
.tks .spin{position:absolute;animation:tksTurn 140s linear infinite}
.tks .glint{position:absolute;animation:tksGlint 3s ease-in-out infinite}
.tks .bowtie{position:absolute}
.tks .bowtie svg{display:block}
.tks .who,.tks .link,.tks .clock,.tks .tag{background:${veil('#ffffff', 0.92)};border:4px solid ${blend(p.main, '#ffffff', 0.45)}}
.tks .box{border:7px solid #fff;box-shadow:0 0 0 5px ${p.main},0 0 24px ${veil(p.main, 0.45)},inset 0 0 0 3px ${blend(p.main, '#ffffff', 0.5)}}
.tks .board{box-shadow:0 0 0 5px ${p.main},inset 0 0 0 3px ${blend(p.main, '#ffffff', 0.5)}}
${corners(-23, 0, 46, 'background-repeat:no-repeat;background-size:contain')}
.tks .k.tl,.tks .k.br{background-image:${magicalPin('heart', p.main)}}
.tks .k.tr,.tks .k.bl{background-image:${magicalPin('glint', '#ffc13d')}}
.tks .plate{margin-top:12px;background:${veil('#ffffff', 0.94)};border:3px solid ${blend(p.main, '#ffffff', 0.45)}}
.tks .topic{border:3px solid #fff}
.tks .chat h2{text-align:center}
@keyframes tksTurn{to{transform:rotate(360deg)}}
@keyframes tksGlint{50%{opacity:.25;transform:scale(.55)}}`;
    default:
      return `
.tks .title{letter-spacing:-.01em}
.tks .panel{position:absolute;left:110px;right:110px;top:84px;bottom:84px;border-radius:56px;background:${veil('#ffffff', 0.07)};border:2px solid ${veil('#ffffff', 0.22)};box-shadow:0 30px 90px rgba(0,0,0,.35),inset 0 2px 0 ${veil('#ffffff', 0.2)}}
.tks .foot{bottom:124px;left:150px;right:150px}
.tks .box{border-width:3px;border-color:${blend(p.ink, p.main, 0.35)};box-shadow:0 10px 34px rgba(0,0,0,.35)}
.tks .board{box-shadow:none}
.tks .plate{margin-top:8px;border-radius:18px}
.tks .chat h2{color:var(--ink);background:${veil(p.main, 0.4)}}`;
  }
}

export function sceneCss(spec: SceneSpec): string {
  const p = paintOf(spec);
  const faces = facesOf(spec);
  const [r, rs] = LOOKS[spec.look].radius;
  /* 聊天區的底：聊天視窗的字疊在上面，淺色的風格要更不透明 */
  const pane = veil(p.ground, p.light ? 0.86 : 0.62);
  const vars: Record<string, string> = {
    main: p.main,
    sub: p.sub,
    ground: p.ground,
    ink: p.ink,
    soft: contrast(p.soft, p.ground) >= 4.5 ? p.soft : p.ink,
    'on-main': p.onMain,
    'on-sub': p.onSub,
    'main-ink': p.mainInk,
    'sub-ink': p.subInk,
    plate: veil(p.ground, 0.9),
    pane,
    edge: veil(p.ink, 0.2),
    edge2: veil(p.ink, 0.45),
    r: `${r}px`,
    rs: `${rs}px`,
    ft: familyList(faces.title, spec.look),
    fb: familyList(faces.body, spec.look),
    fd: familyList([faces.digits], spec.look),
    wt: String(faces.titleWeight),
    wb: String(faces.bodyWeight),
    wd: String(faces.digits.weight),
    back: groundCss(spec.look, p),
    room: `${LOOKS[spec.look].room}px`,
  };
  const root = Object.entries(vars)
    .map(([k, v]) => `--${k}:${v}`)
    .join(';');
  return `.tks{${root}}${COMMON_CSS}${lookCss(spec.look, p)}${STILL}`;
}
