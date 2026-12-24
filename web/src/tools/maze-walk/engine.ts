/** 玩家走迷宮（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';
import type { MazeLook } from './art';
import type { Maze } from './rules';

export interface MazeConfig {
  title: string;
  intro: string;
  win: string;
  lose: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  maze: Maze;
  notes: string[];
  look: MazeLook;
  map: 'auto' | 'full' | 'none';
  time: number;
  labels: Record<string, string>;
}
export function mountMaze(
  root: HTMLElement,
  cfg: MazeConfig,
  { kit }: PlayerLibs,
): { destroy(): void } {
  const k = kit(root, cfg);
  const m = cfg.maze;
  const L = cfg.look;
  const W = 480;
  const H = 300;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steps4 = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  let frame = 0;
  let drop = () => {};
  const intro = () => {
    drop();
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), play)]);
  };
  /** 牆上一條直線的顏色：u 是在這面牆上的位置（0～1） */
  const wallAt = (u: number, cellId: number) => {
    const n = Math.sin(cellId * 91.7 + Math.floor(u * 16) * 13.3) * 0.5 + 0.5;
    return 0.86 + n * 0.14;
  };
  const play = () => {
    k.fresh();
    let x = (m.start % m.w) + 0.5;
    let y = Math.floor(m.start / m.w) + 0.5;
    let at = m.start;
    let face = m.face;
    let angle = face * 90;
    let count = 0;
    let busy = false;
    let over = false;
    const seen = new Set<number>();
    const keys = new Set(m.keys);
    const notes = new Map(m.notes.map((n, i) => [n, i] as const));
    const canvas = k.make('canvas', 'mw-view');
    canvas.width = W * 2;
    canvas.height = H * 2;
    canvas.setAttribute('role', 'img');
    const g = canvas.getContext('2d')!;
    const mini = k.make('canvas', 'mw-map');
    const u0 = 8;
    mini.width = m.w * u0;
    mini.height = m.h * u0;
    mini.setAttribute('role', 'img');
    mini.setAttribute('aria-label', k.say('map'));
    const box = k.make('div', 'mw-box');
    box.append(canvas);
    if (cfg.map !== 'none') box.append(mini);
    const note = k.make('p', 'mw-note');
    note.setAttribute('role', 'status');
    const status = k.live();
    const info = k.make('div', 'pz-bar mw-info');
    const compass = k.make('span');
    const keyText = k.make('span');
    const stepText = k.make('span');
    const time = k.make('strong');
    info.append(
      compass,
      ...(m.keys.length ? [keyText] : []),
      stepText,
      ...(cfg.time ? [time] : []),
    );
    const pads = k.make('div', 'mw-pad');
    const pad = (key: string, glyph: string, go: () => void) => {
      const b = k.button('pz-btn', glyph, go);
      b.setAttribute('aria-label', k.say(key));
      b.dataset.go = key;
      pads.append(b);
    };
    const ahead = (dir: number, from = at) => from + steps4[dir]![0]! + steps4[dir]![1]! * m.w;

    const shade = (c: number[], light: number) => {
      const f = L.fog;
      return `rgb(${c.map((v, i) => Math.round(f[i]! + (v - f[i]!) * light)).join(',')})`;
    };
    const draw = () => {
      const S = 2;
      const rad = ((angle - 90) * Math.PI) / 180;
      const [dx, dy] = [Math.cos(rad), Math.sin(rad)];
      /* 視線往後退一點，牆角看得完整 */
      const px = x - dx * 0.38;
      const py = y - dy * 0.38;
      const fov = 0.8;
      const [cx, cy] = [-dy * fov, dx * fov];
      const fog = `rgb(${L.fog.join(',')})`;
      const top = g.createLinearGradient(0, 0, 0, H * S * 0.5);
      top.addColorStop(0, L.ceil);
      top.addColorStop(1, fog);
      g.fillStyle = top;
      g.fillRect(0, 0, W * S, H * S * 0.5);
      const low = g.createLinearGradient(0, H * S * 0.5, 0, H * S);
      low.addColorStop(0, fog);
      low.addColorStop(1, L.floor);
      g.fillStyle = low;
      g.fillRect(0, H * S * 0.5, W * S, H * S * 0.5);
      const depth: number[] = [];
      for (let i = 0; i < W; i++) {
        const k2 = (2 * (i + 0.5)) / W - 1;
        const rx = dx + cx * k2;
        const ry = dy + cy * k2;
        let mx = Math.floor(px);
        let my = Math.floor(py);
        const ax = Math.abs(1 / (rx || 1e-9));
        const ay = Math.abs(1 / (ry || 1e-9));
        let sx = (rx < 0 ? px - mx : mx + 1 - px) * ax;
        let sy = (ry < 0 ? py - my : my + 1 - py) * ay;
        let side = 0;
        let hit = false;
        /* 站的位置往後退時會在牆裡，第一格不算 */
        for (let n = 0; n < 40; n++) {
          if (sx < sy) {
            sx += ax;
            mx += rx < 0 ? -1 : 1;
            side = 0;
          } else {
            sy += ay;
            my += ry < 0 ? -1 : 1;
            side = 1;
          }
          if (mx < 0 || my < 0 || mx >= m.w || my >= m.h) break;
          if (m.wall[my * m.w + mx]) {
            hit = true;
            break;
          }
        }
        const dist = Math.max(0.12, side ? sy - ay : sx - ax);
        depth.push(hit ? dist : 99);
        if (!hit) continue;
        const h = (H * S * 0.98) / dist;
        const y0 = (H * S) / 2 - h / 2;
        const raw = side ? px + dist * rx : py + dist * ry;
        const u = raw - Math.floor(raw);
        const id = my * m.w + mx;
        const light = Math.min(1, 1.25 / (0.55 + dist * dist * 0.2)) * (side ? 0.82 : 1);
        g.fillStyle = shade(L.wall, light * wallAt(u, id + side));
        g.fillRect(i * S, y0, S, h);
        const seam = shade(L.seam, light);
        g.fillStyle = seam;
        const thick = Math.max(1, h * 0.012);
        if (L.kind === 'brick')
          for (let r = 0; r < 6; r++) {
            g.fillRect(i * S, y0 + (h * r) / 6, S, thick);
            const v = (u * 3 + (r % 2) * 0.5) % 1;
            if (v < 0.035) g.fillRect(i * S, y0 + (h * r) / 6, S, h / 6);
          }
        else if (L.kind === 'tile') {
          for (let r = 5; r < 10; r++) g.fillRect(i * S, y0 + (h * r) / 10, S, thick);
          if ((u * 6) % 1 < 0.05) g.fillRect(i * S, y0 + h / 2, S, h / 2);
          g.fillStyle = shade([84, 122, 108], light);
          g.fillRect(i * S, y0 + h * 0.46, S, h * 0.045);
        } else if (L.kind === 'panel') {
          g.fillRect(i * S, y0 + h * 0.3, S, thick);
          g.fillRect(i * S, y0 + h * 0.78, S, thick);
          if (u < 0.03 || u > 0.97 || Math.abs(u - 0.5) < 0.012) g.fillRect(i * S, y0, S, h);
          g.fillStyle = shade([87, 208, 232], Math.min(1, light * 1.4));
          if (u > 0.15 && u < 0.4) g.fillRect(i * S, y0 + h * 0.34, S, h * 0.02);
        } else
          for (let r = 0; r < 13; r++) {
            const v = Math.sin((r + 1) * 12.9 + Math.floor(u * 22) * 78.2 + id) * 0.5 + 0.5;
            if (v > 0.42) {
              g.fillStyle = v > 0.74 ? shade([98, 146, 78], light) : seam;
              g.fillRect(i * S, y0 + (h * (r + v * 0.5)) / 13, S, h * 0.035);
            }
          }
        /* 出口的門 */
        if (id === m.exit && u > 0.16 && u < 0.84) {
          const w = (u - 0.16) / 0.68;
          g.fillStyle = shade(w < 0.06 || w > 0.94 ? [44, 30, 18] : [126, 78, 40], light * 1.1);
          g.fillRect(i * S, y0 + h * 0.18, S, h * 0.82);
          g.fillStyle = shade([44, 30, 18], light);
          g.fillRect(i * S, y0 + h * 0.18, S, h * 0.03);
          if (Math.abs(w - 0.5) < 0.012) g.fillRect(i * S, y0 + h * 0.18, S, h * 0.82);
          if (w > 0.58 && w < 0.66) {
            g.fillStyle = shade([240, 200, 90], light * 1.3);
            g.fillRect(i * S, y0 + h * 0.6, S, h * 0.05);
          }
        }
      }
      /* 地上的東西：由遠到近 */
      const things = [
        ...[...notes.keys()].map((c) => ({ c, key: false })),
        ...[...keys].map((c) => ({ c, key: true })),
      ]
        .map((t) => {
          const [ox, oy] = [(t.c % m.w) + 0.5 - px, Math.floor(t.c / m.w) + 0.5 - py];
          return { ...t, far: ox * dx + oy * dy, off: (ox * cx + oy * cy) / (fov * fov) };
        })
        .filter((t) => t.far > 0.3)
        .sort((a, b) => b.far - a.far);
      for (const t of things) {
        const sx = ((t.off / t.far + 1) / 2) * W;
        const col = Math.round(sx);
        if (col < 0 || col >= W || depth[col]! < t.far - 0.2) continue;
        const h = (H * S) / t.far;
        const size = h * 0.17;
        const cyy = (H * S) / 2 + h * (t.key ? 0.24 : 0.36);
        const light = Math.min(1, 1.6 / (0.5 + t.far * t.far * 0.14));
        g.save();
        g.translate(sx * S, cyy);
        const glow = g.createRadialGradient(0, 0, 0, 0, 0, size * 2);
        glow.addColorStop(0, `rgba(255,236,170,${0.4 * light})`);
        glow.addColorStop(1, 'rgba(255,236,170,0)');
        g.fillStyle = glow;
        g.fillRect(-size * 2, -size * 2, size * 4, size * 4);
        if (t.key) {
          g.strokeStyle = shade([255, 208, 92], light);
          g.lineWidth = size * 0.16;
          g.beginPath();
          g.arc(0, -size * 0.45, size * 0.3, 0, 7);
          g.moveTo(0, -size * 0.15);
          g.lineTo(0, size * 0.7);
          g.lineTo(size * 0.3, size * 0.7);
          g.moveTo(0, size * 0.42);
          g.lineTo(size * 0.24, size * 0.42);
          g.stroke();
        } else {
          g.transform(1, 0, -0.35, 0.62, 0, 0);
          g.fillStyle = shade([244, 236, 210], light);
          g.fillRect(-size * 0.6, -size * 0.6, size * 1.2, size * 1.2);
          g.fillStyle = shade([120, 104, 80], light);
          for (let r = 0; r < 4; r++)
            g.fillRect(
              -size * 0.42,
              -size * 0.36 + r * size * 0.24,
              size * (r === 3 ? 0.5 : 0.84),
              size * 0.06,
            );
        }
        g.restore();
      }
      const edge = g.createRadialGradient(W, H, H * 0.75, W, H, W * 1.25);
      edge.addColorStop(0, 'rgba(0,0,0,0)');
      edge.addColorStop(1, 'rgba(0,0,0,.62)');
      g.fillStyle = edge;
      g.fillRect(0, 0, W * S, H * S);
    };
    const look = () => {
      seen.add(at);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) seen.add(at + a + b * m.w);
      const c = mini.getContext('2d')!;
      c.clearRect(0, 0, mini.width, mini.height);
      m.wall.forEach((v, i) => {
        if (cfg.map === 'auto' && !seen.has(i)) return;
        c.fillStyle = v ? 'rgba(20,18,16,.85)' : 'rgba(236,226,200,.85)';
        c.fillRect((i % m.w) * u0, Math.floor(i / m.w) * u0, u0, u0);
      });
      c.save();
      c.translate(((at % m.w) + 0.5) * u0, (Math.floor(at / m.w) + 0.5) * u0);
      c.rotate((face * Math.PI) / 2);
      c.fillStyle = '#c8312a';
      c.beginPath();
      c.moveTo(0, -u0 * 0.75);
      c.lineTo(u0 * 0.55, u0 * 0.6);
      c.lineTo(-u0 * 0.55, u0 * 0.6);
      c.fill();
      c.restore();
      const front = ahead(face);
      const dir = k.say('dirs')[face]!;
      compass.textContent = k.say('compass', { d: dir });
      keyText.textContent = k.say('keys', { n: m.keys.length - keys.size, all: m.keys.length });
      stepText.textContent = k.say('steps', { n: count });
      const what = k.say(front === m.exit ? 'door' : m.wall[front] ? 'wall' : 'ahead');
      canvas.setAttribute(
        'aria-label',
        `${k.say('view')}：${k.say('compass', { d: dir })}，${what}`,
      );
      root.dataset.at = String(at);
      root.dataset.face = String(face);
    };
    const finish = (won: boolean) => {
      over = true;
      drop();
      k.cover(
        won ? `${cfg.win}\n\n${k.say('steps2', { n: count })}`.trim() : cfg.lose,
        [k.button('pz-btn', k.say('again'), intro)],
        won ? 'win' : 'lose',
      );
    };
    /** 從現在的位置滑到新的位置與方向 */
    const glide = (tx: number, ty: number, ta: number, done: () => void) => {
      busy = true;
      const [x0, y0, a0] = [x, y, angle];
      const t0 = performance.now();
      const long = still ? 1 : ta === a0 ? 230 : 210;
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / long);
        const e = t * t * (3 - 2 * t);
        x = x0 + (tx - x0) * e;
        y = y0 + (ty - y0) * e;
        angle = a0 + (ta - a0) * e;
        draw();
        if (t < 1) {
          frame = requestAnimationFrame(step);
          return;
        }
        angle = ((ta % 360) + 360) % 360;
        busy = false;
        done();
      };
      frame = requestAnimationFrame(step);
    };
    const turn = (by: number) => {
      if (busy || over) return;
      face = (face + by + 4) % 4;
      note.textContent = '';
      glide(x, y, angle + by * 90, look);
    };
    const go = (by: 1 | -1) => {
      if (busy || over) return;
      const to = ahead((face + (by < 0 ? 2 : 0)) % 4);
      note.textContent = '';
      if (to === m.exit) {
        if (keys.size) note.textContent = k.say('locked', { n: keys.size });
        else finish(true);
        return;
      }
      if (m.wall[to]) {
        note.textContent = by > 0 ? k.say('wall') : '';
        return;
      }
      at = to;
      count++;
      glide((at % m.w) + 0.5, Math.floor(at / m.w) + 0.5, angle, () => {
        if (keys.delete(at)) note.textContent = k.say(keys.size ? 'gotKey' : 'lastKey');
        const n = notes.get(at);
        if (n !== undefined) {
          notes.delete(at);
          note.textContent = cfg.notes[n] ?? '';
        }
        look();
        draw();
      });
    };
    pad('left', '↶', () => turn(-1));
    pad('forward', '▲', () => go(1));
    pad('right', '↷', () => turn(1));
    pad('back', '▼', () => go(-1));
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        el?.closest(
          'input,textarea,select,[role="slider"],[role="radio"],[role="tab"],[role="spinbutton"]',
        )
      )
        return;
      const run = (
        {
          ArrowUp: () => go(1),
          ArrowDown: () => go(-1),
          ArrowLeft: () => turn(-1),
          ArrowRight: () => turn(1),
          w: () => go(1),
          s: () => go(-1),
          a: () => turn(-1),
          d: () => turn(1),
        } as Record<string, () => void>
      )[e.key];
      if (!run) return;
      e.preventDefault();
      run();
    };
    document.addEventListener('keydown', key);
    drop = () => {
      document.removeEventListener('keydown', key);
      cancelAnimationFrame(frame);
      drop = () => {};
    };
    status.textContent = k.say('how');
    root.append(info, box, note, pads, status);
    if (cfg.time)
      k.countdown(time, cfg.time, () => {
        if (!over) finish(false);
      });
    look();
    draw();
  };
  intro();
  return {
    destroy() {
      drop();
      k.clear();
    },
  };
}
