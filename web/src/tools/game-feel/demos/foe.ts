/** 敵人與 AI */
import { demo } from '../types';

export const sight = demo({
  id: 'sight',
  name: '看得到才算看到',
  tag: '視野有距離、角度，還會被牆擋住',
  lanes: ['靠近就知道', '有視野、會懷疑'],
  look: '從上面看下去。冒險者躲在牆後面走過去，上面的守衛隔著牆也發現了。',
  text: [
    '最簡單的寫法是「距離小於 5 就發現」，結果守衛隔著牆也看得到你。照順序檢查三件事：夠不夠近、在不在前方的扇形裡、中間有沒有牆。便宜的先查，貴的最後查。',
    '看到了也不要馬上抓人。先累積一條「警覺」，越近漲越快，漲滿才追；玩家就有一瞬間可以縮回去。',
  ],
  use: '潛行、守衛、巡邏的怪物。頭目戰、一開始就在打架的敵人不需要。',
  trap: [
    '只檢查玩家的中心點：躲在矮牆後面只露出頭，守衛卻看不到。',
    '警覺每一格都查射線，敵人一多就卡。一秒查 10 次、錯開時間就夠。',
    '扇形畫給玩家看的和真正用的不一樣大。',
  ],
  signs: ['敵人隔著牆看到我', '一露臉就被發現', '不知道為什麼被抓'],
  params: {
    far: { label: '看得多遠', min: 60, max: 320, step: 10, v: 210, unit: 'px' },
    wide: { label: '視野多寬', min: 20, max: 180, step: 5, v: 80, unit: '度' },
    fill: { label: '看多久才確定', min: 0, max: 2, step: 0.1, v: 0.7, unit: '秒' },
  },
  code: (P) => `一秒 10 次，每個守衛錯開:
    看得到 = 距離 < ${P.far}
         而且 夾角 < ${P.wide / 2} 度
         而且 中間沒有牆(眼睛, 玩家)
    警覺 += 看得到 ? 距離係數 / ${P.fill} * dt : -0.5 * dt
警覺 > 0.3: 停下來看;  警覺 >= 1: 追`,
  ask: (P) =>
    `重寫守衛的偵測：每秒 10 次（每個守衛錯開），依序檢查距離 ${P.far}、視角 ${P.wide} 度、從眼睛到玩家頭與身體的射線有沒有被牆擋住。看得到時累積警覺（近的快、遠的慢，約 ${P.fill} 秒到滿），看不到時慢慢下降；0.3 停下來查看，1 才開始追。加上可以畫出扇形、射線與警覺條的除錯開關。`,
  check: '躲在牆後不會被發現；只露臉半秒再縮回去，警覺會上升但不會被抓。',
  keys: [
    ['l', '←'],
    ['r', '→'],
    ['u', '↑'],
    ['d', '↓'],
  ],
  loop: 6.4,
  still: 2.2,
  h: 190,
  init: () => ({ x: 40, y: 42, ang: Math.PI, k: 0, t: 0, seen: false, caught: 0, dir: 0 }),
  make: (U) => {
    const WALLS = [
      [150, 62, 190, 14],
      [326, 62, 14, 58],
      [430, 120, 110, 14],
    ] as const;
    const GX = 420;
    const GY = 94;
    const block = (x1: number, y1: number, x2: number, y2: number) => {
      for (let i = 1; i < 40; i++) {
        const x = U.lerp(x1, x2, i / 40);
        const y = U.lerp(y1, y2, i / 40);
        if (WALLS.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h)) return true;
      }
      return false;
    };
    const cast = (a: number, far: number) => {
      for (let r = 6; r < far; r += 5) {
        const x = GX + Math.cos(a) * r;
        const y = GY + Math.sin(a) * r;
        if (WALLS.some(([p, q, w, h]) => x > p && x < p + w && y > q && y < q + h)) return r;
      }
      return far;
    };
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        if (s.caught) {
          s.caught += dt;
          if (!I.auto && s.caught > 1.2) Object.assign(s, { x: 40, y: 42, k: 0, caught: 0 });
          return;
        }
        const dx = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        const dy = (I.d ? 1 : 0) - (I.u ? 1 : 0);
        const n = Math.hypot(dx, dy) || 1;
        const nx = U.clamp(s.x + (dx / n) * 118 * dt, 14, 626);
        const ny = U.clamp(s.y + (dy / n) * 118 * dt, 14, 176);
        if (dx || dy) s.dir = Math.atan2(dy, dx);
        const solid = (x: number, y: number) =>
          WALLS.some(
            ([a, b, w, h]) => x > a - 10 && x < a + w + 10 && y > b - 10 && y < b + h + 10,
          );
        if (!solid(nx, s.y)) s.x = nx;
        if (!solid(s.x, ny)) s.y = ny;
        s.ang = Math.PI + Math.sin(s.t * 0.9) * 0.55;
        const d = Math.hypot(s.x - GX, s.y - GY);
        const a = Math.atan2(s.y - GY, s.x - GX) - s.ang;
        const off = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
        s.seen = on
          ? d < P.far && off < (P.wide * Math.PI) / 360 && !block(GX, GY, s.x, s.y)
          : d < 190;
        if (!on) s.k = s.seen ? 1 : 0;
        else
          s.k = U.clamp(
            s.k + (s.seen ? ((1.6 - d / P.far) * dt) / Math.max(0.01, P.fill) : -0.5 * dt),
          );
        if (s.k >= 1) {
          s.caught = dt;
          I.snd('hurt');
        }
      },
      draw(c, s, P, on, w, h) {
        U.box(c, 0, 0, w, h, 0, '#2b3142');
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 16; i++)
            if ((i + j) % 2) U.box(c, i * 40, j * 40, 40, 40, 0, '#30374a');
        const alert = s.k > 0.3;
        c.beginPath();
        c.moveTo(GX, GY);
        if (on) {
          const half = (P.wide * Math.PI) / 360;
          for (let i = 0; i <= 40; i++) {
            const a = s.ang - half + (i / 40) * half * 2;
            const r = cast(a, P.far);
            c.lineTo(GX + Math.cos(a) * r, GY + Math.sin(a) * r);
          }
        } else c.arc(GX, GY, 190, 0, U.TAU);
        c.closePath();
        c.fillStyle = U.alpha(s.seen ? U.C.bad : U.C.hot, 0.24);
        c.fill();
        for (const [a, b, W, H] of WALLS) {
          U.box(c, a, b + 5, W, H, 2, '#141824');
          U.box(c, a, b, W, H, 2, '#7a849c');
        }
        const token = (x: number, y: number, a: number, col: string) => {
          c.save();
          c.translate(x, y);
          c.beginPath();
          c.ellipse(2, 4, 14, 12, 0, 0, U.TAU);
          c.fillStyle = '#00000055';
          c.fill();
          c.rotate(a);
          U.dot(c, -3, 0, 13, U.mix(col, '#10121c', 0.35));
          U.dot(c, 2, 0, 10, col);
          U.dot(c, 6, 0, 5.4, '#ffdcb8');
          c.restore();
        };
        if (s.seen)
          U.line(
            c,
            [
              [GX, GY],
              [s.x, s.y],
            ],
            U.C.bad,
            1.5,
            [4, 4],
          );
        token(GX, GY, s.ang, '#c25f6a');
        token(s.x, s.y, s.dir, on ? '#3aa88a' : '#d0606c');
        U.bar(c, GX - 22, GY - 32, 44, 7, s.k, s.k > 0.99 ? U.C.bad : U.C.hot);
        if (s.caught) U.tag(c, '！', GX, GY - 48, U.C.bad, 18);
        else if (alert) U.tag(c, '？', GX, GY - 48, U.C.hot, 18);
        U.flag(c, 604, 60, s.t);
      },
      say: (s, _, on) =>
        s.caught ? ['被發現了', on ? null : false] : s.x > 585 ? ['溜過去了', true] : [''],
      bot(s) {
        if (s.caught || s.x > 600) return '';
        return s.x < 560 ? 'r' : s.y > 60 ? 'u' : 'r';
      },
    };
  },
});

