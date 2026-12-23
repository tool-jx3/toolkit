/**
 * 頁面打不開時的救援畫面（2026-12-23）。工具頁與首頁的 `<head>` 裡都有這一段，在其他程式之前開始聽錯誤：
 * 程式載不到（網路斷了、網站剛更新）、載入時出錯，或 React 因為存檔壞掉而把整頁拿掉時，`#root` 會是空的——
 * 以前是一片空白，重新整理也一樣。這時顯示說明、「重新整理」，與到「存檔與備份」頁下載備份、清掉設定的連結。
 *
 * - 只有 `#root` 一直是空的才顯示；畫面還在時的錯誤（按鈕的處理失敗等）不管。
 * - 不依賴任何其他檔案（它們可能就是載不到的那些），所以樣式直接寫在元素上，顏色跟著系統的深淺色。
 * - 之後 `#root` 有內容了（載得慢）就自己拿掉。
 *
 * 放在自己的檔（沒有 import）：`build/plugins.ts` 注入每一頁，單元測試直接執行這段字串。
 */
export const RESCUE_INIT = `(function(){
var why='',timer=0;
function text(tag,s,css){var e=document.createElement(tag);e.textContent=s;e.style.cssText=css||'';return e}
function show(){
var root=document.getElementById('root');
if(document.readyState==='loading'){timer=setTimeout(show,500);return}
if(!root||root.childNodes.length||document.getElementById('rescue'))return;
var tool=(/\\/(?:tools|next)\\/([^/]+)\\//.exec(location.pathname)||[])[1];
var box=document.createElement('main');box.id='rescue';box.setAttribute('role','alert');
box.style.cssText='max-width:34rem;margin:12vh auto;padding:0 1.25rem;font:16px/1.7 "Noto Sans TC",system-ui,sans-serif';
box.appendChild(text('h1','這一頁沒有打開','font-size:1.4rem;margin:0 0 .5rem'));
box.appendChild(text('p','可能是網路斷了、網站剛更新，或是存在瀏覽器裡的內容壞了。請先重新整理。','margin:0 0 .75rem'));
if(tool)box.appendChild(text('p','重新整理還是一樣的話，到「存檔與備份」下載這個工具的備份，再清掉它的設定，就能重新打開。','margin:0 0 1rem'));
var row=text('p','','display:flex;flex-wrap:wrap;gap:.75rem;margin:0 0 1rem');
var css='font:inherit;padding:.35rem .9rem;border:1px solid currentColor;border-radius:.5rem;background:transparent;color:inherit;text-decoration:none;cursor:pointer';
var again=text('button','重新整理',css);again.type='button';again.onclick=function(){location.reload()};row.appendChild(again);
if(tool){var a=text('a','存檔與備份',css);a.href='../../saves/?tool='+tool;row.appendChild(a)}
box.appendChild(row);
if(why)box.appendChild(text('p','錯誤訊息：'+why,'margin:0;font-size:.8rem;opacity:.75;overflow-wrap:anywhere'));
document.body.appendChild(box);
new MutationObserver(function(m,o){if(root.childNodes.length){box.remove();o.disconnect()}}).observe(root,{childList:true});
}
function on(e){
var t=e.target;
if(t&&t.tagName&&t.tagName!=='SCRIPT')return;
var r=e.error||e.reason;
if(!why)why=String((r&&r.message)||e.message||'程式沒有載入完成').slice(0,300);
clearTimeout(timer);timer=setTimeout(show,800);
}
addEventListener('error',on,true);addEventListener('unhandledrejection',on);
})()`;
