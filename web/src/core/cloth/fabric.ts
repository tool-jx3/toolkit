/** 布的種類：拉不拉得開、軟硬、重量、受不受風。純資料。 */
export interface Fabric {
  /** 直向、橫向拉得開多少（0＝完全不行） */
  stretch: number;
  /** 斜著拉得開多少：越大越垂 */
  shear: number;
  /** 0（絲）～1（皮革） */
  stiff: number;
  /** 重量：1＝棉布 */
  weight: number;
  /** 布碰布、布碰身體的摩擦 */
  friction: number;
  /** 晃多久才停：越大越快停 */
  damp: number;
}
export const FABRICS = {
  silk: { stretch: 0.1, shear: 0.95, stiff: 0.02, weight: 0.7, friction: 0.18, damp: 1.1 },
  chiffon: { stretch: 0.12, shear: 1, stiff: 0, weight: 0.3, friction: 0.25, damp: 1.6 },
  cotton: { stretch: 0.06, shear: 0.55, stiff: 0.2, weight: 1, friction: 0.45, damp: 1.8 },
  linen: { stretch: 0.02, shear: 0.35, stiff: 0.38, weight: 1.05, friction: 0.5, damp: 2 },
  knit: { stretch: 0.5, shear: 0.9, stiff: 0.12, weight: 1.3, friction: 0.6, damp: 2.4 },
  wool: { stretch: 0.08, shear: 0.45, stiff: 0.5, weight: 1.8, friction: 0.55, damp: 2.4 },
  denim: { stretch: 0.01, shear: 0.2, stiff: 0.62, weight: 2, friction: 0.55, damp: 2.6 },
  velvet: { stretch: 0.08, shear: 0.7, stiff: 0.3, weight: 2.2, friction: 0.55, damp: 2.2 },
  leather: { stretch: 0.02, shear: 0.12, stiff: 1, weight: 2.8, friction: 0.5, damp: 3 },
} as const satisfies Record<string, Fabric>;
export type FabricId = keyof typeof FABRICS;
export const FABRIC_IDS = Object.keys(FABRICS) as FabricId[];
