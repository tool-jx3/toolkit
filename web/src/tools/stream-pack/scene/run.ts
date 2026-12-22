/**
 * 舞台上跟著時間走的東西：倒數、時鐘、社群輪播；字型載好、換了字之後重新量一次（settle＝fit.ts 的 `fitStage`）；
 * 需要時把舞台縮放到視窗大小。
 *
 * **`runStage` 是自給自足的函式**：離線包用 `runStage.toString()` 原樣放進單檔 HTML 的 `<script>`（同 `@/core/interactive` 的做法），
 * 所以裡面不可以用到函式外面的任何東西（import、模組層的常數與函式；打包壓縮後會改名）。型別不算。
 */

export interface StageRun {
  /** 馬上重畫、重新量一次（預覽換了內容之後） */
  redraw(): void;
  stop(): void;
}

/**
 * - 倒數從呼叫的當下開始算。來源勾了「取得焦點時更新瀏覽器」時，切到場景會重新載入，所以從頭倒數。
 * - 「到幾點」用這台電腦的當地時間：最近一次的那個時刻（過了 6 小時以上算明天的）；過了就顯示時間到的字。
 * - 預覽用 `stage.dataset.hold`（start／mid／end）停在倒數的開始、一半、結束。
 * - zoom＝true 時舞台縮放到視窗（瀏覽器來源不是 1920 × 1080 時也完整顯示）。
 */
export function runStage(
  stage: HTMLElement,
  zoom: boolean,
  settle: (stage: HTMLElement) => void,
): StageRun {
  const began = Date.now();
  const goals: Record<string, number> = {};
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n));

  /** 倒數的終點（毫秒） */
  const goalOf = (mode: string, value: string) => {
    const key = `${mode} ${value}`;
    if (goals[key] === undefined) {
      if (mode === 'clock') {
        const parts = value.split(':');
        const d = new Date(began);
        d.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
        let t = d.getTime();
        if (began - t > 6 * 3600000) t += 24 * 3600000;
        else if (t - began > 18 * 3600000) t -= 24 * 3600000;
        goals[key] = t;
      } else goals[key] = began + Number(value) * 60000;
    }
    return goals[key];
  };

  const say = (el: HTMLElement, words: string) => {
    if (el.textContent !== words) el.textContent = words;
  };

  /** 照現在的時間寫字；倒數換成（或離開）時間到的字時回傳 true：字級不同，要重新量 */
  const writeTime = () => {
    const now = Date.now();
    let swapped = false;
    for (const el of Array.from(stage.querySelectorAll<HTMLElement>('[data-count]'))) {
      const goal = goalOf(el.dataset.count || '', el.dataset.value || '');
      const hold = stage.dataset.hold;
      let left = goal - now;
      if (hold === 'end') left = 0;
      else if (hold) left = Math.max(0, goal - began) * (hold === 'mid' ? 0.5 : 1);
      const total = Math.max(0, Math.ceil(left / 1000));
      const over = total === 0;
      const h = Math.floor(total / 3600);
      const rest = `${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
      say(el, over ? el.dataset.done || '00:00' : h ? `${h}:${rest}` : rest);
      if (el.classList.contains('done') !== over) {
        el.classList.toggle('done', over);
        el.dataset.fit = over ? el.dataset.fitDone : el.dataset.fitRun;
        swapped = true;
      }
    }
    for (const el of Array.from(stage.querySelectorAll<HTMLElement>('[data-clock]'))) {
      const opts = el.dataset.clock || '';
      const d = new Date(now);
      const h12 = opts.indexOf('h') >= 0;
      const hour = d.getHours();
      const time = `${h12 ? hour % 12 || 12 : pad(hour)}:${pad(d.getMinutes())}${opts.indexOf('s') >= 0 ? `:${pad(d.getSeconds())}` : ''}`;
      const day = `${d.getMonth() + 1}/${d.getDate()}（${'日一二三四五六'.charAt(d.getDay())}）`;
      const small = [opts.indexOf('d') >= 0 ? day : '', h12 ? (hour < 12 ? '上午' : '下午') : '']
        .filter(Boolean)
        .join(' ');
      const side = el.querySelector<HTMLElement>('small');
      const main = el.querySelector<HTMLElement>('b');
      if (side) {
        say(side, small);
        side.hidden = !small;
      }
      if (main) say(main, time);
    }
    for (const el of Array.from(stage.querySelectorAll<HTMLElement>('[data-turns]'))) {
      const kids = Array.from(el.children);
      const step = Math.floor((now - began) / (Number(el.dataset.turns || 7) * 1000));
      const on = stage.dataset.hold ? 0 : step % (kids.length || 1);
      kids.forEach((k, i) => {
        if (k.classList.contains('on') !== (i === on)) k.classList.toggle('on', i === on);
      });
    }
    return swapped;
  };
  const measure = () => settle(stage);
  const redraw = () => {
    writeTime();
    measure();
  };

  const resize = () => {
    const k = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transformOrigin = '0 0';
    stage.style.transform = k > 0 && Math.abs(k - 1) > 0.001 ? `scale(${k})` : '';
  };

  redraw();
  const timer = window.setInterval(() => {
    if (writeTime()) measure();
  }, 250);
  /* 字型是之後才載好的（中文字型還會分好幾段）：寬度會變 */
  const fonts: FontFaceSet | undefined = document.fonts;
  fonts?.addEventListener('loadingdone', measure);
  if (zoom) {
    resize();
    window.addEventListener('resize', resize);
  }
  return {
    redraw,
    stop: () => {
      window.clearInterval(timer);
      fonts?.removeEventListener('loadingdone', measure);
      window.removeEventListener('resize', resize);
    },
  };
}
