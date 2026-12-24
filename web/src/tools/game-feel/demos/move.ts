/** 操作與跳躍 */
import type { Spark } from '../kit';
import { demo } from '../types';

export const accel = demo({
  id: 'accel',
  name: '加速與煞車',
  tag: '速度慢慢上來、慢慢停下，角色才有重量',
  lanes: ['按下就全速', '有加速和煞車'],
  look: '兩個人收到一樣的按鍵：往右、放開、往左、點一下。看右邊的速度線，還有放開之後滑了多遠。',
  text: [
    '直接把搖桿的方向當成速度，角色會像滑鼠游標：很準，但是沒有重量。改成「每一刻往目標速度靠近一點」，起步、煞車、轉身就有了身體。',
    '手感幾乎都在時間裡：0.1 秒到全速是俐落，半秒就像踩在冰上。多數平台遊戲停得比起步快，轉身又更快，角色才不會看起來不聽話。',
  ],
  use: '玩家直接操作的角色和載具都適合。格子移動、彈幕遊戲這種位置要很準的，時間設到幾乎是零；冰面、船、雪橇再拉長。',
  trap: [
    '每一格把速度乘 0.9 當摩擦力：幀率越高停得越快，換台電腦手感就變了。',
    '轉身用和起步一樣慢的速率，會覺得角色卡住。',
    '先調最高速度。先調時間，時間才是手感的大部分。',
  ],
  signs: ['角色走起來像在冰上滑', '移動很生硬，像在拖游標', '轉身要等很久才有反應'],
  params: {
    max: { label: '最高速度', min: 80, max: 360, step: 10, v: 220, unit: 'px/秒' },
    up: { label: '幾秒到全速', min: 0.01, max: 1, step: 0.01, v: 0.15, unit: '秒' },
    stop: { label: '幾秒停下', min: 0.01, max: 1, step: 0.01, v: 0.1, unit: '秒' },
    turn: { label: '轉身時快幾倍', min: 1, max: 4, step: 0.1, v: 2, unit: '倍' },
  },
  code: (P) => `目標 = 方向 * ${P.max}
如果 沒按方向:       速率 = ${P.max} / ${P.stop}
不然如果 方向相反:   速率 = ${P.max} / ${P.up} * ${P.turn}
不然:               速率 = ${P.max} / ${P.up}
速度 = 靠近(速度, 目標, 速率 * dt)
位置 += 速度 * dt`,
  ask: (P) =>
    `把角色的水平移動改成用時間定義：最高速度 ${P.max}、${P.up} 秒加速到全速、放開後 ${P.stop} 秒停下、反方向時速率乘 ${P.turn}。每一格用「速率 × dt」把目前速度推向目標速度，不要用固定的摩擦係數相乘。`,
  check: '量放開按鍵到完全停下的秒數與滑行距離，在 30 和 144 FPS 下要一樣。',
  keys: [
    ['l', '←'],
    ['r', '→'],
  ],
  loop: 4.4,
  still: 1.12,
  init: () => ({
    x: 90,
    v: 0,
    run: 0,
    face: 1,
    from: Number.NaN,
    slid: Number.NaN,
    was: 0,
    n: 0,
    log: [] as number[],
    dust: [] as Spark[],
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
      const to = d * P.max;
      if (!on) s.v = to;
      else {
        const rate = !d ? P.max / P.stop : (P.max / P.up) * (s.v * d < 0 ? P.turn : 1);
        if (s.v * d < 0 && Math.abs(s.v) > 60 && s.n % 5 === 0)
          U.burst(s.dust, s.x + s.face * 8, 122, 1, { v: 60, color: '#cfc7b8', g: 60, life: 0.35 });
        s.v = U.near(s.v, to, rate * dt);
      }
      if (s.was && !d) {
        s.from = s.x;
        s.slid = Number.NaN;
      }
      if (d) s.from = Number.NaN;
      s.was = d;
      if (Math.abs(s.v) < 0.5 && !Number.isNaN(s.from)) {
        s.slid = Math.abs(s.x - s.from);
        s.from = Number.NaN;
      }
      if (Math.abs(s.v) > 5) s.face = Math.sign(s.v);
      s.x = U.clamp(s.x + s.v * dt, 26, 402);
      s.run += Math.abs(s.v) * dt * 0.075;
      if (s.n++ % 2 === 0) U.push(s.log, s.v / P.max, 170);
      U.fly(s.dust, dt);
    },
    draw(c, s, P, on, w, h) {
      U.stage(c, w, h, 'dusk', 126);
      U.sparks(c, s.dust);
      U.shadow(c, s.x, 126, 0, 26);
      const lean = on ? U.clamp(s.v / P.max, -1, 1) * s.face * 0.16 : 0;
      U.man(c, s.x, 126, {
        face: s.face,
        run: Math.abs(s.v) > 8 ? s.run : null,
        lean,
        cape: [-6 - (Math.abs(s.v) / P.max) * 11, 20 - (Math.abs(s.v) / P.max) * 7],
        color: on ? '#3aa88a' : '#d0606c',
      });
      U.graph(c, 446, 32, 180, 92, s.log, {
        lo: -1.1,
        hi: 1.1,
        n: 170,
        zero: true,
        color: on ? U.C.good : U.C.bad,
        width: 3,
      });
      U.text(c, '速度', 446, 146, U.C.mute, 13);
    },
    say: (s, _, on) =>
      Number.isNaN(s.slid) ? [''] : [`放開後滑了 ${Math.round(s.slid)} px`, on ? true : null],
    bot(_, __, t) {
      return t < 1 ? 'r' : t < 1.8 ? '' : t < 2.6 ? 'l' : t < 2.75 ? 'r' : '';
    },
  }),
});

