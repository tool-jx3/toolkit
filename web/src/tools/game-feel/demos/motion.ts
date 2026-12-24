/** 動作與動態 */
import type { Spark } from '../kit';
import { demo } from '../types';

export const easing = demo({
  id: 'easing',
  name: '緩動',
  tag: '同樣的距離和時間，快慢的分配不同',
  lanes: ['等速', '有快有慢'],
  look: '兩張卡同時出發、同時到。點和點之間的時間一樣長，離得越遠代表那時候越快。',
  text: [
    '等速移動看起來像機器，因為真的東西要時間起步、要時間停下。緩動曲線不改變總共花多久，只改變每一刻走到哪裡。',
    '玩家觸發的東西用「先快後慢」：一按就動，最後輕輕停好。要離開畫面的用「先慢後快」。',
  ],
  use: '選單、卡片、門、道具飛進背包、跑團的切入圖。目標會一直移動的（跟寵、鏡頭）改用彈簧或平滑跟隨。',
  trap: [
    '選單用「先慢後快」進場：玩家會覺得按鍵沒反應。',
    '常開的選單動畫超過 0.3 秒，每次都要等。',
    '血條、透明度用會衝過頭的曲線，數字會跑出範圍。',
  ],
  signs: ['選單動起來很呆板', '動畫突然開始、突然停下', '介面看起來很廉價'],
  params: {
    curve: {
      label: '曲線',
      v: 0,
      opts: ['先快後慢', '先慢後快', '兩頭慢', '衝過頭再回來', '彈跳'],
    },
    dur: { label: '花多久', min: 0.1, max: 1.5, step: 0.05, v: 0.6, unit: '秒' },
  },
  code: (P) => `k = 限制(經過時間 / ${P.dur}, 0, 1)
${
  [
    'e = 1 - (1 - k)³                    # 先快後慢',
    'e = k³                              # 先慢後快',
    'e = k² * (3 - 2k)                   # 兩頭慢',
    'e = 1 + 2.7 * (k-1)³ + 1.7 * (k-1)²  # 衝過頭再回來',
    'e = 彈跳(k)                         # 越彈越低',
  ][P.curve]
}
位置 = 起點 + (終點 - 起點) * e`,
  ask: (P) =>
    `介面與道具的移動改用緩動曲線：時間 ${P.dur} 秒、曲線「${['先快後慢（ease-out cubic）', '先慢後快（ease-in cubic）', '兩頭慢（smoothstep）', '衝過頭再回來（ease-out back）', '彈跳（ease-out bounce）'][P.curve]}」。玩家觸發的一律先快後慢；途中反向時從目前的位置重新開始，不要跳回起點。`,
  check: '動畫途中連按三次開關，畫面不能閃跳；常用選單從按下到看得清楚不超過 0.3 秒。',
  keys: [['a', '再滑一次']],
  loop: 3,
  still: 0.62,
  init: () => ({ t: -0.3, dir: 1 }),
  make: (U) => {
    const ease = (k: number, n: number) => {
      const q = k - 1;
      if (n === 0) return 1 + q * q * q;
      if (n === 1) return k * k * k;
      if (n === 2) return k * k * (3 - 2 * k);
      if (n === 3) return 1 + 2.70158 * q * q * q + 1.70158 * q * q;
      if (k < 1 / 2.75) return 7.5625 * k * k;
      if (k < 2 / 2.75) return 7.5625 * (k - 1.5 / 2.75) ** 2 + 0.75;
      if (k < 2.5 / 2.75) return 7.5625 * (k - 2.25 / 2.75) ** 2 + 0.9375;
      return 7.5625 * (k - 2.625 / 2.75) ** 2 + 0.984375;
    };
    return {
      step(s, dt, P, I) {
        s.t += dt;
        if (I.hit('a')) {
          s.t = 0;
          s.dir = -s.dir;
          I.snd('tick');
        }
        if (I.auto && s.t > Math.max(P.dur + 0.7, 1.45)) {
          s.t = 0;
          s.dir = -s.dir;
        }
      },
      draw(c, s, P, on, w, h) {
        U.stage(c, w, h, 'lab', h + 10);
        const at = (t: number) => {
          const k = U.clamp(t / P.dur);
          const e = on ? ease(k, P.curve) : k;
          return s.dir > 0 ? U.lerp(100, 400, e) : U.lerp(400, 100, e);
        };
        const col = on ? U.C.good : U.C.bad;
        U.line(
          c,
          [
            [100, 142],
            [400, 142],
          ],
          U.C.line,
          2,
        );
        for (let i = 0; i <= 14; i++)
          U.dot(c, at((i / 14) * P.dur), 142, 4, U.alpha(col, s.t >= (i / 14) * P.dur ? 1 : 0.25));
        const x = at(s.t);
        c.save();
        c.translate(x, 72);
        U.box(c, -36, -48, 72, 96, 9, '#f4ead2');
        U.box(c, -30, -42, 60, 84, 6, on ? '#2f8a70' : '#b34b58');
        U.poly(
          c,
          [
            [0, -24],
            [13, 0],
            [0, 24],
            [-13, 0],
          ],
          '#f4ead2',
        );
        c.restore();
        U.box(c, 484, 22, 130, 124, 8, U.alpha(U.C.bg, 0.8));
        U.line(
          c,
          Array.from(
            { length: 41 },
            (_, i) => [496 + i * 2.65, 132 - (on ? ease(i / 40, P.curve) : i / 40) * 88] as const,
          ),
          col,
          3,
        );
        const k = U.clamp(s.t / P.dur);
        U.dot(c, 496 + k * 106, 132 - (on ? ease(k, P.curve) : k) * 88, 6, U.C.ink);
      },
      say: (_, P, on) => [
        on
          ? ['先快後慢', '先慢後快', '兩頭慢', '衝過頭再回來', '彈跳'][P.curve]!
          : `也是 ${P.dur} 秒`,
        null,
      ],
    };
  },
});

