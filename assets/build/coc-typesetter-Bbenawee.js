import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import"./preload-BonPLR5H.js";import{n as t,r as n}from"./shared-CPjkvWvE.js";import{i as r,t as i}from"./shared-CAquHkaB.js";import{Xt as a,Y as o,Zt as s,at as c,b as l,d as u,dn as d,f,kn as p,qt as m}from"./shared-DlQIcpZT.js";import{t as h}from"./chevron-up-DihA9FVY.js";import{t as g}from"./file-down-1vvA-1W5.js";import{t as _}from"./file-plus-corner-BF0cNdCN.js";import{V as v,t as y,x as b}from"./shared-CxHjRqcC.js";import{t as x}from"./printer-DrQZF2EN.js";import{C as S,Z as ee,i as C,l as w,o as T,s as te,w as E}from"./shared-BknAKJ5G.js";import{t as ne,u as D}from"./shared-BPnlbDMB.js";import{i as O,w as k}from"./shared-GqQMye0j.js";import{r as A,s as re}from"./units-BrPPBO1K.js";import{n as ie,t as ae}from"./marked.esm-D7ESuwj-.js";import{t as oe}from"./HighlightTextArea-a4pXb4I2.js";import{r as se}from"./derived-BEb6CwaU.js";import{t as ce}from"./investigator-DiEHOINU.js";import{_ as le,g as ue,h as de}from"./icons-Cj9GgVZW.js";import{a as et}from"./icons-common-B6xIe8jP.js";import{a as j}from"./shared-B6Qh7LIf.js";import{n as tt}from"./print-CdGndbqC.js";import{n as nt,t as rt}from"./flow-DicnJF3g.js";import{t as it}from"./purify.es-CUBQgpLp.js";import{t as at}from"./PagedViewport-B44a39Rg.js";var M=e(r(),1),ot=n(),st={A5:{top:18,bottom:18,side:16,fontPt:9,head:9},B5:{top:22,bottom:21,side:19,fontPt:9.5,head:11},A4:{top:25,bottom:23,side:22,fontPt:10.5,head:12}},N={mono:{ink:`#161616`,muted:`#6b6b6b`,accent:`#161616`,num:`#161616`,tint:`#efefef`,tint2:`#f6f6f6`,rule:`#c6c6c6`,rule2:`#8f8f8f`,"san-bg":`#e6e6e6`,"san-ink":`#161616`,warn:`#161616`,"cover-bg":`#ffffff`,"cover-ink":`#161616`,"cover-sub":`#6b6b6b`,"cover-line":`#bdbdbd`},antique:{ink:`#2b221c`,muted:`#7a6a5c`,accent:`#8a2e22`,num:`#8a2e22`,tint:`#f5ede2`,tint2:`#f9f4ed`,rule:`#dccdb9`,rule2:`#b39d82`,"san-bg":`#f3dfd8`,"san-ink":`#7d2618`,warn:`#8a2e22`,"cover-bg":`#efe5d3`,"cover-ink":`#2b221c`,"cover-sub":`#8a2e22`,"cover-line":`rgba(138,46,34,.35)`},night:{ink:`#1d2330`,muted:`#687186`,accent:`#233f6b`,num:`#a8832f`,tint:`#edf1f7`,tint2:`#f4f6f9`,rule:`#c9d1de`,rule2:`#94a3bb`,"san-bg":`#e3e9f3`,"san-ink":`#233f6b`,warn:`#a33a2c`,"cover-bg":`#141b2b`,"cover-ink":`#eef1f7`,"cover-sub":`#c9a85c`,"cover-line":`rgba(201,168,92,.4)`}},ct=(e,t)=>`book paper-${e.toLowerCase()} theme-${t}`,lt=`
.book{--serif:"Noto Serif TC","Source Han Serif TC","Songti TC","PMingLiU",serif;
  --sans:"Noto Sans TC","Source Han Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;
  color:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.book *,.book *::before,.book *::after{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
${Object.keys(st).map(e=>{let t=st[e],n=A[e];return`.book.paper-${e.toLowerCase()}{--pw:${n.w}mm;--ph:${n.h}mm;--mt:${t.top}mm;--mb:${t.bottom}mm;--ms:${t.side}mm;--fs:${t.fontPt}pt;--hd:${t.head}mm}`}).join(`
`)}
${Object.keys(N).map(e=>`.book.theme-${e}{${Object.entries(N[e]).map(([e,t])=>`--${e}:${t}`).join(`;`)}}`).join(`
`)}

/* 頁面 */
.book .page{position:relative;width:var(--pw);height:var(--ph);background:#fff;overflow:hidden;
  font-family:var(--serif);font-size:var(--fs);font-weight:400;line-height:1.8;contain:layout paint;text-align:left}
.book .page-head{position:absolute;top:var(--hd);left:var(--ms);right:var(--ms);display:flex;justify-content:space-between;align-items:baseline;gap:1em;
  padding-bottom:1mm;border-bottom:.4pt solid var(--rule);
  font-family:var(--sans);font-size:.72em;line-height:1.3;color:var(--muted);letter-spacing:.1em;white-space:nowrap;overflow:hidden}
.book .page-head span{overflow:hidden;text-overflow:ellipsis}
.book .ph-chap b{font-weight:700;color:var(--num);margin-right:.6em;letter-spacing:.04em}
.book .page-foot{position:absolute;bottom:calc(var(--hd) - 1mm);left:var(--ms);right:var(--ms);text-align:right;
  font-family:var(--sans);font-size:.8em;font-weight:700;line-height:1;color:var(--ink);font-variant-numeric:tabular-nums;letter-spacing:.06em}
.book .page.even .page-foot{text-align:left}
.book .page-body{position:absolute;top:var(--mt);bottom:var(--mb);left:var(--ms);right:var(--ms);overflow:hidden;
  text-align:justify;text-justify:inter-character;line-break:strict;word-break:normal;overflow-wrap:anywhere;hanging-punctuation:allow-end}
.book .page-body>:first-child{margin-top:0!important}
.book .page-body>:last-child{margin-bottom:0}

/* 內文 */
.book .page-body p{margin:0 0 .65em}
.book .page-body p.flow-last-line{text-align-last:justify}
.book .page-body p.flow-joined{margin-bottom:0}
.book .page-body ul,.book .page-body ol{margin:0 0 .65em;padding-left:1.5em}
/* 本站的基本樣式（Tailwind preflight）把清單符號拿掉、圖片改成區塊：紙面與列印文件都回到瀏覽器預設，量到的高度才會一樣（F57、F75） */
.book .page-body ul,.book .page-body ol{list-style:revert}
.book .page-body li::marker{color:var(--accent)}
.book .page-body li.flow-cont{list-style:none}
.book .page-body strong{font-family:var(--sans);font-weight:700}
.book .page-body em{font-style:normal;text-emphasis:filled dot;-webkit-text-emphasis:filled dot;
  text-emphasis-position:under right;-webkit-text-emphasis-position:under right}
.book .page-body a{color:inherit;text-decoration:none}
.book .page-body hr{border:0;border-top:.6pt solid var(--rule2);width:36%;margin:1.4em auto}
.book .page-body code{font-family:var(--sans);background:var(--tint2);padding:0 .25em;border-radius:2pt}
.book .page-body pre{font-family:var(--sans);background:var(--tint2);border-left:1.5pt solid var(--rule);padding:.6em .8em;white-space:pre-wrap;margin:0 0 .8em}
.book .page-body pre code{background:none;padding:0}
.book .page-body blockquote{margin:0 0 .65em;padding-left:1em;border-left:1.5pt solid var(--rule)}
.book .page-body img{max-width:100%;display:revert;vertical-align:revert}

/* 標題 */
.book .page-body h1,.book .page-body h2,.book .page-body h3,.book .page-body h4,.book .page-body h5,.book .page-body h6{
  font-family:var(--sans);font-weight:700;color:var(--ink);text-align:left;line-height:1.45}
.book .page-body h1{font-size:1.9em;margin:1.2em 0 .8em;text-align:center;letter-spacing:.08em}
.book .page-body h2{display:flex;align-items:center;gap:.55em;font-size:1.45em;margin:2em 0 1em;padding:.4em 0 .45em;
  border-top:2pt solid var(--accent);border-bottom:.5pt solid var(--rule2);letter-spacing:.06em}
.book .page-body h2 .ch-no{flex:none;min-width:1.9em;padding:.06em .3em;background:var(--accent);color:#fff;border-radius:1.5pt;
  font-size:.8em;line-height:1.35;text-align:center;letter-spacing:.04em;font-variant-numeric:tabular-nums}
.book .page-body h2 .ch-tx{flex:1;min-width:0}
.book .page-body h3{display:flex;align-items:baseline;gap:.5em;font-size:1.15em;margin:1.7em 0 .6em;padding-bottom:.15em;border-bottom:.6pt dotted var(--rule2)}
.book .page-body h3 .sc-mk{flex:none;width:.48em;height:.48em;background:var(--accent);transform:rotate(45deg);position:relative;top:-.1em}
.book .page-body h4{font-size:1.02em;margin:1.2em 0 .3em}
.book .page-body h5,.book .page-body h6{font-size:1em;margin:1em 0 .2em}

/* 技能、理智檢定 */
.book .skill{font-family:var(--sans);font-weight:700;color:var(--accent)}
.book .san{font-family:var(--sans);font-weight:700;font-size:.9em;color:var(--san-ink);background:var(--san-bg);
  border-bottom:.8pt solid var(--san-ink);padding:.05em .35em 0;border-radius:.2em .2em 0 0;white-space:nowrap}

/* 描述 */
.book .desc{margin:1.1em 0;padding:.5em 1em .65em;background:var(--tint);border-top:.8pt solid var(--accent);border-bottom:.8pt solid var(--accent)}
.book .desc-label{font-family:var(--sans);font-size:.72em;font-weight:700;letter-spacing:.3em;line-height:1.6;color:var(--accent);margin-bottom:.15em}
.book .desc-body>:last-child,.book .box-body>:last-child,.book .judge-body>:last-child{margin-bottom:0}

/* 檢定 */
.book .judge{margin:1em 0}
.book .judge-head{display:flex;align-items:baseline;gap:.45em;font-family:var(--sans);font-weight:700;line-height:1.6;text-align:left}
.book .judge-mark{flex:none;font-size:.62em;color:var(--accent);position:relative;top:-.1em}
.book .judge-body{margin:.2em 0 0 .25em;padding-left:1em;border-left:1pt dotted var(--rule2)}
.book .judge.flow-cont>.judge-body{margin-top:0}

/* 框 */
.book .box{margin:1.1em 0;padding:.6em 1em .7em}
.book .box-label{font-family:var(--sans);font-weight:700;font-size:.74em;letter-spacing:.22em;line-height:1.6;margin-bottom:.35em;color:var(--accent);text-align:left}
.book .box-kp{background:var(--tint2);border-left:3pt solid var(--accent)}
.book .box-pl{border:.8pt solid var(--ink);padding-top:0}
.book .box-pl>.box-label{margin:0 -1.35em .55em;padding:.3em 1.35em;background:var(--ink);color:#fff}
.book .box-note{background:var(--tint);border-radius:3pt}
.book .box-note>.box-label{color:var(--muted)}
.book .box-warn{border:.8pt solid var(--warn);border-top-width:3pt}
.book .box-warn>.box-label{color:var(--warn)}

/* 資料表 */
.book .page-body table{width:100%;border-collapse:collapse;margin:.9em 0 1.1em;font-size:.86em;line-height:1.5;border:.6pt solid var(--rule2)}
.book .page-body th{font-family:var(--sans);font-weight:700;color:var(--ink);background:var(--tint);padding:.36em .55em;border-bottom:.8pt solid var(--accent);letter-spacing:.04em}
.book .page-body th:not([align]){text-align:left}
.book .page-body td{padding:.32em .55em;border-bottom:.3pt solid var(--rule);vertical-align:top}
.book .page-body tbody tr:last-child td{border-bottom:0}

/* 標題區（沒有封面時） */
.book .titleblock{margin:0 0 2em;padding-bottom:1em;border-bottom:1.4pt solid var(--accent)}
.book .tb-title{font-family:var(--serif);font-weight:700;font-size:2.3em;line-height:1.35;letter-spacing:.06em;text-align:left}
.book .tb-sub{font-family:var(--sans);color:var(--muted);letter-spacing:.12em;margin-top:.3em;text-align:left}
.book .tb-author{font-family:var(--sans);letter-spacing:.1em;margin:.8em 0 1em;text-align:left}

/* 概要（封面與標題區共用） */
.book .spec{display:grid;grid-template-columns:1fr 1fr;column-gap:6mm;margin:0;font-size:.86em;line-height:1.5;text-align:left}
.book .spec-item{display:flex;align-items:baseline;gap:.7em;min-width:0;padding:.45em 0 .5em;border-bottom:.4pt dashed var(--line,var(--rule))}
.book .spec-item.wide{grid-column:1/-1}
.book .spec-item dt{flex:none;width:5.4em;font-family:var(--sans);font-size:.8em;font-weight:700;letter-spacing:.12em;color:var(--label,var(--accent))}
.book .spec-item dd{flex:1;min-width:0;margin:0;font-family:var(--sans)}

/* 封面 */
.book .page.cover{background:var(--cover-bg);color:var(--cover-ink)}
.book .cover-inner{position:absolute;inset:0;padding:calc(var(--mt) + 5mm) calc(var(--ms) + 6mm) calc(var(--mb) + 4mm);
  display:flex;flex-direction:column;align-items:center;text-align:center}
.book .cv-frame{position:absolute;inset:calc(var(--ms) * .55);border:.6pt solid var(--cover-line);pointer-events:none}
.book .cv-top{font-family:var(--sans);font-size:.7em;letter-spacing:.5em;color:var(--cover-sub)}
.book .cv-main{width:100%;margin-top:24%}
.book .cv-title{font-family:var(--serif);font-weight:700;font-size:3.1em;line-height:1.3;letter-spacing:.08em;margin:0;text-align:center}
.book .cv-sub{font-family:var(--sans);letter-spacing:.2em;color:var(--cover-sub);margin-top:1em}
.book .cv-orn{display:flex;justify-content:center;gap:.7em;margin:2em 0 1.5em}
.book .cv-orn span{width:.42em;height:.42em;background:var(--cover-sub);transform:rotate(45deg)}
.book .cv-author{font-family:var(--sans);letter-spacing:.2em}
.book .cover .spec{width:100%;margin-top:auto;--line:var(--cover-line);--label:var(--cover-sub)}
.book .cover .skill{color:inherit}

/* 目錄 */
.book .page-body h2.toc-title{flex-direction:column;align-items:flex-start;gap:0}
.book .toc-mark{font-size:.45em;font-weight:400;letter-spacing:.45em;color:var(--muted);line-height:1.6}
.book .toc-item{display:flex;align-items:baseline;gap:.5em;font-family:var(--sans);line-height:1.9;color:inherit;text-decoration:none;text-align:left}
.book .toc-item .n{flex:none;width:2em;font-weight:700;color:var(--num);font-variant-numeric:tabular-nums}
.book .toc-item .t{flex:0 1 auto;min-width:0}
.book .toc-item .dots{flex:1 1 1em;min-width:1em;border-bottom:.8pt dotted var(--rule2);position:relative;top:-.3em}
.book .toc-item .pg{flex:none;font-variant-numeric:tabular-nums;font-weight:700}
.book .toc-item.lv2{margin-top:.45em;font-weight:700}
.book .toc-item.lv3{padding-left:2.5em;font-size:.9em;color:var(--muted)}
.book .toc-item.lv3 .n{display:none}
.book .toc-item.lv3 .pg{font-weight:400}
.book .pb{display:none}

@media screen{
  .book .page{margin:0 auto 16px;box-shadow:0 1px 2px rgba(0,0,0,.08),0 6px 20px rgba(0,0,0,.12)}
  .book .page.overflow{outline:2px solid #e0443a;outline-offset:2px}
}
@media print{
  .book .page{margin:0;box-shadow:none;break-after:page;page-break-after:always}
  .book .page:last-child{break-after:auto;page-break-after:auto}
}
`,ut=[{family:`Noto Serif TC`,weights:[400,700]},{family:`Noto Sans TC`,weights:[400,700]}],dt=()=>`<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>${ut.map(e=>`<link rel="stylesheet" href="${m(e.family,e.weights).replace(/&/g,`&amp;`)}">`).join(``)}`,en=`
.coc-preview .book .page:not(.cover) [data-line]{cursor:pointer}
.coc-preview .book .cover,.coc-preview .book .titleblock{cursor:pointer}
.coc-preview .book .is-cursor{outline:1.5px solid var(--accent);outline-offset:3px;border-radius:1px}
`,P={desc:`描述`,untitled:`未命名劇本`,author:`作者`,toc:`目錄`,coverMark:`TRPG SCENARIO`,tocMark:`CONTENTS`,cont:`（續）`,fallbackTitle:`劇本`,boxLabels:{kp:`KP 資訊`,pl:`公開資訊`,note:`補充`,warn:`注意`}},tn={mono:`黑白（省墨）`,antique:`舊書`,night:`深夜`},F={toolbar:{label:`工具列`,paper:`紙張`,theme:`配色`,options:`紙面選項`,zoom:`顯示比例`,fit:`符合寬度`,custom:e=>`${Math.round(e*100)}%`,newDoc:`新建`,help:`寫法說明`,saveHtml:`儲存列印用 HTML`,print:`列印成 PDF`,printTitle:`開啟列印對話框，目的地選「另存為 PDF」`,saveHtmlTitle:`下載只有紙面的 HTML 檔，打開後列印也能做出一樣的 PDF`,fold:`設定`,pane:`顯示`,paneEdit:`編輯`,panePreview:`預覽`},options:{cover:`封面`,toc:`目錄`,chapter:`每章換頁`,header:`書眉`},editor:{region:`編輯區`,tabs:`編輯的內容`,tabText:`內文`,tabMeta:`封面與概要`,slashHint:`在行首按`,slashHint2:`開啟格式選單`,foldButtons:`格式按鈕`,buttons:`插入格式`,buttonsHint:`先選取文字再按，會用該格式包住選取的行`,label:`劇本內文`,placeholder:`在這裡寫劇本的內文。
在行首按「/」，可以選擇章標題、描述、檢定等格式。`,menu:`插入格式`,menuEmpty:`沒有符合的格式`},meta:{title:`標題`,titlePlaceholder:`劇本標題`,subtitle:`副標題`,subtitlePlaceholder:`例：克蘇魯神話 TRPG 短篇劇本`,author:`作者`,authorPlaceholder:`作者名稱`,items:`概要（排在封面上，由上往下依序顯示）`,key:`項目`,value:`內容`,up:`上移`,down:`下移`,remove:`刪除`,add:`新增項目`,hint1:`在內文開頭貼上以「---」包住的封面資訊（每行「標題: ○○」這樣寫），會自動讀進這裡。`,hint2:`內容裡也可以寫【技能名】。比較長的內容會自動佔一整行。`},preview:{region:`紙面`,tip:`點一下紙面，就會跳到內文的對應位置`},status:{chars:e=>`字數 ${e.toLocaleString(`en-US`)} 字`,heads:(e,t,n)=>`標題 ${e} 個（章 ${t}、探索點 ${n}）`,pages:(e,t)=>`${e}・共 ${t} 頁`,over:e=>`有放不進一頁的內容（${e} 頁，以紅框標出）`,saveFailed:`無法自動存檔（瀏覽器的儲存空間已滿或被封鎖），請另外儲存內文。`},errors:{layout:e=>`排版時發生錯誤：${e}`},confirm:{newTitle:`建立新的劇本？`,newDesc:`目前的內文、封面與概要會全部清除（紙張、配色等設定會保留）。需要的話，請先用「儲存列印用 HTML」留一份備份。`,newOk:`清除並新建`,sampleTitle:`讀入範例劇本？`,sampleDesc:`範例劇本會取代目前的內文、封面與概要。`,sampleOk:`讀入範例`},convert:{button:`6→7 版`,buttonHint:`把 6 版的數值換成 7 版（有選取時只換算選取的行）`,title:`6 版 → 7 版的數值換算`,scopeAll:`沒有選取文字：換算整份內文。`,scopeLines:(e,t)=>e===t?`換算選取的第 ${e} 行。`:`換算選取的第 ${e}～${t} 行。`,rules:[`屬性（STR、CON、SIZ、DEX、APP、INT、POW、EDU）×5；骰子算式寫成「3D6×5」。`,`DB 的 −1D6、−1D4 換成 −2、−1，其他的 DB 不變。`,`HP、MP、理智、幸運、技能值、武器傷害照原本的值。`],rulesLabel:`換算的方式`,changes:e=>`會換算的數值（${e} 個）`,change:(e,t)=>`第 ${e} 行・${t}`,more:e=>`還有 ${e} 個。`,none:`範圍裡沒有找到 6 版的屬性數值（表格的屬性欄、「STR 12」「力量：12」這樣的寫法）或 DB 的 −1D6、−1D4。`,refs:`7 版才有的數值（參考，不會寫進內文）`,ref:e=>`第 ${e} 行`,refText:(e,t,n)=>`DB ${e}・體格 ${t}${n==null?``:`・移動力 ${n}（沒有算年齡）`}`,notes:e=>`沒有換算、要自己確認的（${e} 個）`,noteKinds:{roll:`6 版「屬性 ×N」的檢定：7 版改成屬性檢定，難度自己決定`,resist:`6 版的對抗表：7 版改成對抗檢定`,unknown:`認不得的寫法，沒有換算`},apply:`換算`,cancel:`取消`,done:e=>`已換算 ${e} 個數值（可以用 Ctrl＋Z 復原）`},toast:{absorbed:`已把封面資訊讀進「封面與概要」分頁`,newDone:`已建立新的劇本，可以從標題開始輸入`,sampleDone:`已讀入範例劇本`,saved:e=>`已儲存 ${e}`},help:{title:`寫法說明`,sample:`讀入範例劇本（取代目前的內文與封面資訊）`},shortcuts:{group:`格式選單`,open:`在行首開啟格式選單`,move:`選擇上一個／下一個格式`,insert:`插入選擇的格式`,close:`關閉格式選單`,print:`列印成 PDF（只印紙面）`,output:`輸出`}},I=t(),L=200;function nn({children:e,label:t}){return I.jsxs(`section`,{"aria-label":t,className:`flex min-w-0 flex-col gap-1`,children:[I.jsx(`h3`,{className:`m-0 text-sm font-bold`,children:t}),I.jsx(`ul`,{className:`m-0 flex max-h-48 min-w-0 list-none flex-col gap-0.5 overflow-auto rounded-md border border-border bg-surface-2 p-2 text-sm`,children:e})]})}function rn({request:e,onClose:t,onApply:n,returnFocus:r}){let i=e?.result,a=i?.changes??[],o=i?.notes??[],s=i?.refs??[];return I.jsx(T,{open:!!e,onOpenChange:e=>{e||t()},title:F.convert.title,description:e?e.whole?F.convert.scopeAll:F.convert.scopeLines(e.result.lines[0]+1,e.result.lines[1]+1):void 0,size:`lg`,returnFocus:r??null,footer:I.jsxs(I.Fragment,{children:[I.jsx(S,{variant:`ghost`,onClick:t,children:F.convert.cancel}),I.jsx(S,{variant:`primary`,disabled:!a.length,onClick:()=>{e&&n(e)},children:F.convert.apply})]}),children:I.jsxs(`div`,{className:`flex min-w-0 flex-col gap-3`,"data-testid":`convert6`,children:[I.jsxs(`section`,{"aria-label":F.convert.rulesLabel,className:`flex min-w-0 flex-col gap-1`,children:[I.jsx(`h3`,{className:`m-0 text-sm font-bold`,children:F.convert.rulesLabel}),I.jsx(`ul`,{className:`m-0 flex flex-col gap-0.5 pl-5 text-sm text-muted`,children:F.convert.rules.map(e=>I.jsx(`li`,{children:e},e))})]}),a.length?I.jsxs(nn,{label:F.convert.changes(a.length),children:[a.slice(0,L).map(e=>I.jsxs(`li`,{className:`flex min-w-0 flex-wrap gap-x-2`,children:[I.jsx(`span`,{className:`text-muted`,children:F.convert.change(e.line+1,e.key)}),I.jsxs(`span`,{className:`min-w-0 break-all`,children:[e.from,` → `,I.jsx(`strong`,{children:e.to})]})]},`${e.line}:${e.key}:${e.from}:${e.to}`)),a.length>L?I.jsx(`li`,{className:`text-muted`,children:F.convert.more(a.length-L)}):null]}):I.jsx(O,{tone:`info`,children:F.convert.none}),s.length?I.jsx(nn,{label:F.convert.refs,children:s.slice(0,L).map(e=>I.jsxs(`li`,{className:`flex min-w-0 flex-wrap gap-x-2`,children:[I.jsx(`span`,{className:`text-muted`,children:F.convert.ref(e.line+1)}),I.jsx(`span`,{children:F.convert.refText(e.db,e.build,e.mov)})]},e.line))}):null,o.length?I.jsxs(nn,{label:F.convert.notes(o.length),children:[o.slice(0,L).map((e,t)=>I.jsxs(`li`,{className:`flex min-w-0 flex-wrap gap-x-2`,children:[I.jsx(`span`,{className:`text-muted`,children:F.convert.ref(e.line+1)}),I.jsxs(`span`,{className:`min-w-0 break-all`,children:[`「`,e.text,`」：`,F.convert.noteKinds[e.kind]]})]},t)),o.length>L?I.jsx(`li`,{className:`text-muted`,children:F.convert.more(o.length-L)}):null]}):null]})})}var an=/^:::\s*(kp|pl|note|warn)(?:\s+(.*))?$/i,on=/^:::\s*$/,sn=/^\s*=+\s*換頁\s*=+\s*$/,cn=/^\s*▼/,ln=/^\s*>/,un=/^\s*(#{1,6}\s|▼|:::|>|=+\s*換頁)/,dn=/^\s*(```|~~~)/;function er(e){let t=an.exec(e);return t?{kind:t[1].toLowerCase(),label:(t[2]??``).trim()}:null}var tr=e=>on.test(e),nr=e=>sn.test(e),rr=e=>cn.test(e),ir=e=>ln.test(e),ar=e=>un.test(e),or=e=>dn.test(e),sr=e=>e.replace(/^\s*▼\s*/,``),cr=e=>e.replace(/^\s*>\s?/,``),lr=`【[^【】\\n]{1,40}】`,ur=`(?:SAN(?:值)?\\s*(?:檢定|[cC]heck|[cC])|(?<![A-Za-z])SC|理智檢定)\\s*[（(][^（）()\\n]{1,24}[）)]`;function dr(e){let t=RegExp(`${lr}|${ur}`,`g`),n=[],r=0;for(let i=t.exec(e);i;i=t.exec(e))i.index>r&&n.push({text:e.slice(r,i.index)}),n.push({text:i[0],kind:i[0].startsWith(`【`)?`skill`:`san`}),r=i.index+i[0].length;return r<e.length&&n.push({text:e.slice(r)}),n}function ei(e){let t=/^﻿?\s*---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(e);if(!t)return null;let n=[];for(let e of t[1].split(/\r?\n/)){if(!e.trim())continue;let t=/^\s*([^:：]+?)\s*[:：]\s*(.*?)\s*$/.exec(e);if(!t)return null;n.push({key:t[1],value:t[2]})}return n.length?{items:n,body:e.slice(t[0].length)}:null}function ti(e){let t=[],n=null,r=!1,i=!1;for(let a of e.split(`
`)){let e,o,s=er(a);or(a)?(i=!i,e=`code`):i?e=`code`:s?(o=n=s.kind,e=`box-open`,r=!1):n&&tr(a)?(o=n,e=`box-close`,n=null,r=!1):nr(a)?e=`pb`:/^\s*#\s/.test(a)?e=`h1`:/^\s*##\s/.test(a)?e=`h2`:/^\s*#{3,6}\s/.test(a)?e=`h3`:ir(a)?e=`desc`:rr(a)?(e=`judge`,r=!0):r&&a.trim()?e=`jbody`:/^\s*\|/.test(a)&&(e=`table`),(!a.trim()||e&&e!==`judge`&&e!==`jbody`)&&(r&&=e===`jbody`);let c={};e&&(c.kind=e),o?c.box=o:n&&(c.box=n,c.inBox=!0),t.push(c)}return t}var ni=[{key:`h2`,button:`章`,label:`章標題`,hint:`##`,keywords:`chapter h2 zhang 章 章節 大標 標題`},{key:`h3`,button:`探索`,label:`探索點・場景`,hint:`###`,keywords:`scene place h3 tansuo changjing 探索 場景 地點 小標`},{key:`desc`,button:`描述`,label:`描述（唸給玩家聽）`,hint:`>`,keywords:`desc read narration miaoshu 描述 描寫 朗讀 旁白 敘述`},{key:`judge`,button:`檢定`,label:`檢定結果`,hint:`▼`,keywords:`judge check roll jianding 檢定 判定 擲骰 骰子`},{key:`kp`,button:`KP 資訊`,label:`KP 資訊`,hint:`:::kp`,keywords:`kp keeper gm secret 守秘人 主持人 秘密 真相`},{key:`pl`,button:`公開資訊`,label:`公開資訊・資料卡`,hint:`:::pl`,keywords:`pl handout ho card 公開 資料卡 手札 線索`},{key:`note`,button:`補充`,label:`補充說明`,hint:`:::note`,keywords:`note memo buchong 補充 備註 說明 附註`},{key:`warn`,button:`注意`,label:`注意事項`,hint:`:::warn`,keywords:`warn caution alert zhuyi 注意 警告 提醒 地雷`},{key:`san`,button:`SANc`,label:`理智檢定`,hint:`SANc`,keywords:`san sanc sc sanity lizhi 理智 瘋狂 san值`},{key:`table`,button:`資料表`,label:`資料表（NPC）`,hint:`| |`,keywords:`table npc stats ziliao 資料 表格 數值 能力值`},{key:`pb`,button:`換頁`,label:`換頁`,hint:`===`,keywords:`pb page break huanye 換頁 分頁`}],ri=`⟦`,ii=`⟧`,ai={h2:`## ⟦章名⟧
`,h3:`### ⟦地點或場景的名稱⟧
`,desc:`> ⟦要唸給玩家聽的情景⟧
`,judge:`▼【⟦偵查⟧】成功
成功時得到的線索寫在這裡。
`,kp:`:::kp
⟦只有 KP 知道的內容⟧
:::
`,pl:`:::pl 資料卡
⟦要交給玩家的資料⟧
:::
`,note:`:::note
⟦補充說明⟧
:::
`,warn:`:::warn
⟦開團前要先提醒的事⟧
:::
`,table:`**⟦NPC 名字⟧**　年齡・職業

| STR | CON | SIZ | DEX | APP | INT | POW | EDU |
|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| 50 | 50 | 50 | 50 | 50 | 50 | 50 | 50 |

| HP | MP | 理智 | 主要技能 |
|:-:|:-:|:-:|---|
| 10 | 10 | 50 | 【偵查】50％、【聆聽】40％ |
`,pb:`===換頁===
`,san:`SANc（⟦0/1d3⟧）`},oi=new Set([`san`]),si={h2:e=>`## ${e.replace(/^\s*#+\s*/,``)}`,h3:e=>`### ${e.replace(/^\s*#+\s*/,``)}`,desc:e=>e.split(`
`).map(e=>`> ${e.replace(/^\s*>\s?/,``)}`).join(`
`),judge:e=>`▼【⟦偵查⟧】成功
${e.replace(/\n\s*\n/g,`
`)}`,kp:e=>`:::kp
${e}
:::`,pl:e=>`:::pl
${e}
:::`,note:e=>`:::note
${e}
:::`,warn:e=>`:::warn
${e}
:::`,san:e=>`SANc（${e}）`};function ci(e,t,n,r,i){let a=``,o=``;if(!i){let t=e.slice(0,n),i=e.slice(r);t.length&&(t.endsWith(`
`)?t.endsWith(`

`)||(a=`
`):a=`

`),i.length&&!i.startsWith(`
`)&&(o=`
`)}let s=a+t+o,c=s.indexOf(ri),l=s.indexOf(ii),u=s.replace(ri,``).replace(ii,``);if(c>=0&&l>c)return{start:n,end:r,text:u,selStart:n+c,selEnd:n+l-1};let d=n+u.length-o.length;return{start:n,end:r,text:u,selStart:d,selEnd:d}}function li(e,t,n,r,i){let a=i?i[0]:n,o=i?i[1]:r,s=oi.has(t),c=e.slice(a,o),l=si[t];if(!i&&c.trim()&&l){if(s)return ci(e,l(c),a,o,!0);a=e.lastIndexOf(`
`,a-1)+1;let t=e.indexOf(`
`,e[o-1]===`
`?o-1:o);return t<0&&(t=e.length),o=t,ci(e,`${l(e.slice(a,o).replace(/\n+$/,``))}
`,a,o,!1)}return ci(e,ai[t],a,o,s)}var ui=/[/／]/;function di(e,t){if(t<0||!ui.test(e[t]??``))return!1;let n=e.lastIndexOf(`
`,t-1)+1;return e.slice(n,t).trim()===``}function ea(e,t,n){if(n<=t||!ui.test(e[t]??``))return null;let r=e.slice(t+1,n);return/\s/.test(r)||r.length>16?null:r}function ta(e){let t=e.toLowerCase();return ni.filter(n=>!t||n.label.includes(e)||n.keywords.includes(t)||n.key.startsWith(t))}var na=e=>e.replace(/\s/g,``).length;function ra(e,t){let n=0;for(let r=0;r<t&&r<e.length;r++)e.charCodeAt(r)===10&&n++;return n}function ia(e,t){let n=0;for(let r=0;r<t;r++){let t=e.indexOf(`
`,n);if(t<0)return e.length;n=t+1}return n}var aa=e=>String(e??``).replace(/[*_`]/g,``),oa={STR:[`力量`],CON:[`體質`],SIZ:[`體型`],DEX:[`敏捷`],APP:[`外貌`,`外表`],INT:[`智力`],POW:[`意志`,`精神`],EDU:[`教育`]},sa=Object.keys(oa),ca=new Map(sa.flatMap(e=>oa[e].map(t=>[t,e]))),la=sa.join(`|`),ua=[...ca.keys()].join(`|`),da=`DB|傷害加成|傷害加值`,eo=`(?:\\d{1,2}[dD]\\d{1,3}(?:\\s*[+＋\\-－]\\s*\\d{1,3})?|\\d{1,3})(?![\\d.．%％dD])`,to=`[-－−]\\s*1\\s*[dD]\\s*[46](?![\\d])`;function no(e){let t=e.trim();if(/^\d{1,3}$/.test(t))return String(Number(t)*5);let n=/^(\d{1,2})[dD](\d{1,3})$/.exec(t);if(n)return`${n[1]}D${n[2]}×5`;let r=/^(\d{1,2})[dD](\d{1,3})\s*([+＋\-－])\s*(\d{1,3})$/.exec(t);return r?`(${r[1]}D${r[2]}${/[+＋]/.test(r[3])?`+`:`-`}${r[4]})×5`:null}function ro(e){let t=/^([-－−])\s*1\s*[dD]\s*([46])$/.exec(e.trim());return t?`${t[1]}${t[2]===`6`?2:1}`:null}function io(e){let t=e.indexOf(`|`);if(t<0||e.slice(0,t).trim())return null;let n=[],r=t+1;for(let t=r;t<=e.length;t++)(t===e.length||e[t]===`|`&&e[t-1]!==`\\`)&&(n.push({start:r,text:e.slice(r,t)}),r=t+1);return n.length&&!n[n.length-1].text.trim()&&n.pop(),n}var ao=e=>e.length>0&&e.every(e=>/^\s*:?-{1,}:?\s*$/.test(e.text));function oo(e){let t=e.trim();if(!t||[...t].length>12)return null;let n=new Set;for(let e of t.matchAll(RegExp(`(?<![A-Za-z])(${la}|DB)(?![A-Za-z])`,`g`)))n.add(e[1]);for(let e of t.matchAll(RegExp(`${ua}|傷害加成|傷害加值`,`g`)))n.add(ca.get(e[0])??`DB`);return n.size===1?[...n][0]:null}function so(e,t,n,r){let i=RegExp(`(?<![A-Za-z])(${la})(?![A-Za-z])(\\s*[:：=＝]?\\s*)(${eo})|(${ua})(\\s*[:：]\\s*)(${eo})`,`g`);for(let a of e.matchAll(i)){let e=a[1]??ca.get(a[4]),i=a[3]??a[6],o=no(i);if(o==null||o===i)continue;let s=t+(a.index??0)+a[0].length-i.length;r.edits.push({start:s,end:s+i.length,text:o}),r.changes.push({line:n,key:e,from:i,to:o}),/^\d+$/.test(o)&&r.values.set(e,Number(o))}let a=RegExp(`(?<![A-Za-z])(${da})(?![A-Za-z])(\\s*[:：=＝]?\\s*)(${to})`,`g`);for(let i of e.matchAll(a)){let e=ro(i[3]);if(e==null)continue;let a=t+(i.index??0)+i[0].length-i[3].length;r.edits.push({start:a,end:a+i[3].length,text:e}),r.changes.push({line:n,key:`DB`,from:i[3],to:e})}let o=RegExp(`(?:(?<![A-Za-z])(?:${la})(?![A-Za-z])|${ua})\\s*[×xX*＊]\\s*\\d{1,2}(?!\\d)`,`g`);for(let t of e.matchAll(o))r.notes.push({line:n,kind:`roll`,text:t[0]});for(let t of e.matchAll(/對抗表|抵抗表|抵抗力表/g))r.notes.push({line:n,kind:`resist`,text:t[0]})}function co(e){let t=[0];for(let n=0;n<e.length;n++)e[n]===`
`&&t.push(n+1);return t}function lo(e,t=0,n=t){let r=co(e),i=e=>{let t=0,n=r.length-1;for(;t<n;){let i=t+n+1>>1;r[i]<=e?t=i:n=i-1}return t},a=t===n,o=a?0:i(Math.min(t,n)),s=a?r.length-1:i(Math.max(t,n));!a&&s>o&&r[s]===Math.max(t,n)&&s--;let c=e.split(`
`),l=[],u=[],d=[],f=[],p=!1,m=null;for(let e=0;e<c.length&&e<=s;e++){let t=c[e];if(or(t)){p=!p,m=null;continue}if(p)continue;let n=io(t);if(!n)m=null;else if(!m){let t=e+1<c.length?io(c[e+1]):null;if(t&&ao(t)){m={cols:n.map(e=>oo(e.text)),body:!1};continue}}else if(!m.body){m.body=!0;continue}if(e<o)continue;let i=r[e],a={edits:l,changes:u,notes:d,values:new Map};n&&m?.body?n.forEach((t,n)=>{let r=m?.cols[n]??null,o=t.text.trim();if(!r){so(t.text,i+t.start,e,a);return}if(!o||/^[—–\-－ー─]+$/.test(o))return;let s=t.text.length-t.text.trimStart().length,c=i+t.start+s;if(r===`DB`){let t=ro(o);t!=null&&(l.push({start:c,end:c+o.length,text:t}),u.push({line:e,key:r,from:o,to:t}));return}let f=no(o);f==null?d.push({line:e,kind:`unknown`,text:`${r} ${o}`}):(/^\d+$/.test(f)&&a.values.set(r,Number(f)),f!==o&&(l.push({start:c,end:c+o.length,text:f}),u.push({line:e,key:r,from:o,to:f})))}):so(t,i,e,a);let{values:s}=a,h=s.get(`STR`),g=s.get(`SIZ`);if(h!=null&&g!=null){let{db:t,build:n}=se(h+g);f.push({line:e,db:t,build:n,mov:ce({STR:h,SIZ:g,DEX:s.get(`DEX`)??null})})}}l.sort((e,t)=>e.start-t.start);let h=``,g=0;for(let t of l)h+=e.slice(g,t.start)+t.text,g=t.end;return h+=e.slice(g),{text:h,lines:[o,s],changes:u,notes:d,refs:f}}function uo(e,t){if(!t.changes.length)return null;let n=t.changes.map(e=>e.line),r=Math.min(...n),i=Math.max(...n),a=co(e),o=co(t.text),s=(e,t,n)=>n+1<e.length?e[n+1]-1:t.length;return{start:a[r],end:s(a,e,i),text:t.text.slice(o[r],s(o,t.text,i))}}var es=[`A5`,`B5`,`A4`],ts=[`mono`,`antique`,`night`],ns=[.5,.75,1,1.25],rs=.15,is=[`規則版本`,`建議人數`,`遊玩時間`,`建議技能`,`撕卡率`],as=[`規則版本`,`建議人數`,`遊玩時間`,`建議技能`,`撕卡率`,`舞台`,`時代背景`,`遊玩形式`,`劇本類型`,`推薦職業`,`注意事項`],R={title:`標題`,subtitle:`副標題`,author:`作者`},os=()=>({paper:`A5`,theme:`mono`,cover:!0,toc:!0,chapter:!0,header:!0,zoom:`auto`}),ss=()=>({title:``,subtitle:``,author:``,items:is.map(e=>({key:e,value:``}))}),z=e=>typeof e==`string`?e:``,B=e=>!!e&&typeof e==`object`&&!Array.isArray(e);function cs(e){let t=B(e)?e:{},n=Array.isArray(t.items)?t.items.flatMap(e=>B(e)&&typeof e.key==`string`&&typeof e.value==`string`?[{key:e.key,value:e.value}]:[]):[];return{title:z(t.title),subtitle:z(t.subtitle),author:z(t.author),items:n}}var ls={mono:`mono`,shinkai:`night`,aishu:`antique`};function us(e){if(e===`auto`)return`auto`;let t=typeof e==`number`?e:typeof e==`string`?Number(e):NaN;return Number.isFinite(t)&&t>=.15&&t<=3?Math.round(t*1e3)/1e3:`auto`}function ds(e){let t=os(),n=B(e)?e:{},r=(e,t)=>typeof e==`boolean`?e:t,i=typeof n.theme==`string`?n.theme:``;return{paper:es.includes(n.paper)?n.paper:t.paper,theme:ts.includes(i)?i:ls[i]??t.theme,cover:r(n.cover,t.cover),toc:r(n.toc,t.toc),chapter:r(n.chapter,t.chapter),header:r(n.header,t.header),zoom:n.zoom===void 0?t.zoom:us(n.zoom)}}function ec(e){let t=ei(e);return t?{text:t.body.replace(/^\s*\n/,``),meta:function(e){let t=t=>e.find(e=>e.key===t)?.value??``,n=new Set(Object.values(R));return{title:t(R.title),subtitle:t(R.subtitle),author:t(R.author),items:e.filter(e=>!n.has(e.key)).map(e=>({key:e.key,value:e.value}))}}(t.items)}:null}function tc(e){if(!B(e))return null;let t={text:z(e.text).replace(/\r\n?/g,`
`),meta:cs(e.meta),settings:ds(e.settings)},n=ec(t.text);return n?{...t,...n}:t}var nc={title:`霧港的第二道光`,subtitle:`克蘇魯神話 TRPG 短篇劇本`,author:`範例作者`,items:[{key:`規則版本`,value:`克蘇魯神話 TRPG 第 7 版`},{key:`建議人數`,value:`2～3 人`},{key:`遊玩時間`,value:`語音團約 2.5 小時`},{key:`撕卡率`,value:`低～中`},{key:`建議技能`,value:`【偵查】【聆聽】【圖書館使用】【導航】`},{key:`舞台`,value:`現代台灣・東北角的小漁港`}]},rc=`## 開始之前

這是一篇以東北角小漁港為舞台的短篇劇本，適合第一次接觸克蘇魯神話 TRPG 的玩家。
調查員要在一個晚上之內，查出港口外那座燈塔為什麼會射出「第二道光」。

:::warn
劇本中有溺水、遺體與家人失蹤的描寫。
開團前請先和參加者確認可以接受的題材。
:::

:::note 符號說明
【技能名】是檢定時使用的技能；SANc（成功/失敗）是理智檢定，括號裡是成功與失敗時失去的理智值。
:::

## 劇本背景

:::kp 事件的真相
三十年前，一艘貨輪在港外觸礁沉沒，船上載著一片來歷不明的厚玻璃透鏡。
去年燈塔整修時，看守人林守義把打撈上岸的透鏡裝進了燈室。從那天起，燈光每掃過海面一次，就會把「沉在海底的東西」的影子投回岸上。
影子每晚都更靠近港口一些。等它們走上岸，就會帶走一個站在岸邊的人。
:::

調查員可以前往的地點有三處：

- 港口的雜貨店（老船長蔡阿伯在這裡打發時間）
- 燈塔一樓的值班室（看守人的值班日誌）
- 燈塔頂端的燈室（真相所在）

## 導入

調查員收到大學同學林佩君的訊息：她的父親、燈塔看守人林守義已經兩天沒有接電話。
當晚抵達港口時，濃霧剛好從海上漫了進來。

> 漁港的路燈在霧裡只剩下一圈圈模糊的光暈。
> 遠處的燈塔照常轉動，但每隔一陣子，海面上會亮起另一道顏色偏綠的光。

:::pl 資料卡：林佩君的訊息
「我爸最近一直說燈塔的光『多了一道』，還叫我晚上不要靠近海邊。
我人在國外趕不回去，拜託你們幫我去看看他。」
:::

===換頁===

## 調查

### 港口的雜貨店

店裡堆滿漁具和泡麵，電視開著，音量卻轉到最小。

> 蔡阿伯坐在門口補漁網，聽見腳步聲才抬起頭。
> 「這種霧，連海鳥都不出來。你們是來找守義的吧？」

▼【說服】或【取悅】成功
蔡阿伯壓低聲音說，去年整修燈塔以後，守義常常一個人在燈室待到天亮。「他說那片新的玻璃『看得比較遠』。」

▼【聆聽】成功
霧裡傳來一陣陣規律的拍水聲，像是有很多人在淺灘上慢慢地走。

### 燈塔的值班室

鐵門沒有上鎖。桌上攤著一本值班日誌，最後幾頁的字跡愈來愈潦草。

▼【圖書館使用】成功
日誌記載：自從換上新的透鏡，*每晚出現在海面上的人影都比前一晚多*。最後一頁寫著「他們在數燈光轉了幾圈」。
讀完日誌的調查員進行 SANc（0/1d3）。

:::note
【圖書館使用】失敗時，也可以用【偵查】在抽屜裡找到內容相同的便條，但要多花一個小時，影子也會更靠近港口。
:::

### 燈室

旋轉的燈具中央，嵌著一片泛著綠光的厚玻璃，和燈塔原本的透鏡完全不同。

> 燈光掃過海面的瞬間，你看見了：濃霧裡站著幾十個濕淋淋的人影，全都面向燈塔。
> 其中一個人影，穿著看守人的制服。

▼【偵查】成功
注意到燈具的電源箱就在樓梯旁邊，只要切斷電源，燈光就會停止轉動。

▼【導航】或【歷史】成功
看出人影站立的方向，正是三十年前貨輪沉沒的位置。目睹這一切的調查員進行 SANc（1/1d4）。

:::kp 救回林守義
燈光停止後，人影會在霧中慢慢散去，林守義倒在燈塔下方的礁石上，還有呼吸。
如果調查員沒有在天亮前關掉燈光，林守義會跟著人影走進海裡，此時進入「結局 B」。
:::

### 登場人物

**林守義**　58 歲・燈塔看守人

| STR | CON | SIZ | DEX | APP | INT | POW | EDU |
|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| 60 | 65 | 60 | 45 | 50 | 60 | 40 | 55 |

| HP | MP | 理智 | 主要技能 |
|:-:|:-:|:-:|---|
| 12 | 8 | 22 | 【機械維修】55％、【導航】60％、【游泳】50％ |

## 結局

### 結局 A：只剩一道光

天亮前切斷燈光，並把那片透鏡丟回海裡時。

> 霧在清晨散去，燈塔的光只剩下熟悉的白色。
> 林守義醒來以後什麼都不記得，只說作了一個很長、很冷的夢。

生還獎勵：回復 1d6 點理智。

### 結局 B：第二道光還亮著

沒能在天亮前關掉燈光時。林守義從此下落不明，而每逢起霧的夜晚，調查員都會在海面上看見一個穿著制服的人影。

生還獎勵：回復 1d3 點理智。之後每次在霧夜看見燈塔，都要進行 SANc（0/1）。

## 怪物資料

### 溺者之影

| 項目 | 內容 |
|---|---|
| 理智喪失 | 看清它們的臉時 SANc（1/1d6） |
| 攻擊 | 拉扯（對抗 STR 失敗時被拖向海邊 5 公尺） |
| 弱點 | 只在燈光照到的地方出現，燈光停止就會消散 |
`,V=`coc-typesetter`,ic=`trpg-toolkit:${V}`,ac=`coc-typesetter:v2`,oc=`coc-typesetter:ui`;function sc(){try{return typeof localStorage>`u`?null:localStorage}catch{return null}}function H(e){try{return sc()?.getItem(e)??null}catch{return null}}var U=f(V,((e=os())=>({text:rc,meta:structuredClone(nc),settings:e}))(),{storage:{getItem:e=>{let t=H(e);if(t!==null)try{let e=JSON.parse(t),n=tc(e?.state?.data);if(n)return JSON.stringify({...e,state:{...e.state,data:n}})}catch{}let n=H(ac),r=n===null?null:function(e){try{return tc(JSON.parse(e))}catch{return null}}(n);return r?JSON.stringify({state:{data:r},version:1}):null},setItem:(e,t)=>{let n=sc();if(!n)throw Error(`localStorage 無法使用`);n.setItem(e,t)},removeItem:e=>{try{sc()?.removeItem(e)}catch{}}},historyLimit:1}),cc=H(`${ic}:preview`)!==null,W=u(V,cc?{foldBar:!1,foldIns:!1}:function(){try{let e=H(oc),t=e?JSON.parse(e):null;return{foldBar:t?.foldBar===!0,foldIns:t?.foldIns===!0}}catch{return{foldBar:!1,foldIns:!1}}}()),lc=()=>U.getState().data,G=e=>U.getState().update(e),K=i(()=>({pane:`edit`,sub:`text`,status:null,error:null})),q=e=>K.setState(e),J={jumpToLine:e=>void 0,caretLine:()=>0,focused:()=>!1,scrollTop:()=>void 0},Y={syncCaret:(e,t)=>void 0,flush:()=>null,scrollTop:()=>void 0},uc={focusTitle:()=>void 0},dc=120,el=150,tl=e=>({"--dot":`var(--fmt-${e})`});function nl(e){let t=[];return e.kind&&t.push(`ln-${e.kind}`),e.inBox&&t.push(`ln-inbox`),e.box&&t.push(`ln-b-${e.box}`),t.length?t.join(` `):void 0}function rl(e){let t=ti(e);return e.split(`
`).map((e,n)=>({className:nl(t[n]),content:t[n].kind===`code`?e:function(e){let t=dr(e);return t.some(e=>e.kind)?t.map((e,t)=>e.kind?I.jsx(`span`,{className:e.kind===`skill`?`hl-skill`:`hl-san`,children:e.text},t):e.text):e}(e)}))}var il=M.memo(function({onPick:e,onConvert:t}){return I.jsxs(`div`,{className:`flex flex-wrap items-center gap-1 border-b border-border px-3 py-2`,children:[I.jsx(`div`,{role:`toolbar`,"aria-label":F.editor.buttons,title:F.editor.buttonsHint,className:`contents`,children:ni.map(t=>I.jsxs(`button`,{type:`button`,"data-format":t.key,className:`inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 text-xs text-fg hover:border-border-strong hover:bg-surface-3`,onMouseDown:e=>e.preventDefault(),onClick:()=>e(t.key),children:[I.jsx(`span`,{"aria-hidden":!0,className:`fmt-dot`,style:tl(t.key)}),t.button]},t.key))}),I.jsx(`span`,{"aria-hidden":!0,className:`mx-0.5 h-5 w-px bg-border`}),I.jsxs(`button`,{type:`button`,title:F.convert.buttonHint,"data-testid":`coc-convert6`,className:`inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 text-xs text-fg hover:border-border-strong hover:bg-surface-3`,onMouseDown:e=>e.preventDefault(),onClick:e=>t(e.currentTarget),children:[I.jsx(ie,{"aria-hidden":!0,className:`size-3.5`}),F.convert.button]})]})});function al(){let e=U(e=>e.data.text),t=W(e=>e.data.foldIns),n=C(),r=M.useRef(null),i=M.useRef(null),a=M.useRef(null),[o,s]=M.useState(null),c=M.useRef(o);c.current=o;let l=M.useRef(null),[,u]=M.useReducer(e=>e+1,0),d=M.useMemo(()=>rl(e),[e]),f=M.useMemo(()=>o?ta(o.q):[],[o]),p=()=>r.current?.textarea??null,m=()=>s(null),h=()=>{let e=c.current,t=p();if(!e||!t)return;let n=ea(t.value,e.pos,t.selectionStart);if(n===null){m();return}let r=ta(n).length;s({pos:e.pos,q:n,idx:Math.min(e.idx,Math.max(0,r-1))})},g=()=>{let e=p();if(!e)return;let t=e.selectionStart-1;di(e.value,t)&&s({pos:t,q:``,idx:0})},[_,v]=M.useState(null),y=M.useRef(null),b=e=>{let t=p();if(!t)return;y.current=e;let n=t.selectionStart===t.selectionEnd;v({source:t.value,whole:n,result:lo(t.value,t.selectionStart,t.selectionEnd)})},x=M.useRef(null),S=e=>{x.current=e,v(null)};M.useEffect(()=>{if(_||!x.current)return;let e=requestAnimationFrame(()=>{let e=x.current;x.current=null,e&&ee(e)});return()=>cancelAnimationFrame(e)});let ee=e=>{let t=p();if(!t||!r.current)return;let i=t.value,a=i===e.source?e.result:lo(i,...ol(i,e)),o=uo(i,a);o&&(t.focus({preventScroll:!0}),r.current.insertText(o.text,o.start,o.end),t.setSelectionRange(o.start,o.start+o.text.length),r.current.revealCaret(),n({title:F.convert.done(a.changes.length),tone:`success`}))},w=(e,t)=>{let n=p();if(!n||!r.current)return;let i=li(n.value,e,n.selectionStart,n.selectionEnd,t);r.current.insertText(i.text,i.start,i.end),n.setSelectionRange(i.selStart,i.selEnd),r.current.revealCaret()},T=e=>{let t=c.current,n=p(),r=t?ta(t.q)[e]:void 0;if(!t||!n||!r)return;let i=[t.pos,n.selectionStart];m(),w(r.key,i)};M.useLayoutEffect(()=>{let e=i.current,t=r.current;if(!o||!e||!t?.wrapper)return;let n=t.caretPoint(o.pos),a=t.wrapper,s=n.y+n.height+4,c=Math.max(8,Math.min(n.x,a.clientWidth-e.offsetWidth-8));s+e.offsetHeight>a.clientHeight-8&&(s=Math.max(8,n.y-e.offsetHeight-4)),e.style.top=`${s}px`,e.style.left=`${c}px`,e.querySelector(`[aria-selected="true"]`)?.scrollIntoView({block:`nearest`})});let te=()=>{a.current&&clearTimeout(a.current),a.current=setTimeout(()=>{let e=p();e&&Y.syncCaret(ra(e.value,e.selectionStart),!0)},dc)};M.useLayoutEffect(()=>{let e=l.current,t=r.current?.textarea;e&&t&&(l.current=null,t.setSelectionRange(e[0],e[1]),t.scrollTop=0)}),M.useEffect(()=>(J.jumpToLine=e=>{q({pane:`edit`,sub:`text`});let t=()=>{let t=p(),n=r.current;if(!t||!n)return;let i=ia(t.value,e);t.focus({preventScroll:!0}),t.setSelectionRange(i,i);let a=n.scrollToLine(e,.3);a&&(a.classList.remove(`ln-flash`),a.offsetWidth,a.classList.add(`ln-flash`)),Y.syncCaret(e,!1)};requestAnimationFrame(()=>requestAnimationFrame(t))},J.caretLine=()=>{let e=p();return e?ra(e.value,e.selectionStart):0},J.focused=()=>!!p()&&document.activeElement===p(),J.scrollTop=()=>{let e=p();e&&(e.scrollTop=0)},()=>{a.current&&clearTimeout(a.current)}),[]);let E=e=>{let t=e.target.value,r=ec(t);if(r){G(e=>{e.text=r.text,e.meta=r.meta}),l.current=[0,0],u(),m(),n({title:F.toast.absorbed,tone:`success`});return}G(e=>{e.text=t});let i=e.nativeEvent;c.current?h():i.inputType?.startsWith(`insert`)&&i.data&&/[/／]$/.test(i.data)&&g()},ne=e=>{let t=c.current;if(!t||e.nativeEvent.isComposing)return;let n=f.length;e.key===`ArrowDown`?(e.preventDefault(),s({...t,idx:(t.idx+1)%Math.max(1,n)})):e.key===`ArrowUp`?(e.preventDefault(),s({...t,idx:(t.idx-1+Math.max(1,n))%Math.max(1,n)})):e.key===`Enter`||e.key===`Tab`?n?(e.preventDefault(),T(t.idx)):m():e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),m())},O=()=>{te(),c.current&&h()},k=`coc-slash-menu`,A=o&&f.length?`${k}-${o.idx}`:void 0;return I.jsxs(`div`,{className:`coc-ed flex h-full min-h-0 flex-col`,children:[I.jsx(`div`,{className:t?`max-lg:hidden`:void 0,children:I.jsx(il,{onPick:e=>w(e),onConvert:b})}),I.jsx(oe,{ref:r,value:e,lines:d,"aria-label":F.editor.label,placeholder:F.editor.placeholder,"data-testid":`coc-source`,className:`min-h-0 flex-1`,"aria-controls":o?k:void 0,"aria-activedescendant":A,"aria-autocomplete":`list`,onChange:E,onKeyDown:ne,onKeyUp:O,onClick:O,onCompositionEnd:e=>{!c.current&&/[/／]$/.test(e.data||``)&&setTimeout(g,0)},onScroll:()=>{c.current&&s({...c.current})},onBlur:()=>setTimeout(m,el),children:o?I.jsxs(`div`,{ref:i,id:k,role:`listbox`,"aria-label":F.editor.menu,"data-testid":`coc-slash`,className:`absolute z-10 max-h-[300px] w-[250px] overflow-auto rounded-lg border border-border bg-surface p-1 shadow-2`,children:[I.jsx(`div`,{"aria-hidden":!0,className:`px-2 pt-1 pb-1.5 text-xs tracking-wider text-muted`,children:F.editor.menu}),f.length?f.map((e,t)=>I.jsxs(`div`,{id:`${k}-${t}`,role:`option`,tabIndex:-1,"aria-selected":t===o.idx,className:D(`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-fg`,t===o.idx?`bg-accent-soft`:`hover:bg-surface-2`),onMouseDown:e=>{e.preventDefault(),T(t)},children:[I.jsx(`span`,{"aria-hidden":!0,className:`fmt-dot`,style:tl(e.key)}),e.label,I.jsx(`small`,{className:`ml-auto font-mono text-xs text-muted`,children:e.hint})]},e.key)):I.jsx(`div`,{className:`px-2 py-1.5 text-sm text-muted`,children:F.editor.menuEmpty})]}):null}),I.jsx(rn,{request:_,onClose:()=>v(null),onApply:S,returnFocus:y.current})]})}function ol(e,t){if(t.whole)return[0,0];let n=e.split(`
`),[r,i]=t.result.lines,a=n.slice(0,r).join(`
`).length+ +!!r,o=n.slice(0,Math.min(i+1,n.length)).join(`
`).length;return[a,Math.max(a+1,o)]}function sl(){return I.jsxs(`span`,{className:`text-xs text-muted`,children:[F.editor.slashHint,` `,I.jsx(b,{children:`/`}),` `,F.editor.slashHint2]})}function cl(){let e=W(e=>e.data.foldIns),t=W(e=>e.patch);return I.jsxs(`button`,{type:`button`,"aria-expanded":!e,className:`rounded-md border border-border px-2 py-0.5 text-xs text-muted hover:text-fg lg:hidden`,onClick:()=>t({foldIns:!e}),children:[F.editor.foldButtons,I.jsx(`span`,{"aria-hidden":!0,children:e?` ▾`:` ▴`})]})}var X=({children:e})=>I.jsx(`code`,{className:`rounded-sm bg-surface-2 px-1 font-mono text-xs`,children:e}),ll=[[I.jsx(X,{children:`## 第一章`},`c`),`章標題：自動加上 01、02… 的編號，列入目錄與書眉`],[I.jsx(X,{children:`### 港口的雜貨店`},`c`),`探索點、場景的小標題（列入目錄）`],[I.jsx(X,{children:`> 霧從海上漫了進來。`},`c`),`描述：要唸給玩家聽的情景。連續以「>」開頭的行放進同一個框`],[I.jsxs(I.Fragment,{children:[I.jsx(X,{children:`▼【聆聽】成功`}),`＋下一行起的內文`]}),`檢定：▼ 那一行是標題，下一行起到空行為止是檢定的結果`],[I.jsxs(I.Fragment,{children:[I.jsx(X,{children:`:::kp 標籤`}),`～`,I.jsx(X,{children:`:::`})]}),`KP 資訊。省略標籤時顯示「KP 資訊」`],[I.jsxs(I.Fragment,{children:[I.jsx(X,{children:`:::pl 標籤`}),`～`,I.jsx(X,{children:`:::`})]}),`公開資訊、資料卡。省略標籤時顯示「公開資訊」`],[I.jsxs(I.Fragment,{children:[I.jsx(X,{children:`:::note 標籤`}),`～`,I.jsx(X,{children:`:::`})]}),`補充說明。省略標籤時顯示「補充」`],[I.jsxs(I.Fragment,{children:[I.jsx(X,{children:`:::warn 標籤`}),`～`,I.jsx(X,{children:`:::`})]}),`注意事項。省略標籤時顯示「注意」`],[I.jsx(X,{children:`===換頁===`},`c`),`從這裡換到新的一頁`],[I.jsx(X,{children:`【偵查】`},`c`),`技能名稱（醒目的字色）`],[I.jsx(X,{children:`SANc（0/1d3）`},`c`),`理智檢定（醒目的色塊）。「SAN 檢定(1/1d6)」「SC（0/1）」「理智檢定（0/1）」也可以`],[I.jsx(X,{children:`| STR | CON |`},`c`),`表格：NPC、怪物的資料（第二行寫 |:-:| 置中）`],[I.jsxs(I.Fragment,{children:[I.jsx(X,{children:`**粗體**`}),`・`,I.jsx(X,{children:`*著重號*`}),`・`,I.jsx(X,{children:`- 清單`})]}),`一般的 Markdown 也能用。換行就是換行，空一行分成新的段落`]];function ul({open:e,onOpenChange:t,onSample:n}){return I.jsx(T,{open:e,onOpenChange:t,title:F.help.title,size:`lg`,footer:I.jsx(te,{}),children:I.jsxs(`div`,{className:`flex flex-col gap-4 text-sm leading-relaxed [&_h3]:m-0 [&_h3]:text-sm [&_h3]:font-bold [&_ul]:m-0 [&_ul]:list-disc [&_ul]:pl-5`,children:[I.jsxs(`section`,{className:`flex flex-col gap-1`,children:[I.jsx(`h3`,{children:`快速輸入`}),I.jsxs(`ul`,{children:[I.jsxs(`li`,{children:[`在行首打 `,I.jsx(b,{children:`/`}),`（全形的「／」也可以）會跳出格式選單；接著打 `,I.jsx(X,{children:`kp`}),`、`,I.jsx(X,{children:`檢定`}),` 之類的字可以篩選，用 `,I.jsx(b,{children:`↑`}),` `,I.jsx(b,{children:`↓`}),` 選擇、`,I.jsx(b,{children:`Enter`}),` 插入、`,I.jsx(b,{children:`Esc`}),` `,`關閉。注音輸入法會把「/」打成「ㄥ」，請先切到英數，或改用格式按鈕。`]}),I.jsx(`li`,{children:`先選取幾行文字再按格式按鈕（描述、KP 資訊…），會用那個格式把選取的行包起來。`}),I.jsx(`li`,{children:`插入的範本裡，要換掉的文字會先選取起來，直接打字就能取代。`}),I.jsx(`li`,{children:`格式按鈕最後的「6→7 版」把 6 版的屬性數值換成 7 版（屬性 ×5，DB 的 −1D6、−1D4 換成 −2、−1）；有選取時只換算選取的行，換算前會先列出要換的數值。`}),I.jsx(`li`,{children:`點紙面上的段落會跳到內文的那一行；在內文移動游標時，紙面上對應的段落會加上外框。`}),I.jsx(`li`,{children:`標題、作者、建議人數等資訊寫在「封面與概要」分頁。`})]})]}),I.jsxs(`section`,{className:`flex flex-col gap-1`,children:[I.jsx(`h3`,{children:`內文的寫法`}),I.jsx(`div`,{className:`overflow-x-auto`,children:I.jsxs(`table`,{className:`w-full border-collapse text-left text-xs`,children:[I.jsx(`thead`,{children:I.jsxs(`tr`,{className:`border-b border-border text-muted`,children:[I.jsx(`th`,{className:`py-1.5 pr-3 font-medium whitespace-nowrap`,children:`寫法`}),I.jsx(`th`,{className:`py-1.5 font-medium`,children:`紙面上`})]})}),I.jsx(`tbody`,{children:ll.map(([e,t],n)=>I.jsxs(`tr`,{className:`border-b border-border align-top`,children:[I.jsx(`td`,{className:`py-1.5 pr-3`,children:e}),I.jsx(`td`,{className:`py-1.5`,children:t})]},n))})]})})]}),I.jsxs(`section`,{className:`flex flex-col gap-1`,children:[I.jsx(`h3`,{children:`存檔`}),I.jsx(`p`,{className:`m-0`,children:`內文與設定只存在這個瀏覽器裡，不會傳到任何伺服器；換瀏覽器或裝置就看不到了。重要的劇本請另外儲存一份（例如「儲存列印用 HTML」，或把內文複製到別的地方）。`})]}),I.jsxs(`section`,{className:`flex flex-col gap-1`,children:[I.jsx(`h3`,{children:`怎麼存成 PDF`}),I.jsxs(`p`,{className:`m-0`,children:[`按「列印成 PDF」（或 `,I.jsx(b,{children:`Ctrl`}),`＋`,I.jsx(b,{children:`P`}),`），在列印對話框的目的地選「另存為 PDF」。`,I.jsx(`strong`,{children:`邊界選「無」`}),`、縮放維持 100%，並`,I.jsx(`strong`,{children:`勾選「背景圖形」`}),`（建議使用 Chrome 或 Edge）。「儲存列印用 HTML」存下的是只有紙面的單一 HTML 檔，打開後列印也能做出一樣的 PDF。`]})]}),I.jsx(`div`,{children:I.jsx(S,{icon:I.jsx(de,{}),onClick:n,children:F.help.sample})})]})})}var dl=`coc-key-suggest`,Z=e=>G(t=>{e(t.meta)});function eu(){let e=U(e=>e.data.meta),t=M.useRef(null),n=M.useRef(null),r=M.useRef(!1);M.useEffect(()=>{uc.focusTitle=()=>{requestAnimationFrame(()=>requestAnimationFrame(()=>t.current?.focus()))}},[]),M.useEffect(()=>{if(!r.current)return;r.current=!1;let e=n.current?.querySelectorAll(`input[data-role="key"]`);e?.[e.length-1]?.focus()});let i=(e,t)=>Z(n=>{let r=e+t;if(r<0||r>=n.items.length)return;let[i]=n.items.splice(e,1);n.items.splice(r,0,i)});return I.jsxs(`div`,{className:`flex min-h-0 flex-col gap-4 overflow-auto px-4 pt-3 pb-10`,"data-testid":`coc-meta`,children:[I.jsx(ne,{label:F.meta.title,children:I.jsx(j,{ref:t,value:e.title,placeholder:F.meta.titlePlaceholder,className:`h-10 text-base font-bold`,onChange:e=>Z(t=>{t.title=e.target.value})})}),I.jsx(ne,{label:F.meta.subtitle,children:I.jsx(j,{value:e.subtitle,placeholder:F.meta.subtitlePlaceholder,onChange:e=>Z(t=>{t.subtitle=e.target.value})})}),I.jsx(ne,{label:F.meta.author,children:I.jsx(j,{value:e.author,placeholder:F.meta.authorPlaceholder,onChange:e=>Z(t=>{t.author=e.target.value})})}),I.jsxs(`div`,{className:`flex flex-col gap-1.5`,children:[I.jsxs(`fieldset`,{ref:n,className:`m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0`,"data-testid":`coc-items`,children:[I.jsx(`legend`,{className:`mb-1.5 p-0 text-sm font-medium text-muted`,children:F.meta.items}),e.items.map((t,n)=>I.jsxs(`div`,{className:`grid grid-cols-[minmax(5.5em,8.5em)_minmax(0,1fr)_auto] items-center gap-1.5`,"data-testid":`coc-item`,children:[I.jsx(j,{"data-role":`key`,list:dl,value:t.key,placeholder:F.meta.key,"aria-label":`${F.meta.key} ${n+1}`,onChange:e=>Z(t=>{t.items[n].key=e.target.value})}),I.jsx(j,{"data-role":`value`,value:t.value,placeholder:F.meta.value,"aria-label":`${F.meta.value} ${n+1}`,onChange:e=>Z(t=>{t.items[n].value=e.target.value})}),I.jsxs(`span`,{className:`flex`,children:[I.jsx(E,{size:`sm`,variant:`ghost`,label:`${F.meta.up}（第 ${n+1} 項）`,icon:I.jsx(ue,{}),disabled:n===0,onClick:()=>i(n,-1)}),I.jsx(E,{size:`sm`,variant:`ghost`,label:`${F.meta.down}（第 ${n+1} 項）`,icon:I.jsx(le,{}),disabled:n===e.items.length-1,onClick:()=>i(n,1)}),I.jsx(E,{size:`sm`,variant:`ghost`,label:`${F.meta.remove}（第 ${n+1} 項）`,icon:I.jsx(ee,{}),onClick:()=>Z(e=>{e.items.splice(n,1)})})]})]},n))]}),I.jsx(`datalist`,{id:dl,children:as.map(e=>I.jsx(`option`,{value:e},e))}),I.jsx(S,{size:`sm`,variant:`ghost`,icon:I.jsx(et,{}),className:`self-start border border-dashed border-border-strong`,onClick:()=>{r.current=!0,Z(e=>{e.items.push({key:``,value:``})})},children:F.meta.add})]}),I.jsxs(`div`,{className:`flex flex-col gap-1 text-xs leading-relaxed text-muted`,children:[I.jsx(`p`,{className:`m-0`,children:F.meta.hint1}),I.jsx(`p`,{className:`m-0`,children:F.meta.hint2})]})]})}var Q=new ae({gfm:!0,breaks:!0}),tu=e=>String(e).replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e]),$=e=>Q.parseInline(e||``),nu=e=>Q.parse(e),ru=(e,t)=>e.replace(/^(\s*<[a-zA-Z][\w-]*)/,`$1 data-line="${t}"`);function iu(e,t){let n=Q.lexer(e),r=t,i=``;for(let e of n){if(e.type!==`space`){let t=Object.assign([e],{links:n.links});i+=ru(Q.parser(t),r)}r+=(e.raw.match(/\n/g)??[]).length}return i}function au(e,t){let n=[],r=[],i=0,a=!1,o=()=>{r.join(``).trim()&&n.push(iu(r.join(`
`),t+i)),r=[]},s=(e,t)=>{r.length||(i=e),r.push(t)};for(let r=0;r<e.length;r++){let i=e[r];if(or(i)){a=!a,s(r,i);continue}if(a){s(r,i);continue}if(nr(i)){o(),n.push(`<div class="pb"></div>`);continue}let c=er(i);if(c){o();let i=[],a=1,s=r+1;for(;s<e.length;s++){if(er(e[s]))a++;else if(tr(e[s])&&--a===0)break;i.push(e[s])}let l=c.label||P.boxLabels[c.kind];n.push(`<div class="box box-${c.kind}" data-line="${t+r}"><div class="box-label">${$(l)}</div><div class="box-body">${au(i,t+r+1)}</div></div>`),r=s}else if(ir(i)){o();let i=r,a=[];for(;r<e.length&&ir(e[r]);)a.push(cr(e[r])),r++;r--,n.push(`<div class="desc" data-line="${t+i}"><div class="desc-label">${P.desc}</div><div class="desc-body">${nu(a.join(`
`))}</div></div>`)}else if(rr(i)){o();let a=[],s=r+1;for(;s<e.length;s++){let t=e[s];if(!t.trim()||ar(t))break;a.push(t)}let c=a.length?`<div class="judge-body">${nu(a.join(`
`))}</div>`:``;n.push(`<div class="judge" data-line="${t+r}"><div class="judge-head"><span class="judge-mark">▼</span><span class="judge-title">${$(sr(i))}</span></div>${c}</div>`),r=s-1}else s(r,i)}return o(),n.join(`
`)}function ou(e){let t=e.ownerDocument,n=t.createTreeWalker(e,4),r=[];for(;n.nextNode();)r.push(n.currentNode);for(let e of r){if(e.parentElement?.closest(`code,pre,.skill,.san`))continue;let n=dr(e.data);if(n.length===1&&!n[0].kind)continue;let r=t.createDocumentFragment();for(let e of n){if(!e.kind){r.append(e.text);continue}let n=t.createElement(`span`);n.className=e.kind,n.textContent=e.text,r.append(n)}e.replaceWith(r)}}function su(e,t=document){let n=t.createElement(`div`);return n.innerHTML=it.sanitize(e),ou(n),n}function cu(e,t,n=document){let r=e.replace(/\r\n?/g,`
`),i=su(au(r.split(`
`),0),n),a=[],o=0,s=0;for(let e of i.querySelectorAll(`h2,h3`)){e.id=`sec-${++o}`;let t=e.tagName===`H2`?2:3,r={level:t,text:(e.textContent??``).trim(),id:e.id,num:``};if(t===2){r.num=String(++s).padStart(2,`0`),e.setAttribute(`data-num`,r.num);let t=n.createElement(`span`);for(t.className=`ch-tx`;e.firstChild;)t.appendChild(e.firstChild);let i=n.createElement(`span`);i.className=`ch-no`,i.textContent=r.num,e.append(i,t)}else{let t=n.createElement(`span`);t.className=`sc-mk`,t.setAttribute(`aria-hidden`,`true`),e.prepend(t)}a.push(r)}return{title:t.title,subtitle:t.subtitle,author:t.author,overview:t.items.filter(e=>e.key.trim()&&e.value.trim()),chars:na(r),root:i,headings:a}}var lu=e=>(e.querySelector(`.ch-tx`)?.textContent??e.textContent??``).trim();function uu(e){return e.length?`<dl class="spec">${e.map(t=>`<div class="spec-item${[...t.value].length>16||e.length===1?` wide`:``}"><dt>${tu(t.key)}</dt><dd>${$(t.value)}</dd></div>`).join(``)}</dl>`:``}function du(e,t=document){return su(`<div class="cover-inner"><div class="cv-frame"></div>
<div class="cv-top">${P.coverMark}</div>
<div class="cv-main">
<h1 class="cv-title">${$(e.title||P.untitled)}</h1>
${e.subtitle?`<div class="cv-sub">${$(e.subtitle)}</div>`:``}
<div class="cv-orn"><span></span><span></span><span></span></div>
${e.author?`<div class="cv-author">${$(e.author)}</div>`:``}
</div>
${uu(e.overview)}
</div>`,t).firstElementChild}function ed(e,t=document){return su(`<div class="titleblock">
<div class="tb-title">${$(e.title||P.untitled)}</div>
${e.subtitle?`<div class="tb-sub">${$(e.subtitle)}</div>`:``}
${e.author?`<div class="tb-author">${P.author}　${$(e.author)}</div>`:``}
${uu(e.overview)}
</div>`,t).firstElementChild}function td(e,t=document){let n=[],r=t.createElement(`h2`);r.className=`toc-title`;let i=t.createElement(`span`);i.className=`toc-mark`,i.textContent=P.tocMark;let a=t.createElement(`span`);a.className=`toc-tx`,a.textContent=P.toc,r.append(i,a),n.push(r);for(let r of e.headings){let e=t.createElement(`a`);e.className=`toc-item lv${r.level}${r.level===2?` kwn`:``}`,e.href=`#${r.id}`,e.dataset.target=r.id;let i=t.createElement(`span`);i.className=`n`,i.textContent=r.num;let a=t.createElement(`span`);a.className=`t`,a.textContent=r.text;let o=t.createElement(`span`);o.className=`dots`;let s=t.createElement(`span`);s.className=`pg`,s.textContent=`00`,e.append(i,a,o,s),n.push(e)}return n}var nd=/^H[1-6]$/,rd=e=>nd.test(e.tagName)||e.classList.contains(`kwn`),id=e=>nd.test(e.tagName)||e.tagName===`HR`||e.tagName===`IMG`||e.classList.contains(`toc-item`),ad=e=>e.matches(`.desc,.box,.judge,table,pre,blockquote,.titleblock`),od=e=>e.nodeType===1&&e.matches(`.box-label,.desc-label,.judge-head,thead,caption`);function sd(e,t){for(let n of[`box`,`desc`]){if(!e.classList.contains(n))continue;let r=`:scope > .${n}-label`;if(e.querySelector(r))continue;let i=t.querySelector(r);if(!i)continue;let a=i.cloneNode(!0);n===`box`&&!i.dataset.cont&&(a.append(P.cont),a.dataset.cont=`1`),e.prepend(a)}e.matches(`.judge,.box,.desc`)&&e.classList.add(rt.cont)}function cd(e){let t=e.lastElementChild;return!t||t.getBoundingClientRect().bottom<=e.getBoundingClientRect().bottom+.5}function ld(e,t,n){let r=n.stage.ownerDocument,i=n.fits??cd,a=r.createElement(`div`);a.className=ct(t.paper,t.theme),a.dataset.paper=t.paper,a.dataset.theme=t.theme,n.stage.replaceChildren(a);let o=[],s=e=>()=>{let t=r.createElement(`div`);t.className=e?`page ${e}`:`page`;let n=r.createElement(`div`);n.className=`page-head`;let i=r.createElement(`span`);i.className=`ph-title`;let s=r.createElement(`span`);s.className=`ph-chap`,n.append(i,s);let c=r.createElement(`div`);c.className=`page-body`;let l=r.createElement(`div`);return l.className=`page-foot`,t.append(n,c,l),a.appendChild(t),o.push(t),c},c={fits:i,keepWithNext:rd,atomic:id,avoidBreak:ad,isChrome:od,afterSplit:sd,dropPage:()=>o.pop()?.remove()};if(t.cover){let t=r.createElement(`div`);t.className=`page cover`,t.appendChild(du(e,r)),a.appendChild(t),o.push(t)}t.toc&&e.headings.length&&nt(td(e,r),{...c,newPage:s(`toc-page`)});let l=[...e.root.children];t.cover||l.unshift(ed(e,r)),nt(l,{...c,newPage:s(``),isBreak:e=>e.classList.contains(`pb`),breakBefore:t.chapter?e=>e.tagName===`H2`:void 0}),o.forEach((e,t)=>{e.dataset.no=String(t+1),e.classList.add((t+1)%2?`odd`:`even`);let n=e.querySelector(`.page-foot`);n&&(n.textContent=String(t+1))});for(let e of a.querySelectorAll(`.toc-item`)){let t=a.querySelector(`[id="${e.dataset.target??``}"]`),n=e.querySelector(`.pg`);n&&(n.textContent=(t?.closest(`.page`)?.dataset.no??``)||``)}let u=aa(e.title),d=null;for(let e of o){if(e.classList.contains(`cover`))continue;let n=e.querySelectorAll(`.page-body h2[id]`),i=e.querySelector(`.page-head`),a=n[0],o=e.classList.contains(`toc-page`)?{num:``,text:P.toc}:a?{num:a.dataset.num??``,text:lu(a)}:d;if(i){if(t.header&&(u||o)){i.querySelector(`.ph-title`)?.append(u);let e=i.querySelector(`.ph-chap`);if(e&&o){if(o.num){let t=r.createElement(`b`);t.textContent=o.num,e.append(t)}e.append(o.text)}}else i.remove()}if(n.length){let e=n[n.length-1];d={num:e.dataset.num??``,text:lu(e)}}}let f=0;for(let e of o){let t=e.querySelector(`.page-body`);t&&!i(t)&&(e.classList.add(`overflow`),f++)}return{book:a,pages:o.length,over:f}}function ud(e){let t=e.cloneNode(!0);for(let e of t.querySelectorAll(`.is-cursor`))e.classList.remove(`is-cursor`);for(let e of t.querySelectorAll(`[data-line]`))e.removeAttribute(`data-line`);return t}var dd=e=>e.replace(/[&<>]/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`})[e]),ef=e=>aa(e)||P.fallbackTitle,tf=e=>`${ef(e).replace(/[\\/:*?"<>|\s]+/g,`_`)}_列印用.html`,nf=e=>{let t=A[e];return`@page{size:${t.w}mm ${t.h}mm;margin:0}`};function rf({title:e,paper:t,book:n}){let r=ud(n);return`<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${dd(ef(e))}</title>
${dt()}
<style>${nf(t)}</style>
<style>${lt}</style>
<style>html,body{margin:0}body{background:#e9e7e2;padding:24px 0}@media print{body{background:none;padding:0}}</style>
</head>
<body>
${r.outerHTML}
</body>
</html>
`}function af({title:e,paper:t,theme:n,book:r,dryRun:i}){let a=[...ud(r).querySelectorAll(`:scope > .page`)].map(e=>e.outerHTML);return tt({title:ef(e),css:lt,pages:a,size:A[t],head:dt(),bodyClass:ct(t,n),dryRun:i})}var of=`
.coc-ed{
  --fmt-h2:#d7dbe0;--fmt-h3:#9aa1a8;--fmt-desc:#7f9fd6;--fmt-judge:#e0a85a;--fmt-kp:#ad95dc;--fmt-pl:#5fb8a6;
  --fmt-note:#b9b2a4;--fmt-warn:#e78a72;--fmt-san:#ee9a88;--fmt-table:#9aa6b1;--fmt-pb:#6f767d;
  --hl-head-bg:rgba(255,255,255,.07);--hl-desc:#a9c2ee;--hl-desc-bg:rgba(110,150,220,.11);--hl-judge:#ebbd78;
  --hl-mark:#8e959c;--hl-table:#b5bec7;--hl-code:#8e959c;--hl-pb-a:rgba(255,255,255,.05);
  --hl-in-kp:rgba(160,130,220,.11);--hl-in-pl:rgba(90,180,160,.10);--hl-in-note:rgba(185,178,164,.08);--hl-in-warn:rgba(230,120,100,.11);
  --hl-skill-bg:rgba(255,255,255,.11);--hl-san:#f3a594;--hl-san-bg:rgba(240,120,100,.17);--hl-flash:rgba(240,200,80,.35)
}
:root[data-theme='light'] .coc-ed{
  --fmt-h2:#2a2f34;--fmt-h3:#80868c;--fmt-desc:#6f8fc4;--fmt-judge:#d99a48;--fmt-kp:#9a80c8;--fmt-pl:#4f9c8e;
  --fmt-note:#b3ad9f;--fmt-warn:#d4735b;--fmt-san:#dd8a78;--fmt-table:#8a939b;--fmt-pb:#b9bdc1;
  --hl-head-bg:#eeeeea;--hl-desc:#35507a;--hl-desc-bg:#f1f5fb;--hl-judge:#8f520c;
  --hl-mark:#6b7177;--hl-table:#4f575d;--hl-code:#6b7075;--hl-pb-a:#f1f0ec;
  --hl-in-kp:#f7f3fc;--hl-in-pl:#eff7f4;--hl-in-note:#f7f6f2;--hl-in-warn:#fdf2ee;
  --hl-skill-bg:rgba(0,0,0,.07);--hl-san:#ad3f29;--hl-san-bg:#fbe7e1;--hl-flash:#fff0b0
}
.coc-ed [data-highlight-layer]>[data-ln]::before{content:"";position:absolute;left:-14px;top:0;bottom:0;width:3px;border-radius:2px;background:var(--bar,transparent)}
.coc-ed .ln-h1,.coc-ed .ln-h2{background:var(--hl-head-bg)}
.coc-ed .ln-h3{--bar:var(--fmt-h3)}
.coc-ed .ln-desc{color:var(--hl-desc);background:var(--hl-desc-bg);--bar:var(--fmt-desc)}
.coc-ed .ln-judge{color:var(--hl-judge)}
.coc-ed .ln-jbody{--bar:color-mix(in srgb,var(--fmt-judge) 55%,transparent)}
.coc-ed .ln-box-open,.coc-ed .ln-box-close{color:var(--hl-mark)}
.coc-ed .ln-b-kp{--bar:var(--fmt-kp)}.coc-ed .ln-inbox.ln-b-kp{background:var(--hl-in-kp)}
.coc-ed .ln-b-pl{--bar:var(--fmt-pl)}.coc-ed .ln-inbox.ln-b-pl{background:var(--hl-in-pl)}
.coc-ed .ln-b-note{--bar:var(--fmt-note)}.coc-ed .ln-inbox.ln-b-note{background:var(--hl-in-note)}
.coc-ed .ln-b-warn{--bar:var(--fmt-warn)}.coc-ed .ln-inbox.ln-b-warn{background:var(--hl-in-warn)}
.coc-ed .ln-pb{color:var(--hl-mark);background:repeating-linear-gradient(135deg,var(--hl-pb-a) 0 6px,transparent 6px 12px)}
.coc-ed .ln-table{color:var(--hl-table)}
.coc-ed .ln-code{color:var(--hl-code)}
.coc-ed .hl-skill{background:var(--hl-skill-bg);border-radius:3px}
.coc-ed .hl-san{color:var(--hl-san);background:var(--hl-san-bg);border-radius:3px}
.coc-ed .ln-flash{animation:coc-flash 1.2s ease-out}
@keyframes coc-flash{from{background:var(--hl-flash)}}
@media (prefers-reduced-motion:reduce){.coc-ed .ln-flash{animation-duration:.01s}}
.coc-ed .fmt-dot{display:inline-block;width:7px;height:7px;border-radius:2px;background:var(--dot)}
`,sf=300,cf=20;function lf(){M.useLayoutEffect(()=>{let e=document.getElementById(`coc-style`);e||(e=document.createElement(`style`),e.id=`coc-style`,document.head.appendChild(e)),e.textContent=`${lt}
${en}
${of}`},[]),M.useEffect(()=>{for(let e of ut)for(let t of e.weights)c(e.family,t)},[])}function uf(e,t){let n=-1;for(let r of e.querySelectorAll(`[data-line]`)){let e=Number(r.dataset.line);e<=t&&e>n&&(n=e)}return n<0?[]:[...e.querySelectorAll(`[data-line="${n}"]`)]}function df(){lf();let e=U(e=>e.data.text),t=U(e=>e.data.meta),{paper:n,theme:r,cover:i,toc:a,chapter:o,header:s,zoom:c}=U(e=>e.data.settings),l=M.useRef(null),u=M.useRef(null),d=M.useRef(null),f=M.useRef(null),p=M.useRef(null),[m,h]=M.useState(1),g=()=>{p.current&&clearTimeout(p.current),p.current=null;let e=u.current;if(!e)return;d.current||=function(){let e=document.createElement(`div`);return e.className=`coc-stage`,e.setAttribute(`aria-hidden`,`true`),Object.assign(e.style,{position:`fixed`,left:`-20000px`,top:`0`,visibility:`hidden`,pointerEvents:`none`}),document.body.appendChild(e),e}();let t=lc();try{let n=cu(t.text,t.meta),r=ld(n,t.settings,{stage:d.current}),i=l.current?.scroller?.scrollTop;e.replaceChildren(r.book),d.current.replaceChildren(),f.current=r.book,i!=null&&l.current?.scroller&&(l.current.scroller.scrollTop=i),q({error:null,status:{chars:n.chars,chapters:n.headings.filter(e=>e.level===2).length,scenes:n.headings.filter(e=>e.level===3).length,pages:r.pages,over:r.over,paper:t.settings.paper}}),Y.syncCaret(J.caretLine(),!1)}catch(e){d.current?.replaceChildren(),q({error:F.errors.layout(e instanceof Error?e.message:String(e))})}},_=e=>{p.current&&clearTimeout(p.current),p.current=setTimeout(g,e)},v=M.useRef(!0);M.useEffect(()=>{v.current||_(500)},[e]),M.useEffect(()=>{v.current||_(400)},[t]),M.useEffect(()=>{v.current=!1,g()},[n,r,i,a,o,s]),M.useEffect(()=>{let e=document.fonts,t=()=>_(sf);return e?.addEventListener?.(`loadingdone`,t),()=>{e?.removeEventListener?.(`loadingdone`,t),p.current&&clearTimeout(p.current),d.current?.remove(),d.current=null}},[]),M.useEffect(()=>{Y.syncCaret=(e,t)=>{let n=u.current;if(!n)return;for(let e of n.querySelectorAll(`.is-cursor`))e.classList.remove(`is-cursor`);let r=uf(n,e);for(let e of r)e.classList.add(`is-cursor`);t&&r[0]&&J.focused()&&l.current?.revealRect(r[0].getBoundingClientRect(),.35)},Y.flush=()=>((p.current||!f.current)&&g(),f.current),Y.scrollTop=()=>{let e=l.current?.scroller;e&&(e.scrollTop=0)}});let y=re(A[n].w);M.useLayoutEffect(()=>{let e=l.current?.scroller;if(!e)return;let t=()=>{e.clientWidth>0&&h(l.current?.fitWidthZoom(.25,1.25)??1)};t();let n=new ResizeObserver(t);return n.observe(e),()=>n.disconnect()},[y]);let b=c===`auto`?m:c;return I.jsx(at,{ref:l,zoom:b,onZoomChange:e=>G(t=>{t.settings.zoom=Math.max(rs,Math.min(3,e))}),contentWidth:y,minZoom:rs,maxZoom:3,padding:cf,"aria-label":F.preview.region,className:`coc-preview h-full bg-surface-2`,children:I.jsx(`div`,{ref:u,"data-testid":`coc-paper`,onClick:e=>{let t=e.target,n=t.closest(`a[href^="#"]`);if(n){e.preventDefault();let t=n.getAttribute(`href`)?.slice(1)??``,r=u.current?.querySelector(`[id="${t}"]`),i=l.current?.content;if(r&&i){let e=(r.getBoundingClientRect().top-i.getBoundingClientRect().top)/b;l.current?.scrollToContentY(e,.08)}return}if(t.closest(`.cover,.titleblock`)){q({pane:`edit`,sub:`meta`}),uc.focusTitle();return}let r=t.closest(`[data-line]`);r&&J.jumpToLine(Number(r.dataset.line))}})})}var ep=(e,t)=>G(n=>{n.settings[e]=t}),tp={mono:[N.mono.ink,`#ffffff`],antique:[N.antique.accent,N.antique[`cover-bg`]],night:[N.night[`cover-bg`],N.night.num]};function np({theme:e}){let[t,n]=tp[e];return I.jsx(`span`,{title:tn[e],className:`inline-block size-4 rounded-full shadow-[0_0_0_1px_rgba(127,127,127,.5)]`,style:{background:`linear-gradient(135deg, ${t} 50%, ${n} 50%)`}})}function rp(){let e=Y.flush();if(!e)return;let t=lc();af({title:t.meta.title,paper:t.settings.paper,theme:t.settings.theme,book:e})}function ip(){let e=C();return()=>{var t,n;let r=Y.flush();if(!r)return;let i=lc(),a=(t={title:i.meta.title,paper:i.settings.paper,book:r},n=tf(t.title),k(rf(t),n,`text/html;charset=utf-8`),n);e({title:F.toast.saved(a),tone:`success`})}}function ap({onHelp:e}){let t=U(e=>e.data.settings),n=W(e=>e.data.foldBar),r=W(e=>e.patch),i=K(e=>e.pane),o=w(),c=C(),l=ip(),u=t.zoom===`auto`?`auto`:String(t.zoom),f=M.useMemo(()=>{let e=[{value:`auto`,label:F.toolbar.fit},...ns.map(e=>({value:String(e),label:F.toolbar.custom(e)}))];return t.zoom!==`auto`&&!ns.includes(t.zoom)&&e.push({value:String(t.zoom),label:F.toolbar.custom(t.zoom)}),e},[t.zoom]),m=async()=>{await o({title:F.confirm.newTitle,description:F.confirm.newDesc,confirmLabel:F.confirm.newOk,danger:!0})&&(G(e=>{e.text=``,e.meta=ss()}),Y.scrollTop(),J.scrollTop(),q({pane:`edit`,sub:`meta`}),uc.focusTitle(),c({title:F.toast.newDone,tone:`success`}))};return I.jsxs(`div`,{className:`flex flex-col gap-2`,role:`toolbar`,"aria-label":F.toolbar.label,children:[I.jsxs(`div`,{className:`flex items-center gap-2 lg:hidden`,children:[I.jsx(S,{size:`sm`,variant:`secondary`,"aria-expanded":!n,icon:n?I.jsx(p,{}):I.jsx(h,{}),onClick:()=>r({foldBar:!n}),children:F.toolbar.fold}),I.jsx(s,{"aria-label":F.toolbar.pane,className:`ml-auto`,value:i,onValueChange:e=>q({pane:e}),options:[{value:`edit`,label:F.toolbar.paneEdit},{value:`preview`,label:F.toolbar.panePreview}]})]}),I.jsxs(`div`,{className:D(`flex flex-wrap items-center gap-x-4 gap-y-2`,n&&`max-lg:hidden`),"data-testid":`coc-settings`,children:[I.jsxs(`div`,{className:`flex items-center gap-2`,children:[I.jsx(`span`,{className:`text-xs text-muted`,id:`coc-paper-label`,children:F.toolbar.paper}),I.jsx(s,{"aria-labelledby":`coc-paper-label`,size:`sm`,value:t.paper,onValueChange:e=>ep(`paper`,e),options:es.map(e=>({value:e,label:e}))})]}),I.jsxs(`div`,{className:`flex items-center gap-2`,children:[I.jsx(`span`,{className:`text-xs text-muted`,id:`coc-theme-label`,children:F.toolbar.theme}),I.jsx(s,{"aria-labelledby":`coc-theme-label`,size:`sm`,value:t.theme,onValueChange:e=>ep(`theme`,e),options:ts.map(e=>({value:e,label:``,icon:I.jsx(np,{theme:e}),ariaLabel:tn[e]}))}),I.jsx(`span`,{className:`hidden min-w-[6em] text-xs text-muted xl:inline`,"data-testid":`coc-theme-name`,children:tn[t.theme]})]}),I.jsxs(`fieldset`,{className:`m-0 flex flex-wrap items-center gap-1 border-0 p-0`,children:[I.jsx(`legend`,{className:`sr-only`,children:F.toolbar.options}),[`cover`,`toc`,`chapter`,`header`].map(e=>I.jsx(S,{size:`sm`,pressed:t[e],className:`rounded-full`,onClick:()=>ep(e,!t[e]),children:F.options[e]},e))]}),I.jsx(a,{"aria-label":F.toolbar.zoom,size:`sm`,className:`w-28`,value:u,onValueChange:e=>ep(`zoom`,e===`auto`?`auto`:Number(e)),options:f}),I.jsxs(`div`,{className:`flex flex-wrap items-center gap-1.5 max-sm:grid max-sm:w-full max-sm:grid-cols-2 lg:ml-auto`,children:[I.jsx(S,{size:`sm`,icon:I.jsx(_,{}),onClick:()=>void m(),children:F.toolbar.newDoc}),I.jsx(S,{size:`sm`,icon:I.jsx(v,{}),onClick:e,children:F.toolbar.help}),I.jsx(S,{size:`sm`,icon:I.jsx(g,{}),title:F.toolbar.saveHtmlTitle,onClick:l,children:F.toolbar.saveHtml}),I.jsx(S,{size:`sm`,variant:`primary`,icon:I.jsx(x,{}),title:d(F.toolbar.printTitle,`mod+p`),onClick:rp,children:F.toolbar.print})]})]})]})}function op(){let e=K(e=>e.sub);return I.jsx(o,{"aria-label":F.editor.tabs,value:e,onValueChange:e=>q({sub:e}),keepMounted:!0,className:`h-full min-h-0 [&>[role=tabpanel]]:min-h-0 [&>[role=tabpanel]]:flex-1 [&>[role=tabpanel]]:pt-0 [&>[role=tabpanel][data-state=active]]:flex [&>[role=tabpanel]]:flex-col`,listClassName:`px-3 items-end`,items:[{value:`text`,label:F.editor.tabText,content:I.jsx(al,{})},{value:`meta`,label:F.editor.tabMeta,content:I.jsx(eu,{})}]})}function sp(){let e=K(e=>e.status),t=l(V);return I.jsxs(`div`,{"data-testid":`coc-status`,className:`flex flex-wrap items-center gap-x-4 gap-y-0.5 px-1 text-xs text-muted`,children:[e?I.jsxs(I.Fragment,{children:[I.jsx(`span`,{children:F.status.chars(e.chars)}),I.jsx(`span`,{children:F.status.heads(e.chapters+e.scenes,e.chapters,e.scenes)}),I.jsx(`span`,{children:F.status.pages(e.paper,e.pages)}),e.over?I.jsx(`span`,{className:`font-bold text-danger`,"data-testid":`coc-over`,children:F.status.over(e.over)}):null]}):null,t?I.jsx(`span`,{className:`text-warning`,children:F.status.saveFailed}):null,I.jsx(`span`,{className:`ml-auto hidden lg:inline`,children:F.preview.tip})]})}var cp=[{keys:`/`,label:F.shortcuts.open,group:F.shortcuts.group},{keys:[`arrowup`,`arrowdown`],label:F.shortcuts.move,group:F.shortcuts.group},{keys:[`enter`,`tab`],label:F.shortcuts.insert,group:F.shortcuts.group},{keys:`escape`,label:F.shortcuts.close,group:F.shortcuts.group},{keys:`mod+p`,label:F.shortcuts.print,group:F.shortcuts.output,allowInInput:!0,handler:e=>{e.preventDefault(),rp()}}];function lp(){let e=K(e=>e.pane),t=K(e=>e.error),[n,r]=M.useState(!1),i=w(),a=C(),o=async()=>{await i({title:F.confirm.sampleTitle,description:F.confirm.sampleDesc,confirmLabel:F.confirm.sampleOk,danger:!0})&&(G(e=>{e.text=rc,e.meta=structuredClone(nc)}),r(!1),a({title:F.toast.sampleDone,tone:`success`}))};return I.jsxs(`div`,{className:`flex min-h-0 flex-col gap-2 lg:h-[calc(100dvh-8.5rem)] lg:min-h-[560px]`,"data-testid":`coc-root`,children:[I.jsx(ap,{onHelp:()=>r(!0)}),I.jsxs(`div`,{className:`grid min-h-0 flex-1 grid-cols-1 gap-2 lg:grid-cols-[minmax(320px,44%)_minmax(0,1fr)]`,children:[I.jsx(`section`,{"aria-label":F.editor.region,className:D(`flex h-[78dvh] min-h-[420px] flex-col overflow-hidden rounded-lg border border-border bg-surface lg:h-auto lg:min-h-0`,e!==`edit`&&`max-lg:hidden`),children:I.jsxs(`div`,{className:`relative flex min-h-0 flex-1 flex-col`,children:[I.jsx(op,{}),I.jsxs(`div`,{className:`pointer-events-none absolute top-0 right-3 flex h-9 items-center gap-2 [&>*]:pointer-events-auto`,children:[I.jsx(`span`,{className:`hidden lg:inline`,children:I.jsx(sl,{})}),I.jsx(cl,{})]})]})}),I.jsxs(`section`,{"aria-label":F.preview.region,className:D(`flex h-[78dvh] min-h-[420px] flex-col overflow-hidden rounded-lg border border-border lg:h-auto lg:min-h-0`,e!==`preview`&&`max-lg:hidden`),children:[t?I.jsx(O,{tone:`danger`,children:t}):null,I.jsx(`div`,{className:`min-h-0 flex-1`,children:I.jsx(df,{})})]})]}),I.jsx(sp,{}),I.jsx(ul,{open:n,onOpenChange:r,onSample:()=>void o()})]})}ot.createRoot(document.getElementById(`root`)).render(I.jsx(M.StrictMode,{children:I.jsx(function(){return I.jsx(y,{toolId:V,shortcuts:cp,body:I.jsx(lp,{})})},{})}));