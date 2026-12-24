/** 光與粒子 */
import { demo } from '../types';

export const particles = demo({
  id: 'particles',
  name: '粒子的一生',
  tag: '大小、顏色、透明度會隨時間變，才像火',
  lanes: ['從頭到尾一樣', '會長大、變色、消失'],
  look: '兩堆營火每秒冒出一樣多的粒子。差別只在每一顆「活著的時候怎麼變」。',
  text: [
    '粒子系統就是一堆小圖片加上規則：每秒冒幾顆、往哪裡飛、活多久。看起來像不像，幾乎取決於「一生的變化」：剛出來又亮又小，中間最大，最後變暗變透明。',
    '每一顆都加一點隨機的差異，重複的感覺才會不見。',
  ],
  use: '火、煙、魔法、灰塵、爆炸、撿到道具的閃光。',
  trap: [
    '每顆都 new 一個物件，數量一多就卡。用固定大小的陣列重複使用。',
    '消失前沒有變透明，會一顆一顆啪地不見。',
    '每格冒幾顆而不是每秒冒幾顆，幀率不同火勢就不同。',
  ],
  signs: ['特效像一堆圓點', '火焰看起來很假', '粒子突然啪地不見'],
  params: {
    rate: { label: '每秒幾顆', min: 5, max: 160, step: 5, v: 70, unit: '顆' },
    life: { label: '活多久', min: 0.3, max: 3, step: 0.1, v: 1.1, unit: '秒' },
    vary: { label: '隨機差異', min: 0, max: 1, step: 0.05, v: 0.6 },
    add: { label: '重疊時變亮', v: 1 },
  },
  code: (P) => `每秒冒 ${P.rate} 顆，壽命 ${P.life} 秒 ± ${Math.round(P.vary * 100)}%
k = 年齡 / 壽命                 # 0 → 1
大小   = 曲線(0:0.4, 0.3:1, 1:0.2) * 基本大小
顏色   = 漸層(白 → 黃 → 橘 → 暗紅, k)
透明度 = 1 - k²${P.add ? '\n混色   = 相加' : ''}`,
  ask: (P) =>
    `做一個營火粒子：每秒 ${P.rate} 顆、壽命 ${P.life} 秒（隨機 ±${Math.round(P.vary * 100)}%）、往上飄並左右擺動；大小先變大再縮小，顏色由白黃到橘再到暗紅，最後淡出${P.add ? '；用相加混色' : ''}。固定上限的陣列重複使用，沒冒完的小數留到下一格，讓數量和幀率無關。`,
  check: '30 與 144 FPS 下同時存在的粒子數相差不到 5%；沒有任何一顆會突然消失。',
  loop: 6,
  still: 2.4,
  init: () => ({ t: 2 }),
  make: (U) => ({
    step(s, dt) {
      s.t += dt;
    },
    draw(c, s, P, on, w, h) {
      const G = 152;
      U.stage(c, w, h, 'forest', G);
      U.dark(c, w, h, 0.55, [[320, 118, 230, 0.95]]);
      U.man(c, 200, G, { h: 48, arm: 0.2, color: '#4f8fe0' });
      U.man(c, 440, G, { h: 48, face: -1, arm: 0.2, color: '#a46fd0' });
      for (const k of [-1, 1])
        U.line(
          c,
          [
            [320 - 24 * k, G - 2],
            [320 + 22 * k, G - 12],
          ],
          '#6b4a35',
          9,
        );
      const n = Math.floor(s.t * P.rate);
      c.save();
      if (on && P.add) c.globalCompositeOperation = 'lighter';
      for (let i = n; i > n - P.rate * P.life * 1.8 && i >= 0; i--) {
        const age = s.t - i / P.rate;
        const L = P.life * (1 + (U.hash(i, 31) - 0.5) * P.vary);
        if (age < 0 || age > L) continue;
        const k = age / L;
        const sx = (U.hash(i, 32) - 0.5) * 34;
        const x = 320 + sx * (1 - k * 0.7) + Math.sin(age * 6 + i) * 6 * P.vary * k;
        const y = G - 14 - age * 78 * (1 + (U.hash(i, 33) - 0.5) * P.vary);
        if (!on) {
          U.dot(c, x, y, 7, '#ff9a3c');
          continue;
        }
        const size =
          (k < 0.3 ? U.lerp(0.4, 1, k / 0.3) : U.lerp(1, 0.15, (k - 0.3) / 0.7)) *
          (9 + U.hash(i, 34) * 8 * P.vary);
        const col =
          k < 0.25
            ? U.mix('#fff3b8', '#ffc24a', k / 0.25)
            : k < 0.6
              ? U.mix('#ffc24a', '#f0622a', (k - 0.25) / 0.35)
              : U.mix('#f0622a', '#5a1a24', (k - 0.6) / 0.4);
        U.dot(c, x, y, size, U.alpha(col, (1 - k * k) * (P.add ? 0.32 : 0.85)));
      }
      c.restore();
    },
  }),
});