export const memory = demo({
  id: 'memory',
  name: '記得最後看到的地方',
  tag: '敵人只能用「牠知道的事」行動',
  lanes: ['永遠知道你在哪', '去最後看到的地方找'],
  look: '冒險者轉過轉角、往下逃。上面的守衛直直追上來，下面的守衛走到轉角，東張西望。',
  text: [
    '最常見的作弊感：玩家明明躲好了，敵人還是直直走過來。因為程式直接讀了玩家真正的位置。',
    '把「牠知道的」另外存一份：最後看到的位置、多久以前。看不到就走去那裡，找一下，再放棄。玩家看到敵人猜錯，會覺得自己很聰明。',
  ],
  use: '任何會追人的敵人。真的要用嗅覺、魔法追蹤的怪，要讓玩家看得出來為什麼。',
  trap: [
    '追擊的程式裡還是讀了玩家的座標。',
    '看不到的下一格就放棄，轉個角就甩掉了。',
    '一大群敵人同時放棄、同時回頭。',
  ],
  signs: ['敵人永遠甩不掉', '敵人會讀心', '躲起來沒有用'],
  params: {
    keep: { label: '沒看到之後還記得多久', min: 0, max: 4, step: 0.1, v: 1.2, unit: '秒' },
    find: { label: '在那裡找多久', min: 0, max: 4, step: 0.1, v: 1.5, unit: '秒' },
  },
  code: (P) => `看到玩家: 記憶 = { 位置: 玩家.位置, 時間: 現在 }

目標 = 記憶.位置            # 不可以讀 玩家.位置
如果 走到了:
    左右看看 ${P.find} 秒
    如果 現在 - 記憶.時間 > ${P.keep} + ${P.find}: 回去巡邏`,
  ask: (P) =>
    `敵人的追擊改成只讀自己的記憶：看得到時更新「最後看到的位置與時間」，追擊的目標一律用這個位置，不可以讀玩家真正的座標。失去視線後走到那裡，左右查看 ${P.find} 秒，超過 ${P.keep} 秒沒再看到就回去巡邏。除錯時把記憶的位置畫成一個影子。`,
  check: '躲到牆後再走開，敵人會走到轉角而不是玩家現在的位置。',
  keys: [
    ['l', '←'],
    ['r', '→'],
    ['u', '↑'],
    ['d', '↓'],
  ],
  loop: 6,
  still: 3.5,
  h: 190,
  init: () => ({
    x: 190,
    y: 40,
    gx: 60,
    gy: 40,
    mx: 190,
    my: 40,
    ago: 0,
    st: 0,
    find: 0,
    ang: 0,
    got: false,
    dir: 0,
    t: 0,
  }),
  make: (U) => {
    const W = [90, 78, 300, 26] as const;
    const hit = (x: number, y: number, r: number) =>
      x > W[0] - r && x < W[0] + W[2] + r && y > W[1] - r && y < W[1] + W[3] + r;
    const clear = (a: number, b: number, x: number, y: number) => {
      for (let i = 1; i < 40; i++)
        if (hit(U.lerp(a, x, i / 40), U.lerp(b, y, i / 40), 0)) return false;
      return true;
    };
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        const dx = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        const dy = (I.d ? 1 : 0) - (I.u ? 1 : 0);
        const n = Math.hypot(dx, dy) || 1;
        const nx = U.clamp(s.x + (dx / n) * 150 * dt, 14, 626);
        const ny = U.clamp(s.y + (dy / n) * 150 * dt, 14, 176);
        if (!s.got) {
          if (dx || dy) s.dir = Math.atan2(dy, dx);
          if (!hit(nx, s.y, 10)) s.x = nx;
          if (!hit(s.x, ny, 10)) s.y = ny;
        } else if (!I.auto)
          Object.assign(s, { x: 190, y: 40, gx: 60, gy: 40, mx: 190, my: 40, got: false, st: 0 });
        const see = clear(s.gx, s.gy, s.x, s.y) && Math.hypot(s.x - s.gx, s.y - s.gy) < 180;
        s.ago = see ? 0 : s.ago + dt;
        if (see || !on) {
          s.mx = s.x;
          s.my = s.y;
          s.st = 0;
        }
        const go = (x: number, y: number, v: number) => {
          let tx = x;
          let ty = y;
          if (!clear(s.gx, s.gy, x, y)) {
            tx = W[0] + W[2] + 22;
            ty = s.gy < W[1] ? 52 : 130;
            if (Math.abs(tx - s.gx) < 4) ty = y < W[1] ? 52 : 130;
          }
          const d = Math.hypot(tx - s.gx, ty - s.gy);
          if (d < 3) return true;
          s.ang = Math.atan2(ty - s.gy, tx - s.gx);
          s.gx += Math.cos(s.ang) * Math.min(d, v * dt);
          s.gy += Math.sin(s.ang) * Math.min(d, v * dt);
          return false;
        };
        if (s.st === 0) {
          if (go(s.mx, s.my, 128) && !see) {
            s.st = 1;
            s.find = 0;
          }
        } else if (s.st === 1) {
          s.find += dt;
          s.ang += Math.sin(s.find * 5) * 4 * dt;
          if (s.find > P.find && s.ago > P.keep) s.st = 2;
        } else go(60, 40, 80);
        if (!s.got && Math.hypot(s.x - s.gx, s.y - s.gy) < 22) {
          s.got = true;
          I.snd('hurt');
        }
      },
      draw(c, s, _, on, w, h) {
        U.box(c, 0, 0, w, h, 0, '#2b3142');
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 16; i++)
            if ((i + j) % 2) U.box(c, i * 40, j * 40, 40, 40, 0, '#30374a');
        U.box(c, W[0], W[1] + 6, W[2], W[3], 3, '#141824');
        U.box(c, W[0], W[1], W[2], W[3], 3, '#7a849c');
        const token = (x: number, y: number, a: number, col: string, al = 1) => {
          c.save();
          c.globalAlpha = al;
          c.translate(x, y);
          c.rotate(a);
          U.dot(c, -3, 0, 13, U.mix(col, '#10121c', 0.35));
          U.dot(c, 2, 0, 10, col);
          U.dot(c, 6, 0, 5.4, '#ffdcb8');
          c.restore();
        };
        if (on && s.ago > 0 && s.st < 2) {
          token(s.mx, s.my, s.dir, '#ffffff', 0.35);
          U.tag(c, '最後看到這裡', s.mx + 78, s.my, U.C.hot, 13);
        }
        const see = s.ago === 0;
        if (on) U.ring(c, s.gx, s.gy, 180, '#ffffff1c', 2);
        U.line(
          c,
          [
            [s.gx, s.gy],
            [s.x, s.y],
          ],
          see ? U.C.bad : on ? '#00000000' : U.C.bad,
          1.5,
          [4, 4],
        );
        token(s.x, s.y, s.dir, on ? '#3aa88a' : '#d0606c');
        token(s.gx, s.gy, s.ang, '#c25f6a');
        U.tag(
          c,
          s.st === 0 ? (see || !on ? '！' : '追') : s.st === 1 ? '？' : '算了',
          s.gx,
          s.gy - 26,
          s.st ? U.C.hot : U.C.bad,
          15,
        );
      },
      say: (s) => (s.got ? ['被抓到', false] : s.st === 2 ? ['守衛放棄了', true] : ['']),
      bot(s, _, t) {
        if (s.got) return '';
        return t < 1.42 ? 'r' : t < 2.05 ? 'd' : t < 5 ? 'l' : '';
      },
    };
  },
});

