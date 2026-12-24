/** 打擊感 */
import type { Spark } from '../kit';
import { demo } from '../types';

export const hitStop = demo({
  id: 'hit-stop',
  name: '打擊停頓',
  tag: '打中的瞬間停一下，力道才看得見',
  lanes: ['直接揮過去', '打中就停一下'],
  look: '同樣的一刀。下面那格碰到巨人時，兩個人都定住一瞬間，再彈開。',
  text: [
    '刀子碰到敵人的那一格只有 1/60 秒，眼睛根本來不及看。打中時讓雙方定格 0.05～0.12 秒，火花照飛、畫面照動，大腦就會覺得「砍進去了」。',
    '越重的攻擊停越久。超過 0.15 秒會開始像當機，把停頓留給重擊和最後一擊。',
  ],
  use: '近戰、重擊、暴擊、擊殺。每秒好幾下的連射不要每發都停，會變成一直卡。',
  trap: [
    '把整個遊戲的時間停掉：音效、火花、介面一起停，看起來就是當機。',
    '停頓時不收按鍵，玩家的連段會斷。',
    '連線遊戲只停自己的畫面，兩邊會對不起來。',
  ],
  signs: ['打起來沒有力道', '不知道有沒有打中', '劍像穿過空氣'],
  params: {
    ms: { label: '停多久', min: 0, max: 0.3, step: 0.01, v: 0.09, unit: '秒' },
    shake: { label: '停住時敵人微微發抖', v: 1 },
  },
  code: (P) => `打中(攻擊者, 目標):
    攻擊者.停頓 = 目標.停頓 = ${P.ms}

每一格更新角色:
    如果 停頓 > 0: 停頓 -= 真實經過時間; 不動
    # 火花、鏡頭、聲音照常走${P.shake ? '\n    # 目標左右抖 1～2 px' : ''}`,
  ask: (P) =>
    `加上打擊停頓：攻擊命中時，攻擊者與目標的動作都暫停 ${P.ms} 秒（重擊再久一點，最多 0.15 秒）。每個角色自己記剩餘停頓、用真實時間倒數；粒子、鏡頭、音效、介面不停，停頓期間照樣收輸入並存進緩衝。${P.shake ? '停住時目標左右抖動 1～2 px。' : ''}`,
  check:
    '錄影一格一格看：命中後雙方姿勢維持設定的時間，火花仍在移動；停頓中按的攻擊會在結束後出來。',
  keys: [['b', '攻擊']],
  loop: 3,
  still: 0.64,
  init: () => ({
    act: 9,
    stop: 0,
    rec: 9,
    done: true,
    t: 0,
    sparks: [] as Spark[],
    held: 0,
    log: [] as number[],
  }),
  make: (U) => {
    const arm = (t: number) =>
      t < 0.12
        ? U.lerp(-1.9, -2.6, t / 0.12)
        : t < 0.24
          ? U.lerp(-2.6, 0.75, (t - 0.12) / 0.12)
          : U.lerp(0.75, -1.9, U.smooth((t - 0.42) / 0.3));
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        U.fly(s.sparks, dt);
        if (I.hit('b') && s.act > 0.45) {
          s.act = 0;
          s.done = false;
          I.snd('swing');
        }
        if (s.stop > 0) {
          s.stop -= dt;
          s.held += dt;
          if (s.stop <= 0) s.rec = 0;
        } else {
          s.act += dt;
          s.rec += dt;
          if (!s.done && s.act > 0.195) {
            s.done = true;
            s.held = 0;
            U.burst(s.sparks, 356, 84, 18, {
              v: 300,
              dir: -0.6,
              wide: 2.2,
              color: U.C.hot,
              life: 0.5,
            });
            I.snd('heavy');
            if (on && P.ms > 0) s.stop = P.ms;
            else s.rec = 0;
          }
        }
        U.push(s.log, s.stop > 0 ? 2 : s.act < 0.3 ? 1 : 0, 180);
      },
      draw(c, s, P, _, w, h) {
        const G = 134;
        U.stage(c, w, h, 'castle', G);
        U.torch(c, 80, 70, s.t);
        U.torch(c, 570, 70, s.t + 4);
        const hot = s.stop > 0 || s.rec < 0.05;
        if (hot) U.glow(c, 356, 84, 120, U.C.hot, 0.6);
        const push = s.rec < 1 ? 30 * (1 - Math.exp(-s.rec * 11)) * Math.exp(-s.rec * 2.2) : 0;
        const jit = s.stop > 0 && P.shake ? Math.sin(s.t * 170) * 2.4 : 0;
        U.shadow(c, 380 + push, G, 0, 56);
        U.golem(c, 380 + push + jit, G, {
          h: 74,
          face: -1,
          lean: s.rec < 1 ? 0.22 * Math.exp(-s.rec * 6) : 0,
          flat: hot ? '#fff3dc' : undefined,
        });
        const a = arm(s.act);
        U.shadow(c, 292, G, 0, 28);
        U.man(c, 292, G, { h: 50, arm: a, lean: s.act < 0.3 ? 0.16 : 0, color: '#4f8fe0' });
        const [hx, hy] = U.hand(292, G, a, 1, 50);
        if (s.act > 0.13 && s.act < 0.3) U.slash(c, hx - 8, hy, 66, -2.4, a, U.C.ink, 0.55);
        U.sword(c, hx, hy, a, 58);
        U.sparks(c, s.sparks);
        s.log.forEach((k, i) => {
          const H = k ? 14 : 4;
          U.box(c, 50 + i * 3, 172 - H, 2, H, 1, k === 2 ? U.C.hot : k ? U.C.ink : U.C.line);
        });
        if (s.stop > 0) U.tag(c, '停住', 380, 46, U.C.hot);
      },
      say: (s, P, on) =>
        !s.done || s.act > 5
          ? ['']
          : on
            ? [`碰到了 ${U.ms(P.ms + 1 / 60)}`, P.ms >= 0.04 && P.ms <= 0.16]
            : ['只碰到 1 格', false],
      bot: (_, __, t) => (t % 1.5 > 0.35 && t % 1.5 < 0.45 ? 'b' : ''),
    };
  },
});