export const squash = demo({
  id: 'squash',
  name: '壓扁與拉長',
  tag: '速度快就拉長，落地就壓扁',
  lanes: ['硬邦邦', '有彈性'],
  look: '兩隻跳得一樣高、一樣遠。下面那隻看起來軟軟的、有重量。',
  text: [
    '這是手繪動畫最老的一招：往上衝時身體拉長，落地時壓扁，很快彈回來。體積要維持一樣，變窄就要變高。',
    '只改畫出來的樣子，不要改碰撞的大小，不然會卡在牆裡。',
  ],
  use: '史萊姆、球、可愛的角色、按鈕、道具落地。盔甲騎士、石像給一點點就好，或只給衣服。',
  trap: [
    '連碰撞框一起縮放。',
    '縮放的中心在身體中央，落地時腳會浮起來。中心要放在腳底。',
    '慢慢彈回來，看起來像融化。',
  ],
  signs: ['角色動起來很僵硬', '落地沒有感覺', '像一張紙片在移動'],
  params: {
    air: { label: '最多拉長', min: 0, max: 0.6, step: 0.02, v: 0.28 },
    land: { label: '落地壓扁', min: 0, max: 0.7, step: 0.02, v: 0.42 },
    back: { label: '幾秒彈回來', min: 0.05, max: 0.6, step: 0.01, v: 0.18, unit: '秒' },
  },
  code: (P) => `空中: 高 = 1 + ${P.air} * 限制(|垂直速度| / 最大速度, 0, 1)
落地那一格: 高 = 1 - ${P.land}，在 ${P.back} 秒內彈回 1
寬 = 1 / 高              # 體積不變
圖.縮放 = (寬, 高)        # 中心在腳底，碰撞框不動`,
  ask: (P) =>
    `替角色的圖加上壓扁拉長：空中依垂直速度最多拉高 ${Math.round(P.air * 100)}%，落地瞬間壓扁 ${Math.round(P.land * 100)}%，${P.back} 秒內回到原狀並略微彈過頭；寬＝1／高。只縮放圖片、軸心在腳底，碰撞框不變。`,
  check: '落地時腳底貼著地面不飄；打開碰撞框顯示，框的大小全程不變。',
  keys: [['a', '跳']],
  loop: 2.4,
  still: 0.96,
  init: () => ({
    x: 120,
    y: 0,
    v: 0,
    air: false,
    land: 9,
    wait: 0.15,
    dir: 1,
    dust: [] as Spark[],
  }),
  make: (U) => ({
    step(s, dt, _, I, on) {
      U.fly(s.dust, dt);
      s.land += dt;
      if (I.hit('a') && !s.air) {
        s.air = true;
        s.v = 460;
        I.snd('jump');
      }
      if (s.air) {
        s.v -= 1250 * dt;
        s.y += s.v * dt;
        s.x += s.dir * 190 * dt;
        if (s.x > 540) s.dir = -1;
        if (s.x < 100) s.dir = 1;
        if (s.y <= 0) {
          s.y = 0;
          s.air = false;
          s.land = 0;
          I.snd('land');
          if (on)
            U.burst(s.dust, s.x, 146, 7, {
              v: 90,
              color: '#bcd8a4',
              wide: 2.8,
              g: 200,
              life: 0.35,
            });
        }
      }
    },
    draw(c, s, P, on, w, h) {
      const G = 148;
      U.stage(c, w, h, 'forest', G);
      let k = 1;
      if (on) {
        if (s.air) k = 1 + P.air * U.clamp(Math.abs(s.v) / 460);
        else if (s.land < P.back * 3)
          k = 1 - P.land * Math.exp((-s.land * 3) / P.back) * Math.cos((s.land * 5) / P.back);
      }
      U.shadow(c, s.x, G, s.y, 50);
      U.slime(c, s.x, G - s.y, { s: 54, sx: 1 / k, sy: k, face: s.dir });
      U.sparks(c, s.dust);
    },
    say: (_, __, on) => [on ? '寬＝1 ÷ 高' : '形狀不變', on || null],
    bot: (_, __, t) => (t % 0.95 > 0.2 && t % 0.95 < 0.3 ? 'a' : ''),
  }),
});

