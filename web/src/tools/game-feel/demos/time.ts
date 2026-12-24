/** 時間與碰撞 */
import type { Spark } from '../kit';
import { demo } from '../types';

export const delta = demo({
  id: 'delta',
  name: '每秒走多遠，不是每格走多遠',
  tag: '乘上 dt，快慢電腦才一樣',
  lanes: ['每格 +4', '速度 × dt'],
  look: '同樣的遊戲在三台電腦上跑：60、30、會卡頓的。上面三個人跑出不同的距離。',
  text: [
    '「每一格往右 4 px」在 60 格的電腦一秒走 240，在 30 格的手機只走 120。把速度寫成「每秒 240 px」，每一格再乘上這一格花的秒數 dt。',
    '卡住很久之後，dt 會變得很大，一步就飛出去。所以 dt 也要有上限。',
  ],
  use: '所有會動的東西：位置、計時、冷卻、動畫、淡入淡出。回合制的規則不用。',
  trap: [
    '速度乘了 dt，加速度忘了乘。',
    '瞬間的力（跳躍初速）反而不用乘。',
    '平滑跟隨寫成「每格靠近 10%」，還是會跟著幀率變。',
  ],
  signs: ['不同電腦上速度不一樣', '手機上角色變慢', '一卡頓就飛出去'],
  params: {
    speed: { label: '速度', min: 60, max: 400, step: 10, v: 150, unit: 'px/秒' },
    slow: { label: '慢的那台', min: 5, max: 55, step: 5, v: 30, unit: '格/秒' },
  },
  code: (P) => `每一格:
    dt = 最小(這一格花的秒數, 0.1)
    x += ${P.speed} * dt`,
  ask: (P) =>
    `檢查所有每格更新的程式，把「每格加固定值」改成「每秒的值 × dt」（例如移動 ${P.speed} px/秒）；加速度、計時器、冷卻、淡入淡出都要改，瞬間速度不用乘。平滑跟隨改用 1-exp(-k·dt)。dt 上限 0.1 秒。用 30、60、144 格各跑一次測試。`,
  check: '30 格和 144 格各跑十秒，位置的差小於 1%。',
  loop: 3.6,
  still: 3,
  init: () => ({ t: 0, x: [30, 30, 30], left: [0, 0, 0], f: [0, 0, 0] }),
  make: (U) => {
    const span = (i: number, f: number, slow: number) =>
      i === 0 ? 1 / 60 : i === 1 ? 1 / slow : f % 9 === 8 ? 0.28 : 1 / 60;
    return {
      step(s, dt, P, _, on) {
        s.t += dt;
        if (s.t > 3.2) return;
        for (let i = 0; i < 3; i++) {
          s.left[i]! += dt;
          const d = span(i, s.f[i]!, P.slow);
          if (s.left[i]! >= d - 1e-9) {
            s.left[i]! -= d;
            s.f[i]!++;
            s.x[i]! += on ? P.speed * d : P.speed / 60;
          }
        }
      },
      draw(c, s, P, on, w, h) {
        U.stage(c, w, h, 'snow', 0);
        for (let i = 0; i < 3; i++) {
          const y = 52 + i * 54;
          U.box(c, 0, y, w, 6, 0, i % 2 ? '#b7cfe0' : '#c7dcea');
          U.line(
            c,
            [
              [30, y],
              [Math.min(s.x[i]!, w), y],
            ],
            on ? U.C.good : U.C.bad,
            5,
          );
          const x = Math.min(s.x[i]!, w - 20);
          U.man(c, x, y, { h: 40, run: x / 11, color: ['#4f8fe0', '#e08a3a', '#9a6ad0'][i] });
          U.tag(
            c,
            i === 0 ? '60 格' : i === 1 ? `${P.slow} 格` : '會卡頓',
            596,
            y - 14,
            U.C.ink,
            13,
          );
        }
      },
      say(s) {
        const d = Math.round(Math.max(...s.x) - Math.min(...s.x));
        return [`差了 ${d} px`, s.t < 1 ? null : d < 45];
      },
    };
  },
});

