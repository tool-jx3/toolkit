/** 自由試玩：把前面學到的合在一起調 */
import type { Spark } from '../kit';
import { demo } from '../types';

export const platform = demo({
  id: 'platform',
  name: '調出自己的跳躍手感',
  tag: '輕快、笨重、飄飄、滑溜，只差幾個數字',
  lanes: ['試玩'],
  look: '收集金幣，走到旗子。先玩「輕快的平台遊戲」，再換「穿盔甲的騎士」，同一關感覺完全不同。',
  text: [
    '這裡把「操作與跳躍」的每一招放在一起。換一個現成的手感，玩十秒，再一次只動一個數字，就會知道每個數字在做什麼。',
    '調的順序：先調跳多高、多久到頂（決定關卡的大小），再調落下的倍率（決定重不重），接著是加速和煞車，最後才加寬容時間和壓扁拉長。',
  ],
  use: '開始做平台動作之前，先在這裡找到喜歡的感覺，再把數字和指令交給 AI 或自己寫。',
  trap: [
    '一次改三個數字，不知道是哪個有用。',
    '關卡做好了才改跳躍高度，全部要重排。',
    '只有自己玩：你已經習慣了，請沒玩過的人試。',
  ],
  signs: ['跳躍手感不對', '想要像某個遊戲的手感', '角色輕飄飄的', '角色動起來很笨重'],
  params: {
    speed: { label: '跑多快', min: 60, max: 340, step: 10, v: 210, unit: 'px/秒' },
    up: { label: '多久加到全速', min: 0, max: 1.2, step: 0.02, v: 0.08, unit: '秒' },
    stop: { label: '多久停下來', min: 0, max: 1.6, step: 0.02, v: 0.06, unit: '秒' },
    high: { label: '跳多高', min: 40, max: 170, step: 5, v: 105, unit: 'px' },
    apex: { label: '多久跳到頂', min: 0.18, max: 1, step: 0.02, v: 0.34, unit: '秒' },
    fall: { label: '落下時重力變幾倍', min: 0.5, max: 4, step: 0.1, v: 1.7, unit: '倍' },
    cut: { label: '提早放開就跳低一點', v: 1 },
    coyote: { label: '離開邊緣還能跳', min: 0, max: 0.3, step: 0.01, v: 0.09, unit: '秒' },
    buffer: { label: '落地前先按也算', min: 0, max: 0.3, step: 0.01, v: 0.12, unit: '秒' },
    air: { label: '空中能控制幾成', min: 0, max: 1, step: 0.05, v: 0.9 },
    squash: { label: '壓扁與拉長', min: 0, max: 0.6, step: 0.05, v: 0.25 },
    dust: { label: '跑步與落地的灰塵', v: 1 },
  },
  presets: [
    { name: '輕快的平台遊戲', about: '起步快、停得住、落下重', v: {} },
    {
      name: '穿盔甲的騎士',
      about: '加速慢、跳不高、落地很沉',
      v: {
        speed: 130,
        up: 0.4,
        stop: 0.3,
        high: 60,
        apex: 0.36,
        fall: 2.6,
        air: 0.3,
        coyote: 0.05,
        buffer: 0.05,
        squash: 0.05,
        cut: 0,
      },
    },
    {
      name: '飄飄的月球',
      about: '跳很高、慢慢落下',
      v: {
        speed: 150,
        up: 0.5,
        stop: 0.6,
        high: 150,
        apex: 0.85,
        fall: 0.8,
        air: 0.6,
        squash: 0.15,
      },
    },
    { name: '在冰上', about: '停不下來', v: { speed: 230, up: 0.9, stop: 1.4, air: 0.5 } },
    {
      name: '什麼都沒調',
      about: '剛做好的原型常常長這樣',
      v: {
        speed: 180,
        up: 0,
        stop: 0,
        high: 105,
        apex: 0.72,
        fall: 1,
        cut: 0,
        coyote: 0,
        buffer: 0,
        air: 1,
        squash: 0,
        dust: 0,
      },
    },
  ],
  code: (P) => `重力 = 2 * ${P.high} / ${P.apex}²;  起跳速度 = 2 * ${P.high} / ${P.apex}
落下時: 重力 * ${P.fall}${P.cut ? '；上升中放開跳躍鍵: 速度 * 0.45' : ''}
地面: ${P.up} 秒加到 ${P.speed}，${P.stop} 秒停下；空中只有 ${Math.round(P.air * 100)}%
離開邊緣 ${P.coyote} 秒內還能跳；落地前 ${P.buffer} 秒按的也算`,
  ask: (P) =>
    `做一個 2D 平台角色控制器，手感照這組數字：最高速度 ${P.speed} px/秒，${P.up} 秒加到全速、${P.stop} 秒停下；跳躍高 ${P.high} px、${P.apex} 秒到頂（由這兩個數字算重力與起跳速度），落下時重力 ${P.fall} 倍，${P.cut ? '提早放開就把上升速度乘 0.45' : '不做長短跳'}；空中控制 ${Math.round(P.air * 100)}%；離開邊緣後 ${P.coyote} 秒內仍可跳，落地前 ${P.buffer} 秒的按鍵要記住；起跳拉長、落地壓扁 ${P.squash}。角色高 40 px，請依我的角色大小等比例換算。所有數字放在同一個可以即時調整的設定裡。`,
  check: '用尺量實際的跳躍高度與到頂時間，和設定差不到 5%；30 格與 144 格手感相同。',
  keys: [
    ['l', '←'],
    ['r', '→'],
    ['a', '跳'],
  ],
  loop: 6,
  still: 2.32,
  h: 300,
  init: () => ({
    x: 46,
    y: 258,
    vx: 0,
    vy: 0,
    ground: true,
    coyote: 0,
    buf: 9,
    face: 1,
    run: 0,
    sq: 0,
    bits: [] as Spark[],
    got: [0, 0, 0, 0, 0, 0],
    die: 9,
    win: 9,
    dust: 0,
    t: 0,
    cut: true,
    trail: [] as [number, number][],
    n: 0,
  }),
  make: (U) => {
    const G = 258;
    const PLAT = [
      [-40, G, 250],
      [280, G, 400],
      [92, 186, 84],
      [218, 142, 72],
      [350, 178, 92],
      [498, 128, 104],
    ] as const;
    const COIN = [
      [134, 158],
      [254, 112],
      [245, 212],
      [396, 148],
      [420, 218],
      [550, 98],
    ] as const;
    return {
      step(s, dt, P, I) {
        s.t += dt;
        s.die += dt;
        s.win += dt;
        U.fly(s.bits, dt);
        if (s.die < 0.5) return;
        const want = ((I.r ? 1 : 0) - (I.l ? 1 : 0)) * P.speed;
        const k = s.ground ? 1 : P.air;
        const turning = want && Math.sign(want) !== Math.sign(s.vx) && s.vx;
        const time = want ? (turning ? Math.min(P.up, P.stop) : P.up) : P.stop;
        s.vx = U.near(s.vx, want, k * (time ? (P.speed / time) * dt : 1e9));
        if (want) s.face = Math.sign(want);
        if (s.ground) s.run += (Math.abs(s.vx) * dt) / 11;
        s.x = U.clamp(s.x + s.vx * dt, 12, 628);
        s.coyote = s.ground ? 0 : s.coyote + dt;
        s.buf += dt;
        if (I.hit('a')) s.buf = 0;
        if (s.buf <= P.buffer + 1e-6 && (s.ground || s.coyote < P.coyote)) {
          s.vy = (-2 * P.high) / P.apex;
          s.ground = false;
          s.coyote = 9;
          s.buf = 9;
          s.cut = false;
          s.sq = -P.squash;
          I.snd('jump');
          if (P.dust) U.burst(s.bits, s.x, s.y, 6, { v: 90, wide: 2.6, color: '#d8e6c8', g: 120 });
        }
        const g = (2 * P.high) / (P.apex * P.apex);
        if (!s.ground) {
          if (P.cut && !I.a && s.vy < 0 && !s.cut) {
            s.vy *= 0.45;
            s.cut = true;
          }
          const was = s.y;
          s.vy = Math.min(900, s.vy + g * (s.vy > 0 ? P.fall : 1) * dt);
          s.y += s.vy * dt;
          if (s.vy > 0)
            for (const [px, py, pw] of PLAT)
              if (was <= py + 0.01 && s.y >= py && s.x > px - 7 && s.x < px + pw + 7) {
                s.y = py;
                s.ground = true;
                s.coyote = 0;
                s.sq = P.squash * U.clamp(s.vy / 420, 0.3, 1.2);
                if (P.dust)
                  U.burst(s.bits, s.x, py, Math.round(4 + s.vy / 70), {
                    v: 110,
                    wide: 2.8,
                    color: '#d8e6c8',
                    g: 160,
                  });
                s.vy = 0;
                I.snd('land', 0.6);
                break;
              }
        } else if (
          !PLAT.some(([px, py, pw]) => Math.abs(s.y - py) < 1 && s.x > px - 7 && s.x < px + pw + 7)
        ) {
          s.ground = false;
          s.vy = 0;
          s.coyote = 0;
        }
        s.sq *= Math.exp(-dt * 11);
        if (P.dust && s.ground && Math.abs(s.vx) > P.speed * 0.7 && s.run - s.dust > 3) {
          s.dust = s.run;
          U.burst(s.bits, s.x - s.face * 8, s.y, 2, { v: 40, wide: 1.6, color: '#c8d8b8', g: 60 });
        }
        COIN.forEach(([x, y], i) => {
          if (!s.got[i] && Math.abs(s.x - x) < 22 && Math.abs(s.y - 20 - y) < 32) {
            s.got[i] = s.t;
            U.burst(s.bits, x, y, 8, { color: '#ffd86a' });
            I.snd('coin');
          }
        });
        if (s.y > 330) {
          s.die = 0;
          I.snd('hurt');
          Object.assign(s, { x: 46, y: G, vx: 0, vy: 0, ground: true, trail: [] });
        }
        if (s.x > 596 && s.y === G && s.win > 3) {
          s.win = 0;
          for (let i = 0; i < 3; i++)
            U.burst(s.bits, 604, 200, 12, {
              v: 240,
              life: 0.9,
              color: [U.C.hot, U.C.good, U.C.blue][i],
            });
          I.snd('coin');
        }
        if (s.n++ % 4 === 0) U.push(s.trail, [s.x, s.y - 20], 46);
      },
      draw(c, s, _, __, w, h) {
        U.stage(c, w, h, 'forest', G);
        U.pit(c, 210, G, 70, h - G);
        for (const [x, y, W] of PLAT.slice(2)) {
          U.box(c, x, y, W, 14, 5, '#5a4230');
          U.box(c, x, y, W, 6, 3, '#8fd06a');
        }
        COIN.forEach(([x, y], i) => {
          if (!s.got[i]) U.coin(c, x, y, s.t + i, 9);
        });
        U.flag(c, 604, G, s.t, s.win < 3 ? U.C.good : U.C.hot);
        s.trail.forEach(([x, y], i) => {
          if (i % 2) U.dot(c, x, y, 2, U.alpha('#ffffff', (i / s.trail.length) * 0.5));
        });
        U.sparks(c, s.bits);
        if (s.die < 0.5 && Math.floor(s.die * 14) % 2) return;
        const under = Math.min(
          ...PLAT.filter(([x, y, W]) => y >= s.y - 1 && s.x > x - 7 && s.x < x + W + 7).map(
            ([, y]) => y,
          ),
        );
        if (under < 999) U.shadow(c, s.x, under, under - s.y, 24);
        const q = s.sq;
        U.man(c, s.x, s.y, {
          h: 42,
          face: s.face,
          run: s.ground && Math.abs(s.vx) > 12 ? s.run : null,
          air: !s.ground,
          sx: 1 + q,
          sy: 1 - q,
        });
      },
      say: (s) => [`金幣 ${s.got.filter(Boolean).length}／6`, s.got.every(Boolean) ? true : null],
      bot(s, _, t) {
        const jump = s.ground
          ? (s.x > 84 && s.x < 110 && s.y > 200) ||
            (s.x > 152 && s.x < 190 && s.y < 200) ||
            (s.x > 186 && s.x < 214 && s.y > 200) ||
            (s.x > 318 && s.x < 340 && s.y > 200) ||
            (s.x > 420 && s.x < 446 && s.y < 200) ||
            (s.x > 256 && s.x < 292 && s.y < 150)
          : s.vy < 0;
        return t < 0.3 || s.x > 604 ? '' : jump ? 'ra' : 'r';
      },
    };
  },
});

