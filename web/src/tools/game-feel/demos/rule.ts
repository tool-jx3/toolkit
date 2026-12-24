/** 機率、數值與節奏 */
import { demo } from '../types';

export const bag = demo({
  id: 'bag',
  name: '抽籤袋',
  tag: '每一輪都抽得到，運氣不會太離譜',
  lanes: ['每次重新擲', '放進袋子抽完'],
  look: '五種寶石，機率都一樣。上面會連續出同一種，下面每五顆一定各出一次。',
  text: [
    '真正的亂數會連續出現同樣的結果，人卻覺得「被針對了」。把五種各放一顆進袋子、洗牌、抽完再補滿，機率一樣，但不會很久抽不到。',
    '想要穩定又不想被看穿，就多放幾組進袋子再抽。洗牌要用正確的方法（從後面往前換），不要用「隨機排序」。',
  ],
  use: '方塊、卡牌、戰利品、隨機台詞、隨機遭遇表。真的要刺激的賭博才用純亂數。',
  trap: [
    '袋子裡只有一組，玩家會算出下一個是什麼。',
    '換袋的時候剛好連續兩個一樣：補滿後檢查第一個。',
  ],
  signs: ['一直抽到一樣的東西', '好久抽不到想要的', '隨機台詞一直重複'],
  params: {
    sets: { label: '袋子裡放幾組', min: 1, max: 6, step: 1, v: 1, unit: '組' },
    rate: { label: '抽的速度', min: 1, max: 12, step: 1, v: 6, unit: '顆/秒' },
  },
  code: (P) => `如果 袋子空了:
    袋子 = 五種各 ${P.sets} 顆
    從最後一顆往前: 和 隨機(0..自己) 交換
結果 = 袋子.拿出一顆()`,
  ask: (P) =>
    `把這個隨機選擇改成抽籤袋：每種各放 ${P.sets} 份，用 Fisher–Yates 洗牌，抽完才補滿；補滿後如果第一個和上一個相同就和後面的交換。亂數使用可指定種子的產生器，袋子的剩餘內容要能存檔。`,
  check: '抽 1000 次，兩次同一種之間最多隔多少次要符合上限；同一個種子結果相同。',
  loop: 9,
  still: 7.4,
  init: () => ({
    t: 0,
    next: 0,
    got: [] as number[],
    bag: [] as number[],
    n: [0, 0, 0, 0, 0],
    run: 0,
    worst: 0,
    gap: [0, 0, 0, 0, 0],
    k: 0,
    pop: 9,
  }),
  make: (U) => {
    const COL = ['#ff6f7d', '#ffbd4a', '#5ee29a', '#56c8ff', '#b48cff'];
    const gem = (c: CanvasRenderingContext2D, x: number, y: number, r: number, i: number) => {
      const n = [4, 3, 6, 5, 8][i]!;
      const pts = Array.from({ length: n }, (_, k) => {
        const a = (k / n) * U.TAU - Math.PI / 2;
        return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const;
      });
      U.poly(c, pts, COL[i]!);
      U.poly(
        c,
        pts.map(([a, b]) => [x + (a - x) * 0.5 - r * 0.1, y + (b - y) * 0.5 - r * 0.14] as const),
        U.mix(COL[i]!, '#ffffff', 0.45),
      );
    };
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        s.pop += dt;
        s.next -= dt;
        if (s.next > 0) return;
        s.next = 1 / P.rate;
        let g: number;
        if (on) {
          if (!s.bag.length) {
            for (let i = 0; i < P.sets * 5; i++) s.bag.push(i % 5);
            for (let i = s.bag.length - 1; i > 0; i--) {
              const j = Math.floor(U.hash(s.k++, 71) * (i + 1));
              [s.bag[i], s.bag[j]] = [s.bag[j]!, s.bag[i]!];
            }
          }
          g = s.bag.pop()!;
        } else g = Math.floor(U.hash(s.k++, 14) * 5);
        s.pop = 0;
        s.n[g]!++;
        s.gap = s.gap.map((v, i) => (i === g ? 0 : v + 1));
        s.worst = Math.max(s.worst, ...s.gap);
        U.push(s.got, g, 60);
        I.snd('tick', 0.4);
      },
      draw(c, s, _, on, w, h) {
        U.stage(c, w, h, 'dusk', 400);
        U.box(c, 14, 14, 424, 152, 8, U.alpha(U.C.bg, 0.72));
        s.got.forEach((g, i) => {
          const last = i === s.got.length - 1;
          gem(
            c,
            40 + (i % 15) * 26.6,
            36 + Math.floor(i / 15) * 36,
            last ? 10 + 7 * Math.exp(-s.pop * 14) : 10,
            g,
          );
        });
        const top = Math.max(1, ...s.n);
        s.n.forEach((n, i) => {
          const y = 40 + i * 24;
          gem(c, 470, y, 9, i);
          U.box(c, 488, y - 7, 100, 14, 4, '#ffffff14');
          U.box(c, 488, y - 7, (100 * n) / top, 14, 4, COL[i]!);
          U.text(c, String(n), 626, y + 5, U.C.ink, 14, 'right', 700);
        });
        if (on) U.text(c, `袋子裡還有 ${s.bag.length} 顆`, 462, 166, U.C.mute, 13);
      },
      say: (s) => [`最久隔了 ${s.worst} 次才抽到`, s.worst < 12],
    };
  },
});