export const fixed = demo({
  id: 'fixed',
  name: '固定步長加補間',
  tag: '物理照自己的節拍算，畫面在中間補',
  lanes: ['算到哪、畫到哪', '畫在兩步之間'],
  look: '物理一秒只算十幾次。上面的球一頓一頓，下面用同樣的計算，看起來很滑順。',
  text: [
    '物理用固定的時間算，結果才穩定、可以重播、連線才對得上。但螢幕的更新和物理的節拍對不齊，直接畫就會抖。',
    '把上一步和這一步的位置都留著，畫的時候依「過了幾成」取中間。代價是畫面慢了一步，所以物理的頻率不要太低。',
  ],
  use: '有物理、有連線、要重播的遊戲。Unity 的 Rigidbody 有現成的 Interpolate，Godot 在專案設定裡打開物理插值。',
  trap: [
    '瞬間移動也被補間，看到人從地圖這頭滑到那頭。傳送時兩個位置要一起改。',
    '算不完還一直補算，越來越慢：一格最多補幾步。',
  ],
  signs: ['移動一頓一頓', '鏡頭跟著角色會抖', '高更新率螢幕看起來還是不順'],
  params: {
    hz: { label: '物理一秒算幾次', min: 5, max: 60, step: 1, v: 12, unit: '次' },
    cap: { label: '一格最多補幾步', min: 1, max: 10, step: 1, v: 5, unit: '步' },
  },
  code: (P) => `累積 += 最小(這一格花的秒數, 0.25)
當 累積 >= 1/${P.hz}（最多 ${P.cap} 次）:
    上一步 = 這一步
    這一步 = 算物理(1/${P.hz})
    累積 -= 1/${P.hz}
畫在: 混合(上一步, 這一步, 累積 * ${P.hz})`,
  ask: (P) =>
    `遊戲迴圈改成固定步長：物理每 1/${P.hz} 秒算一次，用累積器，一格最多補 ${P.cap} 步；算圖時用累積器剩下的比例在前後兩個狀態之間插值。傳送時同時更新兩個狀態。輸入在算圖的那一格收集，交給下一次物理。`,
  check: '物理降到 10 次仍然滑順；同樣的輸入重播兩次，最後位置完全相同。',
  loop: 4.6,
  still: 1.46,
  init: () => ({
    t: 0,
    acc: 0,
    x: 60,
    y: 40,
    vx: 210,
    vy: 0,
    px: 60,
    py: 40,
    trail: [] as [number, number][],
    n: 0,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.acc += dt;
      const d = 1 / P.hz;
      if (s.acc >= d - 1e-9) {
        s.acc -= d;
        s.px = s.x;
        s.py = s.y;
        s.vy += 620 * d;
        s.x += s.vx * d;
        s.y += s.vy * d;
        if (s.y > 128) {
          s.y = 128;
          s.vy = -330;
          I.snd('tick', 0.4);
        }
        if (s.x > 610 || s.x < 30) {
          s.vx *= -1;
          s.x = U.clamp(s.x, 30, 610);
        }
      }
      if (s.n++ % 4 === 0) {
        const k = on ? U.clamp(s.acc * P.hz) : 1;
        U.push(s.trail, [U.lerp(s.px, s.x, k), U.lerp(s.py, s.y, k)], 26);
      }
    },
    draw(c, s, P, on, w, h) {
      U.stage(c, w, h, 'lab', 144);
      s.trail.forEach(([x, y], i) => {
        U.dot(c, x, y, 13, U.alpha(on ? U.C.good : U.C.bad, 0.03 + (i / s.trail.length) * 0.16));
      });
      const k = on ? U.clamp(s.acc * P.hz) : 1;
      const x = U.lerp(s.px, s.x, k);
      const y = U.lerp(s.py, s.y, k);
      if (on) {
        U.ring(c, s.px, s.py, 15, '#ffffff66', 1.5);
        U.ring(c, s.x, s.y, 15, '#ffffff66', 1.5);
      }
      U.shadow(c, x, 144, 144 - y, 30);
      U.dot(c, x, y, 15, on ? '#4fbf8a' : '#e0606c');
      U.dot(c, x - 5, y - 5, 4.5, '#ffffffaa');
    },
    say: (_, P, on) => [on ? '物理一樣慢，畫面順' : `一秒只動 ${P.hz} 次`, on],
  }),
});

