/** 把一封信準備成收信的網頁：圖、字的位置、環境音、字型；分享連結的內容 */
import { encodeWav, type PcmAudio } from '@/core/audio';
import { createAmbienceRenderer } from '@/core/audio/ambience';
import { findGoogleFont, googleFontSubsetCss, nearestWeight } from '@/core/fonts';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { encodeShareHash, readShareHash, shareTooLong, shareUrl } from '@/core/share';
import { asRecord } from '@/core/storage';
import { HAND_FONT } from '@/core/vector/paper';
import {
  charsOf,
  ENV_H,
  ENV_W,
  envelopeFlap,
  envelopeFlapInside,
  envelopeInside,
  envelopePocket,
  FLAP_H,
  glyphsOf,
  HAND,
  inkOn,
  PAGE_W,
  pageOf,
  paperShapes,
  RED,
  type Side,
  sealShapes,
} from './art';
import { type LetterAudio, letterAudio } from './audio';
import { type MailConfig, mailCss, mountMail } from './engine';
import { letterFx } from './fx';
import { plainText } from './layout';
import { FONTS, fontFamily, type Letter, lookOf, normalizeLetter, SCENES } from './model';
import { backdropOf, sheet } from './motion';
import { PHOTO_FX, SH, SW, sceneOf } from './scenes';
import { S } from './strings';

export const libs = { fx: letterFx, audio: letterAudio };
/** 環境音等第一次打開聲音時才算（設定裡放的是聲音的 id） */
const lazyAudio = (): LetterAudio => {
  const a = letterAudio();
  let sound: string | null = null;
  return Object.assign(Object.create(a) as LetterAudio, {
    ambience: (id: string | null) => {
      sound = id;
    },
    set: (on: boolean) => {
      a.set(on);
      if (on && sound) void soundUrl(sound).then(a.ambience, () => undefined);
      sound = null;
    },
  });
};
/** 這一頁裡用的收信畫面；null 是還沒要看 */
export const mountInPage = (root: HTMLElement, config: MailConfig | null) =>
  config ? mountMail(root, config, { fx: letterFx, audio: lazyAudio }) : { destroy() {} };

