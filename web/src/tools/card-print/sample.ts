/** 還沒有卡片時給人看的範例：九張自己畫的人物卡與一張背面，剛好排滿一張 A4 */
import { type PhotoSpec, samplePhoto } from '@/core/figure/photo';
import { storeSampleImages } from '@/core/figure/store';
import { ensureFont } from '@/core/fonts';
import { canvasToBlob } from '@/core/image';
import { sameData } from '@/core/storage';
import type { OpeningId } from '@/core/vector/openingIds';
import { initialDoc, type PrintDoc } from './model';
import { addCards, assets, docNow, setSharedBack, useDoc } from './store';

const [W, H] = [630, 880];
const CARDS: readonly [
  name: string,
  kind: string,
  person: string,
  scene: OpeningId,
  color: string,
][] = [
  ['王國的騎士', '守護', '王國的騎士', 'stairs', '#3a5fb0'],
  ['見習法師', '魔法', '見習法師', 'runes', '#7a4fc0'],
  ['森林的遊俠', '射擊', '森林的遊俠', 'fountain', '#3f8a55'],
  ['夜間的司祭', '治療', '夜間的司祭', 'scales', '#b08a3a'],
  ['紅龍的後裔', '火焰', '紅龍的後裔', 'rubble', '#c0482f'],
  ['廢墟拾荒者', '探索', '廢墟拾荒者', 'pipes', '#6d6a5c'],
  ['喝醉的船長', '運氣', '喝醉的船長', 'hold', '#2f7f8a'],
  ['月下的吸血鬼', '詛咒', '月下的吸血鬼', 'piano', '#8a2f55'],
  ['狐仙', '幻術', '狐仙', 'alley', '#c06a9a'],
];

export const isFresh = (d: PrintDoc): boolean => sameData(d, initialDoc());

const toFile = async (c: HTMLCanvasElement, name: string): Promise<File> => {
  const blob = await canvasToBlob(c, 'image/png');
  return new File([blob], `${name}.png`, { type: blob.type });
};
async function front([name, kind, person, scene, color]: (typeof CARDS)[number]): Promise<File> {
  const spec: PhotoSpec = {
    width: W,
    height: H,
    scene,
    people: [{ person, foot: 1.36, size: 1.22 }],
  };
  const c = await samplePhoto(spec);
  const g = c.getContext('2d')!;
  g.strokeStyle = color;
  g.lineWidth = 44;
  g.strokeRect(0, 0, W, H);
  g.strokeStyle = '#f4e9cc';
  g.lineWidth = 4;
  g.strokeRect(28, 28, W - 56, H - 56);
  g.fillStyle = color;
  g.fillRect(28, H - 168, W - 56, 140);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 52px "Noto Serif TC", serif';
  g.fillText(name, W / 2, H - 116);
  g.font = '700 26px "Noto Serif TC", serif';
  g.fillStyle = '#f4e9cc';
  g.fillText(kind, W / 2, H - 60);
  return toFile(c, name);
}
async function back(): Promise<File> {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#22304f';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#d8b765';
  for (let i = 0; i < 5; i++) {
    g.lineWidth = i ? 2 : 8;
    g.strokeRect(30 + i * 16, 30 + i * 16, W - 60 - i * 32, H - 60 - i * 32);
  }
  g.translate(W / 2, H / 2);
  for (let i = 0; i < 24; i++) {
    g.rotate(Math.PI / 12);
    g.beginPath();
    g.ellipse(0, -96, 26, 90, 0, 0, Math.PI * 2);
    g.stroke();
  }
  return toFile(c, '背面');
}

export async function loadSample(): Promise<void> {
  await ensureFont('Noto Serif TC', 700, CARDS.map(([a, b]) => a + b).join('')).catch(() => null);
  const refs = await storeSampleImages(assets, [...CARDS.map(front), back()]);
  if (!isFresh(docNow())) return;
  useDoc.beginGesture(); // 卡片與背面算一步
  addCards(
    CARDS.map(([name], i) => ({
      id: `sample${i + 1}`,
      name,
      front: refs[i]!,
      back: null,
      count: 1,
    })),
  );
  setSharedBack(refs[CARDS.length] ?? null);
  useDoc.endGesture();
}