export const jumpArc = demo({
  id: 'jump-arc',
  name: '跳躍弧線',
  tag: '用高度和秒數調跳躍，不要猜重力',
  lanes: ['隨便填的重力', '先定高度和時間'],
  look: '兩個人跳一樣高。點越密代表越慢：上面那格在最高點飄很久，下面落得俐落。',
  text: [
    '「跳起來飄飄的」多半不是跳太高，而是在空中太久。與其亂試重力，不如直接決定三件事：跳多高、幾秒到頂、幾秒落地，再反推出重力和起跳速度。',
    '落下比上升快一點，是平台遊戲最常見的調法：上升留時間瞄準，落下不讓人乾等。',
  ],
  use: '所有會跳的角色。關卡用格子設計時特別好用，因為高度固定，調時間不會讓原本跳得上去的地方跳不上去。',
  trap: [
    '只加大重力：跳的高度會跟著變矮，關卡全部要重做。',
    '忘了限制最大落下速度，從高處掉下來會快到看不清楚。',
    '先加落地灰塵、震動去蓋掉飄的感覺。先把時間調對。',
  ],
  signs: [
    '跳起來飄飄的',
    '角色像在月球上',
    '跳到最高點停太久，落點抓不準',
    '改了重力，整關都跳不上去',
  ],
  params: {
    high: { label: '跳多高', min: 30, max: 90, step: 1, v: 78, unit: 'px' },
    up: { label: '幾秒到頂', min: 0.15, max: 0.9, step: 0.01, v: 0.34, unit: '秒' },
    down: { label: '幾秒落地', min: 0.12, max: 0.9, step: 0.01, v: 0.26, unit: '秒' },
    raw: { label: '上面那格幾秒到頂', min: 0.3, max: 1, step: 0.01, v: 0.72, unit: '秒' },
  },
  code: (P) => `起跳速度 = 2 * ${P.high} / ${P.up}          # ${Math.round((2 * P.high) / P.up)}
上升重力 = 2 * ${P.high} / ${P.up}²         # ${Math.round((2 * P.high) / P.up ** 2)}
落下重力 = 2 * ${P.high} / ${P.down}²         # ${Math.round((2 * P.high) / P.down ** 2)}
重力 = 往上時用上升重力，不然用落下重力`,
  ask: (P) =>
    `把跳躍改成用目標值定義：高度 ${P.high}、${P.up} 秒到頂、${P.down} 秒從頂點落地。起跳速度＝2h／t上，上升重力＝2h／t上²，落下重力＝2h／t下²，三個值一起重算；另外加上最大落下速度。`,
  check: '實際量到的最高點誤差在 2% 以內，到頂與落地的秒數和設定相同，在 30 和 144 FPS 下都一樣。',
  keys: [['a', '跳']],
  loop: 3.6,
  still: 1.3,
  init: () => ({
    x: 60,
    y: 0,
    v: 0,
    air: false,
    t: 0,
    n: 0,
    last: 0,
    land: 9,
    pts: [] as [number, number][],
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      const up = on ? P.up : P.raw;
      const down = on ? P.down : P.raw;
      s.land += dt;
      s.x += 128 * dt;
      if (s.x > 660) {
        s.x = -20;
        s.pts = [];
      }
      if (I.hit('a') && !s.air) {
        s.v = (2 * P.high) / up;
        s.air = true;
        s.t = 0;
        s.pts = [];
        I.snd('jump');
      }
      if (s.air) {
        s.t += dt;
        const g = s.v > 0 ? (2 * P.high) / (up * up) : (2 * P.high) / (down * down);
        s.y += s.v * dt - (g * dt * dt) / 2;
        s.v -= g * dt;
        if (s.n % 5 === 0) s.pts.push([s.x, s.y]);
        if (s.y <= 0) {
          s.y = 0;
          s.air = false;
          s.last = s.t;
          s.land = 0;
          I.snd('land');
        }
      }
      s.n++;
    },
    draw(c, s, P, on, w, h) {
      const G = 150;
      U.stage(c, w, h, 'night', G);
      U.line(
        c,
        [
          [0, G - P.high - 40],
          [w, G - P.high - 40],
        ],
        '#ffffff33',
        1.5,
        [5, 6],
      );
      for (const [x, y] of s.pts) U.dot(c, x, G - y - 20, 3, on ? U.C.good : U.C.bad);
      U.shadow(c, s.x, G, s.y, 26);
      const land = s.land < 0.12 ? 1 - s.land / 0.12 : 0;
      U.man(c, s.x, G - s.y, {
        air: s.air,
        run: s.air ? null : s.x * 0.075,
        sy: 1 - land * 0.16,
        sx: 1 + land * 0.12,
        cape: s.air ? [-10, 18 + U.clamp(s.v / 30, -16, 6)] : [-14, 15],
        color: on ? '#3aa88a' : '#d0606c',
      });
    },
    say: (s, _, on) => [s.last ? `在空中 ${U.secs(s.last)}` : '', on || null],
    bot: (_, __, t) => (t % 1.8 > 0.25 && t % 1.8 < 0.4 ? 'a' : ''),
  }),
});

