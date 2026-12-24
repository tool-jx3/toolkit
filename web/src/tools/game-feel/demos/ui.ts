/** 介面與提示 */
import type { Spark } from '../kit';
import { demo } from '../types';

export const healthBar = demo({
  id: 'health-bar',
  name: '血條的殘影',
  tag: '先扣掉，再讓失去的那一段慢慢退',
  lanes: ['直接變短', '留一段再收'],
  look: '看血條，不要看人。上面一閃就短了，下面的黃色告訴你剛剛被打掉多少。',
  text: [
    '真正的血量要立刻扣，玩家才知道現在還剩多少。但「剛剛失去多少」同樣重要：在後面放第二條，停一下，再滑過來。連續挨打時先累積、不要一直重算，最後一次收掉，傷害看起來就很大。',
  ],
  use: '血量、耐力、頭目血條、CCFOLIA 的資源條。隨時在變的東西（例如自動回血）不用。',
  trap: [
    '連真正的血條也用動畫，玩家以為還有血其實已經死了。',
    '補血也用同樣的殘影：補血要反過來，先亮出會補到哪裡。',
  ],
  signs: ['不知道自己掉了多少血', '挨打沒有感覺', '血條變短看不出來'],
  params: {
    hold: { label: '停多久', min: 0, max: 1.5, step: 0.05, v: 0.45, unit: '秒' },
    pull: { label: '收回的速度', min: 0.1, max: 3, step: 0.1, v: 0.8, unit: '條/秒' },
    jolt: { label: '血條震動', min: 0, max: 12, step: 1, v: 6, unit: 'px' },
  },
  code: (P) => `受傷時:
    血量 -= 傷害            # 前面那條立刻變短
    停留 = ${P.hold}
每一格:
    停留 -= dt
    如果 停留 <= 0: 殘影 = 靠近(殘影, 血量, ${P.pull} * dt)`,
  ask: (P) =>
    `血條改成兩層：前層立刻等於血量，後層（淺色）在最後一次受傷後停 ${P.hold} 秒，再以每秒 ${P.pull} 條的速度追上；連續受傷會重設停留時間。受傷瞬間血條水平震動 ${P.jolt} px、0.15 秒內衰減。使用不受時間暫停影響的時間，並提供關閉震動的選項。`,
  check: '連續打三下，殘影累積到最後才一起收；死亡時前層已經是 0。',
  loop: 5.6,
  still: 1.12,
  init: () => ({ t: 0, hp: 1, ghost: 1, hold: 0, i: 0, hurt: 9, bits: [] as Spark[] }),
  make: (U) => {
    const HITS = [
      [0.8, 0.22],
      [2.4, 0.12],
      [2.65, 0.12],
      [2.9, 0.14],
    ] as const;
    return {
      step(s, dt, P, I) {
        s.t += dt;
        s.hurt += dt;
        U.fly(s.bits, dt);
        const n = HITS[s.i];
        if (n && s.t > n[0]) {
          s.i++;
          s.hp -= n[1];
          s.hold = P.hold;
          s.hurt = 0;
          U.burst(s.bits, 326, 110, 9, { color: U.C.bad });
          I.snd('hurt');
        }
        s.hold -= dt;
        if (s.hold <= 0) s.ghost = U.near(s.ghost, s.hp, P.pull * dt);
      },
      draw(c, s, P, on, w, h) {
        const G = 150;
        U.stage(c, w, h, 'castle', G);
        U.shadow(c, 320, G, 0, 36);
        U.man(c, 320, G, {
          h: 66,
          hurt: s.hurt < 0.3,
          lean: s.hurt < 0.25 ? -0.3 : 0,
          flat: s.hurt < 0.05 ? '#ffffff' : undefined,
        });
        U.sparks(c, s.bits);
        const j = on ? Math.sin(s.hurt * 80) * P.jolt * Math.exp(-s.hurt * 14) : 0;
        const x = 120 + j;
        U.box(c, x - 5, 27, 410, 32, 9, '#10121c');
        U.box(c, x, 32, 400, 22, 5, '#3a2630');
        if (on) U.box(c, x, 32, 400 * s.ghost, 22, 5, '#ffe28a');
        U.box(c, x, 32, 400 * s.hp, 22, 5, '#e84a5c');
        U.box(c, x, 32, 400 * s.hp, 7, 4, '#ff8f99');
      },
      say: (s, _, on) =>
        s.i
          ? on && s.ghost > s.hp + 0.01
            ? [`剛剛失去 ${Math.round((s.ghost - s.hp) * 100)}`, true]
            : [`剩 ${Math.round(s.hp * 100)}`, null]
          : [''],
    };
  },
});

