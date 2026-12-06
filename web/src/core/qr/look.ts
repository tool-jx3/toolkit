/**
 * QR code 的外觀（2026-12-06 從 qr-maker 的外觀預設搬進來，handout-maker、lock-screen 的造型 QR 碼也用）：
 * 整體形狀、點、三個角的外框與中心、背景的設定（單色與漸層都記著，切換時不會弄丟另一邊），以及本站設計的 8 組外觀預設；
 * 換成畫法的樣式（QrStyle）、畫面上看得到的前景（對比檢查用）。
 * 預設的資料是字面值（import 時不做事）；qr-maker 搬家前後逐值相同（tests/unit/qr-look.test.ts）。
 */
import type { Gradient } from '../gradient';
import type { QrCornerDotType, QrCornerSquareType, QrDotType } from './figures';
import type { QrPaint, QrShape, QrStyle } from './style';

export type QrPaintMode = 'solid' | 'gradient';

/** 單色與漸層都記著，切換時不會弄丟另一邊的設定 */
export interface QrPaintState {
  mode: QrPaintMode;
  color: string;
  gradient: Gradient;
}

/** 角：inherit＝跟著點（外框）或跟著外框（中心） */
export interface QrCornerPaintState {
  mode: 'inherit' | QrPaintMode;
  color: string;
  gradient: Gradient;
}

export interface QrBackgroundState {
  mode: 'transparent' | QrPaintMode;
  color: string;
  gradient: Gradient;
  /** 圓角 0～1（1＝圓形） */
  round: number;
}

export type QrCornerSquareChoice = 'none' | QrCornerSquareType;
export type QrCornerDotChoice = 'none' | QrCornerDotType;

/** 外觀：整體形狀、點、角、背景（內容、大小、QR code 設定、中間的圖不算） */
export interface QrLook {
  shape: QrShape;
  dots: { type: QrDotType; paint: QrPaintState; roundSize: boolean };
  cornerSquare: { type: QrCornerSquareChoice; paint: QrCornerPaintState };
  cornerDot: { type: QrCornerDotChoice; paint: QrCornerPaintState };
  background: QrBackgroundState;
}

export interface QrLookPreset {
  id: string;
  name: string;
  description: string;
  look: QrLook;
}

/**
 * 外觀預設（本站設計）：跑團常用的幾種氣氛。每一組的點與背景都是深色點、淺色底，對比 4.5:1 以上。
 * 第一組「標準」和 qr-maker 的預設值相同。
 */