export const jumpCut = demo({
  id: 'jump-cut',
  name: '放開就矮跳',
  tag: '輕點跳得低，按住跳得高',
  lanes: ['每次都一樣高', '看按多久'],
  look: '先輕輕點一下，再按住不放。下面那格兩次跳的高度不一樣。',
  text: [
    '玩家按多久，本身就是一個旋鈕。上升途中放開按鍵，就把往上的速度砍掉一截，同一顆按鈕便能小跳過洞、大跳上牆。',
    '砍的是「還在上升」的速度，不是直接歸零，所以弧線還是圓的。',
  ],
  use: '有天花板、有小縫、需要控制落點的平台遊戲。固定距離的跳（格子、節奏遊戲）就不要用。',
  trap: [
    '落下時放開也去砍速度，角色會在空中頓一下。',
    '直接把速度設成零，頂點會出現一個尖角。',
    '彈簧、踩敵人彈起來也套用：玩家沒按跳，一起步就被砍掉。',
  ],
  signs: ['沒辦法小跳', '輕輕點一下也跳到最高', '每次都撞到天花板'],
  params: {
    keep: { label: '放開後留下多少速度', min: 0, max: 1, step: 0.05, v: 0.4 },
    tap: { label: '輕點按多久', min: 0.03, max: 0.3, step: 0.01, v: 0.07, unit: '秒' },
  },
  code: (P) => `如果 剛放開跳鍵 而且 還在上升:
    上升速度 = 上升速度 * ${P.keep}`,
  ask: (P) =>
    `加上可變高度的跳躍：上升途中放開跳鍵時，把往上的速度乘以 ${P.keep}，一次跳躍只砍一次；落下時、被彈簧或踩敵人彈起時不套用。`,
  check: '點一下和按住到底的最高點要明顯不同；連續輕點十次，高度要一致。',
  keys: [['a', '跳（按住更高）']],
  loop: 3.4,
  still: 2.02,
  init: () => ({
    y: 0,
    v: 0,
    air: false,
    cut: false,
    top: 0,
    held: 0,
    runs: [] as { top: number; held: number }[],
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      if (I.hit('a') && !s.air) {
        s.v = 415;
        s.air = true;
        s.cut = false;
        s.top = 0;
        s.held = 0;
        I.snd('jump');
      }
      if (!s.air) return;
      if (I.a && !s.cut) s.held += dt;
      else if (!s.cut) {
        s.cut = true;
        if (on && s.v > 0) s.v *= P.keep;
      }
      s.v -= (s.v > 0 ? 1000 : 1450) * dt;
      s.y += s.v * dt;
      s.top = Math.max(s.top, s.y);
      if (s.y <= 0) {
        s.y = 0;
        s.air = false;
        U.push(s.runs, { top: s.top, held: s.held }, 4);
        I.snd('land');
      }
    },
    draw(c, s, _, on, w, h) {
      const G = 152;
      U.stage(c, w, h, 'forest', G);
      const col = on ? U.C.good : U.C.bad;
      [...s.runs, ...(s.air ? [{ top: s.top, held: s.held }] : [])].slice(-4).forEach((r, i) => {
        const x = 300 + i * 84;
        U.box(c, x - 14, G - r.top, 28, r.top, 5, U.alpha(col, 0.75));
        U.tag(c, `按 ${r.held.toFixed(2)} 秒`, x, G + 16, U.C.ink, 13);
      });
      U.shadow(c, 130, G, s.y, 26);
      U.man(c, 130, G - s.y, {
        air: s.air,
        cape: s.air ? [-9, 18 + U.clamp(s.v / 26, -16, 6)] : [-7, 20],
        color: on ? '#3aa88a' : '#d0606c',
      });
      if (s.air && !s.cut) U.tag(c, '按住', 130, G + 16, U.C.hot, 13);
    },
    say: (s, _, on) =>
      s.runs.length ? [`跳了 ${Math.round(s.runs.at(-1)!.top)} px 高`, on || null] : [''],
    bot: (_, P, t) => ((t > 0.3 && t < 0.3 + P.tap) || (t > 1.6 && t < 2.2) ? 'a' : ''),
  }),
});