export const waver = demo({
  id: 'waver',
  name: '不要一直改變主意',
  tag: '開始追和放棄追，用兩個不同的距離',
  lanes: ['一條線決定', '進出各一條線'],
  look: '冒險者在界線附近晃。上面的怪物一秒換好幾次主意，下面的決定之後就追到底。',
  text: [
    '「離巢穴小於 150 就追，不然回家」：玩家剛好站在 150 附近，怪物就會追一步、退一步地抽搐。',
    '開始追用近一點的距離，放棄用遠一點的距離，中間那段維持原本的決定。溫控器、水塔也是這樣做的。再加一個「決定後至少維持多久」，就更穩。',
  ],
  use: 'AI 的狀態切換、自動存檔提示、自動瞄準的目標、依血量變化的表情。',
  trap: ['兩個距離差太少，還是會抖。', '維持時間太長，怪物對新的狀況沒反應。'],
  signs: ['敵人在原地抽搐', 'AI 一直改變主意', '動畫一直重頭播'],
  params: {
    near: { label: '多近開始追', min: 40, max: 300, step: 10, v: 150, unit: 'px' },
    far: { label: '多遠才放棄', min: 40, max: 400, step: 10, v: 240, unit: 'px' },
  },
  code: (P) => `如果 沒在追 而且 距離 < ${P.near}: 開始追
如果 正在追 而且 距離 > ${P.far}: 放棄
# 中間那一段：維持原本的決定`,
  ask: (P) =>
    `找出 AI 在同一個門檻來回切換的地方，改成兩個門檻：距離小於 ${P.near} 開始追、大於 ${P.far} 才放棄，中間維持原狀；並規定每個狀態至少維持 0.3 秒。`,
  check: '站在門檻附近左右晃十秒，狀態切換不超過兩次。',
  keys: [
    ['l', '←'],
    ['r', '→'],
  ],
  loop: 6,
  still: 3.4,
  init: () => ({
    x: 390,
    foe: 540,
    on: false,
    n: 0,
    t: 0,
    run: 0,
    face: 1,
    log: [] as number[],
    k: 0,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
      if (d) {
        s.face = d;
        s.run += dt * 11;
      }
      s.x = U.clamp(s.x + d * 120 * dt, 20, 560);
      const gap = 540 - s.x;
      const was = s.on;
      s.on = gap < (on && s.on ? Math.max(P.far, P.near) : P.near);
      if (was !== s.on) {
        s.n++;
        I.snd('tick');
      }
      if (s.on) s.foe = Math.max(s.x + 44, s.foe - 105 * dt);
      else s.foe = Math.min(540, s.foe + 105 * dt);
      if (s.k++ % 3 === 0) U.push(s.log, s.on ? 1 : 0, 200);
    },
    draw(c, s, P, on, w, h) {
      const G = 128;
      U.stage(c, w, h, 'cave', G);
      const mark = (r: number, col: string, t: string, y: number) => {
        const x = 540 - r;
        if (x < 6) return;
        U.line(
          c,
          [
            [x, 34],
            [x, G],
          ],
          col,
          2,
          [5, 5],
        );
        U.tag(c, t, x, y, col, 13);
      };
      mark(P.near, U.C.bad, on ? '追' : '追／回家', 26);
      if (on) mark(Math.max(P.far, P.near), U.C.blue, '放棄', 26);
      const moving = Math.sin(s.t * 14);
      U.shadow(c, s.foe, G, 0, 50);
      U.golem(c, s.foe, G, {
        h: 60,
        face: s.on ? -1 : 1,
        arm: s.on ? -0.3 : 0.9 + moving * 0.05,
        eye: s.on ? '#ff5a4a' : '#8fd0ff',
      });
      U.shadow(c, s.x, G, 0, 28);
      U.man(c, s.x, G, { h: 48, face: s.face, run: s.run, color: on ? '#3aa88a' : '#d0606c' });
      U.box(c, 118, 144, 404, 26, 6, U.alpha(U.C.bg, 0.78));
      s.log.forEach((v, i) => {
        U.box(c, 122 + i * 1.98, v ? 149 : 160, 2, 6, 0, v ? U.C.bad : U.C.blue);
      });
    },
    say: (s) => [`改變主意 ${s.n} 次`, s.n < 3],
    bot: (s, _, t) =>
      t < 0.15 ? 'r' : t < 4 ? (Math.floor(t / 0.32) % 2 ? 'r' : 'l') : s.x > 200 ? 'l' : '',
  }),
});

