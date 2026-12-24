/** 鏡頭 */
import type { Spark } from '../kit';
import { demo } from '../types';

export const shake = demo({
  id: 'shake',
  name: '畫面震動',
  tag: '震動有大小、會消退，才不像畫面壞掉',
  lanes: ['每一格亂跳', '平滑晃動再消退'],
  look: '兩下輕的、一下重的。右邊是鏡頭左右晃了多少：上面輕重差不多，下面輕的幾乎看不出來。',
  text: [
    '替鏡頭準備一個 0 到 1 的「震度」。被打中就加一點，每秒自己掉下來；真正晃的距離用震度的平方去算，小碰撞就只有一點點，連續重擊才會猛烈。',
    '方向用平滑的雜訊，不要每格抽新的亂數。平滑的晃像真的有重量，亂數只會像訊號不良。',
  ],
  use: '爆炸、重擊、巨大敵人的腳步。一般射擊、走路、需要瞄準的時候不要用；一定要給玩家關掉的選項。',
  trap: [
    '直接改鏡頭的位置，震完回不到原點。要疊在最後面。',
    '用晃動後的鏡頭去瞄準，子彈會打歪。',
    '亂數每格換：60 和 144 FPS 看起來是兩種效果。',
  ],
  signs: ['震動看起來很廉價、很抖', '小事也震得天搖地動', '玩久了頭暈'],
  params: {
    add: { label: '輕擊加多少震度', min: 0.05, max: 0.8, step: 0.05, v: 0.3 },
    fade: { label: '每秒消退', min: 0.3, max: 3, step: 0.1, v: 1.1 },
    max: { label: '最多晃多遠', min: 0, max: 40, step: 1, v: 20, unit: 'px' },
    hz: { label: '晃得多快', min: 2, max: 30, step: 1, v: 11, unit: '次/秒' },
  },
  code: (P) => `被打中(重量): 震度 = 最小(1, 震度 + 重量)     # 輕 ${P.add}、重 0.7

每一格，鏡頭跟完角色之後:
    力道 = 震度² * 玩家設定
    鏡頭.偏移.x = ${P.max} * 力道 * 雜訊(1, 時間 * ${P.hz})
    鏡頭.偏移.y = ${P.max} * 力道 * 雜訊(2, 時間 * ${P.hz})
    震度 = 最大(0, 震度 - ${P.fade} * dt)`,
  ask: (P) =>
    `做一個鏡頭震動：存一個 0～1 的震度，輕擊加 ${P.add}、重擊加 0.7，每秒減少 ${P.fade}；偏移＝震度平方 × ${P.max} px × 平滑雜訊（約每秒 ${P.hz} 次，x、y、旋轉各用一條）。在鏡頭決定好位置之後才疊上去，不改變瞄準；設定裡加一個可以調到 0 的震動強度。`,
  check: '震完之後鏡頭回到原位（誤差 0）；30 與 144 FPS 錄起來晃動的節奏一樣。',
  keys: [
    ['a', '輕擊'],
    ['b', '重擊'],
  ],
  loop: 3.6,
  still: 1.96,
  init: () => ({
    k: 0,
    t: 0,
    n: 0,
    x: 0,
    y: 0,
    log: [] as number[],
    hits: [] as [number, boolean][],
    act: 9,
    big: false,
    sparks: [] as Spark[],
    seed: 1,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.act += dt;
      s.n++;
      U.fly(s.sparks, dt);
      for (const big of [false, true])
        if (I.hit(big ? 'b' : 'a')) {
          s.k = Math.min(1, s.k + (big ? 0.7 : P.add));
          s.act = 0;
          s.big = big;
          s.hits.push([s.n, big]);
          U.burst(s.sparks, 262, 92, big ? 24 : 8, { v: big ? 280 : 160, dir: -0.5, wide: 2 });
          I.snd(big ? 'heavy' : 'hit');
        }
      s.k = Math.max(0, s.k - P.fade * dt);
      if (on) {
        s.x = P.max * s.k * s.k * U.noise(s.t * P.hz, 1);
        s.y = P.max * s.k * s.k * U.noise(s.t * P.hz, 2);
      } else if (s.n % 2 === 0) {
        s.x = P.max * s.k * (U.hash(s.n, 5) * 2 - 1);
        s.y = P.max * s.k * (U.hash(s.n, 6) * 2 - 1);
      }
      if (s.n % 2 === 0) U.push(s.log, s.x, 180);
      s.hits = s.hits.filter(([n]) => s.n - n < 360);
    },
    draw(c, s, P, on, w, h) {
      const V = 416;
      const G = 140;
      c.save();
      c.beginPath();
      c.rect(0, 0, V, h);
      c.clip();
      c.translate(s.x, s.y);
      if (on) c.rotate(s.k * s.k * 0.03 * U.noise(s.t * P.hz, 3));
      c.save();
      c.translate(-50, -40);
      U.stage(c, w, h + 90, 'castle', G + 40);
      c.restore();
      U.torch(c, 60, 74, s.t);
      U.torch(c, 370, 74, s.t + 3);
      U.shadow(c, 196, G, 0, 28);
      const a = s.act < 0.3 ? 0.4 : -1.2;
      U.man(c, 196, G, { h: 50, arm: a, lean: s.act < 0.2 ? 0.2 : 0 });
      const [hx, hy] = U.hand(196, G, a, 1, 50);
      if (s.act < 0.12) U.slash(c, hx, hy, 60, -2.3, 0.4, U.C.ink, 0.6);
      U.sword(c, hx, hy, a, 54);
      const p = s.act < 0.5 ? (s.big ? 16 : 5) * Math.exp(-s.act * 6) : 0;
      U.golem(c, 292 + p, G, {
        h: 72,
        face: -1,
        lean: p * 0.012,
        flat: s.act < 0.05 ? '#fff3dc' : undefined,
      });
      U.sparks(c, s.sparks);
      c.restore();
      U.box(c, V, 0, w - V, h, 0, U.C.bg);
      U.graph(c, V + 14, 34, 196, 92, s.log, {
        lo: -22,
        hi: 22,
        n: 180,
        zero: true,
        color: on ? U.C.good : U.C.bad,
        back: false,
      });
      for (const [n, big] of s.hits) {
        const x = V + 14 + ((s.log.length - (s.n - n) / 2) / 180) * 196;
        if (x > V + 12)
          U.box(c, x, big ? 30 : 56, 2.5, big ? 100 : 48, 1, big ? U.C.hot : U.C.mute);
      }
      U.text(c, '鏡頭左右晃', V + 14, 154, U.C.mute, 13);
    },
    say: (s, _, on) => (s.act < 1 ? [s.big ? '重擊' : '輕擊', on || null] : ['']),
    bot: (_, __, t) =>
      (t > 0.4 && t < 0.5) || (t > 1 && t < 1.1) ? 'a' : t > 1.8 && t < 1.9 ? 'b' : '',
  }),
});