export const coyote = demo({
  id: 'coyote',
  name: '土狼時間',
  tag: '剛離開懸崖的一瞬間，還是可以跳',
  lanes: ['沒有土狼時間', '有土狼時間'],
  look: '兩個人都晚了一點點才按跳。上面那個掉下去，下面那個跳過去。',
  text: [
    '跑到懸崖邊才按跳，常常慢了幾格：眼睛看到了，手指還在路上。土狼時間給一小段寬限，腳離地後大約 0.1 秒內仍然算站著。名字來自卡通裡那隻衝出懸崖、還沒往下看就不會掉的郊狼。',
    '大多數玩家不會發現這條規則，只會覺得這個遊戲很公平。',
  ],
  use: '平台動作遊戲，通常和「預先輸入」一起用。要玩家精準踩在邊緣的關卡、擬真模擬就縮短或拿掉。',
  trap: [
    '起跳後沒有把時間用掉，會多送一次空中跳。',
    '用格數算而不是秒數：120 FPS 時寬限只剩一半。',
    '一離地就播落下的動作，跳成功了看起來也像失誤。',
  ],
  signs: ['明明有按跳卻掉下去', '懸崖邊的跳躍常常沒反應'],
  params: {
    win: { label: '寬限多久', min: 0, max: 0.3, step: 0.01, v: 0.12, unit: '秒' },
    late: { label: '晚多久才按', min: 0, max: 0.3, step: 0.01, v: 0.07, unit: '秒' },
  },
  code: (P) => `如果 站在地上 而且 沒在起跳: 離地多久 = 0
不然:                       離地多久 += dt

如果 剛按跳 而且 離地多久 < ${P.win}:
    起跳()
    離地多久 = 無限大    # 用掉了，不會變成二段跳`,
  ask: (P) =>
    `加上土狼時間：記錄腳離開地面多久，在 ${P.win} 秒內按跳仍然接受。起跳的瞬間把計時設成過期，上升途中不要讓地面偵測把它重設，一個平台最多只能跳一次。`,
  check: `在離開平台 ${'0.05'} 秒時按跳要成功、超過寬限要失敗；跳完在空中再按不能多跳一次。30 和 144 FPS 都測。`,
  keys: [['a', '跳']],
  loop: 3.3,
  still: 1.86,
  init: () => ({
    x: 50,
    y: 0,
    v: 0,
    air: -1,
    up: false,
    over: 0,
    late: -1,
    ok: false,
    trail: [] as [number, number][],
    n: 0,
  }),
  make: (U) => {
    const A = 288;
    const B = 392;
    return {
      step(s, dt, P, I, on) {
        if (s.over > 0) {
          s.over += dt;
          if (!I.auto && s.over > 0.9)
            Object.assign(s, {
              x: 50,
              y: 0,
              v: 0,
              air: -1,
              up: false,
              over: 0,
              late: -1,
              ok: false,
              trail: [],
            });
          return;
        }
        s.x += 172 * dt;
        const floor = s.x < A || s.x > B;
        if (s.air < 0 && !floor) s.air = 0;
        if (s.air >= 0) s.air += dt;
        if (I.hit('a') && !s.up && s.late < 0) {
          s.late = Math.max(0, s.air);
          s.ok = s.air < 0 || (on && s.air <= P.win);
          if (s.ok) {
            s.v = 330;
            s.up = true;
            s.air = Math.max(0, s.air);
            I.snd('jump');
          } else I.snd('no');
        }
        if (s.air >= 0) {
          s.v -= 960 * dt;
          s.y += s.v * dt;
          if (s.v < 0 && s.y <= 0 && s.y > -16 && s.x > B - 6) {
            s.y = 0;
            s.v = 0;
            s.air = -1;
            s.up = false;
            I.snd('land');
          }
        }
        if (s.y < -80) {
          s.over = dt;
          I.snd('hurt');
        }
        if (s.x > 604) s.over = dt;
        if (s.n++ % 5 === 0) U.push(s.trail, [s.x, s.y], 90);
      },
      draw(c, s, P, on, w, h) {
        const G = 112;
        U.scene(c, w, h, 'dusk', G + 10);
        U.pit(c, A, G, B - A, h - G);
        U.land(c, 0, G, A, h - G, 'dusk');
        U.land(c, B, G, w - B, h - G, 'dusk', 4);
        U.flag(c, 612, G, s.x * 0.02);
        if (on && P.win > 0) {
          const far = 172 * P.win;
          U.box(c, A, G, far, 5, 2, U.C.hot);
          U.box(c, A, G + 5, far, 9, 2, U.alpha(U.C.hot, 0.3));
        }
        for (const [x, y] of s.trail)
          U.dot(c, x, G - y - 18, 2, U.alpha(on ? U.C.good : U.C.bad, 0.7));
        if (s.y > -20) U.shadow(c, s.x, G, s.y, s.x < A || s.x > B ? 26 : 0);
        U.man(c, s.x, G - s.y, {
          run: s.air < 0 ? s.x * 0.08 : null,
          air: s.air >= 0,
          hurt: s.y < -4,
          cape: s.air >= 0 ? [-10, 18 + U.clamp(s.v / 24, -18, 6)] : [-14, 14],
          color: on ? '#3aa88a' : '#d0606c',
        });
        U.strip(c, 120, 158, 400, {
          from: -0.05,
          to: 0.35,
          now: s.air >= 0 && s.air < 0.35 ? s.air : null,
          spans: on && P.win > 0 ? [{ a: 0, b: P.win, color: U.C.hot, label: '寬限' }] : [],
          marks: [
            { t: 0, color: U.C.ink, label: '離地', align: 'right' },
            ...(s.late >= 0
              ? [{ t: s.late, color: s.ok ? U.C.good : U.C.bad, label: '按跳' }]
              : []),
          ],
        });
      },
      say: (s) =>
        s.y < -30
          ? ['掉下去了', false]
          : s.x > B && s.y >= 0 && s.late >= 0
            ? ['跳過去了', true]
            : s.late >= 0
              ? [`晚了 ${U.ms(s.late)} 才按`, null]
              : [''],
      bot: (s, P) => (s.air >= P.late && s.air < P.late + 0.12 ? 'a' : ''),
    };
  },
});