export const anticipation = demo({
  id: 'anticipation',
  name: '預備動作與餘勢',
  tag: '先往反方向一點點，做完再慢慢收',
  lanes: ['直接做', '先蹲、再跳、再收'],
  look: '看同一個巨人跳起來砸地。上面突然就在空中，下面看得懂牠要做什麼。',
  text: [
    '丟球前手會先往後，起跳前會先蹲。這個小小的反方向動作告訴眼睛「接下來有事」，出力才有力道；做完之後身體再晃一下，才不會像被按了停止。',
    '敵人的動作適合加長，順便當成預告。玩家自己的動作要很短，或先做事再補姿勢，不然會變成延遲。',
  ],
  use: '敵人、頭目、過場、表情差分的動圖。玩家的跳躍和攻擊控制在 0.05 秒左右。',
  trap: ['玩家按跳後真的等蹲完才離地：手感會變鈍。', '每個動作都做滿，畫面拖拖拉拉。'],
  signs: ['動作沒有力氣', '敵人突然就出現在別的地方', '動作做完突然定住'],
  params: {
    pre: { label: '蹲多久', min: 0, max: 0.9, step: 0.05, v: 0.4, unit: '秒' },
    deep: { label: '蹲多深', min: 0, max: 0.5, step: 0.02, v: 0.28 },
    after: { label: '落地後收多久', min: 0, max: 1, step: 0.05, v: 0.5, unit: '秒' },
  },
  code: (P) => `蹲下 ${P.pre} 秒（壓低 ${Math.round(P.deep * 100)}%，先快後慢）
起跳（身體拉長）
落地，壓低後在 ${P.after} 秒內晃回站姿`,
  ask: (P) =>
    `替這個敵人的跳躍攻擊加上預備與餘勢：起跳前蹲 ${P.pre} 秒（高度壓低 ${Math.round(P.deep * 100)}%）、空中伸展、落地後 ${P.after} 秒內以遞減的晃動回到站姿。蹲下的第一格就播提示聲。玩家角色的版本把預備縮到 0.05 秒以內，或改成同時起跳。`,
  check: '關掉音效給沒看過的人看，蹲下時就說得出「牠要跳了」。',
  keys: [['a', '叫牠跳']],
  loop: 3,
  still: 0.72,
  init: () => ({ st: 0, t: 0, y: 0, v: 0, x: 220, dust: [] as Spark[], quake: 0, dir: 1 }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.quake = Math.max(0, s.quake - 3 * dt);
      U.fly(s.dust, dt);
      if (s.st === 0 && I.hit('a')) {
        s.st = 1;
        s.t = 0;
      }
      if (s.st === 1 && s.t >= (on ? P.pre : 0)) {
        s.st = 2;
        s.v = 350;
        s.t = 0;
        I.snd('jump');
      }
      if (s.st === 2) {
        s.v -= 1000 * dt;
        s.y += s.v * dt;
        s.x += s.dir * 270 * dt;
        if (s.y <= 0) {
          s.y = 0;
          s.st = 3;
          s.t = 0;
          s.dir = -s.dir;
          s.quake = 1;
          U.burst(s.dust, s.x, 146, 20, { v: 210, color: '#cbb9a0', wide: 2.9 });
          I.snd('heavy');
        }
      }
      if (s.st === 3 && s.t > (on ? Math.max(0.1, P.after) : 0.1)) {
        s.st = 0;
        s.t = 0;
      }
    },
    draw(c, s, P, on, w, h) {
      const G = 148;
      c.save();
      c.translate(0, U.noise(s.t * 30) * s.quake * s.quake * 5);
      U.stage(c, w, h + 10, 'dusk', G);
      let k = 1;
      let arm = 0.9;
      let lean = 0;
      if (on) {
        if (s.st === 1) {
          const e = 1 - (1 - U.clamp(s.t / Math.max(0.01, P.pre * 0.6))) ** 2;
          k = 1 - P.deep * e;
          arm = U.lerp(0.9, 2.3, e);
          lean = 0.12 * e;
        } else if (s.st === 2) {
          k = 1.1;
          arm = s.v > 0 ? -1.4 : -0.6;
          lean = 0.1;
        } else if (s.st === 3) {
          const q = Math.exp((-s.t * 5) / Math.max(0.1, P.after));
          k = 1 - 0.3 * q * Math.cos((s.t * 13) / Math.max(0.1, P.after));
          arm = U.lerp(0.9, 1.6, q);
        }
      }
      U.shadow(c, s.x, G, s.y, 70);
      U.golem(c, s.x, G - s.y, {
        h: 82,
        face: s.st === 3 ? -s.dir : s.dir,
        sx: 1 / Math.sqrt(k),
        sy: k,
        arm,
        lean,
      });
      U.sparks(c, s.dust);
      c.restore();
      if (on) U.tag(c, ['站著', '蹲', '跳', '收'][s.st]!, s.x, 24, U.C.hot);
    },
    bot: (_, __, t) => (t > 0.35 && t < 0.45 ? 'a' : ''),
  }),
});