export const deadzone = demo({
  id: 'deadzone',
  name: '鏡頭的死區',
  tag: '小動作不要帶著整個畫面動',
  lanes: ['鎖住角色', '有死區'],
  look: '角色在原地左右挪。上面整個世界跟著抖，下面的角色在框裡動，畫面不動。',
  text: [
    '鏡頭黏死在角色身上，玩家每調整一步，整個世界就晃一次。在畫面中間放一個看不見的框：在框裡走動鏡頭不動，推到框邊才帶著走。',
    '代價是跑起來時，角色會靠在前進那一側，看到的前方變少。常和「看向前方」一起用。',
  ],
  use: '會做很多小移動的橫向或俯視遊戲。跑很快、需要看很遠的，框要小。',
  trap: [
    '框太大，角色貼著畫面邊緣跑。',
    '鏡頭比角色先更新，慢一格就會抖。',
    '只限制目標、沒限制鏡頭本身，關卡外的空白露出來。',
  ],
  signs: ['左右微調時背景一直抖', '玩起來有點暈', '鏡頭黏太緊'],
  params: {
    zone: { label: '死區多寬', min: 0, max: 400, step: 10, v: 170, unit: 'px' },
    show: { label: '畫出死區', v: 1 },
  },
  code: (P) => `差 = 角色.x - 鏡頭.x
鏡頭.x += 差 - 限制(差, -${P.zone / 2}, ${P.zone / 2})
鏡頭.x = 限制(鏡頭.x, 關卡左 + 半個畫面, 關卡右 - 半個畫面)`,
  ask: (P) =>
    `替跟隨鏡頭加上死區：寬約畫面的 ${Math.round((P.zone / 640) * 100)}%，角色在框裡時鏡頭不動，超出多少鏡頭就移動多少；角色先更新、鏡頭後更新，最後再限制在關卡範圍內。做一個可以畫出框的除錯開關。`,
  check: '左右輕點，背景完全不動；一路往右跑，角色停在框的右邊、不會超出畫面。',
  keys: [
    ['l', '←'],
    ['r', '→'],
  ],
  loop: 5.2,
  still: 1.5,
  init: () => ({ x: 320, v: 0, cam: 320, run: 0, face: 1, sum: 0, dir: 0, turns: 0 }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
      s.v = U.near(s.v, d * 210, 1600 * dt);
      s.x = U.clamp(s.x + s.v * dt, 20, 1900);
      if (d) s.face = d;
      s.run += Math.abs(s.v) * dt * 0.075;
      const z = on ? P.zone / 2 : 0;
      const gap = s.x - s.cam;
      const move = gap - U.clamp(gap, -z, z);
      if (Math.abs(move) > 0.01) {
        const q = Math.sign(move);
        if (s.dir && q !== s.dir) s.turns++;
        s.dir = q;
      }
      s.cam += move;
      s.sum += Math.abs(move);
    },
    draw(c, s, P, on, w, h) {
      const G = 140;
      const off = s.cam - 320;
      U.stage(c, w, h, 'forest', G, off);
      for (let i = -1; i < 14; i++) {
        const x = 60 + i * 190 - off;
        if (x < -40 || x > 680) continue;
        if (i % 3 === 0) U.crate(c, x, G, 30);
        else if (i % 3 === 1) U.torch(c, x, G - 34, i);
        else U.coin(c, x, G - 40, i);
      }
      if (on && P.show) {
        c.setLineDash([6, 6]);
        c.strokeStyle = U.C.hot;
        c.lineWidth = 2;
        c.strokeRect(320 - P.zone / 2, 42, P.zone, G - 42);
        c.setLineDash([]);
      }
      U.shadow(c, s.x - off, G, 0, 28);
      U.man(c, s.x - off, G, {
        h: 48,
        face: s.face,
        run: Math.abs(s.v) > 8 ? s.run : null,
        color: on ? '#3aa88a' : '#d0606c',
      });
    },
    say: (s, _, on) => [`鏡頭來回 ${s.turns} 次`, s.turns ? !!on && s.turns < 2 : null],
    bot: (_, __, t) =>
      t < 2.6 ? (Math.floor(t / 0.28) % 2 ? 'l' : 'r') : t > 2.9 && t < 4.6 ? 'r' : '',
  }),
});