export const buffer = demo({
  id: 'buffer',
  name: '預先輸入',
  tag: '早按了一點點，也幫玩家記著',
  lanes: ['只看當下', '記住剛才按的'],
  look: '兩個人都在落地前就按了跳。上面那次按鍵被吃掉，下面一落地就跳起來。',
  text: [
    '玩家常在落地前一點點就按下一次跳。遊戲看到角色還在空中，就把按鍵丟掉；對玩家來說，就是「按鈕壞了」。',
    '把按鍵存大約 0.1 秒，每一格再問一次「現在可以了嗎」，落地的那一格就會跳。格鬥遊戲的連段也是同一招。',
  ],
  use: '連續跳、攻擊接攻擊、翻滾接攻擊。會花掉稀有道具這種不能反悔的動作不要用。',
  trap: [
    '看的是「有沒有按著」而不是「什麼時候按的」：按住就會跳個不停。',
    '存太久，玩家早就改變主意了，角色還是跳出去。',
    '受傷、死亡、開選單時沒有清掉。',
  ],
  signs: ['落地時按跳常常沒反應', '連段接不起來', '收招時按的攻擊被吃掉'],
  params: {
    win: { label: '記住多久', min: 0, max: 0.3, step: 0.01, v: 0.12, unit: '秒' },
    early: { label: '早多久按', min: 0, max: 0.3, step: 0.01, v: 0.08, unit: '秒' },
  },
  code: (P) => `如果 剛按跳: 按下的時間 = 現在

如果 站在地上 而且 現在 - 按下的時間 < ${P.win}:
    起跳()
    按下的時間 = 很久以前    # 按一次只跳一次`,
  ask: (P) =>
    `加上輸入緩衝：按跳（或攻擊）時記下時間，每一格檢查「現在可以做了嗎」，在 ${P.win} 秒內一旦可以就執行並清掉。新的按鍵蓋掉舊的；受傷、死亡、開選單時清空。`,
  check: '落地前 0.05 秒按要成功，超過緩衝時間要失敗；按住不放不能一直重複跳。',
  keys: [['a', '跳']],
  loop: 2.7,
  still: 1.02,
  init: () => ({
    x: 60,
    y: 0.1,
    v: 350,
    air: true,
    ago: -1,
    landed: -1,
    ok: false,
    count: 1,
    over: 0,
    trail: [] as [number, number][],
    n: 0,
    gap: 0,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      if (s.over > 0) {
        s.over += dt;
        if (!I.auto && s.over > 0.8)
          Object.assign(s, {
            x: 60,
            y: 0.1,
            v: 350,
            air: true,
            ago: -1,
            landed: -1,
            ok: false,
            count: 1,
            over: 0,
            trail: [],
          });
        return;
      }
      s.x += 190 * dt;
      if (s.ago >= 0 && s.landed < 0) s.ago += dt;
      if (s.landed >= 0) s.landed += dt;
      const go = () => {
        s.v = 350;
        s.air = true;
        s.count++;
        s.ok = true;
        I.snd('jump');
      };
      if (I.hit('a')) {
        if (!s.air && s.count < 2) {
          s.gap = 0;
          go();
        } else if (s.ago < 0) s.ago = 0;
      }
      if (s.air) {
        s.v -= 1000 * dt;
        s.y += s.v * dt;
        if (s.y <= 0) {
          s.y = 0;
          s.air = false;
          I.snd('land');
          if (s.count < 2) {
            s.landed = 0;
            s.gap = Math.max(0, s.ago);
            if (on && s.ago >= 0 && s.ago <= P.win) go();
          }
        }
      }
      if (s.x > 600) s.over = dt;
      if (s.n++ % 5 === 0) U.push(s.trail, [s.x, s.y], 90);
    },
    draw(c, s, P, on, w, h) {
      const G = 122;
      U.stage(c, w, h, 'snow', G);
      for (const [x, y] of s.trail)
        U.dot(c, x, G - y - 18, 2.4, U.alpha(on ? '#1f7a5c' : '#b23a4a', 0.85));
      U.shadow(c, s.x, G, s.y, 26);
      U.man(c, s.x, G - s.y, {
        air: s.air,
        run: s.air ? null : s.x * 0.08,
        cape: s.air ? [-11, 18 + U.clamp(s.v / 24, -18, 6)] : [-14, 14],
        color: on ? '#2f9478' : '#c94f5d',
      });
      const t = s.landed >= 0 ? s.landed : s.ago >= 0 ? -P.early + s.ago : null;
      const at = s.landed >= 0 ? -s.gap : -P.early;
      U.strip(c, 120, 160, 400, {
        from: -0.3,
        to: 0.12,
        now: t,
        spans:
          on && s.ago >= 0 && P.win > 0
            ? [{ a: at, b: at + P.win, color: U.C.hot, label: '記著' }]
            : [],
        marks: [
          { t: 0, color: U.C.ink, label: '落地' },
          ...(s.ago >= 0
            ? [
                {
                  t: at,
                  color: s.ok || s.landed < 0 ? U.C.good : U.C.bad,
                  label: '按跳',
                  align: 'right' as const,
                },
              ]
            : []),
        ],
      });
    },
    say: (s) =>
      s.ok
        ? ['接著跳起來了', true]
        : s.landed > 0.05 && s.ago >= 0
          ? ['按鍵被吃掉了', false]
          : [''],
    bot(s, P) {
      if (s.count > 1 || s.v > 0) return '';
      const left = (s.v + Math.sqrt(s.v * s.v + 2000 * Math.max(0, s.y))) / 1000;
      return left <= P.early + 0.004 && s.landed < 0.02 ? 'a' : '';
    },
  }),
});