export const additive = demo({
  id: 'additive',
  name: '加亮疊法',
  tag: '光疊在光上面要更亮，不是蓋過去',
  lanes: ['像貼紙一樣疊', '光加上光'],
  look: '三顆魔法球繞圈。交會的時候，上面是後面的蓋住前面的，下面會變成更亮的白。',
  text: [
    '一般的疊法是「後畫的蓋住先畫的」，適合布、木頭、煙。光不一樣：兩道光照在同一個地方會更亮。改成把顏色相加，魔法、火花、雷射馬上就像在發光。',
    '相加只會變亮，所以在白天、雪地這種亮背景上會看不見，要另外準備深色的描邊或煙。',
  ],
  use: '火、雷、魔法、霓虹、螢火蟲。煙、灰塵、血、葉子維持一般疊法。',
  trap: [
    '數量一多全部變成白色一團。把每顆調暗一點。',
    '在亮的背景上完全看不到特效。',
    '煙也用相加，變成發光的雲。',
  ],
  signs: ['魔法看起來像貼紙', '特效疊在一起髒髒的', '亮背景上看不到特效'],
  params: {
    power: { label: '每顆多亮', min: 0.1, max: 1, step: 0.05, v: 0.75 },
    bg: { label: '背景', v: 0, opts: ['夜晚', '雪地'] },
  },
  code: (P) => `混色 = ${P.bg ? '相加，另外加一圈深色的底' : '相加'}
畫面 = 畫面 + 粒子顏色 * ${P.power}
# 預乘透明度可以在同一批裡混用兩種：結果 = 粒子 + 畫面 * (1 - 透明度)`,
  ask: (P) =>
    `把發光類特效（火、魔法、雷射）的混色改成相加，亮度 ${P.power}；煙和灰塵維持一般透明混色。特效要在深色與淺色背景都看得到：亮背景時加一圈深色的底。`,
  check: '各在最暗和最亮的場景截圖，特效的邊緣都看得清楚；疊最多時中心不要大片死白。',
  loop: 7.4,
  still: 2.62,
  init: () => ({ t: 0 }),
  make: (U) => ({
    step(s, dt) {
      s.t += dt;
    },
    draw(c, s, P, on, w, h) {
      const G = 156;
      U.stage(c, w, h, P.bg ? 'snow' : 'cave', G);
      U.man(c, 150, G, { h: 60, arm: -0.4, color: '#a46fd0' });
      const cols = ['#ff4d6d', '#38e08a', '#4d8dff'];
      if (on) c.globalCompositeOperation = 'lighter';
      cols.forEach((col, i) => {
        for (let k = 14; k >= 0; k--) {
          const a = (s.t - k * 0.022) * 2.3 + (i * U.TAU) / 3;
          const r = 34 + Math.sin(s.t * 1.7) * 22;
          const x = 380 + Math.cos(a) * r * 1.9;
          const y = 80 + Math.sin(a) * r;
          const R = 34 - k * 1.6;
          const g = c.createRadialGradient(x, y, 0, x, y, R);
          const p = P.power * (k ? 0.16 : 1);
          g.addColorStop(0, U.alpha(k ? col : '#ffffff', p));
          g.addColorStop(0.35, U.alpha(col, p * 0.9));
          g.addColorStop(1, U.alpha(col, 0));
          c.fillStyle = g;
          c.fillRect(x - R, y - R, R * 2, R * 2);
        }
      });
      c.globalCompositeOperation = 'source-over';
    },
  }),
});