export const button = demo({
  id: 'button',
  name: '按鈕要有回應',
  tag: '碰到、按住、放開，三個時刻都要不一樣',
  lanes: ['放開才有反應', '一按就有反應'],
  look: '游標過去按下「開始」。上面按住的時候完全沒動靜，會讓人再按一次。',
  text: [
    '按鈕至少有四種樣子：平常、碰到、按住、不能按。最重要的是按住：手指按下的那一格就要往下沉，因為真正的動作要等放開才發生。',
    '放開後用一點點彈回來的動作。縮放只要 4～6%，大了反而像玩具。',
  ],
  use: '所有可以按的東西，包括手機。手機沒有「碰到」這個狀態，所以按住更重要。',
  trap: [
    '按下就執行，手指滑開也沒辦法反悔。',
    '動畫沒播完就不能按下一個。',
    '不能按的按鈕沒有說為什麼。',
  ],
  signs: ['不確定有沒有按到', '玩家一直重複按', '介面感覺很死'],
  params: {
    press: { label: '按住時縮小', min: 0, max: 0.2, step: 0.01, v: 0.06 },
    time: { label: '變化要多久', min: 0, max: 0.4, step: 0.02, v: 0.08, unit: '秒' },
    pop: { label: '放開的彈跳', min: 0, max: 0.3, step: 0.01, v: 0.08 },
  },
  code: (P) => `碰到: 變亮；大小 1.03
按下: 這一格就縮小 ${P.press}（${P.time} 秒）、往下沉、「喀」一聲
在按鈕上放開: 執行；彈一下 ${P.pop}
滑出去才放開: 取消，不執行`,
  ask: (P) =>
    `做一個共用的按鈕元件，狀態有平常、碰到、按住、鍵盤焦點、停用。按下的同一格就縮小 ${P.press} 並改變陰影（${P.time} 秒內），在按鈕內放開才執行，滑出取消；放開時彈跳 ${P.pop}。滑鼠、觸控、鍵盤、手把共用同一套；減少動態時只換顏色。`,
  check: '用手機慢動作錄影：手指碰到到畫面變化不超過 0.1 秒；滑出按鈕再放開不會執行。',
  tap: '點按鈕看看',
  loop: 3.6,
  still: 1.24,
  init: () => ({
    t: 0,
    mx: 520,
    my: 150,
    over: false,
    down: false,
    s: 1,
    up: 9,
    go: 0,
    wait: 0,
    tap: 0,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.up += dt;
      if (I.auto) {
        const k = U.smooth(U.clamp((s.t - 0.2) / 0.7));
        s.mx = U.lerp(520, 330, k);
        s.my = U.lerp(150, 98, k);
        const d = s.t > 1.1 && s.t < 1.5;
        if (s.down && !d) {
          s.up = 0;
          s.go++;
          I.snd('coin');
        }
        if (!s.down && d && on) I.snd('tick');
        s.down = d;
        if (s.t > 2.6) {
          const q = U.smooth(U.clamp((s.t - 2.6) / 0.7));
          s.mx = U.lerp(330, 520, q);
          s.my = U.lerp(98, 150, q);
        }
      } else {
        if (I.at) {
          s.mx = I.at.x;
          s.my = I.at.y;
        }
        if (I.click && Math.abs(s.mx - 320) < 110 && Math.abs(s.my - 88) < 34) {
          s.tap = 0.13;
          if (on) I.snd('tick');
        }
        if (s.tap > 0) {
          s.tap -= dt;
          s.down = s.tap > 0;
          if (!s.down) {
            s.up = 0;
            s.go++;
            I.snd('coin');
          }
        }
      }
      s.over = Math.abs(s.mx - 320) < 110 && Math.abs(s.my - 88) < 34;
      const want = s.down ? 1 - P.press : s.over ? 1.03 : 1;
      s.s = P.time ? U.near(s.s, want, (Math.max(P.press, 0.03) / P.time) * dt) : want;
    },
    draw(c, s, P, on, w, h) {
      U.stage(c, w, h, 'night', 164);
      const k = on ? s.s + P.pop * Math.exp(-s.up * 9) * Math.sin(s.up * 26) : 1;
      const sink = on && s.down ? 5 : 0;
      c.save();
      c.translate(320, 88 + sink);
      c.scale(k, k);
      U.box(c, -110, -30 + (on ? 8 - sink : 0), 220, 64, 14, on ? '#8a4a1c' : '#c4772c');
      U.box(
        c,
        -110,
        -34,
        220,
        64,
        14,
        on && s.over && !s.down ? '#ffb457' : on && s.down ? '#e08a34' : '#f09a3e',
      );
      if (on) U.box(c, -102, -29, 204, 6, 3, '#ffffff55');
      U.text(c, '開始冒險', 0, 7, '#3a1c08', 26, 'center', 700);
      c.restore();
      if (s.up < 0.5) {
        if (on) U.ring(c, 320, 88, 70 + s.up * 180, U.alpha('#ffd28a', 1 - s.up * 2), 4);
        U.tag(c, '開始了', 320, 30, U.C.good, 16);
      }
      if (s.down) U.tag(c, '按住中', 320, 150, U.C.hot, 14);
      U.poly(
        c,
        [
          [s.mx, s.my],
          [s.mx, s.my + 23],
          [s.mx + 6, s.my + 18],
          [s.mx + 10, s.my + 27],
          [s.mx + 14, s.my + 25],
          [s.mx + 10, s.my + 16],
          [s.mx + 17, s.my + 16],
        ],
        '#ffffff',
        '#10121c',
      );
    },
    say: (s, _, on) => (s.down ? (on ? ['按下去了', true] : ['……有按到嗎？', false]) : ['']),
  }),
});