export const corner = demo({
  id: 'corner',
  name: '轉角修正',
  tag: '頭只擦到一點邊，就幫忙推開',
  lanes: ['擦到就撞頭', '自動滑開'],
  look: '兩個人的頭都擦到平台的角。上面撞下來，下面被輕輕推到旁邊，繼續往上。',
  text: [
    '玩家跳的時機對了，位置只差兩三個像素，結果頭撞到角、掉下來。往上撞到角時，檢查左右幾個像素內有沒有空位，有的話就把角色挪過去，速度不變。',
    '挪的距離夠小，玩家根本看不出來，只會覺得「這樣就對了」。',
  ],
  use: '頭上有平台的關卡。同樣的想法還能用在衝刺擦到平台邊緣、走過一格寬的小洞。',
  trap: [
    '只看目的地有沒有空位，沒檢查中間，會穿過薄牆。',
    '照抄別的遊戲的像素數字：要照自己角色的寬度換算。',
    '推太多，角色看起來像被瞬間移動。',
  ],
  signs: ['跳上去時頭一直卡到邊', '只差一點點就掉下去，很不公平'],
  params: {
    push: { label: '最多推開', min: 0, max: 16, step: 1, v: 8, unit: 'px' },
    over: { label: '擦到多少', min: 1, max: 16, step: 1, v: 5, unit: 'px' },
  },
  code: (P) => `如果 往上時頭撞到東西:
    從 1 到 ${P.push} 試每個距離 d，左右各一次:
        如果 移過去 d 之後不會撞到:
            位置.x += d      # 往上的速度不變
            結束
    往上的速度 = 0           # 真的撞到了`,
  ask: (P) =>
    `加上轉角修正：往上移動撞到天花板時，往左右逐像素試到 ${P.push} px，找到第一個不會撞到的位置就挪過去並保留往上的速度；都不行才把速度歸零。只套用在玩家身上，距離寫成可以調的數值。`,
  check: '擦到的寬度小於設定值時要能過，大於時照樣撞頭；薄牆旁邊不能穿過去。',
  keys: [
    ['l', '←'],
    ['r', '→'],
    ['a', '跳'],
  ],
  loop: 2.8,
  still: 0.74,
  init: (P) => ({ x: 300 + 9 - P.over, y: 0, v: 0, air: false, hit: 0, ok: 0, over: false }),
  make: (U) => {
    const L = 130;
    const R = 300;
    const TOP = 72;
    const LOW = 52;
    return {
      step(s, dt, P, I, on) {
        const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        s.hit = Math.max(0, s.hit - dt);
        const nx = U.clamp(s.x + d * 150 * dt, 20, 620);
        const inside = (x: number, y: number) =>
          x + 9 > L && x - 9 < R && y < TOP - 1 && y + 38 > LOW;
        if (!inside(nx, s.y)) s.x = nx;
        if (I.hit('a') && !s.air) {
          s.v = 455;
          s.air = true;
          I.snd('jump');
        }
        const under = s.x + 9 > L && s.x - 9 < R;
        if (!s.air && s.y > 0 && !under) s.air = true;
        if (!s.air) return;
        s.v -= 1050 * dt;
        const y = s.y + s.v * dt;
        if (s.v > 0 && under && s.y + 38 <= LOW + 0.01 && y + 38 > LOW) {
          const right = R + 9 - s.x;
          const left = s.x - (L - 9);
          const need = Math.min(right, left);
          if (on && need <= P.push) {
            s.x += right < left ? need + 0.01 : -need - 0.01;
            s.ok = 1;
          } else {
            s.v = 0;
            s.hit = 0.5;
            I.snd('no');
            return;
          }
        }
        s.y = y;
        if (s.v < 0 && s.y <= TOP && s.y > TOP - 14 && under) {
          s.y = TOP;
          s.v = 0;
          s.air = false;
          s.over = true;
          I.snd('land');
        } else if (s.y <= 0) {
          s.y = 0;
          s.v = 0;
          s.air = false;
          I.snd('land');
        }
      },
      draw(c, s, P, on, w, h) {
        const G = 166;
        U.stage(c, w, h, 'cave', G);
        U.land(c, L, G - TOP, R - L, TOP - LOW, 'cave', 2);
        U.coin(c, 200, G - TOP - 20, s.y * 0.02 + 0.4);
        if (on && P.push) U.box(c, R - P.push, G - LOW, P.push, 7, 2, U.alpha(U.C.hot, 0.85));
        U.shadow(c, s.x, G, s.y, 26);
        U.man(c, s.x, G - s.y, {
          face: s.x > R - 12 && s.y > 40 ? -1 : 1,
          air: s.air,
          hurt: s.hit > 0,
          sy: s.hit > 0.4 ? 0.86 : 1,
          cape: [-7, 20 + U.clamp(s.v / 26, -16, 6)],
          color: on ? '#3aa88a' : '#d0606c',
        });
        if (s.hit > 0) U.tag(c, '撞頭', s.x + 46, G - LOW - 6, U.C.bad);
        /* 放大鏡：頭和轉角 */
        const Z = 5;
        c.save();
        c.beginPath();
        c.arc(500, 84, 62, 0, U.TAU);
        c.clip();
        c.fillStyle = '#1c2230';
        c.fillRect(430, 10, 140, 150);
        const hy = 84 + (LOW - (s.y + 38)) * Z + 4;
        U.box(c, 380, 20, 120, 64, 4, '#5b667c');
        U.box(c, 380, 80, 120, 4, 0, '#8fa0bb');
        U.box(
          c,
          500 + (s.x - 9 - R) * Z,
          Math.max(-60, hy),
          18 * Z,
          200,
          14,
          on ? '#3aa88a' : '#d0606c',
        );
        if (on && P.push) U.box(c, 500 - P.push * Z, 84, P.push * Z, 10, 2, U.alpha(U.C.hot, 0.6));
        c.restore();
        U.ring(c, 500, 84, 62, '#d8dbe6', 3);
      },
      say: (s, P, on) =>
        s.over
          ? ['上去了', true]
          : s.hit > 0
            ? [`差 ${P.over} px`, false]
            : s.ok && on
              ? ['推開了', true]
              : [''],
      bot: (s, _, t) => (t > 0.45 && t < 0.6 ? 'a' : t > 0.7 && s.y > 60 && !s.over ? 'l' : ''),
    };
  },
});