export const fight = demo({
  id: 'fight',
  name: '調出自己的打擊感',
  tag: '同一劍，可以像切豆腐，也可以像敲鐘',
  lanes: ['試玩'],
  look: '走過去揮劍。先玩「俐落的動作遊戲」，再換「什麼回饋都沒有」，打同一隻怪感覺差很多。',
  text: [
    '這裡把「打擊感」和「鏡頭」的招式放在一起。一次關掉一個，看看少了什麼；通常拿掉停頓或擊退，差別最大。',
    '調的順序：先把動作的前搖、攻擊、收招排好（決定玩起來公不公平），再加停頓和受擊反應，最後才是震動、火花、補光。音效可以打開來一起調。',
  ],
  use: '近戰動作、頭目戰、直播演出。想要冷靜、寫實的氣氛，把震動和停頓都調低。',
  trap: [
    '所有的都開到最大，打小怪也像打頭目。',
    '只調特效，動作本身的時間沒有調。',
    '閃光和震動沒有給玩家關閉的選項。',
  ],
  signs: ['打起來像在打空氣', '想要更爽快的打擊感', '攻擊太重或太輕'],
  params: {
    wind: { label: '前搖', min: 0.02, max: 0.9, step: 0.02, v: 0.1, unit: '秒' },
    cut: { label: '攻擊', min: 0.02, max: 0.3, step: 0.02, v: 0.08, unit: '秒' },
    rest: { label: '收招', min: 0.04, max: 1, step: 0.02, v: 0.2, unit: '秒' },
    step: { label: '揮劍時往前踏', min: 0, max: 60, step: 2, v: 18, unit: 'px' },
    stop: { label: '命中停頓', min: 0, max: 250, step: 5, v: 65, unit: '毫秒' },
    shake: { label: '畫面震動', min: 0, max: 24, step: 1, v: 5, unit: 'px' },
    back: { label: '擊退', min: 0, max: 220, step: 5, v: 70, unit: 'px' },
    flash: { label: '受擊閃白', v: 1 },
    sparks: { label: '火花', min: 0, max: 40, step: 1, v: 14, unit: '顆' },
    squash: { label: '敵人被打扁', min: 0, max: 0.6, step: 0.05, v: 0.3 },
    hp: { label: '敵人要打幾下', min: 1, max: 12, step: 1, v: 4, unit: '下' },
    slow: { label: '最後一擊慢動作', min: 0, max: 1, step: 0.05, v: 0.35, unit: '秒' },
  },
  presets: [
    { name: '俐落的動作遊戲', about: '出手快、停一下就走', v: {} },
    {
      name: '沉重的大劍',
      about: '前搖長、停很久、推很遠',
      v: {
        wind: 0.5,
        cut: 0.1,
        rest: 0.6,
        step: 34,
        stop: 140,
        shake: 13,
        back: 130,
        sparks: 24,
        squash: 0.45,
        hp: 2,
        slow: 0.6,
      },
    },
    {
      name: '連打的雙刀',
      about: '很快、每下都很輕',
      v: {
        wind: 0.04,
        cut: 0.05,
        rest: 0.08,
        step: 10,
        stop: 25,
        shake: 2,
        back: 18,
        sparks: 6,
        squash: 0.15,
        hp: 9,
        slow: 0.25,
      },
    },
    {
      name: '誇張的漫畫風',
      about: '什麼都開大',
      v: {
        wind: 0.2,
        cut: 0.06,
        rest: 0.3,
        step: 40,
        stop: 180,
        shake: 20,
        back: 200,
        sparks: 40,
        squash: 0.6,
        hp: 3,
        slow: 1,
      },
    },
    {
      name: '什麼回饋都沒有',
      about: '只有扣血',
      v: { stop: 0, shake: 0, back: 0, flash: 0, sparks: 0, squash: 0, slow: 0, step: 0 },
    },
  ],
  code: (P) => `按下: 前搖 ${P.wind} 秒 → 攻擊 ${P.cut} 秒（往前踏 ${P.step}）→ 收招 ${P.rest} 秒
打中的那一格:
    兩個人都停 ${P.stop} 毫秒${P.flash ? '；敵人閃白' : ''}；壓扁 ${P.squash}
    停完: 擊退 ${P.back} px、火花 ${P.sparks} 顆、震動 ${P.shake} px
最後一下: 慢動作 ${P.slow} 秒`,
  ask: (P) =>
    `做一次近戰攻擊的完整回饋，照這組數字：前搖 ${P.wind} 秒、攻擊 ${P.cut} 秒、收招 ${P.rest} 秒，攻擊時往前踏 ${P.step} px；命中時攻擊者與目標一起停 ${P.stop} 毫秒（畫面震動與粒子不停），${P.flash ? '目標閃白 0.05 秒，' : ''}壓扁 ${P.squash} 後彈回，沿攻擊方向擊退 ${P.back} px，火花 ${P.sparks} 顆，畫面震動 ${P.shake} px 並在 0.25 秒內衰減；打倒的那一下慢動作 ${P.slow} 秒。同一次揮砍對同一個目標只算一次。角色高 60 px，請等比例換算。震動、閃光、慢動作都要能在設定關閉。`,
  check: '把每一項單獨關掉各錄一段，沒玩過的人說得出哪裡不同；揮空時完全沒有停頓。',
  keys: [
    ['l', '←'],
    ['r', '→'],
    ['b', '揮劍'],
  ],
  loop: 9,
  still: 1.36,
  h: 300,
  init: (P) => ({
    x: 150,
    face: 1,
    run: 0,
    st: 0,
    k: 0,
    did: false,
    foe: 330,
    fv: 0,
    hp: P.hp,
    hurt: 9,
    dead: 0,
    stop: 0,
    shake: 9,
    amp: 0,
    slow: 0,
    bits: [] as Spark[],
    n: 0,
    t: 0,
    from: 0,
    want: false,
    side: 1,
  }),
  make: (U) => {
    const G = 236;
    return {
      step(s, raw, P, I) {
        s.t += raw;
        s.shake += raw;
        s.hurt += raw;
        U.fly(s.bits, raw * (s.slow > 0 ? 0.35 : 1));
        if (I.hit('b')) s.want = true;
        if (s.stop > 0) {
          s.stop -= raw;
          return;
        }
        s.slow -= raw;
        const dt = s.slow > 0 ? raw * 0.25 : raw;
        s.foe = U.clamp(s.foe + s.fv * dt, 40, 600);
        s.fv *= Math.exp(-dt * 9);
        if (s.dead) {
          s.dead += dt;
          if (s.dead > 0.9) {
            s.dead = 0;
            s.hp = P.hp;
            s.foe = s.x < 320 ? 470 : 170;
            s.hurt = 9;
          }
        }
        const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        if (s.st === 0) {
          if (d) {
            s.face = d;
            s.run += dt * 12;
            s.x = U.clamp(s.x + d * 170 * dt, 30, 610);
          }
          if (s.want) {
            s.st = 1;
            s.k = 0;
            s.did = false;
            s.want = false;
            s.side = -s.side;
          }
          return;
        }
        s.k += dt;
        if (s.st === 1 && s.k >= P.wind) {
          s.st = 2;
          s.k = 0;
          s.from = s.x;
          I.snd('swing');
        } else if (s.st === 2) {
          s.x = U.clamp(U.lerp(s.from, s.from + s.face * P.step, U.smooth(s.k / P.cut)), 30, 610);
          const gap = (s.foe - s.x) * s.face;
          if (!s.did && !s.dead && gap > -10 && gap < 96) {
            s.did = true;
            s.hp--;
            s.n++;
            s.hurt = 0;
            s.shake = 0;
            const last = s.hp <= 0;
            s.amp = P.shake * (last ? 1.6 : 1);
            s.stop = (P.stop / 1000) * (last ? 1.4 : 1);
            s.fv = s.face * P.back * 9 * (last ? 1.6 : 1);
            if (last) {
              s.dead = 0.001;
              s.slow = P.slow;
            }
            if (P.sparks)
              U.burst(
                s.bits,
                s.foe - s.face * 16,
                G - 30,
                Math.round(P.sparks * (last ? 1.6 : 1)),
                {
                  v: 330,
                  dir: s.face > 0 ? -0.5 : Math.PI + 0.5,
                  wide: 1.9,
                  life: 0.5,
                  color: '#ffe08a',
                  r: 3,
                },
              );
            I.snd(last || P.stop > 100 ? 'heavy' : 'hit');
          }
          if (s.k >= P.cut) {
            s.st = 3;
            s.k = 0;
          }
        } else if (s.st === 3 && s.k >= P.rest) {
          s.st = 0;
          s.k = 0;
        }
      },
      draw(c, s, P, _, w, h) {
        const e = Math.exp(-s.shake * 13) * s.amp;
        c.save();
        c.translate(Math.sin(s.shake * 92) * e, Math.cos(s.shake * 77) * e * 0.7);
        U.stage(c, w, h, 'castle', G);
        const q = P.squash * Math.exp(-s.hurt * 9) * Math.cos(s.hurt * 24);
        const gone = U.clamp(s.dead / 0.8);
        const jig = s.stop > 0 ? Math.sin(s.shake * 150) * 2.5 : 0;
        if (gone < 1) {
          U.shadow(c, s.foe, G, 0, 60 * (1 - gone));
          c.globalAlpha = 1 - gone * gone;
          U.slime(c, s.foe + jig, G + gone * 4, {
            s: 64,
            face: -s.face,
            sx: (1 + q) * (1 + gone * 0.5),
            sy: Math.max(0.05, (1 - q) * (1 - gone * 0.85)),
            mad: true,
            flat: P.flash && s.hurt < 0.06 ? '#ffffff' : undefined,
          });
          c.globalAlpha = 1;
        }
        let a = 0.9;
        let lean = 0;
        if (s.st === 1) {
          const k = U.smooth(U.clamp(s.k / Math.min(P.wind, 0.25)));
          a = U.lerp(0.9, -2.5, k);
          lean = -0.18 * k;
        } else if (s.st === 2) {
          a = U.lerp(-2.5, 0.9, U.smooth(s.k / P.cut));
          lean = 0.22;
        } else if (s.st === 3) lean = 0.22 * (1 - U.smooth(s.k / P.rest));
        const H = 66;
        U.shadow(c, s.x, G, 0, 40);
        U.man(c, s.x, G, {
          h: H,
          face: s.face,
          arm: a,
          lean,
          run: s.st === 0 && s.run % 100 ? s.run : null,
        });
        const [hx, hy] = U.hand(s.x, G, a, s.face, H);
        c.save();
        c.translate(hx, hy);
        c.scale(s.face, 1);
        U.sword(c, 0, 0, a, 64);
        c.restore();
        if (s.st === 2 || (s.st === 3 && s.k < 0.12)) {
          const k = s.st === 3 ? 1 - s.k / 0.12 : 1;
          c.beginPath();
          c.save();
          c.translate(s.x + s.face * 14, G - 36);
          c.scale(s.face, 1);
          c.arc(0, 0, 78, -2.5, a + 0.15);
          c.arc(6, 4, 50, a + 0.15, -2.5, true);
          c.closePath();
          c.fillStyle = U.alpha('#dff2ff', 0.62 * k);
          c.fill();
          c.restore();
        }
        U.sparks(c, s.bits);
        c.restore();
        if (!s.dead) U.bar(c, U.clamp(s.foe, 50, 590) - 34, G - 86, 68, 8, s.hp / P.hp, U.C.bad);
        U.strip(c, 24, 274, 592, {
          from: 0,
          to: P.wind + P.cut + P.rest,
          now: s.st === 0 ? null : s.k + (s.st > 1 ? P.wind : 0) + (s.st > 2 ? P.cut : 0),
          spans: [
            { a: 0, b: P.wind, color: U.C.hot, label: '前搖' },
            { a: P.wind, b: P.wind + P.cut, color: U.C.bad, label: '攻擊' },
            { a: P.wind + P.cut, b: P.wind + P.cut + P.rest, color: U.C.blue, label: '收招' },
          ],
        });
      },
      say: (s) => [`打中 ${s.n} 下`, null],
      bot(s) {
        const gap = s.foe - s.x;
        if (s.dead) return '';
        if (Math.abs(gap) > 78) return gap > 0 ? 'r' : 'l';
        if (gap * s.face < 0) return gap > 0 ? 'r' : 'l';
        return s.st === 0 && s.t > 0.3 ? 'b' : '';
      },
    };
  },
});
