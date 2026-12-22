/**
 * 玩家 HTML 的程式（規格 F72、F73）：在瀏覽器裡解四種謎題，解對了用答案解開「解開後的文字」。
 *
 * mountPuzzle 會原樣放進 HTML（`fn.toString()`），所以**不可以用到函式外面的任何東西**（import、模組層的常數與函式）；
 * 型別可以放在外面。畫面的骨架（題目的 SVG、按鈕）由 playerHtml.ts 產生，這裡用 data-pz 屬性找元素；一格是 10 個單位。
 * 進度存在瀏覽器（存不進去就算了），鍵名帶題目的代碼。有的 Chromium 用 file:// 開的時候，偶爾把 localStorage 讀成空的
 * （資料其實還在，下一次多半又讀得到），這時再填一格就會蓋掉原本的進度，所以 sessionStorage 與 IndexedDB 各多存一份。
 */
import type { SealedText } from '@/core/interactive/seal';
import type { S } from './strings';

export interface PlayerConfig {
  kind: 'words' | 'maze' | 'nonogram' | 'sudoku';
  cols: number;
  rows: number;
  /** 進度的鍵名、雜湊的鹽 */
  code: string;
  /** 加密的文字（沒有寫、或瀏覽器不能加密時 null） */
  lock: SealedText | null;
  text: (typeof S)['html'];
  /** 找字：每一格的字、每個詞的雜湊、每個詞擺在哪裡的雜湊 */
  grid?: string[];
  words?: number[];
  spots?: number[];
  hidden?: boolean;
  /** 迷宮：打通的邊、入口與出口、每一格的字 */
  open?: number[];
  start?: number;
  goal?: number;
  letters?: string[];
  /** 數織：列與欄的數字、先給的格子（正數塗、負數空；編號＋1） */
  clues?: { rows: number[][]; cols: number[][] };
  givens?: number[];
  /** 數獨：題目、代號 */
  given?: number[];
  symbols?: string[];
  /** 數獨的答案格（照 A、B、C 的順序） */
  marks?: number[];
}

