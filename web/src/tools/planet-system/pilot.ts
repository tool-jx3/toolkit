/**
 * 駕駛：鏡頭在哪裡、飛去哪裡、時間怎麼走、站在地面看哪裡。工具的預覽與玩家的網頁用同一份。
 *
 * `pilotKit` 是自給自足的函式（匯出時用 toString() 放進玩家的 HTML），裡面不可以用到函式外面的東西；型別除外。
 */
import type { M3, OrbitKit, V3 } from './orbits';
import type { Aim, Cam, Ground, Scale, Shot, SkySystem } from './sky';

export interface Pilot {
  cam: Cam;
  day: number;
  turn: number;
  clock: number;
  /** 一秒過幾天；0 是停住 */
  speed: number;
  /** 鏡頭慢慢繞 */
  auto: boolean;
  setSystem(sys: SkySystem): void;
  setScale(scale: Scale): void;
  setAspect(aspect: number): void;
  shot(v: { orbits: boolean; fill: number }): Shot;
  /** 過了幾秒；回傳畫面有沒有在動 */
  step(dt: number): boolean;
  /** 飛過去；now＝直接到 */
  go(id: string, now?: boolean): void;
  /** 上一顆、下一顆 */
  next(by: number): void;
  /** 可以站的地方（不是恆星、彗星、小行星帶） */
  canStand(id: string): boolean;
  stand(lat?: number, lon?: number): void;
  leave(): void;
  /** 站的地方現在幾點 0～24（太陽正中是 12） */
  hour(): number;
  setHour(h: number): void;
  drag(dx: number, dy: number, height: number): void;
  zoom(k: number): void;
}
export interface SteerHooks {
  /** 點一下、點兩下（畫面比例 0～1） */
  tap(x: number, y: number, twice: boolean): void;
  changed(): void;
}
export interface PilotKit {
  create(orbits: OrbitKit, calm: boolean): Pilot;
  /** 看這一顆的起點 */
  aim(sys: SkySystem, id: string, aspect: number): Aim;
  /** 滑鼠、手指、滾輪；回傳拿掉的方法 */
  steer(el: HTMLElement, pilot: Pilot, hooks: SteerHooks): () => void;
  quality(): Quality;
}
/** 畫多細：畫不動的裝置先降低細緻度，停下來再補一張清楚的 */
export interface Quality {
  /** 每一格問一次；0 是這一格不用畫，不然是長寬的倍數 */
  next(seconds: number, active: boolean, busy: boolean, ground: boolean): number;
  /** 已經降到最低還是一格要幾秒；0 是畫得動 */
  slow(): number;
}