export const latency = demo({
  id: 'latency',
  name: '操作延遲',
  tag: '按下去到看見反應，差多少毫秒',
  lanes: ['慢半拍', '馬上反應'],
  look: '按鈕亮起來就是按下的瞬間。看兩個人各隔多久才揮劍，再自己按按看。',
  text: [
    '幀率很高，手感還是可能很鈍。從按下按鍵到畫面改變，中間要經過讀取輸入、模擬、畫圖、螢幕，每一站都會加時間。',
    '超過 0.1 秒，多數人就會說「怪怪的」；動作遊戲會想壓在 0.05 秒以內。真的省不掉的等待（例如連線），先在本機播聲音或動作，不要什麼都不給。',
  ],
  use: '玩家每按一下都該立刻有一點反應。需要前搖的重攻擊也一樣：傷害晚一點沒關係，動作要馬上開始。',
  trap: [
    '在固定的物理步驟裡才讀按鍵，運氣不好就多等一步，甚至漏掉。',
    '用平滑（lerp）處理輸入，看起來順，其實就是延遲。',
    '前搖動作前幾格幾乎沒動，玩家以為沒按到而連按。',
  ],
  signs: ['操作感覺黏黏的、慢半拍', '玩家會忍不住連按兩下', '幀率很高但就是不跟手'],
  params: { ms: { label: '延遲多久', min: 0, max: 0.4, step: 0.01, v: 0.2, unit: '秒' } },
  code: () => `每一格:
    輸入 = 讀取按鍵()       # 越晚讀越好，同一格就用
    更新角色(輸入)
    畫圖()                  # 不要多排好幾格等著顯示`,
  ask: () =>
    '檢查從按鍵到畫面的整條路：在同一格讀取輸入並套用、不要對輸入做平滑、繪圖佇列最多排一格；按下攻擊或跳躍的同一格就要有動作或聲音，即使真正的結果晚一點才算出來。',
  check: '用手機 240 FPS 慢動作拍手指和螢幕，數按下到第一個變化的格數；動作遊戲目標 50 毫秒以內。',
  keys: [['a', '揮劍']],
  loop: 3,
  still: 0.62,
  init: () => ({ wait: [] as number[], act: 9, since: 9, seen: Number.NaN }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.act += dt;
      s.since += dt;
      if (I.hit('a')) {
        s.wait.push(on ? 0 : P.ms);
        s.since = 0;
        s.seen = Number.NaN;
      }
      s.wait = s.wait.map((t) => t - dt);
      while (s.wait.length && s.wait[0]! <= 0) {
        s.wait.shift();
        s.act = 0;
        if (Number.isNaN(s.seen)) s.seen = s.since;
        I.snd('swing');
      }
    },
    draw(c, s, _, on, w, h) {
      const G = 122;
      U.stage(c, w, h, 'castle', G);
      const lit = s.since < 0.12;
      U.box(c, 92, 66 + (lit ? 4 : 0), 74, 34, 10, lit ? U.C.hot : '#4b4f66');
      U.text(c, '按', 129, 89 + (lit ? 4 : 0), lit ? '#2a2110' : U.C.mute, 17, 'center', 700);
      const k = U.clamp(s.act / 0.11);
      const arm = s.act < 0.5 ? U.lerp(-2.4, 0.7, U.smooth(k)) : -0.3;
      if (s.act < 0.2)
        U.slash(c, 354, G - 24, 62, -2.2, U.lerp(-2.2, 0.8, k), U.C.ink, 0.7 * (1 - s.act / 0.2));
      U.shadow(c, 340, G, 0, 28);
      U.man(c, 340, G, {
        h: 50,
        arm,
        lean: s.act < 0.3 ? 0.14 : 0,
        color: on ? '#3aa88a' : '#d0606c',
      });
      const [hx, hy] = U.hand(340, G, arm, 1, 50);
      U.sword(c, hx, hy, arm, 46);
      U.strip(c, 120, 160, 400, {
        from: -0.02,
        to: 0.5,
        now: s.since < 0.5 ? s.since : null,
        spans: Number.isNaN(s.seen)
          ? []
          : [{ a: 0, b: s.seen, color: U.C.bad, label: s.seen > 0.08 ? '在等' : '' }],
        marks: [
          { t: 0, color: U.C.hot },
          ...(Number.isNaN(s.seen)
            ? []
            : [{ t: s.seen, color: on ? U.C.good : U.C.bad, label: '動了' }]),
        ],
      });
    },
    say: (s) => (Number.isNaN(s.seen) ? [''] : [`隔了 ${U.ms(s.seen)}`, s.seen < 0.1]),
    bot: (_, __, t) => (t % 1.5 > 0.4 && t % 1.5 < 0.52 ? 'a' : ''),
  }),
});

