/** 一格畫面：原本的圖，加上每一個會動的地方。沒改到的地方留著算好的東西，拖滑桿才跟得上。 */
import { type Area, areaOf, type Ctx, Plate } from './area';
import { blink, type Film, screen } from './insert';
import type { Kind } from './kinds';
import type { CineDoc, Spot } from './model';
import { fall, light, rain, steam, twinkle } from './overlay';
import { breathe, fire, flow, type Paint, sway, water } from './warp';

export type Pic = CanvasImageSource & { width: number; height: number };
export interface Media {
  /** 圖的 id → 圖 */
  pictures: ReadonlyMap<string, Pic>;
  /** 會動的地方的 id → 它要播的那一段 */
  films: ReadonlyMap<string, Film>;
}
interface Ready {
  key: readonly unknown[];
  paint: Paint | null;
}
const UNDER: ReadonlySet<Kind> = new Set(['water', 'flow', 'sway', 'breathe', 'blink', 'screen']);
/** 留幾種大小：預覽、匯出 */
const KEEP = 3;

/** 同一張圖的一種大小 */
class Sized {
  readonly plate: Plate;
  private readonly ready = new WeakMap<Spot, Ready>();
  private readonly areas = new WeakMap<Spot, Area | null>();
  constructor(image: Pic, w: number, h: number) {
    this.plate = new Plate(image, w, h);
  }
  area(s: Spot): Area | null {
    let a = this.areas.get(s);
    if (a === undefined) {
      a = areaOf(this.plate, s);
      this.areas.set(s, a);
    }
    return a;
  }
  paint(s: Spot, T: number, media: Media): Paint | null {
    const pic = (id?: string) => (id && media.pictures.get(id)) || null;
    const film = (s.film && media.films.get(s.id)) || null;
    const key = [T, film, pic(s.picture?.id), pic(s.shut?.id), pic(s.half?.id)];
    const old = this.ready.get(s);
    if (old?.key.every((v, i) => v === key[i])) return old.paint;
    const paint = this.make(s, T, film, pic);
    this.ready.set(s, { key, paint });
    return paint;
  }
  private make(
    s: Spot,
    T: number,
    film: Film | null,
    pic: (id?: string) => Pic | null,
  ): Paint | null {
    const { plate } = this;
    const a = this.area(s);
    if (!a) return null;
    switch (s.kind) {
      case 'rain':
        return rain(plate, a, s, T);
      case 'fall':
        return fall(plate, a, s, T);
      case 'steam':
        return steam(plate, a, s, T);
      case 'screen':
        return screen(plate, a, s, T, film, pic(s.picture?.id));
      case 'blink':
        return blink(plate, a, s, T, pic(s.shut?.id), pic(s.half?.id));
      case 'water':
        return water(plate, a, s, T);
      case 'flow':
        return flow(plate, a, s, T);
      case 'sway':
        return sway(plate, a, s, T);
      case 'breathe':
        return breathe(plate, a, s, T);
      case 'fire':
        return fire(plate, a, s, T);
      case 'light':
        return light(plate, a, s, T);
      case 'twinkle':
        return twinkle(plate, a, s, T);
    }
  }
}

export class Engine {
  private sizes: Sized[] = [];
  constructor(readonly image: Pic) {}

  at(w: number, h: number): Sized {
    const [W, H] = [Math.max(2, Math.round(w)), Math.max(2, Math.round(h))];
    let hit = this.sizes.find((v) => v.plate.W === W && v.plate.H === H);
    if (!hit) hit = new Sized(this.image, W, H);
    this.sizes = [hit, ...this.sizes.filter((v) => v !== hit)].slice(0, KEEP);
    return hit;
  }
  /** 沒有動的樣子 */
  still(out: Ctx, w: number, h: number): void {
    out.save();
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.drawImage(this.at(w, h).plate.canvas, 0, 0);
    out.restore();
  }
  /** 畫滿 w × h（畫布的像素） */
  draw(out: Ctx, d: CineDoc, media: Media, t: number, w: number, h: number): void {
    const size = this.at(w, h);
    const { plate } = size;
    out.save();
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.drawImage(plate.canvas, 0, 0);
    const time = ((t % d.seconds) + d.seconds) % d.seconds;
    /* 推像素的都從原圖拿顏色，會蓋掉先疊上去的光和雨，所以一律先畫 */
    for (const first of [true, false])
      for (const s of d.spots)
        if (s.on && UNDER.has(s.kind) === first) size.paint(s, d.seconds, media)?.(out, time);
    out.restore();
  }
}