export const lookAhead = demo({
  id: 'look-ahead',
  name: '看向前方',
  tag: '把畫面留給還沒走到的地方',
  lanes: ['角色在正中間', '鏡頭看前面'],
  look: '跑向同一群敵人。看右上角「前面看得到多遠」，還有誰先發現敵人。',
  text: [
    '角色放在正中間，有一半的畫面是已經走過的路。讓鏡頭的目標往前移一點，玩家就能早一點看到危險。',
    '轉身時不要馬上甩過去。先確定玩家真的要往另一邊走（例如走了 70 px），再慢慢換邊，才不會暈。',
  ],
  use: '往前跑、敵人從前面來的遊戲。慢慢探索的場景用死區就夠。',
  trap: [
    '直接用速度當偏移，輕輕一點畫面就甩來甩去。',
    '用「每格靠近 10%」去平滑，幀率不同手感就不同。',
    '快到關卡邊緣還在往前看，露出外面的空白。',
  ],
  signs: ['一直撞上來不及看到的敵人', '半個畫面都是走過的路', '轉身時畫面甩得很暈'],
  params: {
    lead: { label: '往前看多遠', min: 0, max: 260, step: 10, v: 170, unit: 'px' },
    turn: { label: '反向走多遠才換邊', min: 0, max: 200, step: 10, v: 70, unit: 'px' },
    lag: { label: '鏡頭追上的時間', min: 0.02, max: 0.8, step: 0.02, v: 0.25, unit: '秒' },
  },
  code: (P) => `如果 往面向的那邊走: 轉身起點 = 角色.x
不然如果 離轉身起點 > ${P.turn}: 面向 = 另一邊

目標 = 角色.x + 面向 * ${P.lead}
k = 1 - exp(-dt / ${P.lag})
鏡頭.x += (目標 - 鏡頭.x) * k`,
  ask: (P) =>
    `讓鏡頭看向前方：目標＝角色位置＋面向 × ${P.lead} px；玩家往反方向走超過 ${P.turn} px 才換邊。用 k＝1−exp(−dt/${P.lag}) 平滑追上，和幀率無關；最後限制在關卡範圍內。`,
  check: '全速跑時前方可以看到的距離比後方多至少一倍；原地左右輕點畫面不會甩動。',
  keys: [
    ['l', '←'],
    ['r', '→'],
  ],
  loop: 5.4,
  still: 1.7,
  init: () => ({ x: 200, v: 0, cam: 200, run: 0, face: 1, side: 1, from: 200, seen: -1, t: 0 }),
  make: (U) => {
    const FOE = 980;
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        s.v = U.near(s.v, d * 260, 1500 * dt);
        s.x = U.clamp(s.x + s.v * dt, 20, 1900);
        if (d) s.face = d;
        s.run += Math.abs(s.v) * dt * 0.07;
        if (s.v * s.side >= 0) s.from = s.x;
        else if (Math.abs(s.x - s.from) > P.turn) s.side = -s.side;
        const goal = s.x + (on ? s.side * P.lead : 0);
        s.cam = on ? s.cam + (goal - s.cam) * (1 - Math.exp(-dt / P.lag)) : goal;
        if (s.seen < 0 && FOE < s.cam + 320) s.seen = FOE - s.x;
      },
      draw(c, s, _, on, w, h) {
        const G = 140;
        const off = s.cam - 320;
        U.stage(c, w, h, 'dusk', G, off);
        for (let i = -4; i < 16; i++) {
          const x = i * 170 - off;
          if (i % 2) U.crate(c, x, G, 26);
          else U.coin(c, x, G - 34, s.t + i);
        }
        for (const [i, x] of [FOE, FOE + 90, FOE + 320].entries()) {
          const hop = Math.abs(Math.sin(s.t * 4 + i)) * 7;
          U.shadow(c, x - off, G, hop, 40);
          U.slime(c, x - off, G - hop, { s: 42, face: -1, color: '#e07a5f', mad: true });
        }
        const x = s.x - off;
        U.shadow(c, x, G, 0, 28);
        U.man(c, x, G, {
          h: 48,
          face: s.face,
          run: Math.abs(s.v) > 8 ? s.run : null,
          color: on ? '#3aa88a' : '#d0606c',
        });
        const edge = s.side > 0 || !on ? w : 0;
        const front = on ? Math.abs(edge - x) : 320;
        U.arrow(c, x + (edge ? 18 : -18), 34, edge ? w - 8 : 8, 34, U.C.hot);
        U.tag(c, `前面 ${Math.round(front)} px`, (x + edge) / 2, 34, U.C.hot);
      },
      say: (s, _, on) =>
        s.seen < 0 ? [''] : [`離 ${Math.round(s.seen)} px 就看到敵人`, on || null],
      bot: (_, __, t) => (t < 2.6 ? 'r' : t > 2.9 && t < 4.4 ? 'l' : ''),
    };
  },
});