export const airControl = demo({
  id: 'air-control',
  name: '空中控制',
  tag: '跳出去之後，還能不能改變主意',
  lanes: ['跳出去就不能改', '空中可以轉向'],
  look: '兩個人都跳太遠了，途中按住往回。上面只能眼睜睜掉進刺裡。',
  text: [
    '現實裡跳起來就不能改方向，但玩家的手一直握著搖桿。給空中一部分的加速度，跳躍就從「賭一把」變成「邊飛邊修正」。',
    '給多少，就是在決定這個遊戲的個性：全部給，輕快又寬容；只給一點，每次起跳都是承諾。',
  ],
  use: '平台遊戲通常給地面的五成到八成。想要沉重、每一步都要想清楚的遊戲，就故意給很少。',
  trap: ['給滿 100%，角色會像在空中踩地板。', '放開搖桿時空中也馬上煞停，看起來像撞到牆。'],
  signs: ['跳出去就只能聽天由命', '跳過頭了救不回來'],
  params: {
    air: { label: '空中能用幾成加速', min: 0, max: 1, step: 0.05, v: 0.65 },
  },
  code: (P) => `速率 = 站在地上 ? 地面加速 : 地面加速 * ${P.air}
速度.x = 靠近(速度.x, 目標速度, 速率 * dt)`,
  ask: (P) =>
    `讓角色在空中也能改變水平方向，加速度是地面的 ${P.air} 倍；放開方向鍵時空中只慢慢減速，不要立刻停下。`,
  check: '從同一點起跳，全程按住前進和中途反向，落點要有明顯差距。',
  keys: [
    ['l', '←'],
    ['r', '→'],
    ['a', '跳'],
  ],
  loop: 2.9,
  still: 1.5,
  init: () => ({
    x: 60,
    y: 0,
    v: 0,
    vx: 0,
    air: false,
    over: 0,
    dead: false,
    trail: [] as [number, number][],
    n: 0,
  }),
  make: (U) => {
    const A = 210;
    const B = 330;
    const D = 410;
    return {
      step(s, dt, P, I, on) {
        if (s.over > 0) {
          s.over += dt;
          if (!I.auto && s.over > 0.8)
            Object.assign(s, {
              x: 60,
              y: 0,
              v: 0,
              vx: 0,
              air: false,
              over: 0,
              dead: false,
              trail: [],
            });
          return;
        }
        const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        const acc = s.air ? (on ? 2100 * P.air * (d ? 1 : 0.2) : 0) : 2100;
        s.vx = U.near(s.vx, d * 270, acc * dt);
        s.x = Math.max(16, s.x + s.vx * dt);
        const floor = s.x < A + 6 || (s.x > B - 6 && s.x < D + 6);
        if (!s.air && !floor) s.air = true;
        if (I.hit('a') && !s.air) {
          s.v = 390;
          s.air = true;
          I.snd('jump');
        }
        if (s.air) {
          s.v -= 950 * dt;
          s.y += s.v * dt;
          if (s.n++ % 5 === 0) U.push(s.trail, [s.x, s.y], 90);
          if (s.y <= 0 && s.v < 0) {
            if (floor && s.y > -14) {
              s.y = 0;
              s.v = 0;
              s.air = false;
              I.snd('land');
              if (s.x > B - 6) s.over = dt;
            } else if (s.y < -20) {
              s.over = dt;
              s.dead = true;
              I.snd('hurt');
            }
          }
        }
      },
      draw(c, s, _, on, w, h) {
        const G = 134;
        U.scene(c, w, h, 'cave', G + 20);
        U.land(c, 0, G + 24, w, h, 'cave', 9);
        U.spikes(c, A, G + 24, B - A, 16);
        U.spikes(c, D, G + 24, w - D, 16);
        U.land(c, -4, G, A + 4, h, 'cave');
        U.land(c, B, G, D - B, h, 'cave', 5);
        U.flag(c, 372, G, 0);
        for (const [x, y] of s.trail)
          U.dot(c, x, G - y - 18, 2.4, U.alpha(on ? U.C.good : U.C.bad, 0.8));
        U.man(c, s.x, G - s.y, {
          face: s.vx < -20 ? -1 : 1,
          air: s.air,
          run: !s.air && Math.abs(s.vx) > 10 ? s.x * 0.08 : null,
          hurt: s.dead,
          lean: s.air && on ? 0.12 : 0,
          color: on ? '#3aa88a' : '#d0606c',
        });
      },
      say: (s) => (s.over ? (s.dead ? ['掉進刺裡', false] : ['踩到了', true]) : ['']),
      bot(s, _, t) {
        if (s.over) return '';
        if (!s.air && s.x < 200) return t > 0.15 ? (s.x > 186 ? 'ra' : 'r') : '';
        return s.x + s.vx * 0.3 > 366 ? 'l' : s.x < 330 ? 'ra' : 'a';
      },
    };
  },
});