export const pity = demo({
  id: 'pity',
  name: '保底',
  tag: '沒中的次數越多，下一次越容易中',
  lanes: ['每次都一樣機率', '越沒中越容易中'],
  look: '同時開五十個人的寶箱。上面有人開了好久還沒中，下面大家差不多時間都中了。',
  text: [
    '「平均 20 次中一次」聽起來公平，但純亂數裡有 13% 的人開 40 次還沒中，那些人會離開。保底是記住連續沒中的次數，超過一個數字後機率慢慢加，最後一定中。',
    '加了保底，平均中獎率會比標示的高。要維持原本的平均，就把基本機率調低；而且要誠實告訴玩家規則。',
  ],
  use: '稀有掉落、暴擊、線索檢定連續失敗。真錢的抽獎請先查當地的規定。',
  trap: ['換角色、換箱子時計數歸零，等於騙人。', '只在最後硬塞一個「一定中」，前面全部白開。'],
  signs: ['有人永遠抽不到', '骰運太差的玩家很沮喪', '掉寶全看運氣'],
  params: {
    base: { label: '基本機率', min: 0.01, max: 0.2, step: 0.01, v: 0.05 },
    soft: { label: '第幾次開始加', min: 1, max: 60, step: 1, v: 15, unit: '次' },
    hard: { label: '第幾次一定中', min: 5, max: 90, step: 1, v: 30, unit: '次' },
  },
  code: (P) => `n = 連續沒中的次數 + 1
如果 n < ${P.soft}: 機率 = ${P.base}
不然: 機率 = ${P.base} + (1 - ${P.base}) * (n - ${P.soft}) / (${P.hard} - ${P.soft})
如果 隨機() < 機率: 中; 沒中次數 = 0
不然: 沒中次數 += 1`,
  ask: (P) =>
    `稀有掉落加上保底：基本機率 ${P.base}，連續沒中到第 ${P.soft} 次起線性增加，第 ${P.hard} 次必中，中了就歸零。計數跟著帳號與獎池存檔，不因為重開遊戲或換箱子而歸零。寫一個模擬十萬人的測試，印出平均次數與最久次數。`,
  check: '模擬十萬人，沒有人超過上限；實際的平均機率印出來並寫在說明裡。',
  loop: 9,
  still: 7,
  init: () => ({ t: 0, n: 0, next: 0, who: Array.from({ length: 50 }, () => 0) }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.next -= dt;
      if (s.next > 0 || s.n >= 60) return;
      s.next = 0.12;
      s.n++;
      let any = false;
      s.who.forEach((v, i) => {
        if (v) return;
        const hard = Math.max(P.hard, P.soft + 1);
        const p =
          !on || s.n < P.soft ? P.base : P.base + ((1 - P.base) * (s.n - P.soft)) / (hard - P.soft);
        if (U.hash(i * 97 + s.n, 23) < p) {
          s.who[i] = s.n;
          any = true;
        }
      });
      if (any) I.snd('coin', 0.4);
    },
    draw(c, s, _, on, w, h) {
      U.stage(c, w, h, 'cave', 400);
      s.who.forEach((v, i) => {
        const x = 40 + (i % 10) * 36;
        const y = 50 + Math.floor(i / 10) * 28;
        U.box(c, x - 12, y - 18, 24, 18, 3, v ? '#6a4a2a' : '#8a5c38');
        if (v) {
          if (s.n - v < 5) U.glow(c, x, y - 14, 34, U.C.hot, 0.8);
          U.box(c, x - 12, y - 26, 24, 7, 3, '#c98a4a');
          U.poly(
            c,
            [
              [x, y - 24],
              [x + 7, y - 16],
              [x, y - 7],
              [x - 7, y - 16],
            ],
            '#7fe0ff',
          );
        } else {
          U.box(c, x - 12, y - 18, 24, 7, 3, s.n > 30 ? '#d8584a' : '#a87444');
          U.box(c, x - 2.5, y - 13, 5, 6, 1, '#ffd86a');
        }
      });
      const left = s.who.filter((v) => !v).length;
      U.box(c, 412, 18, 216, 144, 8, U.alpha(U.C.bg, 0.8));
      U.text(c, `第 ${s.n} 次`, 426, 44, U.C.ink, 18, 'left', 700);
      U.text(c, '還沒中的人', 426, 68, U.C.mute, 13);
      const pts: number[] = [];
      for (let k = 0; k <= s.n; k++) pts.push(s.who.filter((v) => !v || v > k).length / 50);
      U.graph(c, 424, 78, 192, 74, pts, {
        lo: 0,
        hi: 1,
        n: 60,
        color: on ? U.C.good : U.C.bad,
        back: false,
        width: 3,
      });
      U.text(c, `${left} 人`, 614, 68, left > 3 && s.n > 30 ? U.C.bad : U.C.ink, 16, 'right', 700);
    },
    say(s, _, on) {
      const left = s.who.filter((v) => !v).length;
      return left
        ? [`還有 ${left} 人沒中`, s.n > 32 ? false : null]
        : [`最倒楣的人開 ${Math.max(...s.who)} 次`, on ? true : null];
    },
  }),
});