export const camLand = demo({
  id: 'cam-land',
  name: '落地才移動鏡頭',
  tag: '原地跳的時候，地平線不要跟著跳',
  lanes: ['跟著跳上跳下', '踩穩了才移動'],
  look: '先原地跳兩下，再跳上平台。下面那格只有站上新的高度時，鏡頭才慢慢往上。',
  text: [
    '橫向遊戲裡，玩家一直在跳。鏡頭的高度如果每一格都照角色走，整個畫面就跟著上下晃，看久了會不舒服，落點也變得難抓。',
    '讓鏡頭的高度只在角色「落地」時更新。跳起來又回到原地，鏡頭完全不動。',
  ],
  use: '常常跳躍的橫向遊戲。往下掉很深的時候要例外，讓鏡頭跟上，不然會掉出畫面。',
  trap: ['掉進深坑時鏡頭還停在上面，看不到自己。', '一落地就瞬間切過去，改用短短的平滑。'],
  signs: ['每跳一下畫面就晃一次', '跳很多次之後會暈'],
  params: {
    lag: { label: '鏡頭追上的時間', min: 0.02, max: 0.8, step: 0.02, v: 0.22, unit: '秒' },
  },
  code: (P) => `如果 站在地上: 目標高度 = 角色.y
不然如果 角色快掉出畫面: 目標高度 = 角色.y

鏡頭.y += (目標高度 - 鏡頭.y) * (1 - exp(-dt / ${P.lag}))`,
  ask: (P) =>
    `鏡頭的垂直位置只在角色落地時更新目標，用 k＝1−exp(−dt/${P.lag}) 平滑移動；角色往下超出畫面下方三分之一時改成直接跟隨。水平方向照原本的邏輯。`,
  check: '原地連跳十次，背景的垂直位移是 0；跳上新平台後約半秒內鏡頭到位。',
  keys: [
    ['l', '←'],
    ['r', '→'],
    ['a', '跳'],
  ],
  loop: 4.6,
  still: 0.62,
  init: () => ({
    x: 150,
    y: 0,
    v: 0,
    vx: 0,
    air: false,
    cam: 0,
    aim: 0,
    run: 0,
    face: 1,
    moved: 0,
  }),
  make: (U) => {
    const TILES = [
      [-200, 0, 480],
      [300, 56, 130],
      [470, 112, 600],
    ] as const;
    return {
      step(s, dt, P, I, on) {
        const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        s.vx = U.near(s.vx, d * 170, 1500 * dt);
        s.x = U.clamp(s.x + s.vx * dt, 20, 620);
        if (d) s.face = d;
        s.run += Math.abs(s.vx) * dt * 0.08;
        const under = TILES.filter(([x, , W]) => s.x > x && s.x < x + W).map(([, y]) => y);
        const floor = Math.max(-300, ...under.filter((y) => y <= s.y + 1));
        if (!s.air && s.y > floor + 1) s.air = true;
        if (I.hit('a') && !s.air) {
          s.v = 420;
          s.air = true;
          I.snd('jump');
        }
        if (s.air) {
          s.v -= 1150 * dt;
          s.y += s.v * dt;
          if (s.v < 0 && s.y <= floor) {
            s.y = floor;
            s.v = 0;
            s.air = false;
            I.snd('land');
          }
          if (s.y < -160) Object.assign(s, { x: 150, y: 0, v: 0, air: false });
        }
        if (!s.air || !on) s.aim = s.y;
        const before = s.cam;
        s.cam = on ? s.cam + (s.aim - s.cam) * (1 - Math.exp(-dt / P.lag)) : s.y;
        s.moved += Math.abs(s.cam - before);
      },
      draw(c, s, _, on, w, h) {
        const G = 138;
        const dy = s.cam;
        U.box(c, 0, 0, w, h, 0, '#2b4468');
        c.save();
        c.translate(0, dy * 0.35);
        U.scene(c, w, h + 60, 'snow', G + 10);
        c.restore();
        c.save();
        c.translate(0, dy);
        TILES.forEach(([x, y, W], i) => {
          U.land(c, x, G - y, W, 260, 'snow', i);
        });
        U.flag(c, 590, G - 112, s.run);
        U.shadow(
          c,
          s.x,
          G -
            Math.max(
              0,
              ...TILES.filter(([x, y, W]) => s.x > x && s.x < x + W && y <= s.y + 1).map(
                ([, y]) => y,
              ),
            ),
          0,
          26,
        );
        U.man(c, s.x, G - s.y, {
          h: 46,
          face: s.face,
          air: s.air,
          run: !s.air && Math.abs(s.vx) > 8 ? s.run : null,
          color: on ? '#2f9478' : '#c94f5d',
        });
        c.restore();
        U.line(
          c,
          [
            [616, 24],
            [616, h - 24],
          ],
          '#1c2a40',
          3,
        );
        U.dot(c, 616, h / 2 - dy * 0.5, 7, on ? U.C.good : U.C.bad);
        U.text(c, '鏡頭', 604, 22, '#1c2a40', 13, 'right', 700);
      },
      say: (s, _, on) => [`鏡頭上下走了 ${Math.round(s.moved)} px`, on || null],
      bot: (_, __, t) =>
        t % 0.8 > 0.2 && t % 0.8 < 0.32 && t < 1.5
          ? 'a'
          : t > 1.75 && t < 3.6
            ? `r${(t > 2.24 && t < 2.4) || (t > 3.0 && t < 3.12) ? 'a' : ''}`
            : '',
    };
  },
});