export const QR_LOOKS: readonly QrLookPreset[] = [
  {
    id: 'plain',
    name: '標準',
    description: '黑點白底、方形的點，最好掃。',
    look: {
      shape: 'square',
      dots: {
        type: 'square',
        paint: {
          mode: 'solid',
          color: '#000000',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#000000',
              },
              {
                offset: 1,
                color: '#4b2a85',
              },
            ],
          },
        },
        roundSize: true,
      },
      cornerSquare: {
        type: 'none',
        paint: {
          mode: 'inherit',
          color: '#000000',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#000000',
              },
              {
                offset: 1,
                color: '#4b2a85',
              },
            ],
          },
        },
      },
      cornerDot: {
        type: 'none',
        paint: {
          mode: 'inherit',
          color: '#000000',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#000000',
              },
              {
                offset: 1,
                color: '#4b2a85',
              },
            ],
          },
        },
      },
      background: {
        mode: 'solid',
        color: '#ffffff',
        gradient: {
          kind: 'linear',
          angle: 90,
          stops: [
            {
              offset: 0,
              color: '#ffffff',
            },
            {
              offset: 1,
              color: '#e4e9f2',
            },
          ],
        },
        round: 0,
      },
    },
  },
  {
    id: 'parchment',
    name: '古文書',
    description: '羊皮紙底、深褐色的圓角點，角是暗紅色。',
    look: {
      shape: 'square',
      dots: {
        type: 'classy-rounded',
        paint: {
          mode: 'solid',
          color: '#3b2414',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#3b2414',
              },
              {
                offset: 1,
                color: '#3b2414',
              },
            ],
          },
        },
        roundSize: true,
      },
      cornerSquare: {
        type: 'extra-rounded',
        paint: {
          mode: 'solid',
          color: '#5a1e0e',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#5a1e0e',
              },
              {
                offset: 1,
                color: '#5a1e0e',
              },
            ],
          },
        },
      },
      cornerDot: {
        type: 'dot',
        paint: {
          mode: 'solid',
          color: '#7d1616',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#7d1616',
              },
              {
                offset: 1,
                color: '#7d1616',
              },
            ],
          },
        },
      },
      background: {
        mode: 'gradient',
        color: '#f4e9d0',
        gradient: {
          kind: 'radial',
          angle: 90,
          stops: [
            {
              offset: 0,
              color: '#fbf4e2',
            },
            {
              offset: 1,
              color: '#ead9b5',
            },
          ],
        },
        round: 0.08,
      },
    },
  },
  {
    id: 'deep-sea',
    name: '深海',
    description: '克蘇魯風：墨綠到深藍的漸層點，淡青色的底。',
    look: {
      shape: 'square',
      dots: {
        type: 'rounded',
        paint: {
          mode: 'gradient',
          color: '#0b3d3a',
          gradient: {
            kind: 'linear',
            angle: 135,
            stops: [
              {
                offset: 0,
                color: '#0b3d3a',
              },
              {
                offset: 1,
                color: '#1b1f4b',
              },
            ],
          },
        },
        roundSize: true,
      },
      cornerSquare: {
        type: 'extra-rounded',
        paint: {
          mode: 'solid',
          color: '#0b3d3a',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#0b3d3a',
              },
              {
                offset: 1,
                color: '#0b3d3a',
              },
            ],
          },
        },
      },
      cornerDot: {
        type: 'dot',
        paint: {
          mode: 'solid',
          color: '#1b1f4b',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#1b1f4b',
              },
              {
                offset: 1,
                color: '#1b1f4b',
              },
            ],
          },
        },
      },
      background: {
        mode: 'solid',
        color: '#e6f2ef',
        gradient: {
          kind: 'linear',
          angle: 90,
          stops: [
            {
              offset: 0,
              color: '#e6f2ef',
            },
            {
              offset: 1,
              color: '#d3e6e2',
            },
          ],
        },
        round: 0,
      },
    },
  },
  {
    id: 'blood',
    name: '血書',
    description: '恐怖劇本的線索：暗紅色的大圓角點、米白的底。',
    look: {
      shape: 'square',
      dots: {
        type: 'extra-rounded',
        paint: {
          mode: 'solid',
          color: '#6b0f12',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#6b0f12',
              },
              {
                offset: 1,
                color: '#6b0f12',
              },
            ],
          },
        },
        roundSize: true,
      },
      cornerSquare: {
        type: 'dot',
        paint: {
          mode: 'solid',
          color: '#3d0507',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#3d0507',
              },
              {
                offset: 1,
                color: '#3d0507',
              },
            ],
          },
        },
      },
      cornerDot: {
        type: 'dot',
        paint: {
          mode: 'solid',
          color: '#8f1418',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#8f1418',
              },
              {
                offset: 1,
                color: '#8f1418',
              },
            ],
          },
        },
      },
      background: {
        mode: 'solid',
        color: '#f6efe6',
        gradient: {
          kind: 'linear',
          angle: 90,
          stops: [
            {
              offset: 0,
              color: '#f6efe6',
            },
            {
              offset: 1,
              color: '#eadbc8',
            },
          ],
        },
        round: 0,
      },
    },
  },
  {
    id: 'neon',
    name: '賽博',
    description: '紫到藍的漸層圓點、方形的角，淡紫色的底。',
    look: {
      shape: 'square',
      dots: {
        type: 'dots',
        paint: {
          mode: 'gradient',
          color: '#5a189a',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#5a189a',
              },
              {
                offset: 1,
                color: '#0a4f7a',
              },
            ],
          },
        },
        roundSize: true,
      },
      cornerSquare: {
        type: 'square',
        paint: {
          mode: 'solid',
          color: '#240046',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#240046',
              },
              {
                offset: 1,
                color: '#240046',
              },
            ],
          },
        },
      },
      cornerDot: {
        type: 'square',
        paint: {
          mode: 'solid',
          color: '#b5174a',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#b5174a',
              },
              {
                offset: 1,
                color: '#b5174a',
              },
            ],
          },
        },
      },
      background: {
        mode: 'solid',
        color: '#f3f0ff',
        gradient: {
          kind: 'linear',
          angle: 90,
          stops: [
            {
              offset: 0,
              color: '#f3f0ff',
            },
            {
              offset: 1,
              color: '#e3ddff',
            },
          ],
        },
        round: 0,
      },
    },
  },
  {
    id: 'sakura',
    name: '和風',
    description: '梅紫色的點、櫻色的角，淡粉色的底。',
    look: {
      shape: 'square',
      dots: {
        type: 'classy',
        paint: {
          mode: 'solid',
          color: '#4a1c35',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#4a1c35',
              },
              {
                offset: 1,
                color: '#4a1c35',
              },
            ],
          },
        },
        roundSize: true,
      },
      cornerSquare: {
        type: 'extra-rounded',
        paint: {
          mode: 'solid',
          color: '#7b2d4e',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#7b2d4e',
              },
              {
                offset: 1,
                color: '#7b2d4e',
              },
            ],
          },
        },
      },
      cornerDot: {
        type: 'dot',
        paint: {
          mode: 'solid',
          color: '#a8294f',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#a8294f',
              },
              {
                offset: 1,
                color: '#a8294f',
              },
            ],
          },
        },
      },
      background: {
        mode: 'solid',
        color: '#fff5f7',
        gradient: {
          kind: 'linear',
          angle: 90,
          stops: [
            {
              offset: 0,
              color: '#fff5f7',
            },
            {
              offset: 1,
              color: '#fbe3ea',
            },
          ],
        },
        round: 0.12,
      },
    },
  },
  {
    id: 'emblem',
    name: '圓形徽章',
    description: '整個做成圓形：外圍補上裝飾的點，背景也是圓的。',
    look: {
      shape: 'circle',
      dots: {
        type: 'rounded',
        paint: {
          mode: 'solid',
          color: '#1f2a44',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#1f2a44',
              },
              {
                offset: 1,
                color: '#1f2a44',
              },
            ],
          },
        },
        roundSize: true,
      },
      cornerSquare: {
        type: 'dot',
        paint: {
          mode: 'solid',
          color: '#1f2a44',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#1f2a44',
              },
              {
                offset: 1,
                color: '#1f2a44',
              },
            ],
          },
        },
      },
      cornerDot: {
        type: 'dot',
        paint: {
          mode: 'solid',
          color: '#8a5a00',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#8a5a00',
              },
              {
                offset: 1,
                color: '#8a5a00',
              },
            ],
          },
        },
      },
      background: {
        mode: 'solid',
        color: '#fbf7ec',
        gradient: {
          kind: 'linear',
          angle: 90,
          stops: [
            {
              offset: 0,
              color: '#fbf7ec',
            },
            {
              offset: 1,
              color: '#efe6cf',
            },
          ],
        },
        round: 1,
      },
    },
  },
  {
    id: 'forest',
    name: '森林',
    description: '奇幻風：深綠的放射漸層點、圓角的角。',
    look: {
      shape: 'square',
      dots: {
        type: 'dots',
        paint: {
          mode: 'gradient',
          color: '#2d6a4f',
          gradient: {
            kind: 'radial',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#2d6a4f',
              },
              {
                offset: 1,
                color: '#14301f',
              },
            ],
          },
        },
        roundSize: true,
      },
      cornerSquare: {
        type: 'rounded',
        paint: {
          mode: 'solid',
          color: '#14301f',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#14301f',
              },
              {
                offset: 1,
                color: '#14301f',
              },
            ],
          },
        },
      },
      cornerDot: {
        type: 'dots',
        paint: {
          mode: 'solid',
          color: '#2d6a4f',
          gradient: {
            kind: 'linear',
            angle: 90,
            stops: [
              {
                offset: 0,
                color: '#2d6a4f',
              },
              {
                offset: 1,
                color: '#2d6a4f',
              },
            ],
          },
        },
      },
      background: {
        mode: 'solid',
        color: '#f1f7ee',
        gradient: {
          kind: 'linear',
          angle: 90,
          stops: [
            {
              offset: 0,
              color: '#f1f7ee',
            },
            {
              offset: 1,
              color: '#dcebd5',
            },
          ],
        },
        round: 0.06,
      },
    },
  },
];