export const arrive = demo({
  id: 'arrive',
  name: '快到了就減速',
  tag: '不要衝過頭再回頭',
  lanes: ['一直全速', '接近時減速'],
  look: '飛行的眼睛要停在光點上。上面衝過去又繞回來，下面穩穩停好。',
  text: [
    '「往目標全速飛」加上「轉向需要時間」，就會一直衝過頭、繞著目標打轉。在目標周圍畫一個圈，進圈之後速度跟著距離變小，就會漂亮地停下。',
    '做法是先算「我想要的速度」，再用有限的力氣把現在的速度推過去。同一個架構可以疊加追、躲、排隊、避開牆壁。',
  ],
  use: '飛行敵人、跟寵、導航的小兵、滑鼠拖曳的東西。想要牠撞上來的飛彈就不要減速。',
  trap: [
    '減速圈太小、力氣太弱，還是會衝過頭。',
    '目標在動時只看現在的位置，永遠追在後面。加一點預判。',
  ],
  signs: ['敵人繞著目標打轉', '到了定點還在抖', '跟寵一直撞到主角'],
  params: {
    slow: { label: '減速圈多大', min: 0, max: 240, step: 10, v: 120, unit: 'px' },
    force: { label: '轉向的力氣', min: 100, max: 2000, step: 50, v: 800 },
    max: { label: '最高速度', min: 100, max: 500, step: 10, v: 330, unit: 'px/秒' },
  },
  code: (P) => `距離 = 長度(目標 - 位置)
想要的速度 = 方向 * ${P.max} * 最小(1, 距離 / ${P.slow})
推力 = 限制長度((想要的速度 - 速度) * 8, ${P.force})
速度 += 推力 * dt`,
  ask: (P) =>
    `這個會飛的敵人改用轉向行為移動：想要的速度＝朝目標 × ${P.max}，進入 ${P.slow} px 內依距離等比例降低；推力＝（想要的速度−現在的速度）×8，長度上限 ${P.force}。之後的分散、避障也用同樣的「推力」加權相加。`,
  check: '從最遠處飛過來，超過目標的距離不大於身體的一半，半秒內停穩。',
  tap: '點一下換目標',
  loop: 5.4,
  still: 1.72,
  init: () => ({
    x: 90,
    y: 100,
    vx: 0,
    vy: 0,
    tx: 90,
    ty: 100,
    i: -1,
    t: 0,
    over: 0,
    trail: [] as [number, number][],
    n: 0,
  }),
  make: (U) => {
    const SPOTS = [
      [470, 60],
      [200, 130],
      [540, 120],
    ] as const;
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        if (I.auto) {
          const i = Math.floor(s.t / 1.8);
          if (i !== s.i && SPOTS[i]) {
            s.i = i;
            [s.tx, s.ty] = SPOTS[i]!;
            s.over = 0;
          }
        } else if (I.click && I.at) {
          s.tx = I.at.x;
          s.ty = U.clamp(I.at.y, 20, 150);
          s.over = 0;
          I.snd('tick');
        }
        const dx = s.tx - s.x;
        const dy = s.ty - s.y;
        const d = Math.hypot(dx, dy) || 1;
        const v = P.max * (on && P.slow ? Math.min(1, d / P.slow) : 1);
        let fx = ((dx / d) * v - s.vx) * 8;
        let fy = ((dy / d) * v - s.vy) * 8;
        const f = Math.hypot(fx, fy);
        if (f > P.force) {
          fx *= P.force / f;
          fy *= P.force / f;
        }
        const before = s.vx * dx + s.vy * dy > 0 && Math.hypot(s.vx, s.vy) > 60;
        s.vx += fx * dt;
        s.vy += fy * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (before && s.vx * (s.tx - s.x) + s.vy * (s.ty - s.y) < 0) s.over++;
        if (s.n++ % 4 === 0) U.push(s.trail, [s.x, s.y], 70);
      },
      draw(c, s, P, on, w, h) {
        U.stage(c, w, h, 'night', 164);
        if (on && P.slow) {
          U.ring(c, s.tx, s.ty, P.slow, U.alpha(U.C.good, 0.5), 2);
          U.dot(c, s.tx, s.ty, P.slow, U.alpha(U.C.good, 0.07));
        }
        U.glow(c, s.tx, s.ty, 40, U.C.hot, 0.8);
        U.dot(c, s.tx, s.ty, 5, '#fff3c8');
        U.line(c, s.trail, U.alpha(on ? U.C.good : U.C.bad, 0.7), 2.5);
        const flap = Math.sin(s.t * 24) * 0.5;
        for (const k of [-1, 1])
          U.poly(
            c,
            [
              [s.x + k * 9, s.y - 2],
              [s.x + k * 34, s.y - 16 - flap * 14],
              [s.x + k * 29, s.y + 2 - flap * 5],
              [s.x + k * 18, s.y + 6],
            ],
            '#6a4a86',
          );
        U.dot(c, s.x, s.y, 14, '#efe7f5');
        const a = Math.atan2(s.ty - s.y, s.tx - s.x);
        U.dot(c, s.x + Math.cos(a) * 5, s.y + Math.sin(a) * 5, 7, '#a83a5a');
        U.dot(c, s.x + Math.cos(a) * 7, s.y + Math.sin(a) * 7, 3.4, '#1c1020');
      },
      say: (s) => [`衝過頭 ${s.over} 次`, !s.over],
    };
  },
});

