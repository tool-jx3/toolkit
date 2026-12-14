import{C as e}from"./files-C4O6iWwD.js";import{t}from"./html-CgWuF1hp.js";var n=e=>JSON.stringify(e).replace(/</g,`\\u003c`).replace(/\u2028/g,`\\u2028`).replace(/\u2029/g,`\\u2029`),r=e=>`${e}-${Math.random().toString(36).slice(2,10).padEnd(8,`0`)}`,i=e=>e.replace(/<\//g,`<\\/`);function a({title:e,css:n,body:r}){return`<!doctype html>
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
`}function o(t,n){let r=e(n.trim(),{fallback:``,maxLength:40});return r?`${t}_${r}.html`:`${t}.html`}function s(e){let t=URL.createObjectURL(new Blob([e],{type:`text/html;charset=utf-8`})),n=window.open(t,`_blank`);return setTimeout(()=>URL.revokeObjectURL(t),6e4),!!n}export{i as a,a as i,s as n,r as o,n as r,o as t};