export const curve = demo({
  id: 'curve',
  name: '一顆骰還是三顆骰',
  tag: '骰子越多，結果越集中在中間',
  lanes: ['一顆 20 面骰', '好幾顆加起來'],
  look: '一直擲、一直堆。上面每個數字一樣多，下面堆成一座山。',
  text: [
    '一顆 20 面骰，1 和 10 一樣常出現；三顆 6 面骰加起來，10 附近最多，3 和 18 很少見。同樣平均 10.5，感覺完全不同：一顆是命運，三顆是實力。',
    '所以修正值在三顆骰的系統裡更有份量：+2 在 1D20 永遠是多 10%，在 3D6 的中間會多 20% 以上。',
  ],
  use: '決定判定系統、傷害骰、隨機地圖的分布。想要專家很少失手，就用多顆；想要戲劇化，就用一顆。',
  trap: ['改骰子但沒改難度，中間的檢定忽然變太容易。', '「大成功 5%」在三顆骰只剩 0.5%。'],
  signs: ['專家一直失手', '每次結果都差不多很無聊', '修正值好像沒有用'],
  params: {
    dice: { label: '下面用幾顆', min: 2, max: 6, step: 1, v: 3, unit: '顆' },
    need: { label: '幾點以上算成功', min: 2, max: 20, step: 1, v: 14, unit: '點' },
  },
  code: (P) => `一顆: 結果 = 隨機(1..20)
${P.dice} 顆: 結果 = 加總(${P.dice} 次 隨機(1..面數))
成功 = 結果 + 修正 >= ${P.need}`,
  ask: (P) =>
    `把判定改成 ${P.dice} 顆骰加總，並列出每個目標值的成功率表（含 -5 到 +5 的修正）。擲骰函式可以指定種子，畫面上顯示每一顆的點數與總和，並更新所有原本以 1D20 設計的難度。`,
  check: '擲十萬次，分布和理論值的差距小於 1%；難度表跟著更新。',
  loop: 10,
  still: 9,
  init: () => ({
    t: 0,
    next: 0,
    n: Array.from({ length: 21 }, () => 0),
    all: 0,
    ok: 0,
    k: 0,
    last: 10,
  }),
  make: (U) => ({
    step(s, dt, P, _, on) {
      s.t += dt;
      s.next -= dt;
      if (s.next > 0 || s.all >= 460) return;
      s.next = 0.02;
      let v: number;
      if (on) {
        const f = 21 / P.dice;
        let q = 0;
        for (let i = 0; i < P.dice; i++) q += U.hash(s.k++, 31) * (f - 1) + 0.5;
        v = U.clamp(Math.round(q), 1, 20);
      } else v = 1 + Math.floor(U.hash(s.k++, 31) * 20);
      s.last = v;
      s.n[v]!++;
      s.all++;
      if (v >= P.need) s.ok++;
    },
    draw(c, s, P, _, w, h) {
      U.stage(c, w, h, 'lab', 156);
      for (let v = 1; v <= 20; v++) {
        const x = 24 + (v - 1) * 24;
        const ok = v >= P.need;
        U.box(c, x + 2, 20, 20, 136, 3, '#ffffff0c');
        const n = s.n[v]!;
        for (let i = 0; i < n; i++)
          U.box(
            c,
            x + 3 + (i % 3) * 6.2,
            152 - Math.floor(i / 3) * 5.6,
            5.2,
            4.6,
            1,
            ok ? U.C.good : U.C.blue,
          );
        U.text(
          c,
          String(v),
          x + 12,
          173,
          v === s.last && s.all < 460 ? U.C.hot : ok ? U.C.good : '#dfe6f2',
          13,
          'center',
          700,
        );
      }
      U.text(c, '成功率', 520, 50, U.C.mute, 14);
      U.text(
        c,
        `${s.all ? Math.round((s.ok / s.all) * 100) : 0}%`,
        520,
        86,
        U.C.good,
        32,
        'left',
        700,
      );
      U.text(c, `擲了 ${s.all} 次`, 520, 112, U.C.mute, 13);
    },
    say: (s) => [`最大或最小出現 ${s.n[1]! + s.n[20]!} 次`, null],
  }),
});