export const follow = demo({
  id: 'follow',
  name: '平滑跟隨不怕幀率',
  tag: '同一套程式，每台電腦都要追得一樣快',
  lanes: ['每格靠近 10%', '用時間算'],
  look: '兩隻精靈跑的是同一段程式，一隻在 30 FPS、一隻在 120 FPS。上面的兩隻分開了，下面的疊在一起。',
  text: [
    '「每一格往目標靠近 10%」寫起來最快，卻是最常見的陷阱：120 FPS 一秒跑 120 次，30 FPS 只跑 30 次，追的速度差了四倍。',
    '把 10% 換成 1 − exp(−dt ÷ 時間)。意思是「過了這段時間，剩下的距離大約少掉六成」，不管一秒幾格都一樣。',
  ],
  use: '鏡頭、跟寵、瞄準輔助、血條動畫，任何「慢慢靠近」的東西。',
  trap: [
    '寫成 k × dt：幀率很低時會超過 1，衝過頭。',
    '在顯示的那一格做平滑，目標卻在物理步驟更新，會一頓一頓。',
  ],
  signs: ['換一台電腦手感就不一樣', '高更新率螢幕上鏡頭變得很硬', '掉幀時跟寵飛出去'],
  params: {
    lag: { label: '追上的時間', min: 0.05, max: 1, step: 0.05, v: 0.3, unit: '秒' },
    low: { label: '比較慢的那台', min: 10, max: 60, step: 5, v: 30, unit: 'FPS' },
  },
  code: (P) => `# 不要: 位置 += (目標 - 位置) * 0.1
k = 1 - exp(-dt / ${P.lag})
位置 += (目標 - 位置) * k`,
  ask: (P) =>
    `找出專案裡所有「每格靠近固定比例」的平滑（lerp(a, b, 0.1) 這類），改成 k＝1−exp(−dt／時間常數)，例如鏡頭用 ${P.lag} 秒。時間常數寫成有名字的設定值。`,
  check: '鎖在 30 和 144 FPS 各錄一次：從同一個落差開始，0.5 秒後剩下的距離要一樣。',
  keys: [
    ['l', '←'],
    ['r', '→'],
  ],
  loop: 4,
  still: 0.86,
  init: () => ({ x: 130, v: 0, a: 90, b: 90, wait: 0, run: 0, face: 1, t: 0 }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
      s.v = U.near(s.v, d * 330, 2600 * dt);
      s.x = U.clamp(s.x + s.v * dt, 60, 590);
      if (d) s.face = d;
      s.run += Math.abs(s.v) * dt * 0.07;
      const goal = s.x - s.face * 44;
      s.a += (goal - s.a) * (on ? 1 - Math.exp(-dt / P.lag) : 0.1);
      s.wait += dt;
      const slow = 1 / P.low;
      if (s.wait >= slow - 1e-6) {
        s.wait -= slow;
        s.b += (goal - s.b) * (on ? 1 - Math.exp(-slow / P.lag) : 0.1);
      }
    },
    draw(c, s, P, on, w, h) {
      const G = 142;
      U.stage(c, w, h, 'night', G);
      U.shadow(c, s.x, G, 0, 28);
      U.man(c, s.x, G, {
        h: 48,
        face: s.face,
        run: Math.abs(s.v) > 8 ? s.run : null,
        color: '#4f8fe0',
      });
      const fairy = (x: number, y: number, color: string, label: string, up: boolean) => {
        const q = y + Math.sin(s.t * 5) * 3;
        U.glow(c, x, q, 34, color, 0.8);
        for (const k of [-1, 1]) {
          c.beginPath();
          c.ellipse(x + k * 7, q - 4, 8, 4, k * (0.5 + Math.sin(s.t * 40) * 0.3), 0, U.TAU);
          c.fillStyle = '#ffffff99';
          c.fill();
        }
        U.dot(c, x, q, 5, color);
        U.tag(c, label, x, q + (up ? -24 : 24), color, 13);
      };
      fairy(s.b, 86, U.C.fire, `${P.low} FPS`, true);
      fairy(s.a, 100, U.C.blue, '120 FPS', false);
      if (Math.abs(s.a - s.b) > 12)
        U.line(
          c,
          [
            [s.a, 93],
            [s.b, 93],
          ],
          on ? U.C.good : U.C.bad,
          2,
          [4, 4],
        );
    },
    say: (s) => [`相差 ${Math.round(Math.abs(s.a - s.b))} px`, Math.abs(s.a - s.b) < 14],
    bot: (_, __, t) => (t > 0.3 && t < 1.6 ? 'r' : t > 2.2 && t < 3.5 ? 'l' : ''),
  }),
});

