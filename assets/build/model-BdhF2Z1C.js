import{n as e}from"./rolldown-runtime-BLXQ4ufn.js";import{i as t}from"./assets-DSNuDsvX.js";import{_ as n,b as r,f as i,h as a,p as o,v as s,y as c}from"./shared-CxHjRqcC.js";import{n as l}from"./openingIds-CkfgvHGQ.js";import{n as u}from"./DocImage-CewvcYX-.js";function d(e){let t=s(e);return typeof t.id==`string`&&t.id?{id:t.id,name:typeof t.name==`string`?t.name.slice(0,80):`謎題`,gate:o(t.gate,!0)}:null}function f(e,t){let n=e&&t?.get(e.id);return e&&n?{html:n,title:e.name,gate:e.gate}:null}var p=(e,t,n,r={})=>({id:e,text:t,to:n,need:`none`,item:``,stat:``,least:1,roll:`none`,dice:2,sides:6,bonus:``,target:7,fail:``,early:!1,...r}),m=(e,t,n,r,i={})=>({id:e,name:t,text:n,image:null,puzzle:null,gain:``,lose:``,change:{},once:!0,ending:``,choices:r,...i}),h=()=>({title:`末班車之後`,author:``,intro:`你在末班車上睡過了站。
醒來時車廂裡只剩你一個人，門開著，月台的燈一盞一盞熄掉。站名牌上的字，你一個也不認得。`,opening:`platform`,look:`night`,stats:[{id:`nerve`,name:`鎮定`,start:6,max:8,zero:`lost`}],bag:`手機`,parts:[m(`start`,`月台`,`你踏上月台。背後的車門關上，列車沒有鳴笛，安靜地開走了。

左邊是亮著一盞燈的站務室，右邊的樓梯往下，風從底下吹上來，帶著海的味道。`,[p(`a`,`敲站務室的門`,`office`),p(`b`,`走下樓梯`,`stairs`),p(`d`,`用手機打電話求救`,`call`,{need:`has`,item:`手機`})]),m(`call`,`電話`,`電話馬上就接通了。
「您好，」對面說，用的是你的聲音，「請不要在月台上停留太久。」

手機的電量從一半直接掉到零。`,[p(`a`,`去站務室`,`office`),p(`b`,`走下樓梯`,`stairs`)],{lose:`手機`,change:{nerve:-2}}),m(`office`,`站務室`,`門沒鎖。桌上的茶還冒著煙，椅子上披著一件站務員的外套，牆上掛滿了遺失物：雨傘、帽子、一隻紅色的鞋。

抽屜裡有一把手電筒和一本值班日誌。`,[p(`a`,`翻開值班日誌`,`log`),p(`b`,`帶著手電筒走下樓梯`,`stairs`)],{gain:`手電筒`}),m(`log`,`值班日誌`,`最後一頁的墨水還沒乾：

「旅客若問回程，請他出示車票。沒有車票的，請他補一段記得的事。千萬不要穿外套。」

日誌裡夾著一張空白的車票。`,[p(`a`,`把椅子上的外套穿起來`,`coat`),p(`b`,`收好車票，走下樓梯`,`stairs`)],{gain:`空白車票`}),m(`coat`,`外套`,`外套剛好合身。口袋裡有一枚哨子，胸前的名牌寫著你的名字。

遠處傳來列車進站的聲音，你忽然很清楚自己該站在哪裡、該說什麼。`,[],{ending:`bad`}),m(`stairs`,`樓梯`,`樓梯比看起來長。走到一半，燈全滅了。
黑暗裡有別人的腳步聲，和你同時停下。`,[p(`a`,`打開手電筒`,`mural`,{need:`has`,item:`手電筒`}),p(`b`,`屏住呼吸，摸黑往下走`,`hall`,{roll:`sum`,bonus:`nerve`,target:12,fail:`stumble`})]),m(`stumble`,`踩空`,`你踩空了。有一隻手扶住你的手肘，很有禮貌，也很冰。
「小心，」它說，「還有很多階。」`,[p(`a`,`道謝，繼續往下`,`hall`)],{change:{nerve:-2},once:!1}),m(`mural`,`壁畫`,`光照到牆上。整面牆畫著海，海上有一列火車，每一節車廂的窗邊都坐著人。最後一節是空的。

腳步聲不見了。牆角有人用粉筆寫著：「剪票口只問一次。」`,[p(`a`,`往下走到底`,`hall`)],{change:{nerve:1}}),m(`hall`,`剪票口`,`樓梯底下是一個很大的廳，盡頭是黑色的海。剪票口前站著一位穿制服的人，帽沿壓得很低。

「回程票。」它伸出手。`,[p(`a`,`交出空白車票`,`write`,{need:`has`,item:`空白車票`}),p(`b`,`老實說自己沒有票`,`trade`,{need:`lacks`,item:`空白車票`}),p(`d`,`直接衝過剪票口`,`home`,{roll:`under`,target:30,fail:`sea`})]),m(`write`,`寫上站名`,`「請寫上目的地。」它遞來一支筆。

筆尖碰到紙的時候，你發現自己有兩個地方想寫。`,[p(`a`,`寫下你住的那一站`,`home`),p(`b`,`寫下很久以前搬走的那一站`,`old`,{need:`stat`,stat:`nerve`,least:5})],{lose:`空白車票`}),m(`trade`,`補票`,`「那麼，請補一段記得的事。」

你想了想，說了小時候一次遠足的下午。說完之後，你記得自己說過話，卻想不起來說了什麼。

剪票口打開了。`,[p(`a`,`走過去`,`home`)],{change:{nerve:-1}}),m(`home`,`平常的早上`,`你在自己家那一站的長椅上醒來。天剛亮，第一班車正要進站。

口袋裡有一張剪過的車票，日期是明天。`,[],{ending:`normal`}),m(`old`,`搬走的那一站`,`車門打開，是夏天，蟬聲很大。月台上有人朝你揮手，手裡提著你以前最愛的那種冰。

「你怎麼現在才到，」那個人笑著說，「車只停一下下，來得及說幾句話。」`,[],{ending:`good`}),m(`sea`,`海`,`你的手碰到閘門，閘門像水一樣讓開。

廳裡的海漲了上來，很慢，也很溫柔。最後一節車廂的窗邊，多了一個人。`,[],{ending:`bad`}),m(`lost`,`長椅`,`你決定先在長椅上坐一下，等心跳慢下來。

燈一盞一盞熄掉。坐在旁邊的人說：「第一次都是這樣的。」你點點頭，不記得自己在等哪一班車。`,[],{ending:`bad`})],showLocked:!0,back:!1,seed:1,shuffle:!0}),g=e({ENDINGS:()=>x,LOOKS:()=>v,MAX_CHOICES:()=>6,MAX_PARTS:()=>240,MAX_STATS:()=>5,NEEDS:()=>b,ROLLS:()=>y,TOOL_ID:()=>_,assets:()=>A,fileIds:()=>N,freshId:()=>E,imageIds:()=>j,initialDoc:()=>k,itemsOf:()=>P,newChoice:()=>D,newPart:()=>O,normalize:()=>L,partName:()=>z,puzzleIds:()=>M,tool:()=>R,unlinkPart:()=>B,unlinkStat:()=>V}),_=`gamebook`,v=[`parchment`,`night`,`paper`,`terminal`,`crimson`],y=[`none`,`sum`,`under`],b=[`none`,`has`,`lacks`,`stat`],x=[``,`good`,`normal`,`bad`],S=240,C=6,w=5,T=0,E=e=>`${e}${Date.now().toString(36)}${(T++).toString(36)}`,D=(e=``,t=``,n={})=>({id:E(`c`),text:t,to:e,need:`none`,item:``,stat:``,least:1,roll:`none`,dice:2,sides:6,bonus:``,target:7,fail:``,early:!1,...n}),O=(e=``,t={})=>({id:E(`p`),name:e,text:``,image:null,puzzle:null,gain:``,lose:``,change:{},once:!0,ending:``,choices:[],...t}),k=()=>h(),A=t(_),j=e=>e.parts.map(e=>e.image?.id),M=e=>e.parts.map(e=>e.puzzle?.id),N=e=>[...j(e),...M(e)],P=e=>[...new Set(e.split(/[、,，;；\n]/).map(e=>e.trim()).filter(Boolean))],F=(e,t)=>typeof e==`string`&&/^[\w-]{1,40}$/.test(e)?e:t;function I(e,t){let n=new Set;return e.map(e=>{let r=n.has(e.id)?E(t):e.id;return n.add(r),r===e.id?e:{...e,id:r}})}function L(e){let t=s(e);if(!Array.isArray(t.parts))return h();let r=I(i(t.stats).slice(0,5).map(e=>{let t=s(e);return{id:F(t.id,E(`s`)),name:c(t.name,`數值`,10),start:a(t.start,5,0,999),max:a(t.max,10,1,999),zero:c(t.zero,``,40)}}),`s`),f=new Set(r.map(e=>e.id)),p=e=>typeof e==`string`&&f.has(e)?e:``,m=I(i(t.parts).slice(0,240).map(e=>{let t=s(e);return{id:F(t.id,E(`p`)),name:c(t.name,``,30),text:c(t.text,``,4e3),image:u(t.image),puzzle:d(t.puzzle),gain:c(t.gain,``,200),lose:c(t.lose,``,200),change:Object.fromEntries(Object.entries(s(t.change)).filter(([e,t])=>f.has(e)&&typeof t==`number`&&Number.isFinite(t)&&t).map(([e,t])=>[e,a(t,0,-999,999)])),once:o(t.once,!0),ending:n(t.ending,x,``),choices:I(i(t.choices).slice(0,6).map(e=>{let t=s(e);return{id:F(t.id,E(`c`)),text:c(t.text,``,120),to:c(t.to,``,40),need:n(t.need,b,`none`),item:c(t.item,``,30),stat:p(t.stat),least:a(t.least,1,0,999),roll:n(t.roll,y,`none`),dice:a(t.dice,2,1,10),sides:a(t.sides,6,2,100),bonus:p(t.bonus),target:a(t.target,7,1,999),fail:c(t.fail,``,40),early:o(t.early,!1)}}),`c`)}}),`p`);m.length||m.push(O(`開頭`));let g=new Set(m.map(e=>e.id)),_=e=>g.has(e)?e:``;for(let e of m)for(let t of e.choices)t.to=_(t.to),t.fail=_(t.fail);for(let e of r)e.zero=_(e.zero);return{title:c(t.title,``,60),author:c(t.author,``,40),intro:c(t.intro,``,1e3),opening:n(t.opening,l,`none`),look:n(t.look,v,`parchment`),stats:r,bag:c(t.bag,``,200),parts:m,showLocked:o(t.showLocked,!0),back:o(t.back,!1),seed:a(t.seed,1,1,9999),shuffle:o(t.shuffle,!0)}}var R=r({id:_,initial:k,normalize:L}),z=(e,t)=>e.name.trim()||e.text.trim().split(`
`)[0].slice(0,12)||(t===void 0?`空白的段落`:`段落 ${t+1}`);function B(e,t){for(let n of e.parts)for(let e of n.choices)e.to===t&&(e.to=``),e.fail===t&&(e.fail=``);for(let n of e.stats)n.zero===t&&(n.zero=``)}function V(e,t){for(let n of e.parts){delete n.change[t];for(let e of n.choices)e.stat===t&&(e.stat=``,e.need===`stat`&&(e.need=`none`)),e.bonus===t&&(e.bonus=``)}}export{f as S,M as _,w as a,V as b,A as c,j as d,P as f,z as g,O as h,S as i,N as l,D as m,v as n,b as o,g as p,C as r,y as s,x as t,E as u,R as v,d as x,B as y};