export const spread = demo({
  id: 'spread',
  name: '不要擠成一團',
  tag: '一群敵人各自留一點空間',
  lanes: ['全部擠在一起', '互相推開一點'],
  look: '十二隻史萊姆追同一個人。上面最後看起來像一隻，下面看得出有一群。',
  text: [
    '每一隻都往玩家的位置走，最後就會疊成一坨：數不出有幾隻，一招全部打死。讓每隻對太近的鄰居加一點往外推的力，越近推越用力。',
    '推的力要比追的力大一點，但只在很近的時候作用，隊伍才不會散掉。',
  ],
  use: '小兵、殭屍、魚群、小鳥、跑團地圖上一整團的怪。',
  trap: [
    '兩兩互相檢查：100 隻就是一萬次。先用格子分區，只查附近。',
    '推力沒有上限，會有一隻被彈飛。',
  ],
  signs: ['敵人疊成一隻', '一群怪物同一招全死', '小兵互相穿過去'],
  params: {
    gap: { label: '想要的間隔', min: 0, max: 80, step: 2, v: 40, unit: 'px' },
    push: { label: '推開的力氣', min: 0, max: 800, step: 20, v: 420 },
  },
  code: (P) => `對每個 距離 < ${P.gap} 的鄰居:
    推力 += 遠離鄰居 * (1 - 距離 / ${P.gap}) * ${P.push}
速度 = 靠近(速度, 往玩家的速度 + 推力)`,
  ask: (P) =>
    `替成群的敵人加上分散：對 ${P.gap} px 內的同伴施加往外的推力，強度＝(1−距離／${P.gap})×${P.push}，和追擊的速度相加後再限制最高速度。用格子分區只檢查附近的敵人；兩隻完全重疊時給固定的小方向，避免除以零。`,
  check: '三十隻追同一點，最後任兩隻的距離不小於身體寬度的八成，幀率不掉。',
  tap: '點一下，叫冒險者過去',
  loop: 6,
  still: 3,
  h: 190,
  init: (_, __, U) => ({
    x: 420,
    y: 100,
    tx: 420,
    ty: 100,
    t: 0,
    mob: Array.from({ length: 12 }, (_q, i) => ({
      x: 20 + U.hash(i, 41) * 130,
      y: 24 + U.hash(i, 42) * 150,
      vx: 0,
      vy: 0,
    })),
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      if (I.auto) {
        s.tx = 400 + Math.cos(s.t * 0.9) * 130;
        s.ty = 100 + Math.sin(s.t * 1.3) * 54;
      } else if (I.click && I.at) {
        s.tx = I.at.x;
        s.ty = I.at.y;
      }
      const d = Math.hypot(s.tx - s.x, s.ty - s.y);
      if (d > 2) {
        s.x += ((s.tx - s.x) / d) * Math.min(d, 130 * dt);
        s.y += ((s.ty - s.y) / d) * Math.min(d, 130 * dt);
      }
      s.mob.forEach((m, i) => {
        const q = Math.hypot(s.x - m.x, s.y - m.y) || 1;
        const v = q > 34 ? 100 : 0;
        let vx = ((s.x - m.x) / q) * v;
        let vy = ((s.y - m.y) / q) * v;
        if (on && P.gap)
          s.mob.forEach((o, j) => {
            if (i === j) return;
            const e = Math.hypot(m.x - o.x, m.y - o.y) || 0.01;
            if (e >= P.gap) return;
            const f = (1 - e / P.gap) * P.push * 0.6;
            vx += ((m.x - o.x) / e) * f;
            vy += ((m.y - o.y) / e) * f;
          });
        const n = Math.hypot(vx, vy);
        const lim = n > 170 ? 170 / n : 1;
        const k = 1 - Math.exp(-dt * 7);
        m.vx += (vx * lim - m.vx) * k;
        m.vy += (vy * lim - m.vy) * k;
        m.x = U.clamp(m.x + m.vx * dt, 14, 626);
        m.y = U.clamp(m.y + m.vy * dt, 22, 182);
      });
    },
    draw(c, s, _, on, w, h) {
      U.box(c, 0, 0, w, h, 0, '#2f4a3a');
      for (let i = 0; i < 70; i++) {
        const x = U.hash(i, 45) * w;
        const y = U.hash(i, 46) * h;
        U.line(
          c,
          [
            [x, y],
            [x + 3, y - 6],
          ],
          '#3d6049',
          2,
        );
      }
      const all = [
        ...s.mob.map((m, i) => ({
          y: m.y,
          f: () =>
            U.slime(c, m.x, m.y - Math.abs(Math.sin(s.t * 6 + i)) * 4, {
              s: 34,
              face: s.x > m.x ? 1 : -1,
              mad: true,
              color: ['#7bd06f', '#6cc4a0', '#9ad05a'][i % 3],
            }),
        })),
        {
          y: s.y + 16,
          f: () =>
            U.man(c, s.x, s.y + 16, {
              h: 44,
              run: s.t * 9,
              face: s.tx > s.x ? 1 : -1,
              color: on ? '#4f8fe0' : '#d0606c',
            }),
        },
      ];
      for (const m of s.mob) U.shadow(c, m.x, m.y, 0, 30);
      for (const e of all.sort((a, b) => a.y - b.y)) e.f();
    },
    say(s) {
      let n = 0;
      s.mob.forEach((a, i) => {
        if (s.mob.some((b, j) => j < i && Math.hypot(a.x - b.x, a.y - b.y) < 16)) n++;
      });
      return [n ? `${n} 隻疊在一起` : '每隻都看得到', n < 2];
    },
  }),
});

