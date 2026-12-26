import{B as e}from"./shared-GqQMye0j.js";import{t}from"./html-CgWuF1hp.js";var n=e=>JSON.stringify(e).replace(/</g,`\\u003c`).replace(/\u2028/g,`\\u2028`).replace(/\u2029/g,`\\u2029`),r=e=>`${e}-${Math.random().toString(36).slice(2,10).padEnd(8,`0`)}`,i=e=>e.replace(/<\//g,`<\\/`);function a({title:e,css:n,body:r}){return`<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t(e)}</title>
<style>${n}</style>
</head>
<body>
${r}
</body>
</html>
`}function o({name:e,prefix:t,title:o,page:s=`html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:16px;background:#17191d}`,css:c,mount:l,config:u,libs:d,scripts:f=[]}){let p=r(t),m=Object.entries(d??{}).map(([e,t])=>`${e}: (${t.toString()})`).join(`,
`),h=`<!-- ${e}（TRPG Toolkit） -->
<div id="${p}"></div>
<style>
${i(c(`#${p}`))}
</style>${f.map(e=>`
<script>
${e.replace(/<\/(script)/gi,`<\\/$1`)}
<\/script>`).join(``)}
<script>
(function () {
  var root = document.getElementById(${n(p)});
  if (!root || root.getAttribute('data-ready')) return;
  var mount = (${l.toString()});
  mount(root, ${n(u)}, {${m}});
})();
<\/script>
<!-- ${e}結束 -->`;return{snippet:h,standalone:a({title:o.trim()||e,css:s,body:h})}}function s(t,n){let r=e(n.trim(),{fallback:``,maxLength:40});return r?`${t}_${r}.html`:`${t}.html`}function c(e){let t=URL.createObjectURL(new Blob([e],{type:`text/html;charset=utf-8`})),n=window.open(t,`_blank`);return setTimeout(()=>URL.revokeObjectURL(t),6e4),!!n}export{a,n as i,o as n,i as o,c as r,r as s,s as t};