export const tunnel = demo({
  id: 'tunnel',
  name: '子彈穿牆',
  tag: '檢查走過的路，不是只看現在的位置',
  lanes: ['看現在有沒有碰到', '看中間經過了什麼'],
  look: '箭很快，牆很薄。上面的箭跳過牆，射中後面的寶箱；下面的箭插在牆上。',
  text: [
    '一秒 2400 px 的箭，每一格走 40 px，牆只有 12 px 厚：上一格在牆前面，下一格已經在後面，沒有任何一格真的「碰到」。',
    '改成檢查從上一格到這一格的線段。知道碰在哪裡，就能把箭停在牆的表面、放出火花。',
  ],
  use: '子彈、衝刺、快速揮動的武器、很薄的地板。慢慢走的角色不用。',
  trap: ['只對子彈做，玩家衝刺照樣穿牆。', '線段沒有厚度，擦邊的大火球會漏掉：線段要加上半徑。'],
  signs: ['子彈穿過牆', '衝刺卡進牆裡', '卡頓時掉到地板下面'],
  params: {
    speed: { label: '箭的速度', min: 200, max: 4000, step: 100, v: 2400, unit: 'px/秒' },
    wall: { label: '牆的厚度', min: 4, max: 80, step: 2, v: 12, unit: 'px' },
    hz: { label: '遊戲跑幾格', min: 15, max: 120, step: 5, v: 60, unit: '格/秒' },
  },
  code: (P) => `從 = 位置;  到 = 位置 + 速度 * dt     # 一格走 ${Math.round(P.speed / P.hz)} px
碰到 = 射線(從, 到, 半徑)
如果 碰到: 位置 = 碰到.點; 插在那裡
不然:     位置 = 到`,
  ask: (P) =>
    `快速移動的投射物（${P.speed} px/秒）改用連續碰撞：每格從上一個位置到新位置做有半徑的線段檢查，取最近的碰撞點，停在表面並回傳法線。玩家的衝刺也用同一個函式。引擎有內建的連續碰撞（Unity Continuous、Godot CCD、Unreal Sweep）就優先使用。`,
  check: `把幀率降到 15 格、牆改成 4 px，射一百次沒有一次穿過。`,
  loop: 4.8,
  still: 1.9,
  init: () => ({
    t: 0,
    x: 0,
    fly: false,
    acc: 0,
    i: 0,
    stuck: [] as { x: number; y: number }[],
    dots: [] as number[],
    y: 90,
    bad: 0,
    bits: [] as Spark[],
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      U.fly(s.bits, dt);
      if (!s.fly && s.i < 5 && s.t > 0.5 + s.i * 0.85) {
        s.fly = true;
        s.x = 96 + U.hash(s.i, 91) * 20;
        s.y = 78 + s.i * 11;
        s.dots = [s.x];
        s.acc = 0;
        s.i++;
        I.snd('swing');
      }
      if (!s.fly) return;
      s.acc += dt;
      if (s.acc < 1 / P.hz - 1e-9) return;
      s.acc -= 1 / P.hz;
      const a = s.x;
      const b = s.x + P.speed / P.hz;
      const W = 400;
      const stop = (x: number, bad: boolean) => {
        s.stuck.push({ x, y: s.y });
        s.dots.push(x);
        s.fly = false;
        U.burst(s.bits, x, s.y, 9, { v: 150, dir: Math.PI, wide: 2.4, color: '#ffe39a' });
        if (bad) s.bad++;
        I.snd(bad ? 'heavy' : 'hit');
      };
      const hit = on ? a <= W + P.wall && b >= W : b >= W && b <= W + P.wall;
      if (hit) return stop(W + 4, false);
      if (b >= 540) return stop(546, true);
      s.x = b;
      s.dots.push(b);
    },
    draw(c, s, P, on, w, h) {
      const G = 144;
      U.stage(c, w, h, 'castle', G);
      U.shadow(c, 70, G, 0, 30);
      U.man(c, 70, G, { h: 60, arm: -0.05 });
      c.save();
      c.translate(98, 108);
      U.line(
        c,
        [
          [-3, -26],
          [8, -12],
          [10, 0],
          [8, 12],
          [-3, 26],
        ],
        '#a0703c',
        4,
      );
      U.line(
        c,
        [
          [-3, -26],
          [-3, 26],
        ],
        '#e8e0d0',
        1.2,
      );
      c.restore();
      U.box(c, 526, G - 74, 50, 74, 4, '#8a5c38');
      U.box(c, 526, G - 74, 50, 20, 4, '#c98a4a');
      U.box(c, 546, G - 58, 10, 13, 2, '#ffd86a');
      U.box(c, 400, 36, P.wall, G - 36, 1, '#c5ccda');
      U.box(c, 400, 36, Math.min(3, P.wall), G - 36, 0, '#ffffff');
      const arrow = (x: number, y: number, col: string) => {
        U.line(
          c,
          [
            [x - 34, y],
            [x - 4, y],
          ],
          '#e8d2a8',
          3,
        );
        U.poly(
          c,
          [
            [x + 4, y],
            [x - 7, y - 5],
            [x - 7, y + 5],
          ],
          '#eef4ff',
        );
        U.poly(
          c,
          [
            [x - 36, y],
            [x - 42, y - 5],
            [x - 32, y - 4],
            [x - 28, y],
            [x - 32, y + 4],
            [x - 42, y + 5],
          ],
          col,
        );
      };
      const y = s.y;
      if (s.dots.length > 1) {
        if (on)
          U.line(
            c,
            [
              [s.dots[0]!, y],
              [s.dots.at(-1)!, y],
            ],
            U.alpha(U.C.good, 0.8),
            2,
          );
        for (const x of s.dots) U.dot(c, x, y, 4, on ? U.C.good : U.C.hot);
      }
      for (const a of s.stuck) arrow(a.x, a.y, on ? '#4f8fe0' : '#e0606c');
      if (s.fly) arrow(s.x, s.y, on ? '#4f8fe0' : '#e0606c');
      U.sparks(c, s.bits);
    },
    say: (s) =>
      s.stuck.length ? [`穿過 ${s.bad} 支，擋下 ${s.stuck.length - s.bad} 支`, !s.bad] : [''],
  }),
});