export const turns = demo({
  id: 'turns',
  name: '輪流出手',
  tag: '一群敵人圍上來，但一次只准幾個動手',
  lanes: ['大家一起打', '拿到號碼牌才出手'],
  look: '五隻怪圍著一個人。上面同時撲上來沒有空檔，下面有人繞圈、有人出手。',
  text: [
    '以一打多好玩，是因為敵人其實在禮讓。準備幾張「攻擊號碼牌」，想出手要先拿到；沒拿到的在外圈繞、叫囂、換位置，看起來還是很有威脅。',
    '打完、被打斷、死掉都要把牌還回來。難度就是牌的張數和還牌之後的冷卻。',
  ],
  use: '近戰的群戰。跑團時一次管六隻怪也適用：每輪只讓兩隻真的攻擊，其他的做別的事。',
  trap: [
    '敵人死了牌沒還，之後再也沒人攻擊。',
    '等待的敵人站著不動，看起來很呆。',
    '讓畫面外的敵人拿到牌，玩家被看不到的東西打。',
  ],
  signs: ['一群敵人同時打我，根本躲不掉', '被圍住就死定了', '敵人排隊等著被打'],
  params: {
    seats: { label: '幾張號碼牌', min: 1, max: 5, step: 1, v: 1, unit: '張' },
    rest: { label: '還牌後隔多久', min: 0, max: 2, step: 0.1, v: 0.5, unit: '秒' },
  },
  code: (P) => `號碼牌 = ${P.seats}
想攻擊時: 如果 號碼牌 > 0 而且 在畫面裡: 號碼牌 -= 1; 出手
         不然: 在外圈繞、叫囂
打完／被打斷／死掉: 等 ${P.rest} 秒; 號碼牌 += 1`,
  ask: (P) =>
    `做一個戰鬥協調器：同時最多 ${P.seats} 個敵人可以攻擊玩家，敵人出手前要先申請；攻擊結束、被打斷、死亡或消失時一定要歸還，歸還後冷卻 ${P.rest} 秒。沒拿到的敵人在外圈分散位置、繞行與威嚇。優先給畫面內、離玩家近的。`,
  check: '統計一分鐘內同時出手的敵人數，不超過設定值；殺掉正在攻擊的敵人後，其他人仍然會攻擊。',
  loop: 7,
  still: 2.62,
  h: 190,
  init: () => ({
    t: 0,
    seat: 0,
    cool: 0,
    hits: 0,
    hurt: 9,
    mob: Array.from({ length: 5 }, (_, i) => ({
      a: (i / 5) * 6.28,
      r: 95,
      st: 0,
      k: 0,
      wait: 0.6 + i * 0.13,
    })),
    log: [] as number[],
    n: 0,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.hurt += dt;
      s.cool -= dt;
      for (const m of s.mob) {
        m.k += dt;
        if (m.st === 0) {
          m.a += dt * (on ? 0.55 : 0.12);
          m.r = U.near(m.r, 82, 80 * dt);
          m.wait -= dt;
          if (m.wait <= 0 && (!on || (s.seat < P.seats && s.cool <= 0))) {
            m.st = 1;
            m.k = 0;
            if (on) s.seat++;
          }
        } else if (m.st === 1 && m.k > 0.45) {
          m.st = 2;
          m.k = 0;
        } else if (m.st === 2) {
          m.r =
            m.k < 0.14 ? U.lerp(82, 26, m.k / 0.14) : U.lerp(26, 82, U.smooth((m.k - 0.14) / 0.4));
          if (m.k >= 0.14 && m.k - dt < 0.14) {
            s.hits++;
            s.hurt = 0;
            I.snd('hurt');
          }
          if (m.k > 0.55) {
            m.st = 0;
            m.wait = on ? 1.6 : 0.5;
            if (on) {
              s.seat--;
              s.cool = P.rest;
            }
          }
        }
      }
      if (s.n++ % 6 === 0) U.push(s.log, s.mob.filter((m) => m.st).length, 100);
    },
    draw(c, s, P, on, w, h) {
      U.box(c, 0, 0, w, h, 0, '#3a3148');
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 16; i++)
          if ((i + j) % 2) U.box(c, i * 40, j * 40, 40, 40, 0, '#403651');
      const X = 230;
      const Y = 104;
      c.beginPath();
      c.ellipse(X, Y, 118, 64, 0, 0, U.TAU);
      c.strokeStyle = '#ffffff22';
      c.lineWidth = 2;
      c.stroke();
      const list = s.mob.map((m, i) => ({
        y: Y + Math.sin(m.a) * m.r * 0.62 + 10,
        x: X + Math.cos(m.a) * m.r * 1.35,
        m,
        i,
      }));
      for (const e of [...list, { y: Y + 14, x: X, m: null, i: 9 }].sort((a, b) => a.y - b.y)) {
        U.shadow(c, e.x, e.y, 0, 34);
        if (!e.m) {
          U.man(c, X, Y + 14, {
            h: 48,
            hurt: s.hurt < 0.25,
            lean: s.hurt < 0.15 ? 0.25 : 0,
            flat: s.hurt < 0.04 ? '#ffffff' : undefined,
            color: '#4f8fe0',
          });
          continue;
        }
        const hot = e.m.st === 1;
        U.slime(c, e.x, e.y - (e.m.st ? 0 : Math.abs(Math.sin(s.t * 5 + e.i)) * 5), {
          s: 38,
          face: e.x > X ? -1 : 1,
          sy: hot ? 0.72 : 1,
          sx: hot ? 1.2 : 1,
          mad: true,
          color: e.m.st ? '#ff7a5c' : '#a98ad0',
        });
        if (e.m.st && on) U.tag(c, '牌', e.x, e.y - 44, U.C.hot, 13);
        else if (hot) U.tag(c, '！', e.x, e.y - 42, U.C.bad, 14);
      }
      U.text(c, '同時出手的數量', 430, 38, U.C.mute, 13);
      U.graph(c, 436, 54, 186, 90, s.log, {
        lo: 0,
        hi: 5.2,
        n: 100,
        color: on ? U.C.good : U.C.bad,
        width: 3,
      });
      if (on)
        U.line(
          c,
          [
            [436, 144 - (P.seats / 5.2) * 90],
            [622, 144 - (P.seats / 5.2) * 90],
          ],
          U.C.hot,
          1.5,
          [5, 5],
        );
      U.text(c, `被打 ${s.hits} 次`, 430, 176, U.C.ink, 15, 'left', 700);
    },
    say: (s) => {
      const n = s.mob.filter((m) => m.st).length;
      return [n ? `現在 ${n} 隻在出手` : '', n ? n < 3 : null];
    },
  }),
});