/* ── 環境音 ── */
const LOOP_SECONDS = 20;
const pcm = new Map<string, Promise<PcmAudio>>();
function ambiencePcm(sound: string): Promise<PcmAudio> {
  let p = pcm.get(sound);
  if (!p) {
    const r = createAmbienceRenderer({ workers: 1 });
    p = r
      .render(sound, {}, { duration: LOOP_SECONDS, sampleRate: 32000, seed: 1 })
      .finally(() => r.dispose());
    p.catch(() => pcm.delete(sound));
    pcm.set(sound, p);
  }
  return p;
}
const urls = new Map<string, Promise<string>>();
/** 這一頁裡播放用的網址（每種背景只算一次） */
export function soundUrl(sound: string): Promise<string> {
  let u = urls.get(sound);
  if (!u) {
    u = ambiencePcm(sound).then((a) =>
      URL.createObjectURL(new Blob([encodeWav(a)], { type: 'audio/wav' })),
    );
    u.catch(() => urls.delete(sound));
    urls.set(sound, u);
  }
  return u;
}
const base64 = (bytes: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
async function ambienceMp3(l: Letter): Promise<string> {
  const { encodeMp3 } = await import('@/core/audio/mp3');
  const bytes = await encodeMp3(await ambiencePcm(SCENES[l.scene][1]), { kbps: 96 });
  return `data:audio/mpeg;base64,${base64(bytes)}`;
}

/* ── 收信的網頁 ── */
const dataUrl = (c: HTMLCanvasElement | OffscreenCanvas, type = 'image/webp', q = 0.86): string =>
  (c as HTMLCanvasElement).toDataURL(type, q);

/** sound：環境音的網址（這一頁裡用的是聲音的 id），沒有時空字串 */
export function mailConfig(
  l: Letter,
  photo: ImageBitmap | null,
  o: { keys: number; level: number; sound: string; sealing?: boolean },
): MailConfig {
  const back = backdropOf(l, photo);
  const sides: Side[] = l.back.trim() ? ['front', 'back'] : ['front'];
  const size = 164;
  const mid = size / 2;
  const front = pageOf(l, 'front');
  return {
    scene: dataUrl(back.image),
    sceneW: SW,
    sceneH: SH,
    fx: l.photo && photo ? PHOTO_FX : sceneOf(l.scene).fx,
    env: {
      w: ENV_W,
      h: ENV_H,
      flapH: FLAP_H,
      inside: dataUrl(sheet(ENV_W, ENV_H, 1, envelopeInside(l))),
      pocket: dataUrl(sheet(ENV_W, ENV_H, 1, envelopePocket(l, false))),
      flap: dataUrl(sheet(ENV_W, FLAP_H + 10, 1, envelopeFlap(l))),
      lining: dataUrl(sheet(ENV_W, FLAP_H + 10, 1, envelopeFlapInside(l))),
      seal: dataUrl(sheet(size, size, 1.6, sealShapes(l, mid, mid))),
      sealSize: size,
      sealY: FLAP_H - 22,
    },
    pageW: PAGE_W,
    pages: sides.map((side) => {
      const p = pageOf(l, side);
      return {
        src: dataUrl(sheet(PAGE_W, p.height, Math.min(1.2, 9000 / p.height), paperShapes(l, p))),
        height: p.height,
        glyphs: glyphsOf(l, p),
        plain: [
          side === 'front' ? l.date.trim() : '',
          plainText(side === 'front' ? l.text : l.back),
        ]
          .filter(Boolean)
          .join('\n'),
      };
    }),
    family: fontFamily(l.font),
    weight: FONTS[l.font][3],
    ink: l.ink,
    red: RED,
    lead: front.lead,
    to: l.to.trim(),
    toFamily: HAND,
    toColor: inkOn(l.envelope),
    reveal: l.reveal,
    speed: l.speed,
    keys: o.keys,
    level: o.level,
    sound: o.sound,
    sealing: o.sealing ?? false,
    labels: {
      ...S.mail,
      hint: l.from.trim() ? S.hintFrom.replace('{from}', l.from.trim()) : S.mail.hint,
    },
  };
}
/** 用到的字型（家族、粗細） */
export const fontsOf = (l: Letter): [family: string, weight: number][] => {
  const [, latin, cjk, weight] = FONTS[l.font];
  const list: [string, number][] = [[latin, weight]];
  if (cjk !== latin) list.push([cjk, weight]);
  if (l.to.trim() && cjk !== HAND_FONT) list.push([HAND_FONT, 400]);
  return list;
};
/** 嵌進 HTML 的字型：只有用到的字；下載不到時用收信的人電腦裡的字型 */
async function fontCss(l: Letter): Promise<string> {
  const css = await Promise.all(
    fontsOf(l).map(([family, weight]) => {
      const entry = findGoogleFont(family);
      const w = entry ? nearestWeight(entry.weights, weight) : weight;
      const chars =
        family === HAND_FONT && FONTS[l.font][1] !== HAND_FONT
          ? l.to
          : [...charsOf(l)]
              .filter((c) => (FONTS[l.font][2] === family ? true : c < '\u0250'))
              .join('');
      return googleFontSubsetCss(family, new Map([[w, chars]]), { timeoutMs: 15000 });
    }),
  );
  return css.filter(Boolean).join('\n');
}
export async function buildHtml(
  l: Letter,
  photo: ImageBitmap | null,
  o: { keys: number; level: number },
): Promise<InteractiveHtml> {
  const [sound, fonts] = await Promise.all([
    o.level > 0 ? ambienceMp3(l).catch(() => '') : '',
    fontCss(l),
  ]);
  const config = mailConfig(l, photo, { ...o, sound });
  const css = mailCss(true);
  return mountedHtml({
    name: S.name,
    prefix: 'lt',
    title: titleOf(l),
    page: 'html,body{margin:0;height:100%;background:#12161c}',
    css: (s) => `${fonts}\n${css(s)}`,
    mount: mountMail,
    config,
    libs,
  });
}
export const titleOf = (l: Letter): string =>
  l.to.trim() ? S.titleTo.replace('{to}', l.to.trim()) : S.titleNone;
export const htmlFileName = (l: Letter): string => interactiveFileName(S.name, l.to);

/* ── 分享連結：信的內容放在網址的 # 後面，不經過伺服器 ── */
export const SHARE_MAX = 8000;
const SHARE = { version: 1 } as const;
/** 連結帶不走自己的背景圖 */
export function shareOf(l: Letter, keys: number, level: number): { url: string; tooLong: boolean } {
  const { text, back, to, from, date, reveal, speed, seed } = l;
  const data = { ...lookOf(l), text, back, to, from, date, reveal, speed, seed, keys, level };
  return {
    url: shareUrl(data, SHARE),
    tooLong: shareTooLong(encodeShareHash(data, SHARE), SHARE_MAX),
  };
}
export interface SharedMail {
  letter: Letter;
  keys: number;
  level: number;
}
export function readShared(hash: string): SharedMail | 'none' | 'broken' {
  if (!/^#s=/.test(hash)) return 'none';
  const raw = readShareHash(hash, { ...SHARE, maxLength: SHARE_MAX + 200, maxBytes: 64 * 1024 });
  if (raw === null) return 'broken';
  const d = asRecord(raw);
  const letter = normalizeLetter({ ...d, id: 'l1', photo: null }, 'l1');
  if (!letter.text.trim()) return 'broken';
  const level = (v: unknown, or: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : or;
  return { letter, keys: level(d.keys, 60), level: level(d.level, 45) };
}

export { mailCss };