export const parallax = demo({
  id: 'parallax',
  name: '遠近不同速',
  tag: '遠的動得慢，平面的圖就有深度',
  lanes: ['全部一起動', '一層一層'],
  look: '同樣的背景圖。下面的遠山幾乎不動、近的樹動得快，看起來就有距離。',
  text: [
    '坐火車看窗外，電線桿飛過去，遠山卻一直在那裡。把背景分成幾層，每一層照不同的比例跟著鏡頭移動，就有同樣的感覺。',
    '玩家會碰到的東西一律是 1 倍，背景小於 1，擋在最前面的草叢可以大於 1。',
  ],
  use: '橫向捲動的背景、標題畫面、立繪對話的背景。上下方向給少一點或不給，地平線才穩。',
  trap: ['背景重複的接縫看得出來：寬度要多畫一張。', '前景動得太快又太清楚，擋住玩家要看的東西。'],
  signs: ['背景看起來扁扁的', '場景像貼紙'],
  params: {
    far: { label: '遠景跟多少', min: 0, max: 1, step: 0.05, v: 0.15, unit: '倍' },
    mid: { label: '近景跟多少', min: 0, max: 1, step: 0.05, v: 0.5, unit: '倍' },
    front: { label: '最前面的草', min: 1, max: 2, step: 0.05, v: 1.5, unit: '倍' },
  },
  code: (P) => `遠山.x = -鏡頭.x * ${P.far}
樹林.x = -鏡頭.x * ${P.mid}
地面.x = -鏡頭.x * 1        # 碰得到的東西
草叢.x = -鏡頭.x * ${P.front}`,
  ask: (P) =>
    `把背景分層做視差：遠景跟隨 ${P.far}、近景 ${P.mid}、碰得到的一律 1、前景 ${P.front}。每層用「這一格最後的鏡頭位置 × 比例」算出位置，水平方向重複鋪滿並多畫一張避免露出接縫；垂直方向的比例減半或不動。`,
  check: '慢慢移動鏡頭看有沒有接縫；停下來時所有層要同一格停下，不能有拖尾。',
  loop: 6,
  still: 2.4,
  init: () => ({ x: 0 }),
  make: (U) => ({
    step(s, dt) {
      s.x += 120 * dt;
    },
    draw(c, s, P, on, w, h) {
      const G = 146;
      U.scene(c, w, h, 'forest', G, s.x, on ? [P.far, P.mid] : [1, 1]);
      U.land(c, -(s.x % 260), G, w + 520, h - G, 'forest');
      const k = Math.floor(s.x / 260) - 1;
      for (let i = k; i < k + 5; i++) U.crate(c, i * 260 + 200 - s.x, G, 26);
      U.shadow(c, 300, G, 0, 28);
      U.man(c, 300, G, { h: 46, run: s.x * 0.075, color: on ? '#3aa88a' : '#d0606c' });
      const f = s.x * (on ? P.front : 1);
      const a = Math.floor(f / 90) - 1;
      for (let i = a; i * 90 - f < w + 90; i++)
        for (let n = 0; n < 5; n++) {
          const x = i * 90 - f + n * 9 + U.hash(i, 4) * 40;
          U.line(
            c,
            [
              [x, h + 4],
              [x + (n - 2) * 5, h - 26 - U.hash(i + n, 8) * 18],
            ],
            '#0c1f1c',
            5,
          );
        }
    },
  }),
});