export const phases = demo({
  id: 'phases',
  name: '前搖、判定、收招',
  tag: '一次攻擊有三段，收招能不能取消決定性格',
  lanes: ['收招時不能動', '收招可以翻滾'],
  look: '砍完巨人馬上反擊，兩個人都按了翻滾。上面還在收招，被打中；下面滾開了。',
  text: [
    '按下攻擊後先舉起武器（前搖），有幾格真的會打到人（判定），再把手收回來（收招）。前搖短就覺得靈敏，收招長就代表揮空要付出代價。',
    '收招途中能不能用翻滾打斷，是輕快和沉重最大的分界：可以，玩家能一直搶攻；不行，每一刀都要想清楚。',
  ],
  use: '近戰、技能、裝填。英雄感的快節奏遊戲給短前搖和寬鬆的取消；要壓迫感就讓收招留得住人。',
  trap: [
    '前搖的前幾格沒有動作，玩家以為沒按到。',
    '判定跟著動畫事件開關，掉格時整段被跳過。',
    '什麼都能取消，攻擊就沒有風險了。',
  ],
  signs: ['攻擊出來很慢、很鈍', '揮刀時想閃卻閃不掉', '亂揮也不會被處罰'],
  params: {
    up: { label: '前搖', min: 0.02, max: 0.5, step: 0.01, v: 0.12, unit: '秒' },
    act: { label: '判定', min: 0.02, max: 0.3, step: 0.01, v: 0.08, unit: '秒' },
    rec: { label: '收招', min: 0.05, max: 0.9, step: 0.01, v: 0.5, unit: '秒' },
    from: { label: '收招過多久可以取消', min: 0, max: 0.5, step: 0.01, v: 0.08, unit: '秒' },
  },
  code: (P) => `攻擊 = { 前搖: ${P.up}, 判定: ${P.act}, 收招: ${P.rec}, 可取消: ${P.from} }

判定開著 = 前搖 <= t < 前搖 + 判定
如果 按翻滾 而且 t > 前搖 + 判定 + 可取消:
    結束攻擊(); 翻滾()`,
  ask: (P) =>
    `把攻擊寫成資料：前搖 ${P.up} 秒、判定 ${P.act} 秒、收招 ${P.rec} 秒，收招開始 ${P.from} 秒後可以用翻滾取消。用固定的物理步驟計時，不要靠動畫事件；任何方式離開攻擊（取消、受傷、死亡）都要關掉判定。`,
  check: '顯示判定框，一格一格看三段長度；在每一段各按一次翻滾，只有允許的那段會取消。',
  keys: [
    ['b', '攻擊'],
    ['a', '翻滾'],
  ],
  loop: 2.9,
  still: 1.32,
  init: () => ({
    t: 0,
    act: 9,
    roll: 9,
    x: 250,
    foe: -0.55,
    hurt: 9,
    hit: 9,
    done: true,
    safe: false,
    over: 0,
    want: 9,
  }),
  make: (U) => {
    const WARN = 0.85;
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        s.act += dt;
        s.roll += dt;
        s.hurt += dt;
        s.hit += dt;
        s.want += dt;
        s.foe += dt;
        const all = P.up + P.act + P.rec;
        const busy = s.act < all;
        if (I.hit('b') && !busy && s.roll > 0.4 && s.hurt > 0.5) {
          s.act = 0;
          s.done = false;
          I.snd('swing');
        }
        if (!s.done && s.act >= P.up) {
          s.done = true;
          if (s.x > 215) {
            s.hit = 0;
            I.snd('hit');
          }
        }
        if (I.hit('a')) s.want = 0;
        const free = !busy || (on && s.act > P.up + P.act + P.from);
        if (s.want < 0.12 && free && s.roll > 0.4 && s.hurt > 0.4) {
          s.want = 9;
          s.act = 9;
          s.roll = 0;
          I.snd('jump');
        }
        if (s.roll < 0.34) s.x -= 340 * dt;
        else if (s.roll > 1.1 && s.x < 250) s.x = Math.min(250, s.x + 150 * dt);
        if (s.foe > WARN && s.foe - dt <= WARN) {
          if (s.x > 205) {
            s.hurt = 0;
            s.act = 9;
            s.safe = false;
            I.snd('hurt');
          } else {
            s.safe = true;
            I.snd('land');
          }
          s.over = 0.01;
        }
        if (s.over) s.over += dt;
        if (s.foe > 2.4) {
          s.foe = 0;
          s.over = 0;
        }
      },
      draw(c, s, P, on, w, h) {
        const G = 124;
        U.stage(c, w, h, 'castle', G);
        const k =
          s.foe < 0 ? 0 : s.foe < WARN ? U.smooth(s.foe / 0.3) : 1 - U.smooth((s.foe - WARN) / 0.5);
        const arm = s.foe >= WARN && s.foe < WARN + 0.25 ? 0.9 : U.lerp(0.8, -2.3, k);
        if (s.foe > 0 && s.foe < WARN)
          U.box(c, 208, G - 2, 100, 5, 2, U.alpha(U.C.bad, 0.4 + 0.4 * (s.foe / WARN)));
        U.golem(c, 330, G, {
          h: 72,
          face: -1,
          arm,
          flat: s.hit < 0.05 ? '#fff3dc' : undefined,
          eye: k > 0.4 ? '#ff6a5a' : undefined,
        });
        if (s.foe > 0.1 && s.foe < WARN) U.tag(c, '！', 338, 34, U.C.bad, 18);
        const all = P.up + P.act + P.rec;
        const t = s.act;
        const a =
          t < P.up
            ? U.lerp(-1.4, -2.7, U.smooth(t / P.up))
            : t < P.up + P.act
              ? U.lerp(-2.7, 0.7, (t - P.up) / P.act)
              : t < all
                ? U.lerp(0.7, -0.5, U.smooth((t - P.up - P.act) / P.rec))
                : -0.5;
        const rolling = s.roll < 0.34;
        c.save();
        if (rolling) {
          c.translate(s.x, G - 18);
          c.rotate(-(s.roll / 0.34) * U.TAU);
          U.man(c, 0, 16, { h: 36, color: on ? '#3aa88a' : '#d0606c', alpha: 0.85 });
        } else {
          U.shadow(c, s.x, G, 0, 28);
          U.man(c, s.x, G, {
            h: 48,
            arm: a,
            hurt: s.hurt < 0.6,
            lean: s.hurt < 0.4 ? -0.5 : t < P.up + P.act ? 0.15 : 0,
            color: on ? '#3aa88a' : '#d0606c',
          });
          const [hx, hy] = U.hand(s.x, G, a, 1, 48);
          if (t > P.up && t < P.up + P.act + 0.05) U.slash(c, hx, hy, 60, -2.5, a, U.C.ink, 0.6);
          U.sword(c, hx, hy, a, 52);
        }
        c.restore();
        if (s.hurt < 0.6) U.tag(c, '被打中', s.x - 10, 52, U.C.bad);
        const T = Math.max(1, all);
        U.strip(c, 110, 160, 420, {
          from: 0,
          to: T,
          now: t < T ? t : null,
          spans: [
            { a: 0, b: P.up, color: U.C.blue, label: P.up > 0.09 ? '前搖' : '' },
            { a: P.up, b: P.up + P.act, color: U.C.bad, label: P.act > 0.07 ? '判定' : '' },
            { a: P.up + P.act, b: all, color: U.C.line, label: '收招' },
            ...(on ? [{ a: Math.min(all, P.up + P.act + P.from), b: all, color: U.C.good }] : []),
          ],
        });
      },
      say: (s, _, on) =>
        s.over
          ? s.safe
            ? ['滾開了', true]
            : ['收招被打中', false]
          : [on ? '綠色的部分可以取消' : ''],
      bot: (_, P, t) => {
        const start = 0.7;
        const dodge = start + P.up + P.act + Math.max(0.16, P.from + 0.04);
        return t > start && t < start + 0.08 ? 'b' : t > dodge && t < dodge + 0.08 ? 'a' : '';
      },
    };
  },
});

