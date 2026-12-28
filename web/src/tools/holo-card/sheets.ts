/** 卡面、每一層的範圍與花樣；沒變的那一層不重算 */
import { useMemo, useRef } from 'react';
import type { AssetImageRef } from '@/core/assets';
import type { Bitmap } from '@/core/vector/kit';
import { useFacesVersion } from '@/ui/usePictureFaces';
import { frontPicture } from './art';
import { glazeLayer, layerMap } from './foil';
import type { GlazeLayer } from './glaze';
import type { CardDoc, FoilLayer } from './model';
import { type Ground, groundOf, raster, regionOf, type Sheet } from './region';

/** 卡面用幾倍大小畫（匯出預設是兩倍） */
export const FACE_K = 2;
type Picker = (ref: AssetImageRef | null) => Bitmap | null;
interface Made {
  ground: Ground;
  regionKey: string;
  region: Sheet;
  mapKey: string;
  map: Sheet;
}
const regionKey = (l: FoilLayer, loaded: boolean) =>
  JSON.stringify([
    l.scope,
    l.within,
    l.invert,
    l.soft,
    l.level,
    l.picks,
    l.mark,
    l.word,
    l.x,
    l.y,
    l.span,
    l.rotate,
    l.map?.id,
    loaded,
    l.strokes,
  ]);
const mapKey = (l: FoilLayer) =>
  l.material === 'holo' ? `${l.foil} ${l.size} ${l.seed}` : 'plain';

export interface Sheets {
  front: Sheet;
  ground: Ground;
  regions: ReadonlyMap<string, Sheet>;
  layers: GlazeLayer[];
}
export function useSheets(d: CardDoc, pictureOf: Picker): Sheets {
  const faces = useFacesVersion();
  /* 調膜與光的時候，卡面不用重畫 */
  const { layers, gloss, glow, dim, room, angle, tilt, time, polish, ...rest } = d as CardDoc & {
    polish?: unknown;
  };
  const key = JSON.stringify(rest);
  const image = pictureOf(d.image);
  const cut = pictureOf(d.cut);
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 就是 d 裡用到的部分；faces：換字型、字載好時重畫
  const { front, ground } = useMemo(() => {
    const picture = frontPicture(d, image);
    return { front: raster(picture, FACE_K), ground: groundOf(d, picture, cut ?? image) };
  }, [key, image, cut, faces]);
  const made = useRef(new Map<string, Made>());
  return useMemo(() => {
    const next = new Map<string, Made>();
    for (const l of layers) {
      const old = made.current.get(l.id);
      const map = pictureOf(l.map);
      const wanted = regionKey(l, !!map);
      const same = old && old.ground === ground && old.regionKey === wanted;
      const region = same ? old.region : regionOf(d, l, ground, map);
      const pattern = mapKey(l);
      next.set(l.id, {
        ground,
        regionKey: wanted,
        region,
        mapKey: pattern,
        map: same && old.mapKey === pattern ? old.map : layerMap(l, region),
      });
    }
    made.current = next;
    return {
      front,
      ground,
      regions: new Map([...next].map(([id, m]) => [id, m.region])),
      layers: layers
        .filter((l) => l.on && l.power > 0)
        .map((l) => glazeLayer<Sheet>(l, next.get(l.id)!.map)),
    };
  }, [d, layers, front, ground, pictureOf]);
}