export const kind = demo({
  id: 'kind',
  name: '判定要偏心',
  tag: '對玩家有利的放大，不利的縮小',
  lanes: ['和圖一樣大', '尖刺縮小、金幣放大'],
  look: '白框是真正的判定。上面擦過尖刺的空白角落就受傷，下面擦邊沒事、金幣還會自己飛過來。',
  text: [
    '圖片是方的，裡面的東西不是。判定做成和圖一樣大，玩家會覺得「我明明沒碰到」。讓尖刺、子彈的判定小一點，金幣、可以按的東西大一點。',
    '玩家不會抱怨「怎麼這麼好拿」，但一定會記得一次冤枉的死亡。',
  ],
  use: '平台、彈幕、撿東西、觸控按鈕。對戰遊戲的角色受擊範圍要公平，大家用同一套。',
  trap: ['縮太多，看起來直接穿過去。', '自己的攻擊忘了放大，揮到了卻沒打中。'],
  signs: ['明明沒碰到卻受傷', '金幣很難吃到', '覺得遊戲不公平'],
  params: {
    bad: { label: '尖刺縮小', min: 0, max: 14, step: 1, v: 8, unit: 'px' },
    good: { label: '金幣放大', min: 0, max: 60, step: 2, v: 26, unit: 'px' },
  },
  code: (P) => `受傷 = 重疊(玩家框, 尖刺框 各邊縮 ${P.bad})
撿到 = 重疊(玩家框, 金幣框 各邊放大 ${P.good})
撿到之後: 金幣飛向玩家，碰到才加分`,
  ask: (P) =>
    `把判定和圖片分開：危險物的判定四邊各縮 ${P.bad} px，撿取物放大 ${P.good} px 並加上飛向玩家的動畫，玩家自己的受擊框也比圖小一圈。加一個除錯鍵顯示所有判定框。判定大小寫在資料裡，不要跟著圖片大小走。`,
  check: '貼著尖刺的邊緣走過不會受傷；從金幣旁邊經過就會吃到。',
  keys: [
    ['l', '←'],
    ['r', '→'],
    ['a', '跳'],
  ],
  loop: 5,
  still: 1.86,
  init: () => ({
    x: 40,
    y: 0,
    v: 0,
    ground: true,
    run: 0,
    face: 1,
    hurt: 9,
    hits: 0,
    coins: [150, 330, 520].map((x, i) => ({ x, y: 78, k: -1, i })),
    got: 0,
    t: 0,
  }),
  make: (U) => {
    const SP = [230, 420];
    const G = 142;
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        s.hurt += dt;
        const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        if (d) {
          s.face = d;
          s.run += dt * 11;
        }
        s.x = U.clamp(s.x + d * 165 * dt, 16, 624);
        if (I.hit('a') && s.ground) {
          s.v = 330;
          s.ground = false;
          I.snd('jump');
        }
        if (!s.ground) {
          s.v -= 1000 * dt;
          s.y += s.v * dt;
          if (s.y <= 0) {
            s.y = 0;
            s.ground = true;
          }
        }
        const k = on ? P.bad : 0;
        for (const x of SP)
          if (s.hurt > 0.8 && Math.abs(s.x - x) < 10 + 22 - k && s.y < 30 - k) {
            s.hurt = 0;
            s.hits++;
            I.snd('hurt');
          }
        const g = on ? P.good : 0;
        for (const q of s.coins) {
          if (q.k < 0 && Math.abs(s.x - q.x) < 20 + g && Math.abs(G - s.y - 24 - q.y) < 32 + g)
            q.k = 0;
          else if (q.k >= 0 && q.k < 1) {
            q.k += dt * 5;
            if (q.k >= 1) {
              s.got++;
              I.snd('coin');
            }
          }
        }
      },
      draw(c, s, P, on, w, h) {
        U.stage(c, w, h, 'cave', G);
        const k = on ? P.bad : 0;
        for (const x of SP) {
          U.spikes(c, x - 22, G, 44, 30);
          c.strokeStyle = '#ffffffcc';
          c.lineWidth = 1.5;
          c.setLineDash([4, 3]);
          c.strokeRect(x - 22 + k, G - 30 + k, 44 - k * 2, 30 - k);
          c.setLineDash([]);
        }
        const g = on ? P.good : 0;
        for (const q of s.coins) {
          if (q.k >= 1) continue;
          const e = Math.max(0, q.k);
          U.coin(c, U.lerp(q.x, s.x, e * e), U.lerp(q.y, G - s.y - 30, e * e), s.t, 10);
          if (q.k < 0) {
            c.strokeStyle = U.alpha(U.C.hot, 0.8);
            c.lineWidth = 1.5;
            c.setLineDash([4, 3]);
            c.strokeRect(q.x - 10 - g, q.y - 10 - g, 20 + g * 2, 20 + g * 2);
            c.setLineDash([]);
          }
        }
        U.shadow(c, s.x, G, s.y, 26);
        U.man(c, s.x, G - s.y, {
          h: 46,
          face: s.face,
          run: s.run,
          air: !s.ground,
          hurt: s.hurt < 0.3,
          flat: s.hurt < 0.06 ? '#ff6f7d' : undefined,
        });
        c.strokeStyle = '#ffffff88';
        c.lineWidth = 1.5;
        c.strokeRect(s.x - 10, G - s.y - 44, 20, 44);
      },
      say: (s) => [`受傷 ${s.hits} 次，金幣 ${s.got} 個`, s.hits ? false : s.got ? true : null],
      bot(s) {
        const n = SP.find((x) => x > s.x - 20);
        const near = n !== undefined && s.x > n - 44 && s.x < n - 20 && s.ground;
        return s.x < 610 ? (near ? 'ra' : 'r') : '';
      },
    };
  },
});