export const react = demo({
  id: 'react',
  name: '受擊反應',
  tag: '閃白、擊退、硬直：敵人要「有感覺」',
  lanes: ['只扣血', '敵人會痛'],
  look: '兩隻史萊姆扣一樣多的血。上面那隻好像沒事，下面那隻會閃白、變扁、往後彈。',
  text: [
    '打擊感有一半在被打的那一邊。扣血是數字，閃白、被推開、短暫不能動，才是「牠真的被打到了」。',
    '三種反應各管一件事：閃白告訴你打中了，擊退拉開距離，硬直讓你有空間接下一招。',
  ],
  use: '每一種會被打的東西。大型敵人不要每下都硬直，累積夠了再倒一次，才有份量。',
  trap: [
    '整個畫面閃白：刺眼，也可能誘發光敏感癲癇。只閃敵人。',
    '擊退把敵人推進牆裡或推下懸崖，要做碰撞。',
    '硬直太長，敵人被連到死都不能動。',
  ],
  signs: ['敵人被打像沒感覺', '打起來像在扣數字', '敵人被砍還繼續往前走'],
  params: {
    flash: { label: '閃白', min: 0, max: 0.3, step: 0.01, v: 0.08, unit: '秒' },
    push: { label: '擊退', min: 0, max: 400, step: 10, v: 220, unit: 'px/秒' },
    stun: { label: '硬直', min: 0, max: 1, step: 0.05, v: 0.35, unit: '秒' },
    squash: { label: '被打時變扁', v: 1 },
  },
  code: (P) => `受傷(傷害, 方向):
    血量 -= 傷害
    閃白計時 = ${P.flash}
    速度 = 方向 * ${P.push}
    硬直計時 = ${P.stun}     # 這段時間不走路也不攻擊`,
  ask: (P) =>
    `讓敵人對受擊有反應：命中的同一格變成白色 ${P.flash} 秒、往受力方向以 ${P.push} px/秒 擊退並快速衰減、硬直 ${P.stun} 秒不能移動或攻擊${P.squash ? '、外觀壓扁再彈回（不要改碰撞框）' : ''}。擊退要做碰撞檢查；大型敵人改成累積到門檻才硬直。`,
  check: '關掉聲音和傷害數字，光看畫面也分得出打中和沒打中。',
  keys: [['b', '射箭']],
  loop: 3.4,
  still: 1.03,
  init: () => ({
    x: 520,
    v: 0,
    flash: 0,
    stun: 0,
    hp: 5,
    sq: 9,
    t: 0,
    arrows: [] as number[],
    pop: 9,
    dead: 0,
    sparks: [] as Spark[],
    shot: 9,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.shot += dt;
      s.sq += dt;
      s.pop += dt;
      s.flash -= dt;
      s.stun -= dt;
      U.fly(s.sparks, dt);
      if (s.dead) {
        s.dead += dt;
        if (s.dead > 0.8) Object.assign(s, { x: 580, v: 0, hp: 5, dead: 0, flash: 0, stun: 0 });
      }
      if (I.hit('b')) {
        s.arrows.push(150);
        s.shot = 0;
        I.snd('swing');
      }
      s.v *= Math.exp(-7 * dt);
      s.x = U.clamp(s.x + s.v * dt - (s.stun > 0 || s.dead ? 0 : 42 * dt), 230, 610);
      s.arrows = s.arrows.map((x) => x + 620 * dt);
      if (!s.dead && s.arrows.length && s.arrows[0]! > s.x - 18) {
        s.arrows.shift();
        s.hp--;
        s.pop = 0;
        I.snd('hit');
        if (on) {
          s.flash = P.flash;
          s.v = P.push;
          s.stun = P.stun;
          s.sq = 0;
          U.burst(s.sparks, s.x - 14, 108, 9, {
            v: 170,
            dir: Math.PI,
            wide: 1.8,
            color: '#d9ffd0',
          });
        }
        if (s.hp <= 0) {
          s.dead = 0.001;
          U.burst(s.sparks, s.x, 112, on ? 22 : 0, { v: 220, color: U.C.slime });
        }
      }
      s.arrows = s.arrows.filter((x) => x < 660);
    },
    draw(c, s, P, on, w, h) {
      const G = 134;
      U.stage(c, w, h, 'forest', G);
      const pull = s.shot < 0.12 ? 1 - s.shot / 0.12 : 0;
      U.shadow(c, 130, G, 0, 28);
      U.man(c, 130 - pull * 3, G, { h: 50, arm: -0.1, color: '#4f8fe0' });
      const [hx, hy] = U.hand(130, G, -0.1, 1, 50);
      c.beginPath();
      c.arc(hx - 6, hy, 19, -1.15, 1.15);
      c.strokeStyle = '#c99257';
      c.lineWidth = 4;
      c.stroke();
      for (const x of s.arrows) {
        U.line(
          c,
          [
            [x - 24, hy],
            [x, hy],
          ],
          '#e9e2cf',
          3,
        );
        U.poly(
          c,
          [
            [x + 7, hy],
            [x - 2, hy - 5],
            [x - 2, hy + 5],
          ],
          '#dfe6f5',
        );
      }
      if (!s.dead) {
        const k =
          on && P.squash && s.sq < 0.5 ? Math.exp(-s.sq * 9) * Math.cos(s.sq * 24) * 0.4 : 0;
        const hop = s.stun > 0 ? 0 : Math.abs(Math.sin(s.t * 5)) * 5;
        U.shadow(c, s.x, G, hop, 40);
        U.slime(c, s.x, G - hop, {
          s: 42,
          face: -1,
          sx: 1 - k,
          sy: 1 + k,
          flat: on && s.flash > 0 ? '#ffffff' : undefined,
          mad: s.stun <= 0,
        });
        for (let i = 0; i < 5; i++)
          U.box(c, s.x - 30 + i * 12, 78, 10, 6, 2, i < s.hp ? U.C.bad : '#00000066');
      }
      U.sparks(c, s.sparks);
      if (s.pop < 0.6) U.text(c, '−1', s.x + 4, 66 - s.pop * 22, U.C.ink, 18, 'center', 700);
    },
    say: (_, __, on) => [on ? '停下來、往後退' : '照樣往前走', on],
    bot: (_, __, t) => (t % 0.85 > 0.4 && t % 0.85 < 0.5 ? 'b' : ''),
  }),
});