export const path = demo({
  id: 'path',
  name: '找路（A*）',
  tag: '先看哪條路最有希望，再往那邊找',
  lanes: ['直直走', '先找路再走'],
  look: '史萊姆要去找寶箱。上面卡在牆角，下面繞過去。藍色是找路時看過的格子。',
  text: [
    '直直往目標走，碰到凹進去的牆就卡死。A* 把地圖切成格子，每次挑「已經走的距離＋估計還剩的距離」最小的格子往外找，找到就停。',
    '估計值決定牠看起來聰不聰明：不估就是往四面八方亂找，估得剛好就直奔目標。「估計權重」調高會找得更快，但不保證最短。',
  ],
  use: '有牆、有障礙的地圖。空曠的地方直接走就好；很多單位去同一個地方，改用流場。',
  trap: [
    '每一格都重新找路。目標沒動、地圖沒變就不用重算。',
    '走到不了的地方會把整張地圖找完：先標好哪些區域相通。',
    '斜著穿過兩面牆的夾縫。',
  ],
  signs: ['敵人卡在牆角', '敵人走路歪歪扭扭', '一群敵人找路就卡頓'],
  params: {
    guess: { label: '估計權重', min: 0, max: 3, step: 0.25, v: 1, unit: '倍' },
    show: { label: '顯示找過的格子', v: 1 },
  },
  code: (P) => `待看 = [起點]；花費[起點] = 0
重複: 拿出 花費 + 估計 * ${P.guess} 最小的格子
    如果 是目標: 沿著「從哪來」往回走，就是路
    對每個走得到的鄰居:
        新花費 = 花費[這格] + 1
        如果 比較便宜: 記下 花費 與 從哪來；放進待看
估計 = |dx| + |dy|`,
  ask: (P) =>
    `讓敵人用 A* 找路：四方向格子、曼哈頓距離當估計（權重 ${P.guess}）、優先佇列；找不到時明確回傳「沒有路」，地圖改變前不要重試。路徑算出來後，能直線看到的轉角就省略；目標移動超過兩格才重算，每格畫面最多算幾條。`,
  check: '終點被圍住時不會卡頓；路徑的長度和窮舉的最短路相同（權重 1 時）。',
  tap: '點一下，把寶箱放過去',
  loop: 7,
  still: 3.1,
  h: 190,
  init: () => ({
    x: 1.5,
    y: 4.5,
    tx: 17,
    ty: 4,
    t: 0,
    way: [] as [number, number][],
    seen: [] as [number, number][],
    key: '',
    at: 0,
  }),
  make: (U) => {
    const MAP = [
      '...................',
      '.....#######.......',
      '...........#...#...',
      '...........#...#...',
      '...........#...#...',
      '.....#######...#...',
      '...............#...',
    ];
    const S = 27;
    const OX = 63;
    const wall = (x: number, y: number) => x < 0 || y < 0 || x > 18 || y > 6 || MAP[y]![x] === '#';
    const find = (sx: number, sy: number, tx: number, ty: number, k: number) => {
      const id = (x: number, y: number) => y * 19 + x;
      const cost = new Map([[id(sx, sy), 0]]);
      const from = new Map<number, number>();
      const open = [[sx, sy] as [number, number]];
      const seen: [number, number][] = [];
      const done = new Set<number>();
      const score = ([x, y]: [number, number]) =>
        cost.get(id(x, y))! + (Math.abs(x - tx) + Math.abs(y - ty)) * k;
      while (open.length) {
        let b = 0;
        for (let i = 1; i < open.length; i++) if (score(open[i]!) < score(open[b]!)) b = i;
        const [x, y] = open.splice(b, 1)[0]!;
        if (done.has(id(x, y))) continue;
        done.add(id(x, y));
        seen.push([x, y]);
        if (x === tx && y === ty) {
          const way: [number, number][] = [];
          let q: number | undefined = id(x, y);
          while (q !== undefined) {
            way.unshift([(q % 19) + 0.5, Math.floor(q / 19) + 0.5]);
            q = from.get(q);
          }
          return { way, seen };
        }
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ] as const) {
          const nx = x + dx;
          const ny = y + dy;
          const n = cost.get(id(x, y))! + 1;
          if (wall(nx, ny) || n >= (cost.get(id(nx, ny)) ?? 1e9)) continue;
          cost.set(id(nx, ny), n);
          from.set(id(nx, ny), id(x, y));
          open.push([nx, ny]);
        }
      }
      return { way: [] as [number, number][], seen };
    };
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        if (I.auto) {
          if (s.t < 0.02) Object.assign(s, { x: 7.5, y: 3.5, tx: 17, ty: 4 });
        } else if (I.click && I.at) {
          const x = Math.floor((I.at.x - OX) / S);
          const y = Math.floor(I.at.y / S);
          if (!wall(x, y)) {
            s.tx = x;
            s.ty = y;
            I.snd('tick');
          }
        }
        const v = 2.7 * dt;
        if (!on) {
          const dx = s.tx + 0.5 - s.x;
          const dy = s.ty + 0.5 - s.y;
          const d = Math.hypot(dx, dy);
          if (d < 0.1) return;
          const nx = s.x + (dx / d) * v;
          const ny = s.y + (dy / d) * v;
          if (!wall(Math.floor(nx + Math.sign(dx) * 0.35), Math.floor(s.y))) s.x = nx;
          if (!wall(Math.floor(s.x), Math.floor(ny + Math.sign(dy) * 0.35))) s.y = ny;
          return;
        }
        const key = `${s.tx},${s.ty},${P.guess}`;
        if (key !== s.key) {
          s.key = key;
          Object.assign(s, find(Math.floor(s.x), Math.floor(s.y), s.tx, s.ty, P.guess));
          s.at = 0;
          s.t = I.auto ? s.t : 1;
        }
        if (s.t < 1) return;
        const n = s.way[s.at];
        if (!n) return;
        const d = Math.hypot(n[0] - s.x, n[1] - s.y);
        if (d < v * 1.5) s.at++;
        else {
          s.x += ((n[0] - s.x) / d) * v;
          s.y += ((n[1] - s.y) / d) * v;
        }
      },
      draw(c, s, P, on, w, h) {
        U.box(c, 0, 0, w, h, 0, '#1b1f2c');
        for (let y = 0; y < 7; y++)
          for (let x = 0; x < 19; x++)
            U.box(
              c,
              OX + x * S + 1,
              y * S + 1,
              S - 2,
              S - 2,
              3,
              MAP[y]![x] === '#' ? '#7a849c' : '#2b3142',
            );
        if (on && P.show)
          s.seen.slice(0, Math.floor(s.t * 130)).forEach(([x, y]) => {
            U.box(c, OX + x * S + 1, y * S + 1, S - 2, S - 2, 3, U.alpha(U.C.blue, 0.28));
          });
        if (on && s.t > 0.9 && s.way.length)
          U.line(
            c,
            s.way.map(([x, y]) => [OX + x * S, y * S] as const),
            U.C.hot,
            3,
            [2, 7],
          );
        const bx = OX + (s.tx + 0.5) * S;
        const by = (s.ty + 1) * S - 4;
        U.box(c, bx - 11, by - 17, 22, 17, 3, '#9a6a42');
        U.box(c, bx - 11, by - 17, 22, 7, 3, '#c98a4a');
        U.box(c, bx - 3, by - 13, 6, 7, 1, '#ffd86a');
        const X = OX + s.x * S;
        const Y = s.y * S + 11;
        U.shadow(c, X, Y, 0, 24);
        U.slime(c, X, Y - Math.abs(Math.sin(s.t * 9)) * 4, {
          s: 25,
          face: s.tx > s.x ? 1 : -1,
          color: on ? U.C.slime : '#ff8a8a',
        });
      },
      say: (s, _, on) =>
        Math.hypot(s.x - s.tx - 0.5, s.y - s.ty - 0.5) < 0.6
          ? ['到了', true]
          : on
            ? [`看了 ${s.seen.length} 格`, null]
            : s.t > 2.5
              ? ['卡住了', false]
              : [''],
    };
  },
});