export const bloom = demo({
  id: 'bloom',
  name: '輝光（Bloom）',
  tag: '比白色更亮的東西，光會溢出來',
  lanes: ['亮到白就停了', '亮的溢出來'],
  look: '每樣東西上面標的是它真正的亮度，1 是螢幕最白。上面那格 1 和 8 看起來一樣白。',
  text: [
    '螢幕最亮就是白。燈泡和白襯衫都是白，眼睛分不出誰在發光。輝光把「亮度超過門檻」的部分糊開再疊回去，大腦就知道那是光源。',
    '關鍵是先用能存「比 1 還亮」的格式（HDR）算光，最後才壓回螢幕範圍。只用一般顏色抓最亮的地方，白襯衫也會發光。',
  ],
  use: '燈、火、魔法劍、霓虹、太陽、大成功的字。平常的白牆、雪地、介面不該發光。',
  trap: [
    '門檻太低、強度太高，整個畫面像起霧。',
    '用一般顏色抓亮部，白襯衫比燈還亮。',
    '小亮點一閃一閃：第一次縮小時要壓一下特別亮的點。',
  ],
  signs: ['魔法劍看起來沒有在發光', '開了輝光整個畫面霧霧的', '燈和白牆看起來一樣'],
  params: {
    gate: { label: '亮度門檻', min: 0, max: 4, step: 0.1, v: 1.2 },
    power: { label: '強度', min: 0, max: 1, step: 0.05, v: 0.4 },
    size: { label: '溢出多遠', min: 0.2, max: 2, step: 0.1, v: 1, unit: '倍' },
  },
  code: (P) => `場景畫到 HDR 貼圖（可以存大於 1 的亮度）
亮部 = 最大(0, 顏色 - ${P.gate})
縮小 6 次，再一層一層放大相加（半徑 ${P.size}）
畫面 = 場景 + 亮部的模糊 * ${P.power}
最後才做色調映射，壓回螢幕的範圍`,
  ask: (P) =>
    `加上 HDR 輝光：場景先畫到 16 位元浮點貼圖，取出亮度超過 ${P.gate} 的部分，縮小 6 層再逐層放大相加，以 ${P.power} 的強度加回畫面，最後才做色調映射。發光物的亮度設成 3～8，一般白色不超過 1。設定裡可以調強度，也做一個只看輝光的除錯畫面。`,
  check: '只看輝光的除錯畫面裡，應該只有光源；白牆、紙、介面都是黑的。',
  loop: 4,
  still: 1,
  init: () => ({ t: 0 }),
  make: (U) => {
    const items = [
      { x: 86, name: '白襯衫', v: 0.9, c: '#ffffff' },
      { x: 208, name: '月光石', v: 1.6, c: '#cfe4ff' },
      { x: 330, name: '魔法劍', v: 4, c: '#7dffd0' },
      { x: 452, name: '火把', v: 6, c: '#ffb45a' },
      { x: 560, name: '燈泡', v: 8, c: '#fff0c0' },
    ];
    return {
      step(s, dt) {
        s.t += dt;
      },
      draw(c, s, P, on, w, h) {
        const G = 134;
        U.stage(c, w, h, 'cave', G);
        U.box(c, 0, 0, w, G, 0, '#05070c77');
        for (const o of items) {
          const v = o.v * (o.name === '火把' ? 1 + U.noise(s.t * 8) * 0.15 : 1);
          if (on) {
            const k = Math.max(0, v - P.gate) * P.power;
            const r = (34 + Math.sqrt(Math.max(0, k)) * 46) * P.size;
            if (k > 0) {
              U.glow(c, o.x, 84, r * 1.7, o.c, U.clamp(k * 0.22, 0, 0.6));
              U.glow(c, o.x, 84, r * 0.7, o.c, U.clamp(k * 0.5, 0, 0.95));
            }
          }
          if (o.name === '白襯衫') {
            U.man(c, o.x, G, { h: 66, color: '#dfe3ea' });
            U.box(c, o.x - 10, G - 44, 20, 28, 5, '#ffffff');
          } else if (o.name === '月光石')
            U.poly(
              c,
              [
                [o.x, 58],
                [o.x + 17, 82],
                [o.x, 110],
                [o.x - 17, 82],
              ],
              '#f4f9ff',
            );
          else if (o.name === '魔法劍') {
            c.save();
            c.translate(o.x, 118);
            c.rotate(-Math.PI / 2);
            U.sword(c, 0, 0, 0, 74, '#ffffff');
            c.restore();
          } else if (o.name === '火把') {
            U.box(c, o.x - 4, 90, 8, 40, 2, '#6b4a35');
            U.poly(
              c,
              [
                [o.x - 11, 92],
                [o.x - 9, 76],
                [o.x + U.noise(s.t * 9) * 3, 54],
                [o.x + 9, 76],
                [o.x + 11, 92],
              ],
              '#ffffff',
            );
          } else {
            U.line(
              c,
              [
                [o.x, 0],
                [o.x, 62],
              ],
              '#4a5268',
              3,
            );
            U.dot(c, o.x, 80, 17, '#ffffff');
          }
          U.tag(c, `${o.name} ${o.v}`, o.x, 157, U.C.ink, 13);
        }
      },
      say: (_, P, on) =>
        on ? (P.gate < 0.9 ? ['白襯衫也在發光', false] : ['只有光源發光', true]) : [''],
    };
  },
});