export const iframes = demo({
  id: 'iframes',
  name: '無敵時間',
  tag: '被打一次之後，給一點時間逃開',
  lanes: ['碰著就一直扣', '受傷後短暫無敵'],
  look: '兩個人都走進刺裡。上面每一格都在扣血，下面扣一次、被彈開、閃爍的時候不會再受傷。',
  text: [
    '碰到刺的時候，遊戲每一格都會檢查到「碰到了」。每次都扣血，一個失誤就死。第一次受傷後給 0.5～1 秒的無敵，玩家才有機會離開。',
    '翻滾的無敵是同一件事反過來用：把無敵放在翻滾開頭，抓準時機就變成技巧。',
  ],
  use: '玩家角色、任何會待在危險區裡的東西。一般敵人不要給，不然連射武器會變弱；改記「這一刀打過誰」。',
  trap: [
    '閃爍比無敵早停：玩家以為還安全。兩件事要用同一個計時。',
    '無敵結束時人還站在刺上，而「進入」的事件不會再觸發一次。',
    '無敵太長，玩家會拿來直接穿過陷阱。',
  ],
  signs: ['碰一下就死了', '血量瞬間見底', '被圍住就沒救'],
  params: {
    dur: { label: '無敵多久', min: 0, max: 1.5, step: 0.05, v: 0.8, unit: '秒' },
    hz: { label: '一秒閃幾次', min: 0, max: 15, step: 1, v: 8, unit: '次' },
    push: { label: '彈開', min: 0, max: 500, step: 10, v: 300, unit: 'px/秒' },
  },
  code: (P) => `受傷(傷害, 來源):
    如果 現在 < 安全到: 結束
    血量 -= 傷害
    安全到 = 現在 + ${P.dur}
    速度 = 遠離(來源) * ${P.push}

看得到 = 現在 >= 安全到 或 閃爍(${P.hz} 次/秒)`,
  ask: (P) =>
    `玩家受傷後 ${P.dur} 秒內不再受傷，期間角色閃爍（每秒 ${P.hz} 次），並以 ${P.push} px/秒 往遠離傷害來源的方向彈開。閃爍和無敵用同一個計時；無敵結束時重新檢查有沒有還碰著傷害區。掉落深淵與劇情死亡不受影響。`,
  check: '站在刺上不動：第一下扣血，之後每隔一段無敵時間才扣一次，不會每格都扣。',
  keys: [
    ['l', '←'],
    ['r', '→'],
  ],
  loop: 3.2,
  still: 1.5,
  init: () => ({
    x: 170,
    v: 0,
    hp: 100,
    safe: 0,
    hurt: 9,
    hits: 0,
    t: 0,
    run: 0,
    log: [] as number[],
    n: 0,
    dead: 0,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      if (s.dead) {
        s.dead += dt;
        if (!I.auto && s.dead > 1)
          Object.assign(s, { x: 170, v: 0, hp: 100, safe: 0, hits: 0, log: [], dead: 0, t: 0 });
        return;
      }
      const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
      s.v = U.near(s.v, d * 110, 900 * dt);
      s.x = U.clamp(s.x + s.v * dt, 20, 620);
      s.run += Math.abs(s.v) * dt * 0.08;
      s.safe -= dt;
      s.hurt += dt;
      const touch = s.x > 292 && s.x < 388;
      s.n++;
      if (touch && (on ? s.safe <= 0 : s.n % 2 === 0)) {
        s.hp -= on ? 20 : 1.4;
        s.hits++;
        s.hurt = 0;
        U.push(s.log, s.t, 200);
        if (on) {
          s.safe = P.dur;
          s.v = s.x < 340 ? -P.push : P.push;
          I.snd('hurt');
        }
        if (s.hp <= 0) s.dead = dt;
      }
    },
    draw(c, s, P, on, w, h) {
      const G = 122;
      U.stage(c, w, h, 'castle', G);
      U.spikes(c, 304, G, 72, 16);
      const safe = on && s.safe > 0;
      if (safe) U.glow(c, s.x, G - 22, 42, U.C.hot, 0.6);
      const hide = safe && P.hz > 0 && Math.floor(s.safe * P.hz * 2) % 2 === 0;
      if (!s.dead) {
        U.shadow(c, s.x, G, 0, 26);
        U.man(c, s.x, G, {
          h: 46,
          face: s.v < -5 && s.hurt > 0.3 ? -1 : 1,
          run: Math.abs(s.v) > 8 ? s.run : null,
          hurt: s.hurt < 0.4,
          lean: s.hurt < 0.2 ? -0.35 : 0,
          alpha: hide ? 0.25 : 1,
          flat: s.hurt < 0.04 ? '#ffffff' : undefined,
          color: on ? '#3aa88a' : '#d0606c',
        });
      } else U.tag(c, '倒下了', 330, 70, U.C.bad);
      for (let i = 0; i < 5; i++) {
        U.heart(c, 26 + i * 24, 30, 18, '#00000077');
        const k = U.clamp(s.hp / 20 - i);
        if (k > 0) {
          c.save();
          c.beginPath();
          c.rect(16 + i * 24, 14, 20 * k, 30);
          c.clip();
          U.heart(c, 26 + i * 24, 30, 18, '#ff6b78');
          c.restore();
        }
      }
      U.strip(c, 110, 160, 420, {
        from: 0,
        to: 3.2,
        now: s.t < 3.2 ? s.t : null,
        spans: on
          ? s.log.map((t) => ({ a: t, b: Math.min(3.2, t + P.dur), color: U.C.hot, label: '無敵' }))
          : [],
        marks: s.log.map((t) => ({ t, color: U.C.bad })),
      });
    },
    say: (s, _, on) =>
      s.hits ? [`受傷 ${s.hits} 次，剩 ${Math.max(0, Math.round(s.hp))}`, on && s.hp > 30] : [''],
    bot: (_, __, t) => (t < 1.2 || (t > 1.45 && t < 2.2) ? 'r' : ''),
  }),
});

