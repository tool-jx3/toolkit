/**
 * 畫好之後量實際的寬高，把放不下的縮小：字型、語言不同寬度差很多，用字數估計不準。
 *
 * - 有 `data-fit="原本的字級 下限"` 的字：超出最大寬度時縮小，縮到下限還放不下才加 `cut`（樣式截成…）。
 * - 整面的畫面：社群排成幾列之後，中間那一組的高度跟著縮；內容太高時整組縮小，不會疊到社群與外圍的裝飾。
 *
 * 畫好、換內容、字型載好、換成時間到的字之後各跑一次（run.ts）。
 * **自給自足的函式**（同 `runStage`）：離線包用 `fitStage.toString()` 放進 `<script>`，裡面不可以用到函式外面的東西。
 */
export function fitStage(stage: HTMLElement): void {
  /* 還沒放進頁面、藏起來的時候量不到 */
  if (!stage.offsetWidth) return;
  const tooWide = (e: HTMLElement) => e.scrollWidth > e.clientWidth + 1;

  const lines = Array.from(stage.querySelectorAll<HTMLElement>('[data-fit]')).map((el) => {
    const sizes = (el.dataset.fit || '').split(' ').map(Number);
    el.classList.remove('cut');
    el.style.fontSize = `${sizes[0]}px`;
    return { el, base: sizes[0], min: sizes[1], size: sizes[0] };
  });
  /* 先全部量完再改（一邊量一邊改會每一行都重新排版） */
  for (const l of lines)
    if (tooWide(l.el))
      l.size = Math.max(l.min, Math.floor((l.base * l.el.clientWidth) / l.el.scrollWidth));
  for (const l of lines) if (l.size !== l.base) l.el.style.fontSize = `${l.size}px`;
  for (const l of lines.filter((x) => x.size === x.min && tooWide(x.el))) l.el.classList.add('cut');

  const mid = stage.querySelector<HTMLElement>('.mid');
  if (!mid) return;
  const links = stage.querySelector<HTMLElement>('.foot');
  const chip = links?.firstElementChild as HTMLElement | null | undefined;
  /* data-space 是社群一列時的高度；多出來的列往上讓 */
  const more = links && chip ? links.offsetHeight - chip.offsetHeight : 0;
  mid.style.height = `${Number(mid.dataset.space) - more}px`;
  const kids = Array.from(mid.children) as HTMLElement[];
  const need =
    Math.max(...kids.map((k) => k.offsetTop + k.offsetHeight)) -
    Math.min(...kids.map((k) => k.offsetTop));
  const room = mid.clientHeight - Number.parseFloat(getComputedStyle(mid).paddingTop);
  mid.style.transform = need > room ? `scale(${Math.floor((room / need) * 1000) / 1000})` : '';
}
