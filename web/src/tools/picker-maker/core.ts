/**
 * 編輯器和做好的網頁共用的規則。兩個函式都要放進匯出的 HTML（`toString()`），所以**不可以**用到函式外面的東西。
 */

/** 一張圖：src 是網址；x、y、w、h 是畫布的 px */
export interface PlayPiece {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tint: boolean;
  blend: string;
}
export interface PlayItem {
  name: string;
  pieces: PlayPiece[];
  /** 藏起來的部位（在 parts 的第幾個） */
  hides: number[];
}
export interface PlayPart {
  name: string;
  items: PlayItem[];
  need: boolean;
  multi: boolean;
  shown: boolean;
  /** -1＝沒有 */
  follow: number;
  from: number;
  start: number[];
  colors: string[];
  free: boolean;
  color: string;
}
export interface Choice {
  /** 每個部位選了哪幾個零件 */
  picks: number[][];
  /** 每個部位的顏色；空的＝圖本來的顏色 */
  colors: string[];
}
export interface Drawn {
  part: number;
  item: number;
  color: string;
}

export function pickerRules(parts: readonly PlayPart[]) {
  const copy = (c: Choice): Choice => ({
    picks: c.picks.map((p) => p.slice()),
    colors: c.colors.slice(),
  });
  const start = (): Choice => ({
    picks: parts.map((p) => p.start.slice()),
    colors: parts.map((p) => p.color),
  });
  /** 顏色從哪個部位來（一路跟到底；繞圈時停住） */
  const colorSource = (n: number): number => {
    const seen: number[] = [];
    let at = n;
    while (parts[at] && parts[at]!.from >= 0 && !seen.includes(at)) {
      seen.push(at);
      at = parts[at]!.from;
    }
    return at;
  };
  /** 這個部位真的會畫哪幾個（跟著別人的，找同名的；沒有同名就同順位） */
  const worn = (c: Choice, n: number): number[] => {
    const p = parts[n];
    if (!p) return [];
    const lead = parts[p.follow];
    if (!lead || p.follow === n) return c.picks[n] ?? [];
    return (c.picks[p.follow] ?? []).flatMap((k) => {
      const name = lead.items[k]?.name;
      const same = p.items.findIndex((i) => i.name === name);
      if (same >= 0) return [same];
      /* 有任何一個同名＝用名字對；完全沒有同名才照順位 */
      const named = p.items.some((i) => lead.items.some((x) => x.name === i.name));
      return !named && p.items[k] ? [k] : [];
    });
  };
  /** 要畫的零件，由下到上 */
  const drawn = (c: Choice): Drawn[] => {
    const hidden = new Set<number>();
    parts.forEach((p, n) => {
      for (const k of worn(c, n)) for (const h of p.items[k]?.hides ?? []) hidden.add(h);
    });
    return parts.flatMap((p, n) =>
      hidden.has(n)
        ? []
        : worn(c, n)
            .filter((k) => p.items[k])
            .sort((a, b) => a - b)
            .map((k) => ({ part: n, item: k, color: c.colors[colorSource(n)] ?? '' })),
    );
  };
  /** 點一個零件：單選的再點一次拿掉（一定要選的不能拿掉），複選的切換 */
  const toggle = (c: Choice, n: number, k: number): Choice => {
    const p = parts[n];
    const next = copy(c);
    if (!p?.items[k]) return next;
    const now = next.picks[n] ?? [];
    const on = now.includes(k);
    if (on && p.need && now.length < 2) return next;
    next.picks[n] = on ? now.filter((x) => x !== k) : p.multi ? [...now, k] : [k];
    return next;
  };
  const clear = (c: Choice, n: number): Choice => {
    const next = copy(c);
    if (!parts[n]?.need) next.picks[n] = [];
    return next;
  };
  /** 隨機一個；locked 的部位不動 */
  const roll = (c: Choice, locked: readonly boolean[], rnd: () => number): Choice => {
    const next = copy(c);
    parts.forEach((p, n) => {
      if (locked[n] || !p.shown) return;
      const any = () => Math.floor(rnd() * p.items.length);
      if (!p.items.length) next.picks[n] = [];
      else if (p.multi) {
        const got = p.items.flatMap((_, k) => (rnd() < 0.22 ? [k] : [])).slice(0, 3);
        next.picks[n] = got.length || !p.need ? got : [any()];
      } else next.picks[n] = p.need || rnd() < 0.6 ? [any()] : [];
      if (p.from < 0 && p.colors.length)
        next.colors[n] = p.colors[Math.floor(rnd() * p.colors.length)]!;
    });
    return next;
  };
  /** 造型碼：每個部位一段「第幾個（36 進位，好幾個用 . 隔開）~顏色」，用 _ 接起來 */
  const encode = (c: Choice): string =>
    `P1_${parts
      .map((_, n) => {
        const picks = (c.picks[n] ?? []).map((k) => k.toString(36)).join('.');
        const color = (c.colors[n] ?? '').replace('#', '');
        return picks + (color ? `~${color}` : '');
      })
      .join('_')}`;
  /** 看不懂的回傳 null；零件變少了的跳過 */
  const decode = (text: string): Choice | null => {
    const [head, ...rest] = text.trim().replace(/^#/, '').split('_');
    if (head !== 'P1' || rest.length !== parts.length) return null;
    const c = start();
    for (let n = 0; n < parts.length; n++) {
      const p = parts[n]!;
      const m = /^([0-9a-z.]*)(?:~([0-9a-f]{6}))?$/.exec(rest[n]!);
      if (!m) return null;
      const picks = (m[1] ? m[1].split('.') : [])
        .map((v) => Number.parseInt(v, 36))
        .filter((k, i, all) => p.items[k] && all.indexOf(k) === i);
      c.picks[n] = p.multi ? picks : picks.slice(0, 1);
      if (p.need && !c.picks[n]!.length) c.picks[n] = p.start.slice();
      const color = m[2] ? `#${m[2]}` : '';
      /* 只收這個部位給選的顏色 */
      c.colors[n] = p.free || !color || p.colors.includes(color) || color === p.color ? color : '';
    }
    return c;
  };
  return { start, copy, drawn, worn, colorSource, toggle, clear, roll, encode, decode };
}
export type PickerRules = ReturnType<typeof pickerRules>;

/**
 * 換色：黑線還是黑的、亮的還是亮的，中間換成選的顏色。先找出這張圖「主要的顏色」有多亮（有顏色的地方算得重），
 * 比它暗的往黑、比它亮的往白。直接改 data（RGBA）。
 */
export function tintPixels(data: Uint8ClampedArray, hex: string): void {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  let sum = 0;
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]!;
    if (a < 16) continue;
    const [x, y, z] = [data[i]!, data[i + 1]!, data[i + 2]!];
    const l = (0.299 * x + 0.587 * y + 0.114 * z) / 255;
    const s = (Math.max(x, y, z) - Math.min(x, y, z)) / 255;
    const w = a * (s * s + (l > 0.2 ? 0.004 : 0));
    sum += l * w;
    total += w;
  }
  const base = Math.min(0.94, Math.max(0.22, total ? sum / total : 0.5));
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const l = (0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!) / 255;
    if (l <= base) {
      const k = l / base;
      data[i] = r * k;
      data[i + 1] = g * k;
      data[i + 2] = b * k;
    } else {
      const k = (l - base) / (1 - base);
      data[i] = r + (255 - r) * k;
      data[i + 1] = g + (255 - g) * k;
      data[i + 2] = b + (255 - b) * k;
    }
  }
}