export const hitbox = demo({
  id: 'hitbox',
  name: '判定框只打一次',
  tag: '一刀下去，同一個敵人只算一次',
  lanes: ['碰到就扣', '記得打過誰'],
  look: '黃色是會打到人的範圍，藍色是會被打到的範圍。上面那格同一刀扣了好幾次血。',
  text: [
    '畫面上的圖和「有沒有打中」是兩回事。攻擊用一塊看不見的判定框，身體用另一塊受擊框，兩塊重疊才算中。',
    '判定會開好幾格，每一格都會重疊到同一個敵人。每一刀記一份名單，打過的就跳過；下一刀開始才清空。這樣一刀能同時砍到兩個敵人，各算一次。',
  ],
  use: '近戰、光束、陷阱。玩家的受擊框做得比身體小一點，攻擊框比武器大一點，玩起來比較公平。',
  trap: [
    '用一個「已經打到了」的開關：砍到第一個敵人之後，第二個就沒事。',
    '每一格都清空名單，等於沒記。',
    '攻擊被打斷時忘了關判定框，角色站著也會傷人。',
  ],
  signs: ['一刀扣了好幾次血', '同一刀只打得到一個敵人', '還沒揮到就受傷'],
  params: {
    frames: { label: '判定開幾格', min: 1, max: 20, step: 1, v: 9, unit: '格' },
    show: { label: '顯示判定框', v: 1 },
  },
  code: (P) => `開始攻擊: 打過的 = 空的名單

判定開著的 ${P.frames} 格裡，每一格:
    對每個 碰到判定框 的敵人:
        如果 不在 打過的 裡:
            敵人.受傷(); 加進 打過的`,
  ask: (P) =>
    `攻擊的判定框和角色的受擊框分開，不要用圖片的大小。判定開 ${P.frames} 格（用固定步驟計算），每一次攻擊維護一份「已經打中」的名單，同一刀對同一個目標只算一次，下一刀開始時才清空；攻擊被取消、受傷、死亡時一定要關掉判定框。另外做一個顯示所有框的除錯開關。`,
  check: '一刀同時砍兩個敵人，各扣一次；把判定拉長到 20 格，傷害不變。',
  keys: [['b', '攻擊']],
  loop: 3,
  still: 0.72,
  init: () => ({ act: 9, hp: [60, 60], seen: [false, false], pop: [9, 9], lost: 0, n: 0, last: 0 }),
  make: (U) => {
    const UP = 0.16;
    const XS = [344, 408];
    return {
      step(s, dt, P, I, on) {
        s.act += dt;
        s.pop = s.pop.map((x) => x + dt);
        const live = P.frames / 60;
        if (I.hit('b') && s.act > UP + live + 0.15) {
          s.act = 0;
          s.seen = [false, false];
          s.lost = 0;
          if (s.hp.some((x) => x <= 6)) s.hp = [60, 60];
          I.snd('swing');
        }
        s.n++;
        if (s.act >= UP && s.act < UP + live && s.n % 2 === 0)
          for (const i of [0, 1])
            if (!on || !s.seen[i]) {
              s.seen[i] = true;
              s.hp[i] = Math.max(0, s.hp[i]! - 6);
              s.pop[i] = 0;
              s.lost++;
              I.snd('hit');
            }
      },
      draw(c, s, P, _, w, h) {
        const G = 146;
        U.stage(c, w, h, 'cave', G);
        const live = P.frames / 60;
        const open = s.act >= UP && s.act < UP + live;
        const a =
          s.act < UP
            ? U.lerp(-1.6, -2.6, s.act / UP)
            : s.act < UP + live
              ? U.lerp(-2.6, 0.6, U.smooth((s.act - UP) / Math.min(live, 0.12)))
              : U.lerp(0.6, -1.6, U.smooth((s.act - UP - live) / 0.3));
        XS.forEach((x, i) => {
          U.shadow(c, x, G, 0, 36);
          U.slime(c, x, G, {
            s: 44,
            face: -1,
            color: i ? '#c98be0' : U.C.slime,
            flat: s.pop[i]! < 0.03 ? '#ffffff' : undefined,
          });
          U.bar(c, x - 26, 84, 52, 8, s.hp[i]! / 60, U.C.bad);
          if (P.show) {
            c.strokeStyle = U.C.blue;
            c.lineWidth = 2;
            c.strokeRect(x - 21, G - 34, 42, 34);
          }
        });
        U.shadow(c, 262, G, 0, 28);
        U.man(c, 262, G, { h: 52, arm: a, lean: open ? 0.16 : 0, color: '#4f8fe0' });
        const [hx, hy] = U.hand(262, G, a, 1, 52);
        U.sword(c, hx, hy, a, 62);
        if (P.show && open) {
          U.box(c, 288, G - 58, 140, 54, 4, U.alpha(U.C.hot, 0.28));
          c.strokeStyle = U.C.hot;
          c.strokeRect(288, G - 58, 140, 54);
        }
      },
      say: (s) => (s.lost ? [`這一刀打中 ${s.lost} 次`, s.lost <= 2] : ['']),
      bot: (_, __, t) => (t % 1.5 > 0.4 && t % 1.5 < 0.5 ? 'b' : ''),
    };
  },
});

