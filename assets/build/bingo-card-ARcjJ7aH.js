import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import"./preload-BonPLR5H.js";import{n as t,r as n}from"./shared-CPjkvWvE.js";import{i as r}from"./shared-CAquHkaB.js";import{t as i}from"./chevron-left-BHHjgVaJ.js";import{x as a}from"./shared-B6Qh7LIf.js";import{p as o}from"./icons-Cj9GgVZW.js";import{C as s}from"./shared-BknAKJ5G.js";import{Y as c,Zt as l,l as u}from"./shared-DlQIcpZT.js";import{n as d,r as f,t as p}from"./DocToolShell-qkO0AIGH.js";import{t as m}from"./docFields-BZrLCkpg.js";import{t as h}from"./PicturePdf-B_GLjVZd.js";import{n as g,t as _}from"./PlayerHtml-DEnWAivy.js";import{d as v,o as y,r as b,t as x}from"./vector-F0B_e6ko.js";import{a as S,d as C,f as w,l as T,m as E,r as ee,s as D,t as te,u as ne,v as O,y as k}from"./kit-Bj7Fa4xI.js";import{n as re,t as ie}from"./interactive-Bv3_bO1f.js";import{_ as A,b as ae,h as j,j as oe,m as se,p as M,v as N,y as P}from"./shared-CxHjRqcC.js";var F=e(r(),1),ce=n(),I={w:1050,h:1480},le={fresh:{back:`#ffffff`,cell:`#ffffff`,ink:`#22262e`,soft:`#666b76`,line:`#c9cdd6`,family:x},horror:{back:`#15161a`,cell:`#202227`,ink:`#ece7dc`,soft:`#a49d90`,line:`#4a4d55`,family:b},parchment:{back:`#ecd9ad`,cell:`#f8edcf`,ink:`#3a2818`,soft:`#7a6040`,line:`#9b7a4c`,family:b},mono:{back:`#ffffff`,cell:`#ffffff`,ink:`#000000`,soft:`#333333`,line:`#000000`,family:x}},L=e=>({...le[e.style],accent:e.style===`mono`?`#000000`:e.accent});function ue(e,t,n,r){for(let i=r;i>12;--i){let r=v(e,i,t);if(r.length*i*1.3>n||r.some(e=>y(e,i)>t+16))continue;let a=r;for(let n=t*.95;n>t*.4;n-=t*.05){let t=v(e,i,n);if(t.length>r.length)break;a=t}return{size:i,rows:a}}return{size:12,rows:v(e,12,t).slice(0,Math.floor(n/15))}}function R(e,t,n){let{w:r,h:i}=I,a=L(e),o=[E(0,0,r,i,{fill:a.back})];e.style===`parchment`&&o.push(...ne(r,i,`bingo`),E(26,26,r-52,i-52,{stroke:a.line,width:4}),E(36,36,r-72,i-72,{stroke:a.line,width:1.5})),e.style===`fresh`&&o.push(E(0,0,r,24,{fill:a.accent})),e.style===`horror`&&o.push(E(24,24,r-48,i-48,{stroke:te(a.accent,.7),width:3}));let s=r-150,c=e.title.trim()||`BINGO`;o.push(k(c,r/2,128,S(c,74,s),{anchor:`middle`,fill:e.style===`horror`?a.ink:a.accent,weight:900,family:a.family}));let l=e.subtitle.trim();l&&o.push(k(l,r/2,204,S(l,30,s),{anchor:`middle`,fill:a.soft,family:a.family}));let u=s/e.size,d=260;e.size===5?([...`BINGO`].forEach((e,t)=>{o.push(ee(75+u*(t+.5),d+44,40,{fill:a.accent}),k(e,75+u*(t+.5),d+46,46,{anchor:`middle`,fill:a.back,weight:900}))}),d+=106):d+=40,t.forEach((t,n)=>{let r=75+n%e.size*u,i=d+Math.floor(n/e.size)*u;if(t===null){o.push(E(r,i,u,u,{fill:T(a.cell,a.accent,e.style===`mono`?0:.16),stroke:a.line,width:2.5}),C(w(O(r+u/2,i+u*.4,u*.27,5,.44)),{fill:a.accent}));let t=e.freeText.trim();t&&o.push(k(t,r+u/2,i+u*.8,S(t,u*.15,u-20),{anchor:`middle`,fill:a.ink,weight:700,family:a.family}));return}o.push(E(r,i,u,u,{fill:a.cell,stroke:a.line,width:2.5}));let{size:s,rows:c}=ue(t,u-22,u-22,e.size===3?46:e.size===4?37:30);c.forEach((e,t)=>{o.push(k(e,r+u/2,i+u/2+(t-(c.length-1)/2)*s*1.32,s,{anchor:`middle`,fill:a.ink,weight:500,family:a.family}))})}),o.push(E(75,d,s,s,{stroke:e.style===`fresh`?a.accent:a.line,width:6}));let f=i-78;return o.push(k(`名字`,75,f,28,{fill:a.soft,family:a.family}),D(147,f+18,535,f+18,{stroke:a.soft,width:2})),e.numbered&&o.push(k(`No. ${String(n).padStart(2,`0`)}`,r-75,f,28,{anchor:`end`,fill:a.soft,weight:700})),{width:r,height:i,items:o}}var de={1:{width:210,height:297},2:{width:297,height:210}};function et(e,t){let n=t.map((t,n)=>R(e,t,n+1)),r=L(e),i=[],{w:a,h:o}=I;if(e.perPage===1){for(let t of n){let n=a*1.08,s=n*297/210;i.push({width:n,height:s,items:[E(0,0,n,s,{fill:e.style===`horror`||e.style===`parchment`?r.back:`#ffffff`}),{type:`group`,x:(n-a)/2,y:(s-o)/2,items:t.items}]})}return i}for(let e=0;e<n.length;e+=2){let t=.94,r=a*2,s=r*210/297,c=[E(0,0,r,s,{fill:`#ffffff`})];for(let[r,i]of n.slice(e,e+2).entries())c.push({type:`group`,x:r*a+a*.06000000000000005/2,y:(s-o*t)/2,scale:t,items:i.items});c.push(D(a,0,a,s,{stroke:`#999999`,width:1.5,dash:[8,8]})),i.push({width:r,height:s,items:c})}return i}function z(e,t){let n=t.size,r=n*n-(t.free===null?0:1),i=t.free===null?-1:(n*n-1)/2,a={card:[],on:[]},o=()=>{let e=t.items.map((e,t)=>t);for(let t=0;t<r;t++){let n=t+Math.floor(Math.random()*(e.length-t)),r=e[t];e[t]=e[n],e[n]=r}let n=e.slice(0,r);i>=0&&n.splice(i,0,-1),a={card:n,on:i>=0?[i]:[]}},s=()=>{try{localStorage.setItem(t.key,JSON.stringify(a))}catch{}};o();try{let e=JSON.parse(localStorage.getItem(t.key)||`null`);e&&Array.isArray(e.card)&&Array.isArray(e.on)&&e.card.length===n*n&&e.card.every((e,n)=>n===i?e===-1:typeof e==`number`&&!!t.items[e])&&(a={card:e.card,on:e.on.filter(e=>typeof e==`number`&&e>=0&&e<n*n)})}catch{}s();let c=(e,t,n)=>{let r=document.createElement(e);return r.className=t,n&&(r.textContent=n),r};e.textContent=``;let l=c(`div`,`bg-box`);t.title&&l.append(c(`h1`,`bg-title`,t.title)),t.subtitle&&l.append(c(`p`,`bg-sub`,t.subtitle));let u=c(`div`,`bg-grid`);u.style.gridTemplateColumns=`repeat(${n},minmax(0,1fr))`;let d=c(`p`,`bg-say`);d.setAttribute(`role`,`status`);let f=c(`div`,`bg-bar`),p=c(`button`,`bg-btn`,t.labels.clear),m=c(`button`,`bg-btn`,t.labels.fresh);p.type=`button`,m.type=`button`,f.append(p,m),l.append(u,d,f),e.append(l);let h=[],g=Array.from({length:n},(e,t)=>t);for(let e of g)h.push(g.map(t=>e*n+t)),h.push(g.map(t=>t*n+e));h.push(g.map(e=>e*n+e)),h.push(g.map(e=>e*n+n-1-e));let _=[],v=0,y=e=>{let n=h.filter(e=>e.every(e=>a.on.includes(e))),r=new Set(n.flat());_.forEach((e,t)=>{e.setAttribute(`aria-pressed`,String(a.on.includes(t))),e.classList.toggle(`bg-lit`,r.has(t))}),d.textContent=n.length?`${t.labels.bingo}　${n.length} ${t.labels.line}`:t.labels.hint,d.classList.toggle(`bg-win`,n.length>0),!e&&n.length>v&&d.animate&&!matchMedia(`(prefers-reduced-motion: reduce)`).matches&&d.animate([{transform:`scale(1)`},{transform:`scale(1.25)`},{transform:`scale(1)`}],{duration:450}),v=n.length,s()},b=()=>{u.textContent=``,_=a.card.map((e,n)=>{let r=c(`button`,e<0?`bg-cell bg-free`:`bg-cell`,e<0?t.free||`★`:t.items[e]);return r.type=`button`,e<0&&(r.disabled=!0),r.onclick=()=>{a.on=a.on.includes(n)?a.on.filter(e=>e!==n):[...a.on,n],y()},u.append(r),r}),y(!0)},x=0;return((e,n,r)=>{e.onclick=()=>{e.getAttribute(`data-sure`)?(e.removeAttribute(`data-sure`),e.textContent=n,r()):(e.setAttribute(`data-sure`,`1`),e.textContent=t.labels.sure,clearTimeout(x),x=window.setTimeout(()=>{for(let[e,n]of[[p,t.labels.clear],[m,t.labels.fresh]])e.removeAttribute(`data-sure`),e.textContent=n},3e3))}})(m,t.labels.fresh,()=>{o(),b()}),p.onclick=()=>{a.on=i>=0?[i]:[],y()},b(),{destroy(){clearTimeout(x),e.textContent=``}}}var B={coc:`有人說「我們分頭行動」
圖書館檢定失敗
在圖書館找到關鍵的舊報紙
第一次理智檢定就失敗
有人陷入瘋狂
打電話，沒有人接
訊號剛好斷了
停電
手電筒沒電
有人讀了不該讀的書
聽見門後有聲音
決定不要開那扇門
結果還是開了
NPC 話說到一半就死了
有人帶了撬棍
擲出大成功，但用在開車
擲出大失敗
推動檢定
推動檢定又失敗
花掉幸運值
警察不相信你們
有人偷偷把證物帶走
提議放火燒掉
真的放火燒了
醫院醒來
地下室
牆上有奇怪的符號
日記最後一頁被撕掉
有人角色死亡
有人問「這要擲理智嗎」
看見了，但說不出是什麼
聞到海水的味道
最和善的 NPC 是兇手`,fantasy:`在酒館接到委託
擲出 20
擲出 1
有人想跟龍談條件
寶箱是怪物
踩到陷阱
忘了自己有那個法術
補血給還有血的人
為了 1 枚金幣殺價
撿起來路不明的武器
直接戴上不明的戒指
盜賊偷自己人的東西
吟遊詩人想說服敵人
野蠻人直接撞門
門其實沒有鎖
給哥布林取名字
收養了一隻動物
火球燒到隊友
有人倒地
差 1 點就命中
討論 30 分鐘怎麼過橋
長休被打斷
說「我檢查有沒有陷阱」
假裝是衛兵混進城
欠了某個神一個人情
坐騎跑掉了
繩子派上用場
和重要的 NPC 吵架
最後一擊超帥
迷路
戰利品分不平
說「我有一個計畫」
計畫第一步就失敗`,gm:`準備的地圖沒有用到
玩家往反方向走
臨時編一個 NPC 的名字
那個 NPC 變成最受歡迎的人
忘了 NPC 叫什麼
玩家一句話猜中真相
假裝沒有猜中
翻規則書找了五分鐘
說「先這樣，之後再查」
音樂放錯
有人遲到
玩家忘記上次發生什麼
玩家記得比主持人清楚
敵人太弱，偷偷加血
敵人太強，偷偷扣血
暗骰之後笑了
沒有事也暗骰
說「你確定嗎？」
線索被跳過
同一條線索給了三次
玩家花一小時買東西
預計三小時，跑了六小時
秘密訊息傳錯人
忘了把棋子藏起來
伏筆終於收回來
被問「門是什麼顏色」
模仿口音後悔了
玩家同情反派
自己被劇情感動
結束後聊到半夜
手邊的茶冷掉了
臨場改掉結局`,year:`玩了新的系統
當了第一次主持人
跑完一個長期團
有團開了頭沒有結尾
角色死亡
角色結婚
買了骰子
說好不再買骰子
買了還沒看的規則書
畫了自己的角色
委託別人畫角色
為角色做了歌單
跑團跑到天亮
在團裡哭了
把別人弄哭
笑到不能呼吸
認識了新朋友
見到網友本人
帶新手入坑
寫了自己的劇本
辦了一場招團
因為排不到時間取消
連續三次大失敗
關鍵時刻大成功
角色名字想了一整天
設定寫了三千字
設定全部沒有用到
做了自己的桌布或道具
重讀跑團的紀錄
團錄做成影片
參加了桌遊或同人活動
想再跑一次同一個團
把角色帶去別的團`},V=e=>[...new Set(e.split(`
`).map(e=>e.trim()).filter(Boolean))],H=[`coc`,`fantasy`,`gm`,`year`,`own`],U=()=>({title:`今晚的調查賓果`,subtitle:`發生了就蓋章，先連成一線的人贏`,pool:`coc`,own:``,size:5,free:!0,freeText:`免費`,count:6,seed:1,style:`fresh`,accent:`#c2453d`,perPage:1,numbered:!0}),W=ae({id:`bingo-card`,initial:U,normalize:function(e){let t=N(e),n=U();return{title:P(t.title,n.title,30),subtitle:P(t.subtitle,n.subtitle,50),pool:A(t.pool,H,n.pool),own:P(t.own,``,6e3),size:j(t.size,n.size,3,5),free:M(t.free,n.free),freeText:P(t.freeText,n.freeText,12),count:j(t.count,n.count,1,60),seed:j(t.seed,n.seed,1,2e9),style:A(t.style,[`fresh`,`horror`,`parchment`,`mono`],n.style),accent:se(t.accent,n.accent),perPage:j(t.perPage,n.perPage,1,2),numbered:M(t.numbered,n.numbered)}}}),G=e=>V(e.pool===`own`?e.own:B[e.pool]),K=e=>e.free&&e.size%2==1,q=e=>e.size**2-!!K(e);function tt(e){let t=G(e),n=q(e);if(t.length<n)return{cards:[],problem:`題目不夠：這個大小要 ${n} 題，現在有 ${t.length} 題。`};let r=K(e)?(e.size**2-1)/2:-1,i=oe(`bingo-${e.seed}`),a=new Set,o=[];for(let s=0;o.length<e.count&&s<e.count*50;s++){let e=[...t];for(let t=0;t<n;t++){let n=t+Math.floor(i.next()*(e.length-t));[e[t],e[n]]=[e[n],e[t]]}let s=e.slice(0,n);r>=0&&s.splice(r,0,null);let c=s.join(`
`);a.has(c)||(a.add(c),o.push(s))}return{cards:o,problem:null}}var J={coc:`恐怖調查（CoC）`,fantasy:`奇幻冒險`,gm:`主持人的一天`,year:`跑團年末回顧`,own:`自己寫`},nt={fresh:`清爽`,horror:`恐怖`,parchment:`羊皮紙`,mono:`黑白（省墨）`},Y={name:`賓果卡產生器`,usage:[`選內建的題庫，或改成「自己寫」，一行一題。`,`每張卡的題目和位置都不一樣，按「換一批」全部重抽。`,`要在桌上玩：存成 PDF 印出來，一頁一張或兩張。`,`要在線上玩：給玩家一個 HTML，每個人打開會拿到不同的卡，點一下就蓋章，連成線會提醒。`],player:{line:`條連線`,bingo:`BINGO！`,fresh:`換一張卡`,sure:`確定要換？蓋的章會不見`,clear:`清掉蓋章`,hint:`點一下蓋章，再點一次拿掉。`}},rt=e=>{let t=5381;for(let n=0;n<e.length;n++)t=t*33+e.charCodeAt(n)>>>0;return t.toString(36)},X=(e,t=!1)=>{let n=G(e);return{key:`trpg-bingo${t?`-preview`:``}-${rt(`${e.title}${e.size}${K(e)}${n.join(`
`)}`)}`,title:e.title.trim(),subtitle:e.subtitle.trim(),items:n,size:e.size,free:K(e)?e.freeText.trim():null,labels:{...Y.player}}},Z=e=>t=>{let n=L(e);return[`${t}{box-sizing:border-box;width:100%;max-width:720px;margin:0 auto;color:${n.ink};font-family:${n.family};line-height:1.35}`,`${t} *{box-sizing:border-box}`,`${t} .bg-box{padding:clamp(10px,3vw,26px);border-radius:14px;border:2px solid ${n.line};background:${n.back};text-align:center}`,`${t} .bg-title{margin:0 0 4px;font-size:clamp(22px,5vw,34px);font-weight:900;color:${e.style===`horror`?n.ink:n.accent};overflow-wrap:anywhere}`,`${t} .bg-sub{margin:0 0 14px;color:${n.soft};font-size:15px;overflow-wrap:anywhere}`,`${t} .bg-grid{display:grid;gap:4px}`,`${t} button{font:inherit;color:inherit;cursor:pointer}`,`${t} :focus-visible{outline:3px solid ${n.accent};outline-offset:2px}`,`${t} .bg-cell{aspect-ratio:1;min-width:0;padding:4px;border:1.5px solid ${n.line};border-radius:8px;background:${n.cell};font-size:${e.size===5?`clamp(10px,2.4vw,15px)`:`clamp(12px,3vw,20px)`};overflow-wrap:anywhere;overflow:hidden;position:relative}`,`${t} .bg-cell:hover{background:${T(n.cell,n.accent,.1)}}`,`${t} .bg-cell[aria-pressed=true]{background:${T(n.cell,n.accent,.24)};border-color:${n.accent};font-weight:700}`,`${t} .bg-cell[aria-pressed=true]::after{content:"";position:absolute;inset:9%;border:4px solid ${n.accent};border-radius:50%;opacity:.6;transform:rotate(-14deg)}`,`${t} .bg-cell.bg-lit{background:${T(n.cell,n.accent,.45)}}`,`${t} .bg-free{cursor:default;color:${n.ink}}`,`${t} .bg-say{margin:14px 0 10px;min-height:1.6em;color:${n.soft}}`,`${t} .bg-win{color:${e.style===`horror`?n.ink:n.accent};font-weight:900;font-size:22px}`,`${t} .bg-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}`,`${t} .bg-btn{min-height:40px;padding:6px 18px;border:1.5px solid ${n.line};border-radius:8px;background:${n.cell}}`,`${t} .bg-btn[data-sure]{border-color:${n.accent};font-weight:700}`].join(`
`)},it=e=>re({name:Y.name,prefix:`bg`,title:e.title,page:`html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:16px;background:${T(L(e).back,`#808080`,.18)}}`,css:Z(e),mount:z,config:X(e)}),at=e=>ie(`賓果卡`,e.title),Q=t(),$=m(W);function ot(){let e=W.use(e=>e),t=G(e),n=t.length>=q(e),r=e.pool===`own`?null:e.pool;return Q.jsxs(`div`,{className:`flex min-w-0 flex-col gap-4`,children:[Q.jsxs(u,{title:`題目`,persistKey:`bingo-card:items`,children:[Q.jsx($.Pick,{label:`題庫`,...$.on(`pool`),options:H.map(e=>({value:e,label:e===`own`?J[e]:`${J[e]}・${V(B[e]).length} 題`}))}),r?Q.jsx(s,{onClick:()=>W.edit(e=>{e.own=B[r],e.pool=`own`}),children:`拿這組來改`}):Q.jsx($.Text,{label:`自己的題目`,hint:`一行一題，重複的只算一次。現在有 ${t.length} 題，至少要 ${q(e)} 題。`,error:n?void 0:`還差 ${q(e)-t.length} 題。`,rows:12,maxLength:6e3,testId:`bingo-own`,...$.on(`own`)})]}),Q.jsxs(u,{title:`卡片`,persistKey:`bingo-card:card`,children:[Q.jsx($.Seg,{label:`大小`,get:e=>String(e.size),set:(e,t)=>{e.size=Number(t)},options:[`3`,`4`,`5`].map(e=>({value:e,label:`${e} × ${e}`}))}),e.size%2?Q.jsxs(Q.Fragment,{children:[Q.jsx($.Switch,{label:`中間是免費格`,...$.on(`free`)}),e.free?Q.jsx($.Text,{label:`免費格的字`,maxLength:12,...$.on(`freeText`)}):null]}):null,Q.jsx($.Num,{label:`幾張`,min:1,max:60,...$.on(`count`)}),Q.jsx(s,{icon:Q.jsx(o,{}),"data-testid":`bingo-again`,onClick:()=>W.edit(e=>{e.seed=1+Math.floor(Math.random()*0x773593ff)}),children:`換一批`})]})]})}function st(){let e=W.use(e=>e.style);return Q.jsxs(u,{title:`畫面`,persistKey:`bingo-card:look`,children:[Q.jsx($.Text,{label:`標題`,maxLength:30,...$.on(`title`)}),Q.jsx($.Text,{label:`副標題`,maxLength:50,...$.on(`subtitle`)}),Q.jsx($.Seg,{label:`風格`,columns:2,...$.on(`style`),options:[`fresh`,`horror`,`parchment`,`mono`].map(e=>({value:e,label:nt[e]}))}),e===`mono`?null:Q.jsx($.Color,{label:`主色`,...$.on(`accent`)}),Q.jsx($.Switch,{label:`印編號`,...$.on(`numbered`)})]})}ce.createRoot(document.getElementById(`root`)).render(Q.jsx(F.StrictMode,{children:Q.jsx(function(){let e=W.use(e=>e),t=F.useDeferredValue(e),{cards:n,problem:r}=F.useMemo(()=>tt(t),[t]),[o,m]=F.useState(0),[v,y]=F.useState(`print`),b=Math.min(o,Math.max(0,n.length-1)),x=F.useMemo(()=>R(t,n[b]??[],b+1),[t,n,b]),S=F.useMemo(()=>X(t,!0),[t]),C=F.useMemo(()=>Z(t),[t]),w=F.useCallback(async()=>it(t),[t]),T=t.title.trim()||Y.name,E=e=>`${T}-${String(e+1).padStart(2,`0`)}`;return Q.jsx(p,{tool:W,usage:Y.usage,settings:Q.jsx(c,{"aria-label":`設定分類`,defaultValue:`items`,items:[{value:`items`,label:`題目`,content:Q.jsx(ot,{})},{value:`look`,label:`畫面`,content:Q.jsx(st,{})},{value:`output`,label:`匯出`,content:Q.jsxs(`div`,{className:`flex min-w-0 flex-col gap-4`,children:[Q.jsxs(u,{title:`印出來`,persistKey:`bingo-card:pdf`,children:[Q.jsx($.Seg,{label:`一頁幾張`,hint:`A4 的紙。`,get:e=>String(e.perPage),set:(e,t)=>{e.perPage=t===`2`?2:1},options:[{value:`1`,label:`一張`},{value:`2`,label:`兩張`}]}),Q.jsx(h,{label:`存成 PDF（${n.length} 張）`,name:T,size:de[t.perPage],build:()=>et(t,n).map(e=>({picture:e})),disabled:r,testId:`bingo-pdf`})]}),Q.jsx(u,{title:`線上玩`,persistKey:`bingo-card:html`,children:Q.jsx(g,{build:w,fileName:at(t),note:`同一個檔案給所有玩家，每個人打開會抽到不同的卡。`,disabled:!!r,testId:`bingo-html`})}),Q.jsx(d,{current:{name:E(b),picture:x},bundle:{label:`全部 ${n.length} 張（ZIP）`,name:T,build:()=>({pictures:n.map((e,n)=>({name:E(n),picture:R(t,e,n+1)}))})},disabled:r})]})}]}),preview:Q.jsxs(`div`,{className:`flex min-w-0 flex-col gap-3`,children:[Q.jsxs(`div`,{className:`flex flex-wrap items-center gap-3`,children:[Q.jsx(l,{"aria-label":`預覽`,value:v,onValueChange:y,options:[{value:`print`,label:`印的卡`},{value:`play`,label:`玩家的網頁`}]}),v===`print`&&n.length>1?Q.jsxs(`div`,{className:`flex items-center gap-2 text-sm`,children:[Q.jsx(s,{size:`sm`,icon:Q.jsx(i,{}),"aria-label":`上一張`,disabled:b<=0,onClick:()=>m(b-1)}),Q.jsxs(`span`,{className:`tabular-nums`,"data-testid":`bingo-at`,children:[b+1,` / `,n.length]}),Q.jsx(s,{size:`sm`,icon:Q.jsx(a,{}),"aria-label":`下一張`,disabled:b>=n.length-1,onClick:()=>m(b+1)})]}):null]}),r?Q.jsx(`p`,{role:`alert`,className:`m-0 rounded-md border border-border bg-surface p-4`,children:r}):v===`play`?Q.jsx(_,{id:`bingo-play`,css:C,mount:z,config:S,testId:`bingo-play`}):Q.jsx(f,{picture:x,label:`賓果卡預覽`,testId:`bingo-canvas`})]})})},{})}));