export const toneMap = demo({
  id: 'tone-map',
  name: '色調映射與曝光',
  tag: '把很亮的世界，壓進螢幕的範圍',
  lanes: ['超過就變白', '慢慢壓下來'],
  look: '窗外的雲和天空其實有細節。上面整片死白，下面看得到雲，窗框也不會破掉。',
  text: [
    '真實的亮度差很大，窗外可以比屋裡亮幾十倍，螢幕卻只有 0 到 1。直接把超過 1 的切掉，亮的地方就變成一片死白，顏色也會歪掉。',
    '色調映射用一條彎曲的線：暗部幾乎不變，越亮壓得越多。曝光則像相機，先決定整體要亮還是暗。',
  ],
  use: '有強光、火、天空、輝光的場景。純平面的像素畫、介面不需要。',
  trap: [
    '把介面也一起壓，白色按鈕變成灰色。介面在最後畫。',
    '曝光自動調整太快，走出門口畫面會閃。',
    '每個鏡頭各自調亮度，剪在一起忽亮忽暗。',
  ],
  signs: ['亮的地方整片死白', '夕陽變成奇怪的黃色塊', '走出山洞畫面太亮'],
  params: {
    ev: { label: '曝光', min: 0.2, max: 3, step: 0.1, v: 1 },
    sun: { label: '窗外多亮', min: 1, max: 12, step: 0.5, v: 5, unit: '倍' },
    curve: { label: '曲線', v: 1, opts: ['簡單壓縮', '電影感'] },
  },
  code: (P) => `x = 場景顏色 * ${P.ev}
${P.curve ? 'y = x(2.51x + 0.03) / (x(2.43x + 0.59) + 0.14)   # 電影感' : 'y = x / (1 + x)                                  # 簡單壓縮'}
畫面 = 轉成螢幕顏色(限制(y, 0, 1))
介面最後再畫，不經過這一步`,
  ask: (P) =>
    `在光照算完之後、調色之前加上色調映射：先乘曝光 ${P.ev}，再套${P.curve ? '電影感曲線（ACES 近似：a=2.51, b=0.03, c=2.43, d=0.59, e=0.14）' : ' x/(1+x)'}，最後轉 sRGB。曝光依平均亮度慢慢調整（變亮快、變暗慢，約 1～2 秒），限制在合理範圍；介面不經過這一步。`,
  check: '從屋內看窗外，雲的細節看得到；從暗處走到亮處不會閃白。',
  loop: 8,
  still: 2,
  init: () => ({ t: 0 }),
  make: (U) => {
    let sheet: HTMLCanvasElement | null = null;
    let img: ImageData | null = null;
    const W = 160;
    const H = 45;
    return {
      step(s, dt) {
        s.t += dt;
      },
      draw(c, s, P, on, w, h) {
        if (!sheet) {
          sheet = document.createElement('canvas');
          sheet.width = W;
          sheet.height = H;
        }
        const x = sheet.getContext('2d');
        if (!x) return;
        img ??= x.createImageData(W, H);
        const map = (v: number) => {
          const q = v * P.ev;
          const y = !on
            ? q
            : P.curve
              ? (q * (2.51 * q + 0.03)) / (q * (2.43 * q + 0.59) + 0.14)
              : q / (1 + q);
          return 255 * U.clamp(y) ** 0.4545;
        };
        for (let j = 0; j < H; j++)
          for (let i = 0; i < W; i++) {
            const px = i - 80;
            const win =
              Math.abs(px) < 42 &&
              j > 5 &&
              j < 34 &&
              Math.abs(px) > 1.4 &&
              Math.abs(j - 19.5) > 0.9;
            let r: number;
            let g: number;
            let b: number;
            if (win) {
              const n = U.noise((i + s.t * 3) * 0.09, Math.floor(j / 1)) * 0;
              const cl =
                U.noise((i + s.t * 4) * 0.11) * 3 + U.noise((i + s.t * 4) * 0.3, 4) * 1.4 + 15 + n;
              const sky = U.smooth((j - cl + 5) / 4) * (1 - U.smooth((j - cl - 6) / 5));
              const k = P.sun * (0.5 + 0.12 * U.noise(i * 0.2 + s.t, j));
              const hill = j > 27 - U.noise(i * 0.06, 9) * 3;
              r = hill ? P.sun * 0.12 : U.lerp(P.sun * 0.18, k * 1.25, sky);
              g = hill ? P.sun * 0.2 : U.lerp(P.sun * 0.34, k * 1.18, sky);
              b = hill ? P.sun * 0.08 : U.lerp(P.sun * 0.72, k * 1.1, sky);
            } else {
              const frame = Math.abs(px) < 46 && j > 2 && j < 37;
              const spill =
                Math.exp(-(((px * 0.9) / 42) ** 2)) * U.smooth((j - 30) / 10) * P.sun * 0.12;
              const near = Math.exp(-Math.max(0, Math.abs(px) - 44) / 26) * P.sun * 0.016;
              const m = frame ? 0.1 : j > 38 ? 0.07 : 0.045 + (((i >> 3) + (j >> 2)) % 2) * 0.012;
              r = m * 1.25 + spill + near;
              g = m * 0.85 + spill * 0.94 + near;
              b = m * 0.75 + spill * 0.8 + near;
            }
            const o = (j * W + i) * 4;
            img.data[o] = map(r);
            img.data[o + 1] = map(g);
            img.data[o + 2] = map(b);
            img.data[o + 3] = 255;
          }
        x.putImageData(img, 0, 0);
        c.imageSmoothingEnabled = true;
        c.drawImage(sheet, 0, 0, w, h);
        U.man(c, 200, 172, { h: 84, face: 1, color: '#33507e' });
      },
      say: (_, P, on) => (on ? ['看得到雲', true] : P.sun * P.ev > 2 ? ['一片死白', false] : ['']),
    };
  },
});