export const cape = demo({
  id: 'cape',
  name: '跟著晃的披風',
  tag: '頭髮、披風、尾巴慢半拍才跟上',
  lanes: ['黏死在身上', '一節一節跟著晃'],
  look: '跑、停、轉身。下面的披風會飄起來，停下後再甩一下。',
  text: [
    '身體是主角，披風、頭髮、耳環是配角：它們不自己動，而是慢一拍跟著身體。把披風切成幾節，每節記得自己剛才的速度，再被上一節拉回固定的距離。',
    '每一種材質只差幾個數字：越硬越像皮帶，阻力越大越像在水裡。',
  ],
  use: '披風、馬尾、圍巾、吊飾、鎖鏈、耳朵。立繪動圖也很適合。',
  trap: [
    '跟著畫面幀率算：低幀率很硬、高幀率很軟。用固定的步驟算。',
    '角色瞬間移動時沒有重設，披風從舊位置甩過來。',
    '沒有身體的碰撞，披風穿過腿。',
  ],
  signs: ['頭髮和衣服像石膏', '角色看起來像紙娃娃'],
  params: {
    drag: { label: '阻力', min: 0, max: 0.3, step: 0.01, v: 0.06 },
    fall: { label: '重量', min: 0, max: 2, step: 0.1, v: 0.9 },
    stiff: { label: '硬度', min: 0, max: 1, step: 0.05, v: 0.15 },
  },
  code: (P) => `固定每 1/60 秒:
    對披風的每一節（由上到下）:
        速度 = (現在 - 剛才) * (1 - ${P.drag})
        現在 += 速度 + 重力 * ${P.fall} + 往原本形狀 * ${P.stiff}
        拉回和上一節的固定距離`,
  ask: (P) =>
    `替披風（或馬尾）做簡單的彈簧鏈：分成 6 節，用 Verlet 積分，阻力 ${P.drag}、重力倍率 ${P.fall}、往原始形狀的硬度 ${P.stiff}，每步修正節與節的距離兩次；用固定 60 Hz 更新，和身體做圓形碰撞，角色瞬移時整條重設。`,
  check: '30 與 144 FPS 下停止後都在約半秒內靜止；快速轉身時不會穿過身體。',
  keys: [
    ['l', '←'],
    ['r', '→'],
    ['a', '跳'],
  ],
  loop: 4.4,
  still: 1.32,
  init: () => ({
    x: 120,
    y: 0,
    v: 0,
    vy: 0,
    run: 0,
    face: 1,
    n: 0,
    pts: Array.from(
      { length: 7 },
      (_, i) =>
        [106 - i * 2, 74 + i * 9, 106 - i * 2, 74 + i * 9] as [number, number, number, number],
    ),
  }),
  make: (U) => {
    const G = 150;
    return {
      step(s, dt, P, I) {
        const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        s.v = U.near(s.v, d * 270, 1900 * dt);
        s.x = U.clamp(s.x + s.v * dt, 50, 590);
        if (d) s.face = d;
        s.run += Math.abs(s.v) * dt * 0.052;
        if (I.hit('a') && s.y === 0) {
          s.vy = 420;
          I.snd('jump');
        }
        s.vy -= 1300 * dt;
        s.y = Math.max(0, s.y + s.vy * dt);
        if (s.y === 0) s.vy = Math.max(0, s.vy);
        if (s.n++ % 2) return;
        const ax = s.x - s.face * 6;
        const ay = G - s.y - 51;
        s.pts.forEach((p, i) => {
          if (!i) {
            p[0] = p[2] = ax;
            p[1] = p[3] = ay;
            return;
          }
          const vx = (p[0] - p[2]) * (1 - P.drag);
          const vy = (p[1] - p[3]) * (1 - P.drag);
          p[2] = p[0];
          p[3] = p[1];
          p[0] += vx + (ax - s.face * i * 2 - p[0]) * P.stiff * 0.12;
          p[1] += vy + P.fall * 0.42 + (ay + i * 8 - p[1]) * P.stiff * 0.12;
        });
        for (let k = 0; k < 4; k++)
          for (let i = 1; i < s.pts.length; i++) {
            const a = s.pts[i - 1]!;
            const b = s.pts[i]!;
            const dx = b[0] - a[0];
            const dy = b[1] - a[1];
            const len = Math.hypot(dx, dy) || 1;
            b[0] = a[0] + (dx / len) * 8.6;
            b[1] = Math.min(G - 3, a[1] + (dy / len) * 8.6);
          }
      },
      draw(c, s, _, on, w, h) {
        U.stage(c, w, h, 'snow', G);
        U.shadow(c, s.x, G, s.y, 40);
        const top: [number, number] = [s.x + s.face * 5, G - s.y - 52];
        if (on) {
          const L: [number, number][] = [];
          const R: [number, number][] = [];
          s.pts.forEach((p, i) => {
            const q = s.pts[Math.min(s.pts.length - 1, i + 1)]!;
            const o = s.pts[Math.max(0, i - 1)]!;
            const a = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2;
            const W = 4 + i * 1.9;
            L.push([p[0] + Math.cos(a) * W, p[1] + Math.sin(a) * W]);
            R.unshift([p[0] - Math.cos(a) * W, p[1] - Math.sin(a) * W]);
          });
          U.poly(c, [top, ...L, ...R], '#b2354a');
          U.line(
            c,
            s.pts.map((p) => [p[0], p[1]] as const),
            '#d9566a',
            3,
          );
        } else {
          const x = s.x - s.face * 6;
          const y = G - s.y;
          U.poly(
            c,
            [top, [x - 6, y - 52], [x - s.face * 13 - 9, y - 4], [x - s.face * 13 + 11, y - 2]],
            '#b2354a',
          );
        }
        U.man(c, s.x, G - s.y, {
          h: 72,
          face: s.face,
          air: s.y > 1,
          run: Math.abs(s.v) > 8 && s.y < 1 ? s.run : null,
          cape: [0, 4],
          color: '#3f6fb5',
        });
      },
      bot: (_, __, t) =>
        t < 1.35 ? 'r' : t > 2 && t < 3.2 ? `l${t > 2.5 && t < 2.6 ? 'a' : ''}` : '',
    };
  },
});