export function mountPuzzle(root: HTMLElement, cfg: PlayerConfig): void {
  const part = (name: string): HTMLElement =>
    root.querySelector(`[data-pz="${name}"]`) as HTMLElement;
  const board = part('board') as unknown as SVGSVGElement;
  const under = part('under') as unknown as SVGGElement;
  const over = part('over') as unknown as SVGGElement;
  const say = part('say');
  const T = cfg.text;
  const C = cfg.cols;
  const N = cfg.cols * cfg.rows;
  const KEY = `trpg-toolkit-puzzle:${cfg.code}`;
  const x = (k: number): number => (k % C) * 10;
  const y = (k: number): number => Math.floor(k / C) * 10;
  const fill = (tpl: string, v: Record<string, string | number>): string =>
    tpl.replace(/\{(\w)\}/g, (_m, name) => String(v[name]));
  const where = (k: number): string => fill(T.cell, { r: Math.floor(k / C) + 1, c: (k % C) + 1 });
  const esc = (s: string): string =>
    s.replace(
      /[&<>"]/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c,
    );
  const line = (cells: number[], cls: string): string =>
    `<polyline class="${cls}" points="${cells.map((k) => `${x(k) + 5},${y(k) + 5}`).join(' ')}"/>`;

  /** 各種謎題自己的部分 */
  interface Game {
    /** 存檔用的狀態 */
    save: () => unknown;
    load: (v: unknown) => void;
    clear: () => void;
    paint: () => void;
    /** 解完時回傳答案，還沒時空字串 */
    answer: () => string;
    /** 按下、拖到、放開（k＝格子編號；right＝右鍵） */
    down: (k: number, right: boolean) => void;
    move: (k: number) => void;
    up: () => void;
    key: (e: KeyboardEvent) => boolean;
    /** 游標的說明 */
    tell: () => string;
  }

  let cursor = 0;
  let solved = false;
  const cursorBox = (): string =>
    `<rect class="pz-cursor" x="${x(cursor) + 0.4}" y="${y(cursor) + 0.4}" width="9.2" height="9.2" rx="1"/>`;
  const step = (e: KeyboardEvent): number => {
    const r = Math.floor(cursor / C);
    const c = cursor % C;
    if (e.key === 'ArrowLeft') return c > 0 ? cursor - 1 : cursor;
    if (e.key === 'ArrowRight') return c < C - 1 ? cursor + 1 : cursor;
    if (e.key === 'ArrowUp') return r > 0 ? cursor - C : cursor;
    if (e.key === 'ArrowDown') return r < cfg.rows - 1 ? cursor + C : cursor;
    return -1;
  };

  /* ---------- 找字 ---------- */
  const wordsGame = (): Game => {
    const grid = cfg.grid as string[];
    const want = cfg.words as number[];
    const spots = cfg.spots as number[];
    const items = root.querySelectorAll('[data-pz-word]');
    let found: Record<string, number[]> = {};
    let from = -1;
    let to = -1;
    let tapped = false;
    const hash = (s: string): number => {
      let h = 2166136261;
      const all = `${cfg.code}|${s}`;
      for (let i = 0; i < all.length; i++) h = Math.imul(h ^ all.charCodeAt(i), 16777619);
      return h >>> 0;
    };
    /* 從 from 到 to 的一條直線（不是橫、直、斜時吸到最近的方向） */
    const run = (): number[] => {
      if (from < 0 || to < 0) return [];
      const r0 = Math.floor(from / C);
      const c0 = from % C;
      const dr = Math.floor(to / C) - r0;
      const dc = (to % C) - c0;
      const a = Math.round(Math.atan2(dr, dc) / (Math.PI / 4)) * (Math.PI / 4);
      const sr = Math.round(Math.sin(a));
      const sc = Math.round(Math.cos(a));
      const out: number[] = [];
      for (let i = 0; i <= Math.max(Math.abs(dr), Math.abs(dc)); i++) {
        const r = r0 + sr * i;
        const c = c0 + sc * i;
        if (r < 0 || c < 0 || r >= cfg.rows || c >= C) break;
        out.push(r * C + c);
      }
      return out;
    };
    const textOf = (cells: number[]): string => cells.map((k) => grid[k]).join('');
    const count = (): number => Object.keys(found).length;
    /* 只認擺好的那一處；從哪一頭圈都一樣 */
    const isSpot = (i: number, list: number[]): boolean => {
      const a = list[0];
      const z = list[list.length - 1];
      return hash(`${textOf(list)}@${Math.min(a, z)}-${Math.max(a, z)}`) === spots[i];
    };
    const check = (cells: number[]) => {
      if (cells.length < 2) return;
      const names: string[] = [];
      let other = '';
      let known = false;
      for (const list of [cells, cells.slice().reverse()])
        want.forEach((h, i) => {
          const word = textOf(list);
          if (hash(word) !== h) return;
          if (!isSpot(i, list)) other = other || word;
          else if (found[i]) known = true;
          else {
            found[i] = list;
            names.push(word);
          }
        });
      if (names.length) say.textContent = fill(T.found, { w: names.join('」「') });
      else if (!known) say.textContent = other ? fill(T.elsewhere, { w: other }) : T.noWord;
    };
    return {
      save: () => found,
      load: (v) => {
        const o = (v || {}) as Record<string, number[]>;
        want.forEach((h, i) => {
          const cells = o[i];
          if (
            Array.isArray(cells) &&
            cells.length > 1 &&
            cells.every((k) => grid[k]) &&
            hash(textOf(cells)) === h &&
            isSpot(i, cells)
          )
            found[i] = cells;
        });
      },
      clear: () => {
        found = {};
        from = to = -1;
      },
      paint: () => {
        const cells: Record<number, boolean> = {};
        const marks = Object.keys(found).map((i) => {
          for (const k of found[i]) cells[k] = true;
          return line(found[i], 'pz-word');
        });
        under.innerHTML = marks.join('') + (from >= 0 ? line(run(), 'pz-pick') : '');
        over.innerHTML = cursorBox();
        /* 全部找到之後，把圈過的字變淡，剩下的字就看得出來 */
        root.classList.toggle('is-done', count() === want.length);
        Array.prototype.forEach.call(board.querySelectorAll('[data-k]'), (el: Element) => {
          el.classList.toggle('is-used', !!cells[Number(el.getAttribute('data-k'))]);
        });
        Array.prototype.forEach.call(items, (el: HTMLElement, i: number) => {
          el.classList.toggle('is-found', !!found[i]);
          const name = el.querySelector('[data-pz-name]');
          if (name && found[i] && cfg.hidden) name.textContent = textOf(found[i]);
        });
        part('progress').textContent = fill(T.progress, { a: count(), b: want.length });
      },
      answer: () =>
        count() === want.length
          ? Object.keys(found)
              .map((i) => textOf(found[i]))
              .sort()
              .join('|')
          : '',
      down: (k) => {
        cursor = k;
        if (tapped && from >= 0 && from !== k) {
          to = k;
          return;
        }
        from = to = k;
        tapped = false;
      },
      move: (k) => {
        if (from >= 0) to = k;
      },
      up: () => {
        /* 只點一格：等下一次點的格子當結尾 */
        if (from === to) {
          tapped = from >= 0;
          return;
        }
        check(run());
        from = to = -1;
        tapped = false;
      },
      key: (e) => {
        const next = step(e);
        if (next >= 0) {
          cursor = next;
          if (from >= 0) to = next;
          return true;
        }
        if (e.key === 'Escape' && from >= 0) {
          from = to = -1;
          tapped = false;
          return true;
        }
        if (e.key !== 'Enter' && e.key !== ' ') return false;
        if (from < 0) from = to = cursor;
        else {
          to = cursor;
          check(run());
          from = to = -1;
        }
        tapped = false;
        return true;
      },
      tell: () => `${where(cursor)}，${grid[cursor]}`,
    };
  };

  /* ---------- 迷宮 ---------- */
  const mazeGame = (): Game => {
    const open = cfg.open as number[];
    const letters = cfg.letters as string[];
    const start = cfg.start as number;
    const goal = cfg.goal as number;
    let path = [start];
    cursor = start;
    const joined = (a: number, b: number): boolean => {
      const d = b - a;
      const bit = d === 1 ? 2 : d === -1 ? 8 : d === C ? 4 : d === -C ? 1 : 0;
      return !!(open[a] & bit);
    };
    const visit = (k: number): boolean => {
      const had = path.indexOf(k);
      if (had >= 0) {
        path = path.slice(0, had + 1);
        return true;
      }
      if (path[path.length - 1] === goal || !joined(path[path.length - 1], k)) return false;
      path.push(k);
      return true;
    };
    /* 拖得快時中間會跳格：同一列（欄）就一格一格走過去 */
    const reach = (k: number) => {
      for (let guard = 0; guard < 80; guard++) {
        const last = path[path.length - 1];
        if (last === k) break;
        const dr = Math.floor(k / C) - Math.floor(last / C);
        const dc = (k % C) - (last % C);
        if (path.indexOf(k) < 0 && dr && dc) break;
        const next = path.indexOf(k) >= 0 ? k : last + (dr ? Math.sign(dr) * C : Math.sign(dc));
        if (!visit(next)) break;
      }
      cursor = path[path.length - 1];
    };
    return {
      save: () => path,
      load: (v) => {
        if (!Array.isArray(v) || v[0] !== start) return;
        path = [start];
        for (const k of v.slice(1)) if (!visit(k)) break;
        cursor = path[path.length - 1];
      },
      clear: () => {
        path = [start];
        cursor = start;
      },
      paint: () => {
        const last = path[path.length - 1];
        under.innerHTML = line(path, 'pz-trail');
        over.innerHTML = `<circle class="pz-here" cx="${x(last) + 5}" cy="${y(last) + 5}" r="2.4"/>`;
        const read = path.map((k) => letters[k]).join('');
        part('progress').textContent = letters.some((c) => c) ? T.trail + (read || '—') : '';
      },
      answer: () => (path[path.length - 1] === goal ? path.join(',') : ''),
      down: reach,
      move: reach,
      up: () => undefined,
      key: (e) => {
        const next = step(e);
        if (next < 0) return false;
        if (next !== cursor) visit(next);
        cursor = path[path.length - 1];
        return true;
      },
      tell: () => where(cursor) + (letters[cursor] ? `，${letters[cursor]}` : ''),
    };
  };

  /* ---------- 數織 ---------- */
  const nonogramGame = (): Game => {
    const clues = cfg.clues as { rows: number[][]; cols: number[][] };
    const fixed: Record<number, number> = {};
    for (const v of cfg.givens || []) fixed[Math.abs(v) - 1] = v > 0 ? 1 : 2;
    let marks: number[] = [];
    let brush = -1;
    let mode = 1;
    const blank = () => {
      marks = [];
      for (let k = 0; k < N; k++) marks.push(fixed[k] || 0);
    };
    blank();
    const buttons = root.querySelectorAll('[data-pz-mode]');
    Array.prototype.forEach.call(buttons, (b: HTMLElement) => {
      b.addEventListener('click', () => {
        mode = Number(b.getAttribute('data-pz-mode'));
        Array.prototype.forEach.call(buttons, (o: HTMLElement) => {
          o.setAttribute('aria-pressed', String(o === b));
        });
      });
    });
    const runs = (cells: number[]): number[] => {
      const out: number[] = [];
      let n = 0;
      for (const k of cells.concat(-1)) {
        if (k >= 0 && marks[k] === 1) n++;
        else if (n) {
          out.push(n);
          n = 0;
        }
      }
      return out;
    };
    const rowCells = (r: number): number[] => {
      const out: number[] = [];
      for (let c = 0; c < C; c++) out.push(r * C + c);
      return out;
    };
    const colCells = (c: number): number[] => {
      const out: number[] = [];
      for (let r = 0; r < cfg.rows; r++) out.push(r * C + c);
      return out;
    };
    const fits = (cells: number[], want: number[]): boolean => runs(cells).join() === want.join();
    const set = (k: number, v: number) => {
      if (!fixed[k]) marks[k] = v;
    };
    return {
      save: () => marks.join(''),
      load: (v) => {
        if (typeof v !== 'string' || v.length !== N || !/^[012]*$/.test(v)) return;
        for (let k = 0; k < N; k++) set(k, Number(v[k]));
      },
      clear: blank,
      paint: () => {
        let boxes = '';
        let cross = '';
        for (let k = 0; k < N; k++) {
          if (marks[k] === 1)
            boxes += `<rect class="pz-on" x="${x(k)}" y="${y(k)}" width="10" height="10"/>`;
          else if (marks[k] === 2) cross += `M${x(k) + 3},${y(k) + 3}l4,4m0,-4l-4,4`;
        }
        under.innerHTML = `${boxes}<path class="pz-x" d="${cross}"/>`;
        over.innerHTML = solved ? '' : cursorBox();
        Array.prototype.forEach.call(root.querySelectorAll('[data-pz-clue]'), (el: Element) => {
          const id = el.getAttribute('data-pz-clue') as string;
          const i = Number(id.slice(1));
          const ok =
            id[0] === 'r' ? fits(rowCells(i), clues.rows[i]) : fits(colCells(i), clues.cols[i]);
          el.classList.toggle('is-ok', ok);
        });
      },
      answer: () => {
        const ok =
          clues.rows.every((w, r) => fits(rowCells(r), w)) &&
          clues.cols.every((w, c) => fits(colCells(c), w));
        return ok ? marks.map((v) => (v === 1 ? '1' : '0')).join('') : '';
      },
      down: (k, right) => {
        cursor = k;
        const v = right ? 2 : mode;
        brush = marks[k] === v ? 0 : v;
        set(k, brush);
      },
      move: (k) => {
        if (brush < 0) return;
        cursor = k;
        set(k, brush);
      },
      up: () => {
        brush = -1;
      },
      key: (e) => {
        const next = step(e);
        if (next >= 0) cursor = next;
        else if (e.key === ' ' || e.key === 'Enter') set(cursor, marks[cursor] === 1 ? 0 : 1);
        else if (e.key === 'x' || e.key === 'X') set(cursor, marks[cursor] === 2 ? 0 : 2);
        else return false;
        return true;
      },
      tell: () => `${where(cursor)}，${[T.empty, T.filled, T.crossed][marks[cursor]]}`,
    };
  };

  /* ---------- 數獨 ---------- */
  const sudokuGame = (): Game => {
    const given = cfg.given as number[];
    const symbols = cfg.symbols as string[];
    let put = given.slice();
    let notes: number[] = [];
    let noting = false;
    const blank = () => {
      put = given.slice();
      notes = given.map(() => 0);
    };
    blank();
    cursor = Math.max(0, given.indexOf(0));
    const same = (a: number, b: number): boolean =>
      Math.floor(a / 9) === Math.floor(b / 9) ||
      a % 9 === b % 9 ||
      (Math.floor(a / 27) === Math.floor(b / 27) &&
        Math.floor((a % 9) / 3) === Math.floor((b % 9) / 3));
    const clash = (k: number): boolean =>
      !!put[k] && put.some((v, j) => j !== k && v === put[k] && same(j, k));
    const enter = (v: number) => {
      if (given[cursor]) return;
      if (!v) {
        put[cursor] = 0;
        notes[cursor] = 0;
      } else if (noting) {
        put[cursor] = 0;
        notes[cursor] ^= 1 << v;
      } else {
        put[cursor] = put[cursor] === v ? 0 : v;
        notes[cursor] = 0;
      }
    };
    const noteBtn = part('note');
    noteBtn.addEventListener('click', () => {
      noting = !noting;
      noteBtn.setAttribute('aria-pressed', String(noting));
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-pz-key]'), (b: HTMLElement) => {
      b.addEventListener('click', () => {
        if (solved) return;
        enter(Number(b.getAttribute('data-pz-key')));
        refresh();
      });
    });
    return {
      save: () => ({ put: put.join(''), notes }),
      load: (v) => {
        const o = (v || {}) as { put?: string; notes?: number[] };
        if (typeof o.put !== 'string' || !/^[0-9]{81}$/.test(o.put)) return;
        const text = o.put;
        put = given.map((g, k) => g || Number(text[k]));
        if (Array.isArray(o.notes) && o.notes.length === 81)
          notes = o.notes.map((n, k) => (given[k] ? 0 : Number(n) & 1022));
      },
      clear: blank,
      paint: () => {
        let back = '';
        let front = '';
        for (let k = 0; k < 81; k++) {
          if (k !== cursor && (same(k, cursor) || (put[k] && put[k] === put[cursor])))
            back += `<rect class="${put[k] && put[k] === put[cursor] ? 'pz-same' : 'pz-see'}" x="${x(k)}" y="${y(k)}" width="10" height="10"/>`;
          const bad = clash(k) ? ' is-bad' : '';
          if (put[k])
            front += `<text class="pz-num${given[k] ? ' is-given' : ''}${bad}" x="${x(k) + 5}" y="${y(k) + 7.1}">${esc(symbols[put[k] - 1])}</text>`;
          else
            for (let v = 1; v <= 9; v++)
              if (notes[k] & (1 << v))
                front += `<text class="pz-tiny" x="${x(k) + 2 + ((v - 1) % 3) * 3}" y="${y(k) + 3 + Math.floor((v - 1) / 3) * 3}">${esc(symbols[v - 1])}</text>`;
        }
        under.innerHTML = back;
        over.innerHTML = front + (solved ? '' : cursorBox());
        /* 圈起來的格子目前讀到什麼 */
        part('progress').textContent = (cfg.marks || [])
          .map((k, i) => `${String.fromCharCode(65 + i)} ${put[k] ? symbols[put[k] - 1] : '□'}`)
          .join('　');
      },
      answer: () => {
        if (put.some((v) => !v)) return '';
        if (put.some((_v, k) => clash(k))) {
          say.textContent = T.full;
          return '';
        }
        return put.join('');
      },
      down: (k) => {
        cursor = k;
      },
      move: () => undefined,
      up: () => undefined,
      key: (e) => {
        const next = step(e);
        if (next >= 0) cursor = next;
        else if (/^[1-9]$/.test(e.key)) enter(Number(e.key));
        else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') enter(0);
        else if (e.key === 'n' || e.key === 'N') noteBtn.click();
        else return false;
        return true;
      },
      tell: () => `${where(cursor)}，${put[cursor] ? symbols[put[cursor] - 1] : T.empty}`,
    };
  };

  const game = { words: wordsGame, maze: mazeGame, nonogram: nonogramGame, sudoku: sudokuGame }[
    cfg.kind
  ]();

  /* ---------- 解開 ---------- */
  const bytes = (b64: string): Uint8Array => {
    const s = atob(b64);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  };
  const ending = part('ending');
  const show = (head: string, text: string) => {
    part('endhead').textContent = head;
    part('endtext').textContent = text;
    ending.hidden = false;
    root.classList.add('is-solved');
    say.textContent = head;
  };
  const finish = (answer: string, focus: boolean) => {
    solved = true;
    const extra = cfg.kind === 'words' && root.hasAttribute('data-message') ? T.wordsLeft : '';
    const done = (head: string, text: string) => {
      show(head, text);
      game.paint();
      if (focus) ending.focus();
    };
    if (!cfg.lock) {
      done(T.solved, extra);
      return;
    }
    const lock = cfg.lock;
    const subtle = window.crypto?.subtle;
    if (!subtle) {
      done(T.solved, T.noCrypto);
      return;
    }
    say.textContent = T.checking;
    subtle
      .importKey('raw', new TextEncoder().encode(answer), 'PBKDF2', false, ['deriveKey'])
      .then((raw) =>
        subtle.deriveKey(
          {
            name: 'PBKDF2',
            hash: 'SHA-256',
            salt: bytes(lock.salt) as BufferSource,
            iterations: lock.iterations,
          },
          raw,
          { name: 'AES-GCM', length: 256 },
          false,
          ['decrypt'],
        ),
      )
      .then((key) =>
        subtle.decrypt(
          { name: 'AES-GCM', iv: bytes(lock.iv) as BufferSource },
          key,
          bytes(lock.data) as BufferSource,
        ),
      )
      .then((plain) => {
        const text = String(JSON.parse(new TextDecoder().decode(plain)).text || '');
        done(T.solved, [extra, text].filter(Boolean).join('\n'));
      })
      .catch(() => {
        solved = false;
        say.textContent = T.otherAnswer;
      });
  };

  /* ---------- 進度 ---------- */
  /** IndexedDB 的備份（還沒打開、不能用時 null）。打開之後留著：填的當下就送出，馬上關掉分頁也來得及 */
  let db: IDBDatabase | null = null;
  const backUp = (text: string): void => {
    try {
      const t = db?.transaction('progress', 'readwrite');
      t?.objectStore('progress').put(text, KEY);
      t?.commit?.();
    } catch (_e) {
      /* 不能存就算了 */
    }
  };
  /* 取用 localStorage、sessionStorage 本身就可能丟錯，所以包在函式裡 */
  const stores = [() => localStorage, () => sessionStorage];
  const keep = (): void => {
    const text = JSON.stringify(game.save());
    for (const at of stores)
      try {
        at().setItem(KEY, text);
      } catch (_e) {
        /* 不能存就算了 */
      }
    backUp(text);
  };
  /** 讀回存過的進度；讀不懂時 false */
  const recall = (text: unknown): boolean => {
    try {
      if (typeof text !== 'string') return false;
      game.load(JSON.parse(text));
      return true;
    } catch (_e) {
      return false;
    }
  };
  /** 這次打開之後動過了（備份比較晚讀到時，不蓋掉剛填的） */
  let touched = false;

  function refresh(tell = false, quiet = false): void {
    game.paint();
    if (tell) say.textContent = game.tell();
    if (!quiet) {
      touched = true;
      keep();
    }
    const answer = solved ? '' : game.answer();
    if (answer) finish(answer, !quiet);
  }

  /* ---------- 指標與鍵盤 ---------- */
  const cellAt = (e: PointerEvent): number => {
    const m = board.getScreenCTM();
    if (!m) return -1;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const c = Math.floor(p.x / 10);
    const r = Math.floor(p.y / 10);
    return c < 0 || r < 0 || c >= C || r >= cfg.rows ? -1 : r * C + c;
  };
  let active = -1;
  let last = -1;
  board.addEventListener('pointerdown', (e) => {
    if (solved || active >= 0 || (e.button !== 0 && e.button !== 2)) return;
    const k = cellAt(e);
    if (k < 0) return;
    active = e.pointerId;
    last = k;
    touched = true;
    try {
      board.setPointerCapture(active);
    } catch (_e) {
      /* 測試用的假指標 */
    }
    game.down(k, e.button === 2);
    game.paint();
  });
  board.addEventListener('pointermove', (e) => {
    if (e.pointerId !== active) return;
    const k = cellAt(e);
    if (k < 0 || k === last) return;
    last = k;
    game.move(k);
    game.paint();
  });
  const release = (e: PointerEvent) => {
    if (e.pointerId !== active) return;
    active = -1;
    game.up();
    refresh();
  };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);
  board.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });
  /* 焦點在題目上時全部的鍵；在旁邊的按鈕（數字、筆記、塗滿…）上時，方向鍵與數字也照樣作用（空白與 Enter 留給按鈕） */
  root.addEventListener('keydown', (e) => {
    if (solved || e.ctrlKey || e.metaKey || e.altKey) return;
    const onBoard = board.contains(e.target as Node);
    if (!onBoard && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) return;
    const before = say.textContent;
    if (!game.key(e)) return;
    e.preventDefault();
    refresh();
    /* 這一步沒有別的訊息時，念目前的格子 */
    if (!solved && say.textContent === before) say.textContent = game.tell();
  });

  /* 用滑鼠、手指按了旁邊的按鈕：焦點回到題目，可以接著用鍵盤（有的瀏覽器按按鈕不會給它焦點） */
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('[data-pz-key],[data-pz-mode],[data-pz="note"]');
    if (b && e.detail > 0) (board as unknown as HTMLElement).focus({ preventScroll: true });
  });

  /* 重新開始：按兩次才清（免得誤按） */
  const reset = part('reset');
  let armed = false;
  reset.addEventListener('click', () => {
    armed = !armed;
    reset.textContent = armed ? `${T.reset}？` : T.reset;
    if (armed) return;
    solved = false;
    ending.hidden = true;
    root.classList.remove('is-solved', 'is-done');
    say.textContent = '';
    game.clear();
    refresh();
  });
  reset.addEventListener('blur', () => {
    armed = false;
    reset.textContent = T.reset;
  });

  const found = stores.some((at) => {
    try {
      return recall(at().getItem(KEY));
    } catch (_e) {
      return false;
    }
  });
  refresh(false, true);
  /* 備份：兩個都沒有時讀回來（第一次打開時備份也是空的，從頭開始）；打開備份之前就填過的補存 */
  try {
    const open = indexedDB.open('trpg-toolkit-puzzle', 1);
    open.onupgradeneeded = () => {
      open.result.createObjectStore('progress');
    };
    open.onsuccess = () => {
      db = open.result;
      if (touched) backUp(JSON.stringify(game.save()));
      else if (!found) {
        const q = db.transaction('progress').objectStore('progress').get(KEY);
        q.onsuccess = () => {
          if (!touched && recall(q.result)) refresh(false, true);
        };
      }
    };
  } catch (_e) {
    /* 不能用 */
  }
}
