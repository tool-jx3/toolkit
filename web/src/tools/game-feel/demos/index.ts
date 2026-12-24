import type { Chapter } from '../types';
import * as cam from './cam';
import * as field from './field';
import * as foe from './foe';
import * as hit from './hit';
import * as light from './light';
import * as motion from './motion';
import * as move from './move';
import * as rule from './rule';
import * as time from './time';
import * as ui from './ui';

export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'move',
    name: '操作與跳躍',
    about: '按下去之後，角色怎麼動',
    demos: [
      move.accel,
      move.jumpArc,
      move.jumpCut,
      move.coyote,
      move.buffer,
      move.corner,
      move.airControl,
      move.latency,
    ],
  },
  {
    id: 'hit',
    name: '打擊感',
    about: '打中、被打中，都要看得出來',
    demos: [hit.hitStop, hit.react, hit.phases, hit.hitbox, hit.iframes, hit.telegraph, hit.juice],
  },
  {
    id: 'cam',
    name: '鏡頭',
    about: '玩家看得到什麼、會不會暈',
    demos: [
      cam.shake,
      cam.lookAhead,
      cam.deadzone,
      cam.camLand,
      cam.follow,
      cam.parallax,
      cam.punch,
    ],
  },
  {
    id: 'motion',
    name: '動作與動態',
    about: '東西怎麼動，看起來才活著',
    demos: [
      motion.easing,
      motion.squash,
      motion.anticipation,
      motion.cape,
      motion.trail,
      motion.feet,
      motion.idle,
    ],
  },
  {
    id: 'light',
    name: '光與粒子',
    about: '發光、火焰、明暗，還有讓人看清楚',
    demos: [
      light.bloom,
      light.particles,
      light.additive,
      light.toneMap,
      light.guide,
      light.silhouette,
      light.vanish,
    ],
  },
  {
    id: 'foe',
    name: '敵人與 AI',
    about: '不作弊、不發呆，也不一擁而上',
    demos: [
      foe.sight,
      foe.memory,
      foe.waver,
      foe.arrive,
      foe.spread,
      foe.turns,
      foe.path,
      foe.director,
    ],
  },
  {
    id: 'rule',
    name: '機率與節奏',
    about: '骰子、保底、難度與數值，也適合設計跑團規則',
    demos: [rule.bag, rule.pity, rule.curve, rule.armor, rule.adapt, rule.growth],
  },
  {
    id: 'time',
    name: '時間與碰撞',
    about: '換一台電腦也一樣，碰到就是碰到',
    demos: [time.delta, time.fixed, time.tunnel, time.kind],
  },
  {
    id: 'ui',
    name: '介面與提示',
    about: '血條、按鈕、數字，讓人看得懂也按得到',
    demos: [ui.healthBar, ui.button, ui.numbers, ui.notColor, ui.reach],
  },
  {
    id: 'field',
    name: '自由試玩',
    about: '全部合在一起，自己調、自己玩',
    demos: [field.platform, field.fight],
  },
];