export const feet = demo({
  id: 'feet',
  name: '腳踩在地上',
  tag: '地面高低不平，兩隻腳各踩各的',
  lanes: ['照平地的動作走', '每隻腳找地面'],
  look: '走過石階。上面的腳一隻懸空、一隻插進石頭，下面的腳踩得好好的。',
  text: [
    '走路動畫是照平地畫的，到了石階上腳就會懸空或陷進去。從每隻腳往下找地面，把腳移到那個高度，再用「兩段骨頭」的算法讓膝蓋彎到剛好。',
    '身體要跟著比較低的那隻腳往下沉，不然另一條腿會被拉直。',
  ],
  use: '樓梯、斜坡、亂石堆。小小的像素人物看不出來，不用做。',
  trap: [
    '只移動腳、不降低身體，腿會拉得筆直。',
    '腳抬起來的時候也黏在地上。抬腳時效果要淡掉。',
    '高度直接跳過去，走路一抖一抖的。',
  ],
  signs: ['腳浮在空中', '腳插進地板裡', '在樓梯上走很假'],
  params: {
    rough: { label: '地面多不平', min: 0, max: 30, step: 1, v: 20, unit: 'px' },
    soft: { label: '身體跟上的時間', min: 0.02, max: 0.5, step: 0.02, v: 0.1, unit: '秒' },
  },
  code: (P) => `對每隻腳:
    地面 = 從腳上方往下找()
    腳.y = 動畫的腳.y + (地面 - 平地)
骨盆.y 慢慢靠近 比較低的那隻腳（${P.soft} 秒）
膝蓋 = 兩段骨頭(骨盆, 腳, 大腿長, 小腿長)`,
  ask: (P) =>
    `加上腳步 IK：每隻腳從上方 0.5 m 往下打一條射線找地面，把腳的目標移到那個高度並對齊坡度；骨盆往下移到比較低的那隻腳夠得到的高度，用 ${P.soft} 秒平滑；膝蓋用兩段骨頭 IK。腳離地的階段把效果淡掉。`,
  check: '在樓梯上停下來，兩隻腳底都貼地、膝蓋沒有打直；慢速播放時腳不會抖。',
  loop: 6,
  still: 1.1,
  init: () => ({ x: 0, drop: 0, t: 0 }),
  make: (U) => {
    const top = (x: number, r: number) => {
      const i = Math.floor(x / 62);
      return U.hash(i, 12) * r;
    };
    const FOOT = 26;
    return {
      step(s, dt, P) {
        s.t += dt;
        s.x += 74 * dt;
        const q = s.x * 0.055;
        const lows = [0, 1].map((k) => top(s.x + 300 + Math.sin(q + k * Math.PI) * FOOT, P.rough));
        s.drop += (Math.min(...lows) - s.drop) * (1 - Math.exp(-dt / P.soft));
      },
      draw(c, s, P, on, w, h) {
        const G = 154;
        U.scene(c, w, h, 'cave', G, s.x);
        const i0 = Math.floor(s.x / 62) - 1;
        for (let i = i0; i * 62 - s.x < w; i++) {
          const y = G - U.hash(i, 12) * P.rough;
          U.land(c, i * 62 - s.x, y, 61, h - y, 'cave', i);
        }
        const q = s.x * 0.055;
        /* 沒調的時候身體停在兩腳地面的中間：一隻懸空、一隻陷進去 */
        const mid = (q0: number) =>
          (top(s.x + 300 + Math.sin(q0) * FOOT, P.rough) +
            top(s.x + 300 - Math.sin(q0) * FOOT, P.rough)) /
          2;
        const base = on ? s.drop : mid(q);
        const hip: [number, number] = [300, G - base - 54 - Math.abs(Math.cos(q)) * 3];
        const leg = (k: number, shade: string) => {
          const a = q + k * Math.PI;
          const fx = 300 + Math.sin(a) * FOOT;
          const lift = Math.max(0, Math.cos(a)) * 17;
          const fy = G - (on ? top(s.x + fx, P.rough) : base) - lift - 4;
          const dx = fx - hip[0];
          const dy = fy - hip[1];
          const d = Math.min(61, Math.hypot(dx, dy));
          const bend = Math.acos(U.clamp((d * d) / (2 * d * 31), -1, 1));
          const u = Math.atan2(dy, dx) - bend;
          const knee: [number, number] = [hip[0] + Math.cos(u) * 31, hip[1] + Math.sin(u) * 31];
          U.line(c, [hip, knee, [fx, fy]], shade, 9);
          U.box(c, fx - 6, fy - 4, 20, 8, 3, '#20253a');
        };
        leg(1, '#333b57');
        const [x, y] = hip;
        U.poly(
          c,
          [
            [x + 6, y - 44],
            [x - 26, y + 14 + Math.sin(s.t * 4) * 3],
            [x - 4, y + 8],
          ],
          '#7a2f45',
        );
        U.box(c, x - 13, y - 48, 26, 54, 10, on ? '#3aa88a' : '#d0606c');
        U.dot(c, x + 3, y - 62, 17, on ? '#2f8a71' : '#b24e5b');
        U.dot(c, x + 9, y - 61, 11, '#ffdcb8');
        U.box(c, x + 12, y - 65, 4, 8, 2, '#23273a');
        leg(0, '#465076');
        const sw = Math.sin(q) * 16;
        U.line(
          c,
          [
            [x, y - 36],
            [x + 2 - sw * 0.6, y - 18],
            [x + 9 - sw, y - 4],
          ],
          on ? '#5fc7aa' : '#e58590',
          8,
        );
      },
      say: (_, __, on) => [on ? '腳底貼著石頭' : '一隻懸空、一隻陷進去', on],
    };
  },
});