export const numbers = demo({
  id: 'numbers',
  name: '傷害數字',
  tag: '跳出來、停一下、再消失，而且不要疊在一起',
  lanes: ['全部寫在同一個地方', '彈出、散開、暴擊放大'],
  look: '連續打五下。上面的數字疊成一團看不懂，下面每一個都讀得到，暴擊一眼就認得出來。',
  text: [
    '數字要出現得快（0.1 秒內彈到最大）、停得夠久（至少 0.4 秒看得完）、走得輕。每一個給不同的方向，或同一個目標的就加總成一個。',
    '重點是分級：普通的小、暴擊的大而且顏色不同。如果每個都很大，就等於沒有重點。',
  ],
  use: '有數值成長的遊戲、CCFOLIA 的傷害演出。追求沉浸感的遊戲可以不放，用動作和聲音表達。',
  trap: ['一秒一百個數字，畫面全是字。同一個目標合併。', '描邊太細，在亮的背景看不見。'],
  signs: ['傷害數字疊在一起', '不知道有沒有暴擊', '畫面都是數字'],
  params: {
    pop: { label: '彈出多大', min: 1, max: 2.5, step: 0.1, v: 1.5, unit: '倍' },
    life: { label: '停留多久', min: 0.2, max: 2, step: 0.1, v: 0.9, unit: '秒' },
    wide: { label: '散開多寬', min: 0, max: 120, step: 5, v: 60, unit: 'px' },
  },
  code: (P) => `大小: 0 → ${P.pop} 倍（0.08 秒）→ 1 倍（0.12 秒）
位置: 目標頭上 + 左右輪流 ${P.wide} px，往上拋、落下一點
最後 25% 的時間淡出（總共 ${P.life} 秒）
暴擊: 1.6 倍大、換顏色、晚一點消失`,
  ask: (P) =>
    `傷害數字用物件池：0.08 秒彈到 ${P.pop} 倍再回到 1 倍，左右交替散開 ${P.wide} px，停留 ${P.life} 秒後淡出。暴擊放大 1.6 倍並改顏色與加驚嘆號（不只靠顏色）。同一目標 0.1 秒內的多次傷害合併。文字要有深色描邊，並提供關閉與大小選項。`,
  check: '一秒打十下，每個數字都看得清楚；沒有每次都新建文字物件。',
  loop: 4,
  still: 1.72,
  init: () => ({
    t: 0,
    i: 0,
    list: [] as { v: number; at: number; crit: boolean; i: number }[],
    hurt: 9,
  }),
  make: (U) => ({
    step(s, dt, _, I) {
      s.t += dt;
      s.hurt += dt;
      if (s.i < 6 && s.t > 0.5 + s.i * 0.24) {
        const crit = s.i === 4;
        s.list.push({
          v: crit ? 188 : 34 + Math.floor(U.hash(s.i, 61) * 40),
          at: s.t,
          crit,
          i: s.i,
        });
        s.i++;
        s.hurt = 0;
        I.snd(crit ? 'heavy' : 'hit');
      }
    },
    draw(c, s, P, on, w, h) {
      const G = 154;
      U.stage(c, w, h, 'forest', G);
      U.shadow(c, 320, G, 0, 66);
      const q = Math.exp(-s.hurt * 12);
      U.slime(c, 320, G, {
        s: 60,
        face: -1,
        sx: 1 + q * 0.2,
        sy: 1 - q * 0.2,
        mad: true,
        flat: s.hurt < 0.04 ? '#ffffff' : undefined,
      });
      for (const n of s.list) {
        const a = s.t - n.at;
        const life = on ? P.life * (n.crit ? 1.4 : 1) : 0.9;
        if (a > life) continue;
        if (!on) {
          U.text(c, String(n.v), 320, 74 - a * 14, '#ffffff', 24, 'center', 700);
          continue;
        }
        const k =
          a < 0.08
            ? U.lerp(0.2, P.pop, a / 0.08)
            : U.lerp(P.pop, 1, U.smooth(U.clamp((a - 0.08) / 0.12)));
        const side = n.crit ? 0 : ((n.i % 2) * 2 - 1) * (0.7 + 0.5 * U.hash(n.i, 62));
        const x = 320 + side * P.wide * U.smooth(U.clamp(a / 0.35));
        const y =
          (n.crit ? 86 : 96 - (n.i % 3) * 14) -
          24 * U.smooth(U.clamp(a / 0.25)) +
          10 * U.clamp((a - 0.25) / life);
        const size = (n.crit ? 40 : 24) * k;
        c.globalAlpha = U.clamp((life - a) / (life * 0.25));
        c.font = `700 ${size}px system-ui, "Noto Sans TC", sans-serif`;
        c.textAlign = 'center';
        c.lineJoin = 'round';
        c.lineWidth = n.crit ? 8 : 6;
        c.strokeStyle = '#1a1026';
        const str = n.crit ? `${n.v}!` : String(n.v);
        c.strokeText(str, x, y);
        c.fillStyle = n.crit ? '#ffcf3f' : '#ffffff';
        c.fillText(str, x, y);
        c.globalAlpha = 1;
      }
    },
  }),
});