export const punch = demo({
  id: 'punch',
  name: '重擊時推近鏡頭',
  tag: '關鍵一擊，用鏡頭幫忙強調',
  lanes: ['鏡頭不動', '推近再放開'],
  look: '第三下是重擊。下面那格鏡頭快速推近，停一下，再慢慢退回來。',
  text: [
    '漫畫的決定性一格會放大。遊戲裡可以在命中的瞬間把鏡頭推近一成到兩成，配合短短的慢動作，再慢慢退回原位。',
    '進去要快、出來要慢。平常的攻擊不要用，用多了就不特別。',
  ],
  use: '暴擊、擊敗頭目、完美格擋。跑團的動圖演出也適用：大成功的那一刻推近。',
  trap: [
    '推近時把介面一起放大。',
    '推太多或太久，玩家看不到旁邊的敵人。',
    '連續觸發時疊加，鏡頭越推越近。',
  ],
  signs: ['大招打出來和普攻差不多', '擊敗頭目沒有成就感'],
  params: {
    zoom: { label: '推近多少', min: 1, max: 1.8, step: 0.05, v: 1.3, unit: '倍' },
    slow: { label: '慢動作', min: 0.1, max: 1, step: 0.05, v: 0.3, unit: '倍速' },
    hold: { label: '維持多久', min: 0, max: 0.8, step: 0.05, v: 0.25, unit: '秒' },
  },
  code: (P) => `重擊命中:
    鏡頭倍率 在 0.06 秒內變成 ${P.zoom}（先快後慢）
    時間速度 = ${P.slow}，維持 ${P.hold} 秒（真實時間）
    然後 0.35 秒慢慢回到 1`,
  ask: (P) =>
    `重擊或擊殺時加上鏡頭推近：以命中點為中心，0.06 秒推到 ${P.zoom} 倍、維持 ${P.hold} 秒、0.35 秒退回；同時把遊戲時間放慢到 ${P.slow} 倍。計時用真實時間；重複觸發時重新開始，不要疊加；介面不跟著放大。`,
  check: '連續觸發兩次，倍率不會超過設定值；結束後倍率剛好是 1、時間速度剛好是 1。',
  keys: [
    ['a', '普通攻擊'],
    ['b', '重擊'],
  ],
  loop: 4,
  still: 2.42,
  init: () => ({ act: 9, big: false, fx: 9, z: 1, t: 0, rec: 9, sparks: [] as Spark[] }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      const hold = P.hold + 0.06;
      s.fx += dt;
      const slow = on && s.big && s.fx < hold ? P.slow : 1;
      const d = dt * slow;
      s.t += d;
      s.act += d;
      s.rec += d;
      U.fly(s.sparks, d);
      const hit = I.hit('a') || I.hit('b');
      if (hit && s.act > 0.3) {
        s.big = I.hit('b');
        s.act = 0;
        I.snd('swing');
      }
      if (s.act >= 0.12 && s.act - d < 0.12) {
        s.rec = 0;
        if (s.big) s.fx = 0;
        U.burst(s.sparks, 346, 90, s.big ? 30 : 7, {
          v: s.big ? 330 : 160,
          dir: -0.4,
          wide: 2.2,
          life: s.big ? 0.7 : 0.4,
        });
        I.snd(s.big ? 'heavy' : 'hit');
      }
      s.z =
        !on || s.fx > hold + 0.35
          ? 1
          : s.fx < 0.06
            ? U.lerp(1, P.zoom, U.smooth(s.fx / 0.06))
            : s.fx < hold
              ? P.zoom
              : U.lerp(P.zoom, 1, U.smooth((s.fx - hold) / 0.35));
    },
    draw(c, s, _, __, w, h) {
      const G = 142;
      c.save();
      c.translate(340, 92);
      c.scale(s.z, s.z);
      c.translate(-340, -92);
      U.stage(c, w, h, 'dusk', G);
      const p =
        s.rec < 1.2 ? (s.big ? 46 : 10) * (1 - Math.exp(-s.rec * 9)) * Math.exp(-s.rec * 1.6) : 0;
      U.shadow(c, 374 + p, G, 0, 56);
      U.golem(c, 374 + p, G, {
        h: 74,
        face: -1,
        lean: s.rec < 0.8 ? (s.big ? 0.4 : 0.1) * Math.exp(-s.rec * 4) : 0,
        flat: s.rec < 0.04 ? '#fff3dc' : undefined,
      });
      const a =
        s.act < 0.06
          ? -2.5
          : s.act < 0.14
            ? U.lerp(-2.5, 0.6, (s.act - 0.06) / 0.08)
            : s.act < 0.4
              ? 0.6
              : -1.4;
      U.shadow(c, 286, G, 0, 28);
      U.man(c, 286, G, { h: 50, arm: a, lean: s.act < 0.3 ? 0.2 : 0 });
      const [hx, hy] = U.hand(286, G, a, 1, 50);
      if (s.act > 0.07 && s.act < 0.24)
        U.slash(c, hx, hy, 64, -2.4, a, s.big ? U.C.hot : U.C.ink, 0.6);
      U.sword(c, hx, hy, a, 56);
      if (s.rec < 0.1) U.glow(c, 346, 90, s.big ? 130 : 50, U.C.hot, 0.7);
      U.sparks(c, s.sparks);
      c.restore();
    },
    say: (s) => (s.rec < 1 ? [s.big ? '重擊！' : '普通攻擊'] : ['']),
    bot: (_, __, t) =>
      (t > 0.4 && t < 0.5) || (t > 1.1 && t < 1.2) ? 'a' : t > 2.1 && t < 2.2 ? 'b' : '',
  }),
});
