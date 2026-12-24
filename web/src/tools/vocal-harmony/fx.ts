/** 加在主唱與和聲上的效果：欄位、範圍、整組的設定（Worker 也用，不可以 import 瀏覽器的東西） */

export interface Fx {
  gate: number;
  gateDb: number;
  lowCut: number;
  mud: number;
  presence: number;
  air: number;
  deess: number;
  deessHz: '5500' | '6500' | '8000';
  comp: number;
  warm: number;
  echo: number;
  echoMs: number;
  echoRepeat: number;
  pocket: number;
  boost: number;
}
export type FxNumber = Exclude<keyof Fx, 'deessHz'>;
/** [最小, 最大, 間隔, 單位] */
export const FX_RANGE: Readonly<Record<FxNumber, readonly [number, number, number, string]>> = {
  gate: [0, 100, 5, '%'],
  gateDb: [-60, -24, 1, 'dB'],
  lowCut: [0, 150, 5, 'Hz'],
  mud: [-6, 3, 0.5, 'dB'],
  presence: [-3, 6, 0.5, 'dB'],
  air: [-3, 6, 0.5, 'dB'],
  deess: [0, 100, 5, '%'],
  comp: [0, 100, 5, '%'],
  warm: [0, 60, 5, '%'],
  echo: [0, 50, 2, '%'],
  echoMs: [80, 600, 10, '毫秒'],
  echoRepeat: [0, 60, 5, '%'],
  pocket: [0, 100, 5, '%'],
  boost: [0, 9, 1, 'dB'],
};
export const DEESS = ['5500', '6500', '8000'] as const;
export const plainFx = (): Fx => ({
  gate: 0,
  gateDb: -42,
  lowCut: 0,
  mud: 0,
  presence: 0,
  air: 0,
  deess: 0,
  deessHz: '6500',
  comp: 0,
  warm: 0,
  echo: 0,
  echoMs: 280,
  echoRepeat: 25,
  pocket: 0,
  boost: 0,
});
export const FX_PRESETS: Readonly<Record<string, Partial<Fx>>> = {
  none: {},
  basic: { lowCut: 80, mud: -2, presence: 2, air: 2, comp: 35, deess: 35 },
  clear: { lowCut: 100, mud: -3, presence: 2.5, air: 4, comp: 30, deess: 45 },
  soft: {
    lowCut: 70,
    mud: -1,
    presence: 0.5,
    air: 1.5,
    comp: 45,
    deess: 40,
    echo: 14,
    echoMs: 340,
    echoRepeat: 30,
    warm: 10,
  },
  bright: { lowCut: 90, mud: -2.5, presence: 3.5, air: 3, comp: 55, deess: 45, boost: 3 },
  rock: { lowCut: 100, mud: -2, presence: 4, air: 2, comp: 70, deess: 40, warm: 30, boost: 5 },
};
export const fxPreset = (id: string): Fx => ({ ...plainFx(), ...FX_PRESETS[id] });
export const matchFx = (fx: Fx): string | null =>
  Object.keys(FX_PRESETS).find((id) => {
    const p = fxPreset(id);
    return (Object.keys(p) as (keyof Fx)[]).every((k) => p[k] === fx[k]);
  }) ?? null;