export const trail = demo({
  id: 'trail',
  name: '殘影與拖尾',
  tag: '太快看不清楚時，把路徑畫出來',
  lanes: ['一下就不見', '留下殘影'],
  look: '兩個人都用 0.1 秒衝過去。上面像瞬間移動，下面看得懂往哪裡衝。',
  text: [
    '衝刺只有幾格的時間，眼睛只看到「在這裡」和「在那裡」。沿路留下幾個漸漸變淡的影子，大腦就會把它們接成一條線。',
    '影子用同一個顏色、比本人淡，才不會搞錯哪一個是真的。',
  ],
  use: '衝刺、瞬移、揮劍的刀光、丟出去的東西。走路跑步不要用。',
  trap: [
    '每一格都留一個：高更新率螢幕上會擠成一團。照距離或時間留。',
    '影子留太久，看起來像有好幾個敵人。',
  ],
  signs: ['衝刺看起來像瞬間移動', '看不出來從哪裡攻擊過來'],
  params: {
    n: { label: '幾個影子', min: 0, max: 12, step: 1, v: 6, unit: '個' },
    life: { label: '影子多久消失', min: 0.05, max: 1, step: 0.05, v: 0.35, unit: '秒' },
    dash: { label: '衝刺多久', min: 0.05, max: 0.4, step: 0.01, v: 0.11, unit: '秒' },
  },
  code: (P) => `衝刺中，每走 ${P.n ? `1/${P.n}` : '（不留）'} 的距離:
    留下一個影子(現在的姿勢, 單一顏色)
影子的透明度 = 1 - 年齡 / ${P.life}`,
  ask: (P) =>
    `衝刺時沿路留下 ${P.n} 個殘影：照移動距離平均分布（不要照格數），複製當下的姿勢、塗成單一顏色、排在本人後面，${P.life} 秒內淡出。用物件池重複使用。`,
  check: '30 與 144 FPS 衝刺一次，留下的殘影數量相同。',
  keys: [['b', '衝刺']],
  loop: 2.8,
  still: 0.62,
  init: () => ({
    x: 110,
    dir: 1,
    t: 9,
    ghosts: [] as { x: number; age: number; dir: number }[],
    next: 0,
    idle: 0,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.idle += dt;
      for (const g of s.ghosts) g.age += dt;
      s.ghosts = s.ghosts.filter((g) => g.age < P.life);
      if (I.hit('b') && s.t > P.dash + 0.15) {
        if (s.t < 9) s.dir = -s.dir;
        s.t = 0;
        s.next = 0;
        I.snd('swing');
      }
      if (s.t < P.dash + dt) {
        const k = U.clamp(s.t / P.dash);
        const a = s.dir > 0 ? 110 : 530;
        if (on && P.n && k * P.n >= s.next && s.next < P.n) {
          s.ghosts.push({ x: a + (s.dir * 420 * s.next) / P.n, age: 0, dir: s.dir });
          s.next++;
        }
        s.x = a + s.dir * 420 * k;
      }
    },
    draw(c, s, P, on, w, h) {
      const G = 146;
      U.stage(c, w, h, 'night', G);
      for (const g of s.ghosts) {
        const a = 1 - g.age / P.life;
        U.man(c, g.x, G, {
          h: 60,
          face: g.dir,
          run: 1.2,
          lean: 0.35,
          flat: '#58e0ff',
          alpha: a * 0.65,
          cape: [-20, 8],
        });
      }
      const go = s.t < P.dash;
      U.shadow(c, s.x, G, 0, 34);
      U.man(c, s.x, G, {
        h: 60,
        face: s.dir,
        run: go ? 1.2 : null,
        lean: go ? 0.35 : 0,
        cape: go ? [-20, 8] : s.t < 0.4 ? [-13, 14] : [-7, 20],
        color: on ? '#3aa88a' : '#d0606c',
      });
    },
    say: (_, P) => [`衝刺 ${P.dash} 秒`, null],
    bot: (_, __, t) => (t % 1.4 > 0.5 && t % 1.4 < 0.6 ? 'b' : ''),
  }),
});