export const notColor = demo({
  id: 'not-color',
  name: '不要只靠顏色',
  tag: '紅綠分不出來的人，也要看得懂',
  lanes: ['只用顏色分', '加上形狀和符號'],
  look: '右半邊是紅綠色盲看到的樣子。上面的敵我變成一樣，下面還是分得出來。',
  text: [
    '大約每 12 個男生就有 1 個分不清紅色和綠色。只用顏色分敵我、分藥水、分成功失敗，他們就玩不下去；在太陽下看手機的人也是。',
    '每個用顏色表達的東西，再加上第二種線索：形狀、圖示、文字、位置、花紋。把畫面變成黑白還看得懂，就過關。',
  ],
  use: '敵我、稀有度、血量狀態、地圖標記、直播的投票。純裝飾的顏色不用。',
  trap: [
    '做了「色盲模式」卻藏在很深的選單。預設就兩種線索都給最省事。',
    '把整個畫面換色，反而更難看。',
  ],
  signs: ['有人分不出敵我', '紅綠看起來一樣', '在手機上看不清楚標記'],
  params: {
    sim: { label: '模擬的強度', min: 0, max: 1, step: 0.05, v: 1 },
    split: { label: '從哪裡開始', min: 0, max: 1, step: 0.05, v: 0.5 },
  },
  code: () => `每一種狀態 = 顏色 + 形狀 + 文字
敵人: 紅、尖的外框、「！」
同伴: 藍綠、圓的外框、盾牌
檢查: 把畫面轉成黑白，還分得出來嗎？`,
  ask: () =>
    `列出遊戲裡所有只靠顏色區分的資訊（敵我、稀有度、狀態、可不可以按），替每一項加上形狀、圖示或文字，並改用色盲也分得開的配色（例如藍對橘）。文字與背景的對比至少 4.5：1。加一個除錯選項，可以把畫面切換成黑白與三種色盲模擬。`,
  check: '黑白截圖給沒玩過的人看，能說出誰是敵人。',
  loop: 6,
  still: 2,
  init: () => ({ t: 0 }),
  make: (U) => {
    /** 紅綠色盲（第二型）的近似 */
    const sim = (hex: string, k: number) => {
      const v = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
      const m = [
        0.625 * v[0]! + 0.375 * v[1]!,
        0.7 * v[0]! + 0.3 * v[1]!,
        0.3 * v[1]! + 0.7 * v[2]!,
      ];
      return `#${m
        .map((x, i) =>
          Math.round(U.lerp(v[i]!, x, k))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')}`;
    };
    return {
      step(s, dt) {
        s.t += dt;
      },
      draw(c, s, P, on, w, h) {
        const half = (k: number) => {
          const col = (x: string) => sim(x, k);
          U.box(c, 0, 0, w, h, 0, col('#4a4438'));
          for (let j = 0; j < 5; j++)
            for (let i = 0; i < 16; i++)
              if ((i + j) % 2) U.box(c, i * 40, j * 40, 40, 40, 0, col('#524b3d'));
          for (let i = 0; i < 14; i++) {
            const foe = U.hash(i, 81) > 0.5;
            const x = 34 + (i % 7) * 95 + Math.sin(s.t * 0.9 + i * 2) * 10;
            const y = 50 + Math.floor(i / 7) * 82 + Math.cos(s.t * 0.7 + i) * 8;
            const base = foe ? (on ? '#e0503c' : '#c8503c') : on ? '#3aa0d8' : '#6f9a34';
            c.beginPath();
            c.ellipse(x, y + 20, 19, 6, 0, 0, U.TAU);
            c.fillStyle = '#00000044';
            c.fill();
            if (on && foe)
              U.poly(
                c,
                [
                  [x, y - 25],
                  [x + 25, y],
                  [x, y + 25],
                  [x - 25, y],
                ],
                col('#ffffff'),
                col(base),
              );
            else U.dot(c, x, y, 20, on ? '#ffffff' : col(base));
            if (on && !foe) U.dot(c, x, y, 17, col(base));
            if (on && foe)
              U.poly(
                c,
                [
                  [x, y - 20],
                  [x + 20, y],
                  [x, y + 20],
                  [x - 20, y],
                ],
                col(base),
              );
            if (!on) U.dot(c, x - 5, y - 6, 5, '#ffffff44');
            else if (foe) U.text(c, '!', x, y + 8, '#ffffff', 24, 'center', 700);
            else
              U.poly(
                c,
                [
                  [x - 8, y - 8],
                  [x + 8, y - 8],
                  [x + 7, y + 3],
                  [x, y + 10],
                  [x - 7, y + 3],
                ],
                '#ffffff',
              );
          }
        };
        half(0);
        const X = w * P.split;
        c.save();
        c.beginPath();
        c.rect(X, 0, w - X, h);
        c.clip();
        half(P.sim);
        c.restore();
        U.line(
          c,
          [
            [X, 0],
            [X, h],
          ],
          '#ffffff',
          2,
        );
        if (P.split > 0.18) U.tag(c, '一般', X - 32, 16, U.C.ink, 13);
        if (P.split < 0.82) U.tag(c, '紅綠色盲', X + 46, 16, U.C.ink, 13);
      },
      say: (_, __, on) => (on ? ['形狀也不同', true] : ['右邊分得出敵我嗎？', false]),
    };
  },
});