export const guide = demo({
  id: 'guide',
  name: '用光帶路',
  tag: '最亮的地方，就是玩家會走過去的地方',
  lanes: ['每個地方一樣亮', '出口亮、敵人有輪廓光'],
  look: '一樣的山洞、一樣的東西。閉上眼睛再打開，看你第一眼先看到什麼。',
  text: [
    '眼睛會先看最亮、對比最強的地方。把整個場景打得一樣亮，等於什麼都沒說。壓暗沒有用的角落，把出口、寶箱、重要的人打亮，玩家不用箭頭也知道往哪走。',
    '敵人站在暗處時加一圈輪廓光，剪影就不會沉進背景裡。',
  ],
  use: '關卡、場景圖、CCFOLIA 的前景背景。要讓玩家迷路的恐怖場景，可以反過來用。',
  trap: [
    '好看的裝飾燈比出口還亮，玩家一直往死路走。',
    '只靠亮度：再加上冷暖色、線條和路的形狀。',
    '全黑的角落裡有必要的東西。',
  ],
  signs: ['玩家找不到路', '敵人融在背景裡看不到', '場景看起來很平'],
  params: {
    dark: { label: '四周壓暗', min: 0, max: 1, step: 0.05, v: 0.78 },
    rim: { label: '敵人的輪廓光', v: 1 },
    warm: { label: '出口用暖色', v: 1 },
  },
  code: (P) => `環境光 = ${(1 - P.dark).toFixed(2)}
出口的光: 亮度 1.0${P.warm ? '，暖色' : ''}      # 全場最亮
玩家的提燈: 亮度 0.6，半徑約 3 公尺${P.rim ? '\n敵人: 背後補一盞輪廓光' : ''}`,
  ask: (P) =>
    `重新打這個場景的光：先關掉所有燈，環境光降到 ${(1 - P.dark).toFixed(2)}；出口或目標是全場最亮${P.warm ? '而且是暖色，其他地方偏冷' : ''}；玩家周圍有一圈可以看清楚腳邊的光；${P.rim ? '敵人用背光或輪廓光和背景分開；' : ''}裝飾用的燈不可以比目標亮。`,
  check: '把截圖縮到 100 px 寬、改成灰階：第一眼看到的應該是目標，敵人的剪影也分得出來。',
  loop: 6,
  still: 1.4,
  init: () => ({ t: 0 }),
  make: (U) => ({
    step(s, dt) {
      s.t += dt;
    },
    draw(c, s, P, on, w, h) {
      const G = 148;
      U.stage(c, w, h, 'cave', G);
      const door = (warm: boolean) => {
        U.box(c, 548, 66, 52, 84, 26, '#1a2130');
        U.box(c, 554, 73, 40, 77, 20, warm ? '#ffd890' : '#6d7a90');
      };
      door(!!on);
      U.crate(c, 420, G, 30);
      U.crate(c, 250, G, 26);
      U.crate(c, 276, G, 22);
      const x = 96 + Math.min(4.6, s.t) * 30;
      const hop = Math.abs(Math.sin(s.t * 3)) * 5;
      const foes = [
        [356, 48],
        [476, 40],
      ] as const;
      for (const [fx, z] of foes) U.slime(c, fx, G - hop, { s: z, face: -1, color: '#4a5870' });
      U.man(c, x, G, {
        h: 50,
        run: s.t < 4.6 ? s.t * 7 : null,
        arm: 0.3,
        color: on ? '#3aa88a' : '#5a6478',
      });
      if (!on) {
        U.box(c, 0, 0, w, h, 0, '#8b96a83d');
        return;
      }
      const [hx, hy] = U.hand(x, G, 0.3, 1, 50);
      U.dark(c, w, h, P.dark, [
        [574, 112, 210, 1],
        [hx, hy + 10, 120, 0.85],
      ]);
      if (P.rim)
        for (const [fx, z] of foes) {
          c.save();
          c.beginPath();
          c.moveTo(fx - (15 * z) / 30, G - hop - (6 * z) / 30);
          c.bezierCurveTo(
            fx - (18 * z) / 30,
            G - hop - (17 * z) / 30,
            fx - (10 * z) / 30,
            G - hop - (26 * z) / 30,
            fx,
            G - hop - (26 * z) / 30,
          );
          c.bezierCurveTo(
            fx + (10 * z) / 30,
            G - hop - (26 * z) / 30,
            fx + (19 * z) / 30,
            G - hop - (16 * z) / 30,
            fx + (17 * z) / 30,
            G - hop - (3 * z) / 30,
          );
          c.strokeStyle = '#8fd0ff';
          c.lineWidth = 2.5;
          c.stroke();
          c.restore();
          U.box(c, fx - 9, G - hop - z * 0.42, 5, 4, 1, '#ffd45e');
          U.box(c, fx - 1, G - hop - z * 0.42, 5, 4, 1, '#ffd45e');
        }
      if (P.warm) U.glow(c, 574, 108, 150, '#ffb765', 0.55);
      U.dot(c, hx + 3, hy + 6, 5, '#ffe3a0');
      U.glow(c, hx + 3, hy + 6, 34, '#ffd08a', 0.7);
    },
  }),
});