export const telegraph = demo({
  id: 'telegraph',
  name: '攻擊預告',
  tag: '出手前先讓玩家看懂',
  lanes: ['說打就打', '先舉手再打'],
  look: '假設玩家看到之後要 0.3 秒才反應得過來。上面那格根本來不及，下面閃得掉。',
  text: [
    '人從看到到按下按鍵，大約要 0.25～0.35 秒。敵人的前搖比這個短，玩家就不是輸在技術，而是被擲骰子。',
    '一個清楚的姿勢加上一個提示（地上的紅圈、聲音、眼睛發光），從預告的第一格就開始。難度可以用縮短預告來調，但是不要低於反應時間。',
  ],
  use: '會造成傷害的攻擊至少 0.4 秒，大招和畫面外的攻擊 0.6 秒以上。更快的小攻擊要靠固定節奏，讓玩家用猜的也能猜中。',
  trap: [
    '預告只有顏色變化：色弱的玩家和忙著看別處的人會漏掉。',
    '動作已經收回去了，傷害範圍還留著。',
    '每個敵人的預告都長一樣，玩家學不到東西。',
  ],
  signs: ['不知道自己怎麼死的', '玩家只能一直亂滾', '覺得敵人很不公平'],
  params: {
    warn: { label: '預告多久', min: 0.05, max: 1.4, step: 0.05, v: 0.7, unit: '秒' },
    react: { label: '玩家的反應時間', min: 0.15, max: 0.6, step: 0.01, v: 0.3, unit: '秒' },
    mark: { label: '地上畫出範圍', v: 1 },
  },
  code: (P) => `敵人決定攻擊:
    擺出舉手的姿勢; ${P.mark ? '地上畫出範圍; ' : ''}播提示聲
    等 ${P.warn} 秒            # 要大於反應時間 ${P.react}
    開判定 0.1 秒
    收招 0.6 秒              # 玩家的反擊機會`,
  ask: (P) =>
    `每個會造成傷害的敵人攻擊都加上預告：先擺出清楚、停得住的姿勢 ${P.warn} 秒，第一格就給一個提示（${P.mark ? '地面範圍、' : ''}聲音或發光），預告結束才開判定，之後留 0.6 秒收招讓玩家反擊。數值寫在每招的資料裡，難度只縮短預告，最短不低於 0.4 秒。`,
  check: '找沒玩過的人試：第三次看到同一招時應該閃得掉；把聲音關掉、改成灰階也看得懂。',
  keys: [['a', '往後跳']],
  loop: 2.6,
  still: 0.98,
  init: () => ({
    t: 0,
    foe: -0.4,
    x: 330,
    back: 9,
    hurt: 9,
    miss: false,
    over: false,
    dust: [] as Spark[],
  }),
  make: (U) => {
    const time = (P: { warn: number }, on: boolean) => (on ? P.warn : 0.12);
    return {
      step(s, dt, P, I, on) {
        const W = time(P, on);
        s.t += dt;
        s.foe += dt;
        s.back += dt;
        s.hurt += dt;
        U.fly(s.dust, dt);
        const wants = I.auto ? s.foe >= P.react && s.foe - dt < P.react : I.hit('a');
        if (wants && s.back > 0.5 && s.hurt > 0.5) {
          s.back = 0;
          I.snd('jump');
        }
        if (s.back < 0.26) s.x -= 420 * dt;
        else if (s.back > 1 || (s.back > 0.5 && s.foe < 0)) s.x = Math.min(330, s.x + 260 * dt);
        if (s.foe >= W && s.foe - dt < W) {
          s.miss = s.x < 292;
          s.over = true;
          U.burst(s.dust, 330, 130, 16, { v: 190, color: '#cfc3dd', wide: 2.6 });
          I.snd('heavy');
          if (!s.miss) s.hurt = 0;
        }
        if (s.foe > 2.2) {
          s.foe = -0.3;
          s.over = false;
        }
      },
      draw(c, s, P, on, w, h) {
        const G = 132;
        const W = time(P, on);
        U.stage(c, w, h, 'castle', G);
        const up = s.foe > 0 && s.foe < W;
        const k = up ? U.smooth(s.foe / Math.min(0.25, W * 0.7)) : 0;
        const arm = up ? U.lerp(0.7, -2.1, k) : s.foe >= W && s.foe < W + 0.4 ? 1.15 : 0.7;
        if (up && P.mark && on) {
          c.beginPath();
          c.ellipse(334, G + 6, 54, 9, 0, 0, U.TAU);
          c.fillStyle = U.alpha(U.C.bad, 0.25);
          c.fill();
          c.beginPath();
          c.ellipse(334, G + 6, 54 * (s.foe / W), 9 * (s.foe / W), 0, 0, U.TAU);
          c.fillStyle = U.alpha(U.C.bad, 0.6);
          c.fill();
        }
        U.shadow(c, 400, G, 0, 66);
        U.golem(c, 400, G, {
          h: 92,
          face: -1,
          arm,
          lean: s.foe >= W && s.foe < W + 0.3 ? 0.12 : 0,
          eye: up ? '#ff5a4a' : undefined,
        });
        const hop = s.back < 0.26 ? Math.sin((s.back / 0.26) * Math.PI) * 24 : 0;
        U.shadow(c, s.x, G, hop, 28);
        U.man(c, s.x, G - hop, {
          h: 48,
          air: hop > 1,
          hurt: s.hurt < 0.8,
          lean: s.hurt < 0.4 ? -0.6 : 0,
          sy: s.hurt < 0.4 ? 0.7 : 1,
          color: on ? '#3aa88a' : '#d0606c',
        });
        U.sparks(c, s.dust);
        if (up && on) U.tag(c, '！', 392, 26, U.C.bad, 18);
        U.strip(c, 120, 162, 400, {
          from: 0,
          to: 1.5,
          now: s.foe >= 0 && s.foe < 1.5 ? s.foe : null,
          spans: [{ a: 0, b: W, color: U.C.bad, label: W > 0.25 ? '預告' : '' }],
          marks: [{ t: P.react, color: U.C.blue, label: '反應過來', align: 'right' }],
        });
      },
      say: (s) => (s.over ? (s.miss ? ['閃過了', true] : ['被打中', false]) : ['']),
    };
  },
});