export const director = demo({
  id: 'director',
  name: '張弛有度',
  tag: '看玩家有多緊張，決定要不要再派敵人',
  lanes: ['固定時間就來一波', '看緊張程度再派'],
  look: '線是玩家的緊張程度。上面一直頂在最高，下面衝上去之後會留時間喘氣。',
  text: [
    '一直緊張等於不緊張。好的節奏是一座一座的山：慢慢堆高、到頂、放掉、休息。寫一個「導演」，記錄玩家的緊張程度：受傷、敵人靠近就升高，平靜時慢慢降。',
    '太高就停止派敵人，休息夠了才開始下一波。跑團的 KP 其實一直在手動做這件事。',
  ],
  use: '生存、清怪、長時間探索。頭目戰和編排好的橋段不要讓它插手。',
  trap: [
    '只用時間派怪，厲害的人無聊、新手崩潰。',
    '玩家正在打的時候還讓緊張值下降。',
    '調整被玩家看出來，開始故意受傷騙系統。',
  ],
  signs: ['每一波都一樣，很無聊', '新手被淹死、老手覺得太簡單', '整場都很累沒有休息'],
  params: {
    peak: { label: '多緊張就停手', min: 0.4, max: 1, step: 0.05, v: 0.8 },
    calm: { label: '降到多少才再來', min: 0.05, max: 0.5, step: 0.05, v: 0.2 },
    rest: { label: '休息多久', min: 0, max: 6, step: 0.5, v: 2, unit: '秒' },
  },
  code: (P) => `緊張 += 受傷 * 0.02 + 附近的敵人被打倒 * 0.1
沒有敵人在攻擊時: 緊張 -= 0.05 * dt

堆高: 每幾秒派一波，直到 緊張 > ${P.peak}
頂點: 維持 3～5 秒
放掉: 只派零星敵人，直到 緊張 < ${P.calm}
休息: ${P.rest} 秒，然後重來`,
  ask: (P) =>
    `做一個節奏導演：每個玩家有 0～1 的緊張值，受傷與近距離擊殺會增加，沒有敵人交戰時每秒減少約 0.05。狀態依序為堆高、頂點、放掉、休息：超過 ${P.peak} 停止派兵，低於 ${P.calm} 後休息 ${P.rest} 秒再開始。所有數值寫成資料並記錄到紀錄檔，方便依實際遊玩調整。`,
  check: '把緊張值畫成圖：應該看到一座一座的山，不是一條貼著頂端的線。',
  loop: 16,
  still: 12.5,
  init: () => ({
    t: 0,
    k: 0.1,
    st: 0,
    hold: 0,
    next: 0.4,
    foes: [] as { x: number; hp: number }[],
    log: [] as number[],
    n: 0,
    act: 9,
    calm: 0,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.act += dt;
      s.next -= dt;
      s.hold += dt;
      const wave = (n: number) => {
        for (let i = 0; i < n; i++) s.foes.push({ x: 430 + i * 30, hp: 1 });
      };
      if (!on) {
        if (s.next <= 0) {
          wave(3);
          s.next = 1.7;
        }
      } else if (s.st === 0) {
        if (s.next <= 0) {
          wave(3);
          s.next = 1.4;
        }
        if (s.k > P.peak) {
          s.st = 1;
          s.hold = 0;
        }
      } else if (s.st === 1 && s.k < P.calm) {
        s.st = 2;
        s.hold = 0;
      } else if (s.st === 2 && s.hold > P.rest) {
        s.st = 0;
        s.next = 0;
      }
      s.foes.forEach((f, i) => {
        f.x = Math.max(180 + i * 26, f.x - 120 * dt);
      });
      const near = s.foes.filter((f) => f.x < 290).length;
      s.k = U.clamp(s.k + (near ? 0.13 * near : -0.24) * dt);
      if (near && s.act > 0.6) {
        s.act = 0;
        s.foes.shift();
        s.k = Math.min(1, s.k + 0.03);
        I.snd('hit', 0.5);
      }
      if (s.k < 0.35) s.calm += dt;
      if (s.n++ % 10 === 0) U.push(s.log, s.k, 192);
    },
    draw(c, s, P, on, w, h) {
      const G = 142;
      U.stage(c, w, h, 'forest', G);
      const a = s.act < 0.2 ? U.lerp(-2.2, 0.6, U.clamp(s.act / 0.1)) : -1.2;
      U.shadow(c, 130, G, 0, 28);
      U.man(c, 130, G, { h: 48, arm: a });
      const [hx, hy] = U.hand(130, G, a, 1, 48);
      U.sword(c, hx, hy, a, 48);
      for (const f of s.foes.slice(0, 12)) {
        U.shadow(c, f.x, G, 0, 30);
        U.slime(c, f.x, G - Math.abs(Math.sin(s.t * 6 + f.x * 0.05)) * 5, {
          s: 32,
          face: -1,
          mad: true,
        });
      }
      U.box(c, 372, 18, 258, 126, 8, U.alpha(U.C.bg, 0.86));
      U.graph(c, 384, 40, 234, 92, s.log, {
        lo: 0,
        hi: 1,
        n: 192,
        color: on ? U.C.good : U.C.bad,
        back: false,
        width: 3,
      });
      if (on) {
        U.line(
          c,
          [
            [384, 132 - P.peak * 92],
            [618, 132 - P.peak * 92],
          ],
          U.alpha(U.C.bad, 0.7),
          1.5,
          [5, 5],
        );
        U.line(
          c,
          [
            [384, 132 - P.calm * 92],
            [618, 132 - P.calm * 92],
          ],
          U.alpha(U.C.blue, 0.7),
          1.5,
          [5, 5],
        );
      }
      U.text(c, '緊張程度', 384, 34, U.C.mute, 13);
      if (on) U.text(c, ['堆高', '放掉', '休息'][s.st]!, 618, 34, U.C.hot, 14, 'right', 700);
    },
    say: (s) => [`平靜的時間 ${s.calm.toFixed(0)} 秒`, null],
  }),
});