export const silhouette = demo({
  id: 'silhouette',
  name: '角色跳出背景',
  tag: '玩家要在一秒內找到自己',
  lanes: ['和背景一樣花', '拉開明暗'],
  look: '找找看冒險者在哪裡。右邊的小圖是縮小又去掉顏色之後的樣子。',
  text: [
    '背景畫得越精緻，角色越容易被吃掉。分開兩者最有效的是明暗，不是顏色：背景的對比壓低、顏色淡一點，角色保留最亮和最暗的部分。',
    '再加一圈細細的描邊或腳下的影子，混戰時也找得到。',
  ],
  use: '所有要操作角色的畫面。CCFOLIA 的背景圖上放棋子也是同一件事。',
  trap: [
    '只靠顏色不同：色弱的玩家和快速移動時分不出來。',
    '背景的亮點比角色還搶眼。',
    '描邊太粗，像貼紙。',
  ],
  signs: ['找不到自己的角色在哪', '畫面很漂亮但是很亂', '棋子放上背景就看不見'],
  params: {
    fade: { label: '背景淡化', min: 0, max: 0.9, step: 0.05, v: 0.55 },
    edge: { label: '描邊', min: 0, max: 6, step: 0.5, v: 2.5, unit: 'px' },
    gray: { label: '整個看成灰階', v: 0 },
  },
  code: (P) => `背景.對比 降低 ${Math.round(P.fade * 100)}%，往霧的顏色靠
角色: 保留最亮與最暗的顏色
描邊 = ${P.edge} px`,
  ask: (P) =>
    `讓角色從背景裡跳出來：背景的對比與彩度降低約 ${Math.round(P.fade * 100)}%（疊一層霧色），角色保留全場最強的明暗對比，加 ${P.edge} px 的描邊與腳底影子；所有可以互動的東西用同一種處理。`,
  check: '截圖轉成灰階再縮到四分之一，請人指出玩家在哪裡，要在一秒內。',
  keys: [
    ['l', '←'],
    ['r', '→'],
  ],
  loop: 5,
  still: 1.6,
  init: () => ({ t: 0, x: 200, face: 1 }),
  make: (U) => {
    let small: HTMLCanvasElement | null = null;
    return {
      step(s, dt, _, I) {
        s.t += dt;
        const d = (I.r ? 1 : 0) - (I.l ? 1 : 0);
        if (d) s.face = d;
        s.x = U.clamp(s.x + d * 90 * dt, 30, 420);
      },
      draw(c, s, P, on, w, h) {
        const G = 150;
        U.stage(c, w, h, 'forest', G);
        const cols = ['#d0606c', '#2f8a5a', '#e0a93a', '#3a6f5a', '#8a4a66', '#c98a4a'];
        for (let i = 0; i < 90; i++) {
          const x = U.hash(i, 51) * w;
          const y = 26 + U.hash(i, 52) * (G - 30);
          c.save();
          c.translate(x, y);
          c.rotate(U.hash(i, 53) * 3 + Math.sin(s.t + i) * 0.1);
          U.box(c, -9, -4, 18 + U.hash(i, 54) * 10, 9, 5, cols[i % 6]!);
          c.restore();
        }
        if (on) U.box(c, 0, 0, w, G, 0, U.alpha('#9fc4b8', P.fade));
        const o = { h: 54, face: s.face, run: s.t * 7, color: '#c9545f' };
        U.shadow(c, s.x, G, 0, 34);
        if (on && P.edge)
          for (let k = 0; k < 10; k++)
            U.man(
              c,
              s.x + Math.cos((k / 10) * U.TAU) * P.edge,
              G + Math.sin((k / 10) * U.TAU) * P.edge,
              { ...o, flat: '#1b1420' },
            );
        U.man(c, s.x, G, o);
        /* 右邊的小圖：縮小、灰階 */
        small ??= document.createElement('canvas');
        small.width = 160;
        small.height = 45;
        const v = small.getContext('2d');
        if (!v) return;
        const m = c.getTransform();
        v.drawImage(c.canvas, m.e, m.f, 640 * m.a, 180 * m.d, 0, 0, 160, 45);
        v.globalCompositeOperation = 'saturation';
        v.fillStyle = '#808080';
        v.fillRect(0, 0, 160, 45);
        if (P.gray) c.drawImage(small, 0, 0, w, h);
        U.box(c, 466, 18, 164, 49, 5, '#101318');
        c.drawImage(small, 468, 20);
      },
      bot: (_, __, t) => (t < 2.5 ? 'r' : 'l'),
    };
  },
});