export const reach = demo({
  id: 'reach',
  name: '按鈕的大小和距離',
  tag: '越小越遠，按得越久',
  lanes: ['小小的、在角落', '夠大、靠近拇指'],
  look: '拇指在兩個按鈕之間來回按。上面一直按歪，下面又快又準。',
  text: [
    '按到一個東西要多久，看距離和大小：距離變兩倍、大小也變兩倍，時間差不多。所以常用的要大、要近，靠著螢幕邊緣也有幫助。',
    '手指按下去的範圍大約 44 px，圖示可以小，但可以按的範圍不能小。兩個按鈕之間留空隙，危險的按鈕離常用的遠一點。',
  ],
  use: '手機介面、OBS 控制台、CCFOLIA 的快速按鈕、戰鬥中的技能鈕。',
  trap: ['用滑鼠測試覺得沒問題，手機上根本按不到。', '「刪除」就放在「儲存」旁邊。'],
  signs: ['手機上一直按錯', '按鈕很難點', '常用的功能要找很久'],
  params: {
    size: { label: '按鈕多大', min: 20, max: 100, step: 2, v: 64, unit: 'px' },
    gap: { label: '離多遠', min: 60, max: 440, step: 10, v: 130, unit: 'px' },
  },
  code: (P) => `按到的時間 ≈ 0.1 + 0.15 * log2(距離 / 大小 + 1)
這一組: 距離 ${P.gap}、大小 ${P.size} → 約 ${(0.1 + 0.15 * Math.log2(P.gap / P.size + 1)).toFixed(2)} 秒`,
  ask: (P) =>
    `檢查所有可以按的東西：觸控範圍至少 44×44 px（圖示可以小，範圍要大），常用的做到約 ${P.size} px 並放在螢幕下方拇指可及處，彼此至少隔 8 px，刪除類的遠離常用的。按鈕要避開手機的瀏海與底部手勢區。輸出一張清單列出太小或太近的。`,
  check: '單手拿手機、不看螢幕按常用鈕二十次，按錯不超過一次。',
  loop: 7,
  still: 3.3,
  init: () => ({
    t: 0,
    k: 0,
    a: 0,
    x: 320,
    y: 90,
    fx: 320,
    fy: 90,
    tx: 320,
    ty: 90,
    ok: 0,
    miss: 0,
    pop: 9,
    hit: true,
    i: 0,
  }),
  make: (U) => {
    const at = (i: number, P: { size: number; gap: number }, on: boolean) => {
      const g = on ? P.gap : 420;
      return [320 + (i % 2 ? 1 : -1) * (g / 2), on ? 100 : i % 2 ? 44 : 136] as const;
    };
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        s.pop += dt;
        s.a -= dt;
        const size = on ? P.size : 24;
        if (s.a <= 0) {
          if (s.i > 0) {
            const [bx, by] = at(s.i - 1, P, on);
            s.hit = Math.hypot(s.tx - bx, s.ty - by) < size / 2 + 3;
            s.pop = 0;
            if (s.hit) s.ok++;
            else s.miss++;
            I.snd(s.hit ? 'tick' : 'no');
          }
          const [x, y] = at(s.i, P, on);
          s.fx = s.x;
          s.fy = s.y;
          const err = 21;
          s.tx = x + (U.hash(s.i, 95) - 0.5) * 2 * err;
          s.ty = y + (U.hash(s.i, 96) - 0.5) * 2 * err;
          const d = Math.hypot(x - s.fx, y - s.fy);
          s.k = 0.16 + 0.15 * Math.log2(d / size + 1);
          s.a = s.k;
          s.i++;
        }
        const q = U.smooth(1 - s.a / s.k);
        s.x = U.lerp(s.fx, s.tx, q);
        s.y = U.lerp(s.fy, s.ty, q);
      },
      draw(c, s, P, on, w, h) {
        U.box(c, 0, 0, w, h, 0, '#262b3a');
        U.box(c, 60, -20, 520, 220, 26, '#10121c');
        U.box(c, 70, -20, 500, 210, 18, '#34507a');
        const size = on ? P.size : 24;
        for (let i = 0; i < 2; i++) {
          const [x, y] = at(i, P, on);
          const now = (s.i - 1) % 2 === i;
          U.box(c, x - size / 2, y - size / 2, size, size, size * 0.28, now ? U.C.hot : '#7a9acb');
          if (i) U.sword(c, x - size * 0.2, y + size * 0.2, -0.8, size * 0.6);
          else
            U.poly(
              c,
              [
                [x - size * 0.24, y - size * 0.24],
                [x + size * 0.24, y - size * 0.24],
                [x + size * 0.2, y + size * 0.08],
                [x, y + size * 0.3],
                [x - size * 0.2, y + size * 0.08],
              ],
              '#ffffff',
            );
        }
        if (s.pop < 0.3) {
          U.ring(
            c,
            s.fx,
            s.fy,
            10 + s.pop * 80,
            U.alpha(s.hit ? U.C.good : U.C.bad, 1 - s.pop / 0.3),
            4,
          );
          if (!s.hit) U.tag(c, '沒按到', s.fx, s.fy - 30, U.C.bad, 13);
        }
        c.save();
        c.translate(s.x, s.y);
        c.rotate(-0.42);
        U.box(c, -17, -14, 34, 150, 17, '#00000033');
        U.box(c, -16, -18, 32, 150, 16, '#f0bd94');
        U.box(c, -10, -14, 20, 19, 9, '#ffe2cc');
        c.restore();
      },
      say: (s) => [`按到 ${s.ok} 次，按歪 ${s.miss} 次`, s.ok + s.miss < 2 ? null : !s.miss],
    };
  },
});