/** 單色或漸層的設定 → 畫法 */
export function qrPaint(p: { mode: string; color: string; gradient: Gradient }): QrPaint {
  return p.mode === 'gradient'
    ? { kind: 'gradient', gradient: p.gradient }
    : { kind: 'solid', color: p.color };
}

/** 角的畫法：跟著（null）或自己的 */
export const qrCornerPaint = (p: QrCornerPaintState): QrPaint | null =>
  p.mode === 'inherit' ? null : qrPaint(p);

export const qrBackgroundPaint = (b: QrBackgroundState): QrPaint | null =>
  b.mode === 'transparent' ? null : qrPaint(b);

/** 外觀＋大小與邊距＋中間的圖 → 畫法的樣式（core/qr 的 QrStyle） */
export function qrLookStyle(
  look: QrLook,
  box: { width: number; height: number; margin: number },
  image: QrStyle['image'],
): QrStyle {
  return {
    width: box.width,
    height: box.height,
    margin: box.margin,
    shape: look.shape,
    dots: { type: look.dots.type, paint: qrPaint(look.dots.paint), roundSize: look.dots.roundSize },
    cornerSquare: {
      type: look.cornerSquare.type === 'none' ? null : look.cornerSquare.type,
      paint: qrCornerPaint(look.cornerSquare.paint),
    },
    cornerDot: {
      type: look.cornerDot.type === 'none' ? null : look.cornerDot.type,
      paint: qrCornerPaint(look.cornerDot.paint),
    },
    background: { paint: qrBackgroundPaint(look.background), round: look.background.round },
    image,
  };
}

/** 畫面上看得到的前景（點、角外框、角中心）的畫法，對比檢查用 */
export function qrLookForeground(look: QrLook): QrPaint[] {
  const dots = qrPaint(look.dots.paint);
  const square = qrCornerPaint(look.cornerSquare.paint) ?? dots;
  const dot = qrCornerPaint(look.cornerDot.paint) ?? square;
  return [dots, square, dot];
}

/** 外觀預設（找不到時「標準」） */
export const qrLookPreset = (id: string): QrLookPreset =>
  QR_LOOKS.find((p) => p.id === id) ?? QR_LOOKS[0];