export const armor = demo({
  id: 'armor',
  name: '防禦公式',
  tag: '用除的，不要用減的',
  lanes: ['攻擊 − 防禦', '按比例減傷'],
  look: '同一把劍，打防禦越來越高的盾。上面從某個防禦開始完全打不動。',
  text: [
    '用減的很直覺，但防禦一超過攻擊就變成 0：打不動、改數值時全部崩掉。改成「傷害 × K ÷（K＋防禦）」，防禦再高也打得進去，每多一點防禦，能多撐的時間都一樣多。',
    'K 是「防禦等於多少時傷害剛好一半」，跟著等級一起長大就好。',
  ],
  use: '數值會一直成長的遊戲。數字很小、想讓人心算的桌遊，用減的反而好懂，記得留最低 1 點。',
  trap: ['好幾種減傷直接相加，加到 100% 就無敵。要用乘的。', '先四捨五入再乘，小數字全部不見。'],
  signs: ['後期敵人打不動', '疊防禦就無敵', '數值差一點就天差地遠'],
  params: {
    atk: { label: '攻擊', min: 10, max: 200, step: 5, v: 60 },
    k: { label: 'K（減一半的防禦）', min: 10, max: 300, step: 10, v: 60 },
  },
  code: (P) => `減的:   傷害 = 最大(0, ${P.atk} - 防禦)
比例的: 傷害 = ${P.atk} * ${P.k} / (${P.k} + 防禦)
最後才四捨五入，至少 1 點`,
  ask: (P) =>
    `傷害公式改成 攻擊 × K ÷（K＋防禦），K＝${P.k}（做成跟等級成長的表）。順序固定：基本 → 加總的加成 → 相乘的加成 → 暴擊 → 減傷 → 最後取整且至少 1。寫成一個純函式，並附上防禦 0～200 的傷害表測試。`,
  check: '防禦 0 到 200，傷害一路變小但不會是 0；多種減傷疊加不會到 100%。',
  loop: 7.5,
  still: 6.6,
  init: () => ({ t: 0, i: -1, dmg: [] as number[], a: 9 }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.a += dt;
      const i = Math.min(5, Math.floor((s.t - 0.4) / 1.05));
      if (s.t > 0.4 && i !== s.i) {
        s.i = i;
        s.a = 0;
        const d = i * 25;
        s.dmg.push(Math.max(on ? 1 : 0, Math.round(on ? (P.atk * P.k) / (P.k + d) : P.atk - d)));
        I.snd(s.dmg.at(-1) ? 'hit' : 'no');
      }
    },
    draw(c, s, P, on, w, h) {
      const G = 138;
      U.stage(c, w, h, 'castle', G);
      for (let i = 0; i < 6; i++) {
        const x = 110 + i * 92;
        const hot = i === s.i;
        const v = s.dmg[i];
        const shake = hot && s.a < 0.25 ? Math.sin(s.a * 90) * 4 * (v ? 1 : 0.2) : 0;
        U.box(c, x - 3, G - 34, 6, 34, 1, '#7a5a3c');
        U.poly(
          c,
          [
            [x - 20 + shake, G - 66],
            [x + 20 + shake, G - 66],
            [x + 18 + shake, G - 34],
            [x + shake, G - 16],
            [x - 18 + shake, G - 34],
          ],
          hot && s.a < 0.05 ? '#ffffff' : U.mix('#a87444', '#7f93b8', i / 5),
        );
        U.text(c, String(i * 25), x + shake, G - 38, '#ffffff', 16, 'center', 700);
        if (v !== undefined) {
          const y = hot ? G - 78 - 14 * U.smooth(s.a / 0.2) : G - 92;
          U.text(c, v ? `-${v}` : '0', x, y, v ? U.C.hot : U.C.bad, 20, 'center', 700);
          U.box(c, x - 30, G + 12, 60, 9, 4, '#00000055');
          U.box(c, x - 30, G + 12, U.clamp(v / P.atk) * 60, 9, 4, on ? U.C.good : U.C.bad);
        }
      }
      U.text(c, '防禦', 24, G - 38, U.C.ink, 14);
      const x = 66 + Math.max(0, s.i) * 92;
      const a = s.a < 0.16 ? U.lerp(-2.4, 0.4, s.a / 0.16) : s.a < 0.5 ? 0.4 : -2.2;
      U.shadow(c, x, G, 0, 26);
      U.man(c, x, G, { h: 46, arm: a });
      const [hx, hy] = U.hand(x, G, a, 1, 46);
      U.sword(c, hx, hy, a, 40);
    },
    say(s) {
      const z = s.dmg.filter((v) => !v).length;
      return z ? [`${z} 面盾完全打不動`, false] : s.dmg.length === 6 ? ['都打得進去', true] : [''];
    },
  }),
});