export const idle = demo({
  id: 'idle',
  name: '站著也有呼吸',
  tag: '什麼都不做的時候，也不能像當機',
  lanes: ['完全不動', '呼吸、眨眼、看旁邊'],
  look: '兩個人都沒有在做事。下面那個活著。',
  text: [
    '遊戲裡角色大部分時間都在站著。胸口慢慢起伏、偶爾眨眼、每隔一陣子看看旁邊，就足夠讓人覺得有人在裡面。',
    '每個角色的節奏要錯開。一排人同時吸氣、同時眨眼，比不動還可怕。',
  ],
  use: '主角、店員、對話立繪、OBS 上的待機畫面。',
  trap: [
    '呼吸太快太大，像剛跑完步。',
    '大家用同一個時間起點，動作整齊劃一。',
    '眨眼間隔固定。用 2～6 秒的隨機。',
  ],
  signs: ['角色站著像雕像', '對話時立繪很死'],
  params: {
    size: { label: '呼吸幅度', min: 0, max: 0.12, step: 0.005, v: 0.035 },
    rate: { label: '幾秒一次', min: 1, max: 6, step: 0.1, v: 3.2, unit: '秒' },
    look: { label: '偶爾看旁邊', v: 1 },
  },
  code: (P) => `高 = 1 + ${P.size} * sin(2π * (時間 + 個人的時差) / ${P.rate})
眨眼: 每隔 隨機(2, 6) 秒，閉眼 0.12 秒${P.look ? '\n看旁邊: 每隔 隨機(5, 12) 秒轉頭 1 秒' : ''}`,
  ask: (P) =>
    `替待機的角色加上呼吸（高度變化 ${Math.round(P.size * 1000) / 10}%、${P.rate} 秒一次、軸心在腳底）、隨機間隔 2～6 秒的眨眼${P.look ? '、偶爾看旁邊' : ''}。每個角色的起始時間錯開；開始移動或攻擊時在 0.1 秒內淡出。`,
  check: '放五個一樣的角色站一排，看十秒，不能出現同時吸氣或同時眨眼。',
  loop: 8,
  still: 3.05,
  init: () => ({ t: 0 }),
  make: (U) => ({
    step(s, dt) {
      s.t += dt;
    },
    draw(c, s, P, on, w, h) {
      const G = 160;
      U.stage(c, w, h, 'castle', G);
      U.torch(c, 40, 80, s.t);
      const cols = ['#4f8fe0', '#d98a3d', '#3aa88a', '#a46fd0'];
      cols.forEach((color, i) => {
        const x = 140 + i * 118;
        const T = s.t + i * 1.37;
        const b = on ? Math.sin((T / P.rate) * U.TAU) : 0;
        const gap = 3 + i * 0.7;
        const shut = on && (T + i) % gap < 0.13;
        const turn = on && P.look && (T * 0.9 + i * 3) % 7.5 < 1.3;
        U.shadow(c, x, G, 0, 60);
        U.man(c, x, G, {
          h: 116,
          face: turn ? -1 : 1,
          sy: 1 + b * P.size,
          sx: 1 - b * P.size * 0.5,
          cape: [-8 - b * 1.5, 20],
          color,
        });
        if (shut) {
          const f = turn ? -1 : 1;
          const k = 116 / 44;
          U.box(
            c,
            x + f * 5 * k - (f < 0 ? 3.5 * k : 0),
            G - 37.4 * k * (1 + b * P.size),
            3.5 * k,
            4.8 * k,
            0,
            '#ffdcb8',
          );
          U.box(c, x + f * 5 * k - (f < 0 ? 3.5 * k : 0), G - 34.6 * k, 3.5 * k, 3, 1, '#23273a');
        }
      });
    },
  }),
});
