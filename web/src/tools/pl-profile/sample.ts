/** 還沒寫自介時給人看的範例：一位編出來的玩家 */
import { samplePhotoFile } from '@/core/figure/photo';
import { storeSampleImages } from '@/core/figure/store';
import { sameData } from '@/core/storage';
import { AVATAR_MAX_SIDE, initialData, type LevelId, type ProfileData } from './model';
import { assets, profileNow, useProfile } from './store';

const LEVELS: Record<LevelId, readonly string[]> = {
  love: ['puzzles', 'free-exploration', 'npc-betrayal'],
  like: ['ghosts', 'folk-taboos', 'pc-secrets', 'romance-between-pcs'],
  ok: ['being-chased', 'npc-death', 'pc-death', 'combat'],
  ask: ['pvp', 'recording', 'past-trauma'],
  ng: ['swarming-bugs', 'animal-death', 'needles-surgery'],
};

export const isFresh = (d: ProfileData): boolean => sameData(d, initialData());

export async function loadSample(): Promise<void> {
  const photo = samplePhotoFile(
    {
      width: 640,
      height: 640,
      back: '#f7dfe0',
      people: [{ person: '大正的讀書人', view: 'bust', size: 0.96 }],
    },
    '範例頭像',
  );
  const [avatar] = await storeSampleImages(assets, [photo], AVATAR_MAX_SIDE);
  if (!avatar || !isFresh(profileNow())) return;
  useProfile.getState().update((d) => {
    Object.assign(d.profile, {
      nickname: '阿澄',
      handle: '@範例帳號',
      tagline: '喜歡查線索，也喜歡慢慢聊',
      avatar,
      plExp: 'veteran',
      kpExp: 'some',
      systems: [
        { id: 'sample1', name: '克蘇魯的呼喚 7 版', level: 'main', kp: true, note: '' },
        { id: 'sample2', name: 'D&D 5e', level: 'often', kp: false, note: '' },
        { id: 'sample3', name: 'Shinobigami', level: 'want', kp: false, note: '' },
      ],
      styles: { picked: ['story', 'rp', 'explore', 'puzzle'], extra: [] },
      formats: { picked: ['online', 'voice', 'party', 'oneshot'], extra: [] },
      tools: { picked: ['ccfolia', 'discord'], extra: [] },
      schedule: { picked: ['wdnight', 'weday'], extra: [] },
      contacts: [{ id: 'sample4', kind: 'Discord', value: '範例帳號' }],
      memo: '第一次一起跑團的話，歡迎先私訊聊聊。',
    });
    for (const [level, keys] of Object.entries(LEVELS) as [LevelId, readonly string[]][])
      for (const k of keys) d.jirai.levels[k] = level;
  });
}