export const adapt = demo({
  id: 'adapt',
  name: '難度跟著玩家走',
  tag: '太難就偷偷降一點，太簡單就加一點',
  lanes: ['固定的難度曲線', '跟著表現調整'],
  look: '綠色地帶是「剛好有挑戰」。上面的玩家先覺得無聊、後來崩潰，下面大多留在地帶裡。',
  text: [
    '每個人進步的速度不同，固定的曲線只適合平均值。看最近幾次的成績（失敗次數、剩下的血），把難度往目標推一小步。',
    '調看不見的東西：敵人出手的間隔、補給的多寡。不要改玩家已經學會的規則，例如敵人的血量忽然變兩倍。一次調一點點。',
  ],
  use: '單人的動作、解謎。對戰、比分數、故意很難的遊戲不要偷偷調；給難度選項更誠實。',
  trap: [
    '只看一次失敗就大降，難度跳來跳去。',
    '玩家發現故意死掉會變簡單。',
    '沒有上下限，調到零。',
  ],
  signs: ['新手卡關就不玩了', '老手覺得太簡單', '中間突然變很難'],
  params: {
    pull: { label: '調整的力道', min: 0, max: 3, step: 0.1, v: 1.2 },
    band: { label: '剛好的範圍', min: 0.05, max: 0.3, step: 0.01, v: 0.14 },
  },
  code: (P) => `表現 = 平滑(表現, 最近一次的成績, 0.2)
差 = 表現 - 目標
如果 |差| > ${P.band}: 難度 += 差 * ${P.pull} * dt
難度 = 限制(難度, 最低, 最高)`,
  ask: (P) =>
    `加入動態難度：用最近十次遭遇的結果（存活、剩餘生命、花費時間）平滑後得到表現值，偏離目標超過 ${P.band} 才以 ${P.pull} 的速率慢慢調整難度，並限制在設計好的上下限。難度只影響敵人出手頻率與補給量，不改血量和玩家的手感；設定裡提供關閉。`,
  check: '用三種模擬玩家（新手、普通、老手）跑完整關，三條線都大多留在目標範圍。',
  loop: 12,
  still: 11.4,
  init: () => ({
    t: 0,
    skill: 0.3,
    d: 0.18,
    ok: 0,
    all: 0,
    a: [] as number[],
    b: [] as number[],
    n: 0,
  }),
  make: (U) => ({
    step(s, dt, P, _, on) {
      s.t += dt;
      if (s.t > 11.6) return;
      const k = s.t / 11.6;
      s.skill =
        0.26 + 0.42 * U.smooth(k * 1.5) + 0.05 * Math.sin(s.t * 1.7) + 0.03 * Math.sin(s.t * 4.1);
      if (!on) s.d = 0.12 + 0.85 * k * k;
      else {
        const e = s.skill + 0.04 - s.d;
        if (Math.abs(e) > P.band * 0.4) s.d = U.clamp(s.d + e * P.pull * dt, 0.05, 0.95);
      }
      s.all++;
      if (Math.abs(s.d - s.skill) < P.band) s.ok++;
      if (s.n++ % 6 === 0) {
        s.a.push(s.skill);
        s.b.push(s.d);
      }
    },
    draw(c, s, P, on, w, h) {
      U.stage(c, w, h, 'dusk', 400);
      const X = 30;
      const W = 470;
      const y = (v: number) => 166 - v * 150;
      U.box(c, 20, 10, 490, 162, 8, U.alpha(U.C.bg, 0.8));
      if (s.a.length > 1) {
        const up = s.a.map((v, i) => [X + (i / 232) * W, y(U.clamp(v + P.band))] as const);
        const dn = s.a
          .map((v, i) => [X + (i / 232) * W, y(U.clamp(v - P.band))] as const)
          .reverse();
        U.poly(c, [...up, ...dn], U.alpha(U.C.good, 0.24));
        U.line(
          c,
          s.b.map((v, i) => [X + (i / 232) * W, y(v)] as const),
          on ? U.C.hot : U.C.bad,
          3.5,
        );
      }
      const e = s.d - s.skill;
      const mood = e > P.band ? '崩潰' : e < -P.band ? '無聊' : '剛剛好';
      U.text(c, '太難', X + 4, 30, U.C.mute, 13);
      U.text(c, '太簡單', X + 4, 164, U.C.mute, 13);
      U.man(c, 574, 126, {
        h: 74,
        arm: e > P.band ? -2.6 : e < -P.band ? 1.3 : -0.3,
        lean: e < -P.band ? 0.12 : 0,
        hurt: e > P.band,
      });
      U.tag(c, mood, 574, 150, Math.abs(e) < P.band ? U.C.good : U.C.bad, 15);
    },
    say: (s) => {
      const p = s.all ? Math.round((s.ok / s.all) * 100) : 0;
      return [`剛好的時間 ${p}%`, p > 75];
    },
  }),
});