export function pilotKit(): PilotKit {
  const RAD = Math.PI / 180;
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const wrap = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;
  /** 飛一趟幾秒 */
  const FLY = 2.4;

  const aim = (sys: SkySystem, id: string, aspect: number): Aim => {
    const b = sys.bodies.find((x) => x.id === id);
    const slim = Math.max(1, 1.45 / aspect);
    if (!b) return { at: 'all', yaw: 28, pitch: 27, dist: 1.5 * slim };
    const near = Math.max(1, 1 / aspect);
    if (b.type === 'star')
      return {
        at: id,
        yaw: 30,
        pitch: 9,
        dist: (b.star?.kind === 'hole' ? 26 : b.star?.kind === 'pulsar' ? 16 : 8) * near,
      };
    if (b.type === 'comet') return { at: id, yaw: 78, pitch: 14, dist: 70 * near };
    if (b.type === 'belt') return { at: id, yaw: 60, pitch: 16, dist: 9 * near };
    return {
      at: id,
      yaw: 46,
      pitch: 12,
      dist: (b.ring ? Math.max(5, b.ring.outer * 2.7) : 5) * near,
    };
  };

  function create(orbits: OrbitKit, calm: boolean): Pilot {
    let sys: SkySystem = {
      bodies: [],
      backdrop: { seed: 1, stars: 0, galaxy: 0, nebula: 0, colorA: '#000000', colorB: '#000000' },
    };
    let scale: Scale = 'show';
    let aspect = 16 / 9;
    /** 飛到一半又要去別的地方：先快快飛完 */
    let queue = '';
    const indexOf = (id: string) => sys.bodies.findIndex((b) => b.id === id);
    /** 站在地面時的方位都照實際的位置算 */
    const at = () => orbits.where(sys, orbits.place(sys, 'real'), p.day);
    const face = (i: number, pos: V3[]): M3 =>
      orbits.facing(sys, i, pos, { day: p.day, turn: p.turn });
    const seen = (i: number, k: number): { lat: number; lon: number; dir: V3 } => {
      const pos = at();
      const d = sub(pos[k], pos[i]);
      const l = Math.hypot(...d) || 1;
      const dir = orbits.turnBack(face(i, pos), [d[0] / l, d[1] / l, d[2] / l]);
      return {
        dir,
        lat: Math.asin(clamp(dir[1], -1, 1)) / RAD,
        lon: Math.atan2(-dir[2], dir[0]) / RAD,
      };
    };
    /** 站在這裡時，那個方向的方位與高度 */
    const local = (lat: number, lon: number, dir: V3) => {
      const up = orbits.spot(lat, lon);
      const n = orbits.spot(lat + 90, lon);
      const e = orbits.spot(0, lon + 90);
      return {
        az: Math.atan2(dot(dir, e), dot(dir, n)) / RAD,
        alt: Math.asin(clamp(dot(dir, up), -1, 1)) / RAD,
      };
    };
    const momOf = (i: number) => {
      const k = indexOf(sys.bodies[i]?.parent ?? '');
      return k >= 0 && sys.bodies[k].type === 'world' ? k : -1;
    };
    const p: Pilot = {
      cam: { at: 'all', yaw: 28, pitch: 27, dist: 1.8 },
      day: 0,
      turn: 0,
      clock: 0,
      speed: 0.5,
      auto: false,
      setSystem(next) {
        sys = next;
        if (p.cam.at !== 'all' && indexOf(p.cam.at) < 0) p.go('all', true);
        if (p.cam.from && p.cam.from.at !== 'all' && indexOf(p.cam.from.at) < 0) p.cam.from = null;
        if (p.cam.ground && !p.canStand(p.cam.at)) p.leave();
      },
      setScale(v) {
        if (scale === v) return;
        scale = v;
        const g = p.cam.ground;
        p.cam = { ...aim(sys, p.cam.at, aspect), ground: g };
      },
      setAspect(v) {
        aspect = v;
      },
      shot: ({ orbits: lines, fill }) => ({
        day: p.day,
        turn: p.turn,
        clock: p.clock,
        cam: { ...p.cam },
        scale,
        orbits: lines,
        fill,
      }),
      step(dt) {
        let moving = false;
        const c = p.cam;
        if (c.from && (c.k ?? 1) < 1) {
          c.k = calm ? 1 : Math.min(1, (c.k ?? 0) + (dt / FLY) * (queue ? 4 : 1));
          moving = true;
          if (c.k >= 1) {
            c.from = null;
            if (queue) {
              const to = queue;
              queue = '';
              p.go(to);
            }
          }
        }
        if (p.speed) {
          moving = true;
          const b = sys.bodies[indexOf(c.at)];
          /* 自轉太快會閃：看著的那一顆一秒最多轉這麼多圈 */
          const lap = Math.abs(b?.spin || (c.ground ? (b?.period ?? 1) : 1));
          const most = lap * (c.ground ? 0.04 : 0.12);
          const spin = Math.sign(p.speed) * Math.min(Math.abs(p.speed), most);
          p.turn += spin * dt;
          p.day += (c.ground ? spin : p.speed) * dt;
          if (!calm) p.clock += dt;
        }
        if (p.auto && !c.ground) {
          moving = true;
          c.yaw += dt * 3;
        }
        return moving;
      },
      go(id, now = false) {
        const to = id !== 'all' && indexOf(id) >= 0 ? id : 'all';
        const c = p.cam;
        if (now) {
          queue = '';
          p.cam = aim(sys, to, aspect);
          return;
        }
        if (c.from && (c.k ?? 1) < 1) {
          queue = to === c.at ? '' : to;
          return;
        }
        if (to === c.at && !c.ground) {
          const home = aim(sys, to, aspect);
          p.cam = { ...home, from: { at: c.at, yaw: c.yaw, pitch: c.pitch, dist: c.dist }, k: 0 };
          return;
        }
        const from: Aim = { at: c.at, yaw: c.yaw, pitch: c.pitch, dist: c.ground ? 1.4 : c.dist };
        p.cam = { ...aim(sys, to, aspect), from, k: 0 };
      },
      next(by) {
        const ids = ['all', ...sys.bodies.map((b) => b.id)];
        const i = ids.indexOf(queue || p.cam.at);
        p.go(ids[(Math.max(0, i) + by + ids.length) % ids.length]);
      },
      canStand: (id) => sys.bodies[indexOf(id)]?.type === 'world',
      stand(lat, lon) {
        const c = p.cam;
        const i = indexOf(c.at);
        if (!p.canStand(c.at)) return;
        const s = orbits.sunOf(sys, i);
        const sun = s >= 0 ? seen(i, s) : null;
        const mom = momOf(i);
        const g: Ground = { lat: lat ?? 18, lon: lon ?? 0, az: 200, alt: 11, fov: 62 };
        if (lat === undefined || lon === undefined) {
          if (mom >= 0) {
            /* 衛星：挑看得到母星、天也比較亮的那一邊 */
            const m = seen(i, mom);
            g.lat = clamp(m.lat + 14, -70, 70);
            const sides = [m.lon - 60, m.lon + 60].map(wrap);
            const high = (v: number) => (sun ? local(g.lat, v, sun.dir).alt : 0);
            g.lon = high(sides[0]) >= high(sides[1]) ? sides[0] : sides[1];
          } else if (sun) {
            /* 傍晚：太陽在地平線上 12 度 */
            g.lat = clamp(16 - sun.lat * 0.2, -50, 50);
            const a = Math.sin(12 * RAD) - Math.sin(g.lat * RAD) * Math.sin(sun.lat * RAD);
            const b = Math.cos(g.lat * RAD) * Math.cos(sun.lat * RAD);
            g.lon = wrap(sun.lon + Math.acos(clamp(a / Math.max(1e-6, b), -1, 1)) / RAD);
          }
        }
        const look = mom >= 0 ? local(g.lat, g.lon, seen(i, mom).dir) : null;
        const light = sun ? local(g.lat, g.lon, sun.dir) : null;
        if (look && look.alt > -5) {
          g.az = look.az;
          g.alt = clamp(look.alt * 0.75, 9, 60);
        } else if (light) g.az = light.az + (light.alt > -2 ? 16 : 0);
        if (sys.bodies[i].ring && mom < 0 && lat === undefined) {
          /* 有環的星球：面向赤道那一邊，才看得到環橫過天空 */
          g.az = light && Math.sin(light.az * RAD) > 0 ? 145 : 215;
          g.alt = 24;
          g.fov = 78;
        }
        p.cam = { at: c.at, yaw: c.yaw, pitch: c.pitch, dist: Math.max(2.5, c.dist), ground: g };
        queue = '';
      },
      leave() {
        const { at: id, yaw, pitch, dist } = p.cam;
        p.cam = { at: id, yaw, pitch, dist };
      },
      hour() {
        const c = p.cam;
        const i = indexOf(c.at);
        const s = orbits.sunOf(sys, i);
        if (!c.ground || i < 0 || s < 0) return 12;
        return (((12 + wrap(c.ground.lon - seen(i, s).lon) / 15) % 24) + 24) % 24;
      },
      setHour(h) {
        const c = p.cam;
        const g = c.ground;
        const i = indexOf(c.at);
        const s = orbits.sunOf(sys, i);
        if (!g || i < 0 || s < 0) return;
        const b = sys.bodies[i];
        for (let k = 0; k < 3; k++) {
          const off = wrap(g.lon - (h - 12) * 15 - seen(i, s).lon);
          if (Math.abs(off) < 0.05) return;
          if (b.spin !== 0) p.turn -= (off / 360) * b.spin;
          else if (momOf(i) >= 0) p.day -= (off / 360) * b.period;
          else {
            /* 永遠同一面：換一個地方站 */
            g.lon = wrap(g.lon - off);
            return;
          }
        }
      },
      drag(dx, dy, height) {
        const c = p.cam;
        if (c.ground) {
          const k = c.ground.fov / height;
          c.ground = {
            ...c.ground,
            az: (c.ground.az - dx * k * 1.2 + 360) % 360,
            alt: clamp(c.ground.alt + dy * k, -25, 89),
          };
          return;
        }
        const k = 220 / height;
        c.yaw -= dx * k;
        c.pitch = clamp(c.pitch + dy * k, -88, 88);
      },
      zoom(k) {
        const c = p.cam;
        if (c.ground) {
          c.ground = { ...c.ground, fov: clamp(c.ground.fov / k, 4, 95) };
          return;
        }
        const i = indexOf(c.at);
        const wide = scale === 'real' ? 1e7 : 600;
        c.dist = i < 0 ? clamp(c.dist / k, 0.02, 8) : clamp(c.dist / k, 1.22, wide);
      },
    };
    return p;
  }

  const steer = (el: HTMLElement, pilot: Pilot, hooks: SteerHooks) => {
    const down = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0, t: 0 };
    let moved = false;
    let last = { x: 0, y: 0, t: 0 };
    const spread = () => {
      const [a, b] = [...down.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const press = (e: PointerEvent) => {
      if (e.button > 0) return;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* 測試時送的事件沒有真的指標 */
      }
      down.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (down.size === 1) {
        start = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        moved = false;
      } else moved = true;
    };
    const move = (e: PointerEvent) => {
      const old = down.get(e.pointerId);
      if (!old) return;
      const was = spread();
      const dx = e.clientX - old.x;
      const dy = e.clientY - old.y;
      down.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) moved = true;
      if (!moved) return;
      const high = Math.max(1, el.clientHeight);
      if (down.size > 1) {
        const now = spread();
        if (was > 0 && now > 0) pilot.zoom(now / was);
        pilot.drag(dx / down.size, dy / down.size, high);
      } else pilot.drag(dx, dy, high);
      hooks.changed();
    };
    const lift = (e: PointerEvent) => {
      if (!down.delete(e.pointerId) || down.size || moved || e.type !== 'pointerup') return;
      if (e.timeStamp - start.t > 600) return;
      const r = el.getBoundingClientRect();
      const twice =
        e.timeStamp - last.t < 380 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 24;
      last = { x: e.clientX, y: e.clientY, t: twice ? 0 : e.timeStamp };
      hooks.tap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, twice);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      pilot.zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * 0.0016));
      hooks.changed();
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', lift);
    el.addEventListener('pointercancel', lift);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', press);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', lift);
      el.removeEventListener('pointercancel', lift);
      el.removeEventListener('wheel', wheel);
    };
  };
  const quality = (): Quality => {
    /* 太空與地面分開記：地面比較難畫 */
    const kept = [1, 1];
    /** 整張都畫清楚大概要幾秒 */
    const whole = [0, 0];
    let drawn = 0;
    let sum = 0;
    let n = 0;
    let heavy = 0;
    let warm = 0;
    let still = 0;
    let late = 0;
    return {
      next(seconds, active, busy, ground) {
        const g = ground ? 1 : 0;
        /* 上一格是照降過的細緻度畫的，這段時間才算數；剛打開的幾格在準備，不算 */
        if (drawn === g + 1 && ++warm > 14) {
          const real = Math.min(4, seconds);
          sum += real;
          n++;
          heavy = real > 0.22 ? heavy + 1 : 0;
          if (heavy > 1 || n >= 16) {
            const each = heavy > 1 ? real : sum / n;
            whole[g] = each / (kept[g] * kept[g]);
            late = 0;
            if (each > 0.05) {
              if (kept[g] > 0.36) kept[g] = Math.max(0.35, kept[g] * (each > 0.2 ? 0.55 : 0.75));
              else late = each;
            }
            sum = 0;
            n = 0;
            heavy = 0;
          }
        }
        drawn = 0;
        if (active || busy) {
          still = 0;
          drawn = g + 1;
          return kept[g];
        }
        if (kept[g] >= 1 || ++still !== 12) return 0;
        /* 補一張清楚的，但是不要讓畫面停住超過半秒左右 */
        return clamp(Math.sqrt(0.6 / Math.max(0.01, whole[g])), kept[g], 1);
      },
      slow: () => late,
    };
  };
  return { create, aim, steer, quality };
}