export const juice = demo({
  id: 'juice',
  name: '一層一層加回饋',
  tag: '規則一樣，回應大聲一點',
  lanes: ['什麼都沒加', '加上回饋'],
  look: '兩邊的子彈和傷害完全一樣。把開關一個一個打開，看哪一個最有感覺，再看哪一個拿掉也沒差。',
  text: [
    '玩家做了一件事，遊戲要「回答」他：槍口的光、敵人閃白、碎片、後座力、鏡頭一震、牆上留下的痕跡。這些不改規則，只改感覺。',
    '每一層都會搶注意力。加到滿之後，再把拿掉也不會想念的關掉，剩下的才是需要的。',
  ],
  use: '玩家最常做的那幾個動作。恐怖、解謎、擬真遊戲通常越少越好。',
  trap: [
    '操作還很慢就先加特效，變成又花又難用。',
    '每發子彈都震動，瞄不準也看不到敵人的子彈。',
    '同一個音效每次一模一樣，聽十下就煩了。音高隨機差 5%。',
  ],
  signs: ['遊戲可以玩，但是很無聊', '射擊沒有爽感', '特效太多，看不到子彈'],
  params: {
    light: { label: '槍口的光', v: 1 },
    flash: { label: '敵人閃白', v: 1 },
    push: { label: '擊退', v: 1 },
    spark: { label: '碎片', v: 1 },
    kick: { label: '後座力', v: 1 },
    shake: { label: '鏡頭一震', v: 1 },
    mark: { label: '留下痕跡', v: 1 },
  },
  code: (P) =>
    [
      '打中敵人(位置, 方向):',
      ...(P.flash ? ['    敵人.閃白(0.06 秒)'] : []),
      ...(P.push ? ['    敵人.速度 += 方向 * 120'] : []),
      ...(P.spark ? ['    噴碎片(位置, 8)'] : []),
      ...(P.shake ? ['    鏡頭.震動 += 0.15'] : []),
      ...(P.mark ? ['    牆上留下痕跡(位置)'] : []),
      '    播聲音(打中, 音高 = 隨機(0.95, 1.05))',
    ].join('\n'),
  ask: (P) =>
    `替射擊與命中加上回饋，同一格就要發生：${[
      P.light && '槍口閃光',
      P.kick && '射手的後座力',
      P.flash && '敵人閃白 0.06 秒',
      P.push && '小幅擊退',
      P.spark && '碎片粒子',
      P.shake && '很小的鏡頭震動',
      P.mark && '留下痕跡（有數量上限）',
    ]
      .filter(Boolean)
      .join(
        '、',
      )}、音高隨機 ±5% 的音效。每一層都要有自己的開關與強度，並在設定裡提供「減少閃爍與震動」。`,
  check: '全部打開時仍然看得清楚敵人的子彈和預告；大面積閃爍每秒不超過三次。',
  keys: [['b', '射擊（按住）']],
  loop: 3.2,
  still: 1.52,
  init: () => ({
    cd: 0,
    shots: [] as number[],
    foe: [
      { x: 470, v: 0, f: 9 },
      { x: 560, v: 0, f: 9 },
    ],
    sparks: [] as Spark[],
    marks: [] as [number, number, number][],
    kick: 0,
    shake: 0,
    muzzle: 9,
    t: 0,
    n: 0,
    hits: 0,
  }),
  make: (U) => ({
    step(s, dt, P, I, on) {
      s.t += dt;
      s.cd -= dt;
      s.muzzle += dt;
      s.kick *= Math.exp(-14 * dt);
      s.shake = Math.max(0, s.shake - 2.4 * dt);
      U.fly(s.sparks, dt);
      if (I.b && s.cd <= 0) {
        s.cd = 0.15;
        s.shots.push(176);
        s.muzzle = 0;
        s.n++;
        if (on && P.kick) s.kick = 7;
        I.snd('swing', 0.6);
      }
      s.shots = s.shots.map((x) => x + 760 * dt).filter((x) => x < 660);
      for (const f of s.foe) {
        f.f += dt;
        f.v *= Math.exp(-6 * dt);
        f.x += f.v * dt - 18 * dt;
        if (f.x < 330) f.x = 640;
        const i = s.shots.findIndex((x) => x > f.x - 16 && x < f.x + 14);
        if (i < 0) continue;
        s.shots.splice(i, 1);
        s.hits++;
        I.snd('hit');
        if (!on) continue;
        if (P.flash) f.f = 0;
        if (P.push) f.v = 130;
        if (P.shake) s.shake = Math.min(1, s.shake + 0.45);
        if (P.spark)
          U.burst(s.sparks, f.x - 10, 108, 8, {
            v: 210,
            dir: Math.PI,
            wide: 2.2,
            color: '#e8b0ff',
          });
        if (P.mark)
          U.push(
            s.marks,
            [
              f.x + 20 + U.hash(s.hits) * 30,
              140 + U.hash(s.hits, 2) * 22,
              3 + U.hash(s.hits, 3) * 5,
            ],
            40,
          );
      }
    },
    draw(c, s, P, on, w, h) {
      const G = 134;
      const q = s.shake * s.shake * 7;
      c.save();
      c.translate(U.noise(s.t * 22, 1) * q, U.noise(s.t * 22, 2) * q);
      U.stage(c, w + 20, h + 20, 'night', G);
      for (const [x, y, r] of s.marks) U.dot(c, x, y, r, '#a05cc866');
      const bx = 130 - (on ? s.kick : 0);
      U.shadow(c, bx, G, 0, 28);
      U.man(c, bx, G, { h: 50, arm: 0 - (on ? s.kick * 0.03 : 0), color: '#4f8fe0' });
      const [hx, hy] = U.hand(bx, G, 0, 1, 50);
      U.box(c, hx - 4, hy - 5, 26, 7, 2, '#c9d0e2');
      U.box(c, hx - 2, hy, 7, 10, 2, '#7a5537');
      if (on && P.light && s.muzzle < 0.05) {
        U.glow(c, hx + 26, hy - 2, 60, U.C.hot, 0.9);
        U.dot(c, hx + 27, hy - 2, 8, '#fff2c8');
      }
      for (const x of s.shots) U.box(c, x - 14, hy - 4, 18, 5, 2.5, '#ffe08a');
      for (const f of s.foe) {
        U.shadow(c, f.x, G, 0, 40);
        U.slime(c, f.x, G, {
          s: 44,
          face: -1,
          color: '#b77be0',
          flat: on && P.flash && f.f < 0.06 ? '#ffffff' : undefined,
          mad: true,
        });
      }
      U.sparks(c, s.sparks);
      c.restore();
    },
    say: (s) => [s.hits ? `打中 ${s.hits} 發` : '', null],
    bot: (_, __, t) => (t % 1.6 > 0.3 && t % 1.6 < 1.3 ? 'b' : ''),
  }),
});