export const growth = demo({
  id: 'growth',
  name: '升級曲線',
  tag: '看「要花多久」，不要看數字有多大',
  lanes: ['每級乘 1.5', '跟著收入調整'],
  look: '每升一級要花的時間。上面後面幾級高到看不到頂，下面慢慢變長、很平順。（假設每分鐘的收入每級多 18%）',
  text: [
    '每一級需要的經驗乘 1.5 看起來很正常，十級之後就是 57 倍。玩家感覺到的是「升一級要玩幾分鐘」，所以先決定時間，再乘上每分鐘的收入，倒推需要的經驗。',
    '畫成圖就一目了然。每次改數值都重畫這張圖。',
  ],
  use: '經驗值、商店價格、跑團的成長點。短篇、一次玩完的遊戲不需要曲線。',
  trap: ['改了怪物給的經驗，沒有重算升級需求。', '每一級都多花時間，但沒有給新東西。'],
  signs: ['後期升級要刷很久', '前面升太快、後面卡住', '東西越來越買不起'],
  params: {
    mul: { label: '上面每級乘多少', min: 1.1, max: 2, step: 0.05, v: 1.5, unit: '倍' },
    first: { label: '第一級要幾分鐘', min: 1, max: 10, step: 0.5, v: 3, unit: '分' },
    more: { label: '每級多幾分鐘', min: 0, max: 3, step: 0.1, v: 0.6, unit: '分' },
  },
  code: (P) => `想花的時間(級) = ${P.first} + ${P.more} * (級 - 1)      # 先決定這個
每分鐘收入(級) = 打一隻的經驗 * 每分鐘打幾隻
需要的經驗(級) = 想花的時間 * 每分鐘收入`,
  ask: (P) =>
    `重做升級曲線：以「每級花幾分鐘」為目標，第一級 ${P.first} 分鐘、每級多 ${P.more} 分鐘，乘上該等級每分鐘的經驗收入得到需求，存成資料表而不是寫死的公式。做一個小工具把每級分鐘數與累積時數畫成圖，收入改變時自動重算。`,
  check: '圖上沒有突然跳高的一級；測試者的實際時間和表上相差不到三成。',
  loop: 7,
  still: 6,
  init: () => ({ t: 0 }),
  make: (U) => ({
    step(s, dt) {
      s.t += dt;
    },
    draw(c, s, P, on, w, h) {
      const G = 148;
      U.stage(c, w, h, 'castle', G);
      const n = 15;
      const k = s.t * 3;
      for (let i = 0; i < n; i++) {
        const g = U.smooth(U.clamp(k - i));
        if (!g) continue;
        const min = on ? P.first + P.more * i : (P.first * P.mul ** i) / 1.18 ** i;
        const top = min * 4.6;
        const H = Math.min(G - 4, top) * g;
        const x = 40 + i * 38;
        U.box(
          c,
          x,
          G - H,
          30,
          H,
          4,
          U.mix(on ? U.C.good : U.C.hot, on ? U.C.blue : U.C.bad, U.clamp(on ? i / 15 : min / 34)),
        );
        if (g > 0.95)
          U.text(
            c,
            String(Math.round(min)),
            x + 15,
            Math.max(18, G - H - 7) + (top > G - 24 ? 12 : 0),
            '#ffffff',
            13,
            'center',
            700,
          );
        U.text(c, String(i + 1), x + 15, G + 18, U.C.ink, 12, 'center');
      }
      U.text(c, '級', 26, G + 18, U.C.mute, 12, 'center');
    },
    say(_, P, on) {
      const m = on ? P.first + P.more * 14 : (P.first * P.mul ** 14) / 1.18 ** 14;
      return [`第 15 級要 ${Math.round(m)} 分鐘`, m < 25];
    },
  }),
});