export const vanish = demo({
  id: 'vanish',
  name: '消失的方式',
  tag: '敵人倒下後，不要啪一聲就不見',
  lanes: ['直接刪掉', '變成灰燼散開'],
  look: '同一隻史萊姆被打敗。下面那格從底部開始燒掉，碎片往上飄。',
  text: [
    '把圖直接刪掉，玩家會懷疑是不是出錯了。給它 0.5～1 秒離場：變白、融化、燒成灰、化成光點，順便說明「是誰、怎麼消失的」。',
    '做法是準備一張雜訊，門檻慢慢升高，低於門檻的點就不畫；剛好在門檻附近的點塗成亮色，就是燃燒的邊。',
  ],
  use: '敵人倒下、傳送、幻覺散去、證物燒毀。戰鬥中很快會再碰到的東西，先關掉碰撞再慢慢消失。',
  trap: [
    '消失動畫播放時還會碰撞、還會傷人。',
    '太久：滿地都是正在消失的敵人。',
    '整個一起變透明，看起來像穿幫。',
  ],
  signs: ['敵人死掉直接不見', '東西消失很突兀'],
  params: {
    dur: { label: '花多久', min: 0.2, max: 2, step: 0.1, v: 0.9, unit: '秒' },
    edge: { label: '燃燒的邊', min: 0, max: 0.4, step: 0.02, v: 0.14 },
    color: { label: '顏色', v: 0, opts: ['火', '靈光', '暗影'] },
  },
  code: (P) => `被打敗: 關掉碰撞; k = 0
每一格: k += dt / ${P.dur}
每個像素: n = 雜訊(像素) * 0.6 + 高度 * 0.4
    如果 n < k: 不畫
    不然如果 n < k + ${P.edge}: 塗成亮色（${['火', '靈光', '暗影'][P.color]}）`,
  ask: (P) =>
    `做一個溶解消失的著色器：用雜訊加上由下往上的漸層當門檻，在 ${P.dur} 秒內從 0 升到 1；低於門檻的像素不畫，門檻上方 ${P.edge} 範圍塗成會發光的${['火焰橘', '青綠靈光', '紫色暗影'][P.color]}。開始消失的同一格就關掉碰撞與傷害，播完再刪除物件。`,
  check: '消失途中走過去不會受傷也不會被擋住；播完後物件數量回到原本。',
  keys: [['b', '打敗牠']],
  loop: 2.6,
  still: 0.98,
  init: () => ({ t: 0, k: -1, hop: 0 }),
  make: (U) => {
    let sheet: HTMLCanvasElement | null = null;
    return {
      step(s, dt, P, I, on) {
        s.t += dt;
        if (I.hit('b') && s.k < 0) {
          s.k = 0;
          s.hop = Math.abs(Math.sin(s.t * 4)) * 6;
          I.snd('hit');
        }
        if (s.k >= 0) s.k += dt / (on ? P.dur : 0.9);
        if (!I.auto && s.k > 1.7) s.k = -1;
      },
      draw(c, s, P, on, w, h) {
        const G = 150;
        U.stage(c, w, h, 'cave', G);
        U.man(c, 220, G, { h: 52, arm: s.k >= 0 && s.k < 0.3 ? 0.4 : -0.9, color: '#4f8fe0' });
        const [hx, hy] = U.hand(220, G, s.k >= 0 && s.k < 0.3 ? 0.4 : -0.9, 1, 52);
        U.sword(c, hx, hy, s.k >= 0 && s.k < 0.3 ? 0.4 : -0.9, 56);
        if (!on && s.k >= 0) return;
        const hop = s.k < 0 ? Math.abs(Math.sin(s.t * 4)) * 6 : s.hop;
        if (s.k < 0) {
          U.shadow(c, 390, G, hop, 80);
          U.slime(c, 390, G - hop, { s: 92, face: -1, mad: true });
          return;
        }
        if (!sheet) {
          sheet = document.createElement('canvas');
          sheet.width = 140;
          sheet.height = 100;
        }
        const v = sheet.getContext('2d');
        if (!v) return;
        v.clearRect(0, 0, 140, 100);
        U.slime(v, 70, 96, { s: 92, face: -1, flat: s.k < 0.05 ? '#ffffff' : undefined });
        const hot = ['#ff9a3c', '#5affc8', '#b06bff'][P.color]!;
        const D = 4;
        const at = (i: number, j: number) =>
          (U.hash(i * 131 + j, 61) * 0.45 + U.hash((i >> 2) * 77 + (j >> 2), 62) * 0.55) * 0.6 +
          (1 - j / 25) * 0.4;
        for (let j = 0; j < 25; j++)
          for (let i = 0; i < 35; i++) {
            const n = at(i, j);
            if (n < s.k) v.clearRect(i * D, j * D, D, D);
          }
        v.globalCompositeOperation = 'source-atop';
        for (let j = 0; j < 25; j++)
          for (let i = 0; i < 35; i++) {
            const n = at(i, j);
            if (n >= s.k && n < s.k + P.edge) {
              v.fillStyle = U.mix(hot, '#ffffff', 1 - (n - s.k) / Math.max(0.01, P.edge));
              v.fillRect(i * D, j * D, D, D);
            }
          }
        v.globalCompositeOperation = 'source-over';
        if (s.k < 1) U.glow(c, 390, G - 34 - s.k * 40, 90, hot, 0.5 * (1 - s.k));
        c.drawImage(sheet, 320, G - 96 - hop);
        for (let i = 0; i < 46; i++) {
          const born = 0.1 + U.hash(i, 71) * 0.85;
          const a = (s.k - born) * P.dur;
          if (a < 0 || a > 0.8) continue;
          U.dot(
            c,
            344 + U.hash(i, 72) * 92 + Math.sin(a * 7 + i) * 7,
            G - 8 - born * 70 - a * 85,
            3.2 * (1 - a / 0.8),
            hot,
          );
        }
      },
      bot: (_, __, t) => (t > 0.5 && t < 0.6 ? 'b' : ''),
    };
  },
});
