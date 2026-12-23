/**
 * 畫一格時鐘：場景裁進外框、刻度、字、歸零的演出。預覽、OBS 的頁面、離線檔、動圖都是這一個函式。
 * 自給自足（見 kit.ts）：要用的都從參數進來。
 */
import type { Ctx, Kit, Painter } from './kit';
import type { ClockSpec, Look } from './spec';

export interface Moment {
  /** 離歸零還有幾秒（可以有小數；歸零後是負的） */
  left: number;
  /** 現在幾點（有打開時才寫） */
  clock: string;
  /** 測試中：角落寫出來，免得忘了換回來 */
  test: boolean;
}

export function drawClock(
  k: Kit,
  c: Ctx,
  size: { w: number; h: number },
  s: ClockSpec,
  look: Look,
  paint: Painter,
  m: Moment,
): void {
  const { left } = m;
  /* 剩太久還不出現、歸零後過一段時間消失：各用一秒淡入淡出 */
  const early = s.from ? k.clamp(s.from * 60 - left) : 1;
  const late = s.after ? k.clamp(s.after + 1 + left) : 1;
  const seen = m.test ? 1 : Math.min(early, late);
  if (seen <= 0) return;

  const over = left <= 0;
  const round = s.shape === 'round';
  const full = s.shape === 'full';
  /* 場景的範圍；圓形、橫長四周留給歸零的演出 */
  const R = full
    ? { x: 0, y: 0, w: size.w, h: size.h }
    : round
      ? { x: 60, y: 60, w: size.w - 120, h: size.h - 120 }
      : { x: 50, y: 50, w: size.w - 100, h: size.h - 100 };
  const cx = R.x + R.w / 2;
  const cy = R.y + R.h / 2;
  const unit = Math.min(R.w, R.h) / 100;
  const outline = (grow: number) => {
    if (round) {
      c.beginPath();
      c.arc(cx, cy, R.w / 2 + grow, 0, k.TAU);
    } else k.box(c, R.x - grow, R.y - grow, R.w + grow * 2, R.h + grow * 2, 26 + grow);
  };
  const rise = over ? 1 : k.clamp(1 - left / s.rise);
  const done = over ? (s.motion ? -left : Math.min(2.4, -left)) : -1;
  /* 年代夠久的起點：t 一直是正的、往前走 */
  const t = s.motion ? 5e6 - (left % 4e6) : 12.4;

  c.save();
  c.globalAlpha = seen;

  /* ---- 外框後面的影子 ---- */
  if (!full) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,.42)';
    c.shadowBlur = 18;
    c.shadowOffsetY = 5;
    c.fillStyle = look.shade;
    outline(5);
    c.fill();
    c.restore();
  }

  /* ---- 場景 ---- */
  c.save();
  outline(0);
  if (!full) c.clip();
  c.translate(R.x, R.y);
  const wide = !round && !full;
  paint(k, c, {
    W: R.w,
    H: R.h,
    x: wide ? R.w * 0.17 : R.w / 2,
    y: look.mid ? R.h / 2 : R.h * (wide ? 0.68 : round ? 0.72 : 0.76),
    u: unit,
    t,
    left,
    rise,
    done,
    accent: look.accent,
  });
  c.restore();

  /* ---- 字的範圍 ---- */
  const tx = wide ? R.x + R.w * 0.645 : cx;
  const ty = wide ? cy : R.y + R.h * (look.mid ? 0.5 : round ? 0.4 : 0.36);
  const room = wide ? R.w * 0.6 : R.w * (round ? 0.8 : 0.74);
  /* 字後面壓暗一點，場景再亮也看得清楚 */
  c.save();
  outline(0);
  if (!full) c.clip();
  c.translate(tx, ty);
  c.scale(1, full ? 0.55 : wide ? 0.5 : 0.62);
  k.glow(c, 0, 0, room * 0.78, look.shade, over ? 0.42 : 0.62);
  c.restore();

  /* ---- 外框與刻度 ---- */
  const turn = over ? 1 : 1 - (left % 60) / 60;
  if (round) {
    k.ring(c, cx, cy, R.w / 2 + 2, 5, look.frame);
    c.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      const at = (i / 60) * k.TAU - Math.PI / 2;
      const on = (i + 0.5) / 60 <= turn;
      const from = R.w / 2 - 6;
      const to = from - (i % 5 ? 6 : 11);
      c.strokeStyle = on ? look.accent : k.rgba(look.ink, 0.34);
      c.lineWidth = i % 5 ? 2 : 3.4;
      c.beginPath();
      c.moveTo(cx + Math.cos(at) * from, cy + Math.sin(at) * from);
      c.lineTo(cx + Math.cos(at) * to, cy + Math.sin(at) * to);
      c.stroke();
    }
  } else {
    if (!full) {
      c.strokeStyle = look.frame;
      c.lineWidth = 4;
      outline(2);
      c.stroke();
    }
    /* 歸零後讓位給字 */
    const [bw, bh] = full ? [size.w * 0.46, 7] : [room * 0.84, 4];
    const by = full ? size.h - 74 : R.y + R.h - 20;
    k.box(c, tx - bw / 2, by, bw, bh, bh);
    c.fillStyle = k.rgba(look.ink, 0.3);
    if (!over) c.fill();
    if (!over && turn > 0.005) {
      k.box(c, tx - bw / 2, by, bw * turn, bh, bh);
      c.fillStyle = look.accent;
      c.fill();
    }
  }

  /* ---- 歸零的演出：可以跑到外框外面，但不蓋住字 ---- */
  if (over && s.motion && s.burst !== 'none') {
    const d = -left;
    const { w: W, h: H } = size;
    const colors = [look.accent, look.frame, '#ffffff', '#ff7f9f', '#7fd4ff'];
    if (s.burst === 'rings') {
      for (let i = 0; i < 6; i++) {
        const age = (d - i * 0.45) / 1.9;
        if (age <= 0 || age >= 1) continue;
        c.strokeStyle = k.rgba(look.accent, (1 - age) * 0.95);
        c.lineWidth = (full ? 12 : 4) * (1 - age * 0.7);
        if (full) {
          c.beginPath();
          c.arc(tx, ty, k.smooth(0, 1, age) * H * 0.95, 0, k.TAU);
        } else outline(4 + age * 46);
        c.stroke();
      }
    } else if (s.burst === 'fireworks') {
      for (let i = 0; i < 16; i++) {
        const at = i * 0.38;
        const x = k.hash(i, 201);
        /* 圓形、橫長：放在外框的邊上，不要蓋住字 */
        const a = x * k.TAU;
        const px = full ? x * W : cx + Math.cos(a) * R.w * 0.49;
        const py = full ? H * k.mix(0.1, 0.55, k.hash(i, 202)) : cy + Math.sin(a) * R.h * 0.49;
        k.firework(c, px, py, full ? H * 0.24 : 58, (d - at) / 1.5, colors[i % 5], i);
      }
    } else {
      /* 彩帶從中間噴出來再落下；花瓣從上面飄下來 */
      const petals = s.burst === 'petals';
      const n = full ? 170 : 90;
      const scale = full ? 3.4 : 1;
      for (let i = 0; i < n; i++) {
        const age = d - k.hash(i, 211) * (petals ? 5 : 0.9);
        if (age <= 0) continue;
        let x = k.hash(i, 212) * W + Math.sin(age * 1.6 + i) * 16 * scale;
        let y = age * k.mix(34, 70, k.hash(i, 213)) * scale - 12 * scale;
        if (!petals) {
          const a = -Math.PI / 2 + (k.hash(i, 212) - 0.5) * 2.9;
          const v = k.mix(120, 330, k.hash(i, 213)) * scale;
          const drag = (1 - Math.exp(-age * 2.2)) / 2.2;
          x = cx + Math.cos(a) * v * drag * (W / H) ** 0.6 + Math.sin(age * 3 + i) * 5 * scale;
          y = cy + Math.sin(a) * v * drag + age * age * (full ? 40 : 26);
        }
        const gone = petals ? 1 - k.smooth(6.5, 8.5, d) : 1 - k.smooth(3.4, 5.2, age);
        if (y > H + 20 || gone <= 0) continue;
        c.save();
        c.globalAlpha = seen * gone;
        c.translate(x, y);
        c.rotate(age * k.mix(1, 4, k.hash(i, 214)) + i);
        c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(age * 4 + i)));
        c.fillStyle = petals ? ['#ffc4d6', '#ffe0ea', '#ff9fbd'][i % 3] : colors[i % 5];
        const z = k.mix(3.4, 6, k.hash(i, 215)) * scale;
        c.beginPath();
        if (petals) {
          c.moveTo(0, -z);
          c.quadraticCurveTo(z * 1.1, -z * 0.2, 0, z);
          c.quadraticCurveTo(-z * 1.1, -z * 0.2, 0, -z);
        } else c.rect(-z * 0.5, -z, z, z * 2);
        c.fill();
        c.restore();
      }
    }
  }

  /* ---- 字 ---- */
  const face = `"${look.font.family}", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;
  const set = (px: number) => {
    c.font = `${look.font.weight} ${px}px ${face}`;
  };
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  /** 數字同寬：每個數字佔一樣的位置，跳秒時不會左右晃 */
  const widths = (words: string) => {
    let digit = 0;
    for (let i = 0; i < 10; i++) digit = Math.max(digit, c.measureText(String(i)).width);
    return Array.from(words, (ch) => (/\d/.test(ch) ? digit : c.measureText(ch).width));
  };
  const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
  /** 寫一行：太寬就縮小；y 是字的中間 */
  const write = (
    words: string,
    x: number,
    y: number,
    px: number,
    max: number,
    color: string,
    tabular = false,
  ) => {
    if (!words) return;
    set(px);
    const want = tabular ? sum(widths(words)) : c.measureText(words).width;
    const real = Math.min(px, (px * max) / Math.max(1, want));
    set(real);
    c.strokeStyle = k.rgba(look.shade, 0.9);
    c.lineWidth = 2 + real * 0.075;
    c.fillStyle = color;
    const base = y + real * 0.36;
    if (!tabular) {
      c.textAlign = 'center';
      c.strokeText(words, x, base);
      c.fillText(words, x, base);
      return;
    }
    c.textAlign = 'center';
    const each = widths(words);
    for (const pass of [0, 1]) {
      let at = x - sum(each) / 2;
      Array.from(words).forEach((ch, i) => {
        if (pass) c.fillText(ch, at + each[i] / 2, base);
        else c.strokeText(ch, at + each[i] / 2, base);
        at += each[i];
      });
    }
  };

  if (!over) {
    const total = Math.ceil(left);
    const countdown = total <= s.final;
    if (countdown) {
      /* 最後幾秒：一個大數字，每一秒彈一下 */
      const age = total - left;
      const pop = s.motion ? 1 + 0.42 * (1 - k.smooth(0, 0.28, age)) : 1;
      const big = full ? 430 : wide ? 104 : 172;
      const y = ty + (wide ? -6 : 0);
      if (s.motion && age < 0.7) {
        c.save();
        outline(0);
        if (!full) c.clip();
        k.ring(
          c,
          tx,
          y,
          big * k.mix(0.42, 1, k.smooth(0, 0.7, age)),
          big * 0.05 * (1 - age),
          k.rgba(look.accent, 0.8 * (1 - age / 0.7)),
        );
        c.restore();
      }
      c.save();
      c.translate(tx, y);
      c.scale(pop, pop);
      c.globalAlpha = seen * k.smooth(0, 0.1, s.motion ? age + 0.03 : 1);
      write(String(total), 0, 0, big, room * 1.2, look.ink, true);
      c.restore();
    } else {
      const days = Math.floor(total / 86400);
      const h = Math.floor(total / 3600) % 24;
      const min = Math.floor(total / 60) % 60;
      const two = (n: number) => String(n).padStart(2, '0');
      const colon =
        h || days ? `${two(h)}:${two(min)}:${two(total % 60)}` : `${two(min)}:${two(total % 60)}`;
      const words = [
        [h, '小時'],
        [min, '分'],
        [total % 60, '秒'],
      ]
        .filter(([n], i, all) => i === 2 || !!n || !!days || all.slice(0, i).some(([p]) => !!p))
        .map(([n, name]) => `${n}${name}`)
        .join('');
      const time = s.units === 'words' ? words : colon;
      const [px, small, gap] = full ? [190, 58, 150] : wide ? [60, 21, 45] : [66, 23, 52];
      write(s.label, tx, ty - gap, small, room * (round ? 0.76 : 0.96), look.ink);
      /* 還有好幾天時，天數自己一行；橫長的不夠高，寫在同一行 */
      const tall = days > 0 && !wide;
      if (tall) {
        write(`${days} 天`, tx, ty - px * 0.12, px * 0.86, room, look.accent, true);
        write(time, tx, ty + px * 0.72, px * 0.62, room * 0.9, look.ink, true);
      } else if (days) write(`${days} 天 ${time}`, tx, ty + px * 0.1, px, room, look.ink, true);
      else write(time, tx, ty + px * 0.1, px, room, look.ink, true);
      if (m.clock) {
        const y = tall ? ty + px * 1.28 : ty + px * 0.9;
        write(
          `現在 ${m.clock}`,
          tx,
          wide ? Math.min(y, R.y + R.h - 32) : y,
          small * (wide ? 0.72 : 0.8),
          room * 0.7,
          look.ink,
          true,
        );
      }
    }
  } else {
    /* 歸零：先閃一下白光，大字彈出來，再出現下面的一行 */
    const since = s.motion ? -left : 9;
    const q = k.clamp(since / 0.55);
    const pop = q < 1 ? 1 + 1.5 * (1 - q) ** 2 * Math.cos(q * 7) : 1;
    const px = full ? 330 : wide ? 84 : 112;
    const small = full ? 78 : wide ? 26 : 30;
    const lift = s.sub ? px * (wide ? 0.26 : 0.2) : 0;
    c.save();
    c.translate(tx, ty - lift);
    c.scale(pop, pop);
    c.globalAlpha = seen * k.clamp(since / 0.15);
    write(s.big, 0, 0, px, room, look.ink, true);
    c.restore();
    c.save();
    c.globalAlpha = seen * k.smooth(0.45, 1, since);
    write(s.sub, tx, ty - lift + px * 0.5 + small * 0.95, small, room * 0.92, look.ink);
    c.restore();
    const flash = 1 - k.smooth(0, 0.6, since);
    if (flash > 0) {
      c.save();
      c.globalAlpha = seen * flash * 0.9;
      c.fillStyle = '#ffffff';
      outline(4);
      c.fill();
      c.restore();
    }
  }

  if (m.test) {
    const px = full ? 40 : 20;
    set(px);
    const w = c.measureText('測試中').width + px;
    const y = full ? 40 : 6;
    k.box(c, size.w / 2 - w / 2, y, w, px * 1.6, px * 0.4);
    c.fillStyle = '#c62f2f';
    c.fill();
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.fillText('測試中', size.w / 2, y + px * 1.16);
  }
  c.restore();
}
