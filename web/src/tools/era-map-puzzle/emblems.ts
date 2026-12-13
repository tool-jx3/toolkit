/**
 * 6 個紋章（規格 3.6；本站自己選、自己畫）：鑰匙、鈴鐺、王冠、船錨、羽毛、蠟燭。
 * 每個畫在以 (0, 0) 為中心、半徑約 24 的範圍裡，再依 r 縮放。
 */

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 畫第 index 個紋章；cut 是挖出來的細節（羽毛的羽軸）用的顏色 */
export function drawEmblem(
  ctx: Ctx,
  index: number,
  x: number,
  y: number,
  r: number,
  color: string,
  cut: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 24, r / 24);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  switch (index) {
    case 0: {
      /* 鑰匙：圓形的握柄、桿、兩個齒 */
      ctx.beginPath();
      ctx.arc(-12, 0, 8, 0, Math.PI * 2);
      ctx.moveTo(-4, 0);
      ctx.lineTo(20, 0);
      ctx.moveTo(13, 0);
      ctx.lineTo(13, 8);
      ctx.moveTo(19, 0);
      ctx.lineTo(19, 6);
      ctx.stroke();
      break;
    }
    case 1: {
      /* 鈴鐺：鐘形、下緣、鈴舌、上面的環 */
      ctx.beginPath();
      ctx.moveTo(-15, 9);
      ctx.bezierCurveTo(-15, -7, -10, -16, 0, -16);
      ctx.bezierCurveTo(10, -16, 15, -7, 15, 9);
      ctx.lineTo(19, 13);
      ctx.lineTo(-19, 13);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 17, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -19, 3, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 2: {
      /* 王冠：三個尖、底下的帶子 */
      ctx.beginPath();
      ctx.moveTo(-19, 10);
      ctx.lineTo(-19, -11);
      ctx.lineTo(-9, -1);
      ctx.lineTo(0, -17);
      ctx.lineTo(9, -1);
      ctx.lineTo(19, -11);
      ctx.lineTo(19, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-19, 13, 38, 5);
      break;
    }
    case 3: {
      /* 船錨：環、桿、橫木、下面的弧與兩個爪 */
      ctx.beginPath();
      ctx.arc(0, -16, 4, 0, Math.PI * 2);
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 18);
      ctx.moveTo(-10, -6);
      ctx.lineTo(10, -6);
      ctx.moveTo(-16, 4);
      ctx.quadraticCurveTo(-13, 18, 0, 18);
      ctx.quadraticCurveTo(13, 18, 16, 4);
      ctx.moveTo(-16, 4);
      ctx.lineTo(-20, 9);
      ctx.moveTo(-16, 4);
      ctx.lineTo(-11, 7);
      ctx.moveTo(16, 4);
      ctx.lineTo(20, 9);
      ctx.moveTo(16, 4);
      ctx.lineTo(11, 7);
      ctx.stroke();
      break;
    }
    case 4: {
      /* 羽毛：斜放的葉形、羽軸挖成紙色 */
      ctx.beginPath();
      ctx.moveTo(15, -19);
      ctx.bezierCurveTo(-4, -15, -15, 1, -13, 15);
      ctx.bezierCurveTo(2, 12, 15, -2, 15, -19);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = cut;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, -15);
      ctx.lineTo(-10, 12);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, 14);
      ctx.lineTo(-18, 21);
      ctx.stroke();
      break;
    }
    default: {
      /* 蠟燭：燭身、火焰、燭台 */
      ctx.fillRect(-7, -4, 14, 19);
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.bezierCurveTo(7, -13, 6, -8, 0, -7);
      ctx.bezierCurveTo(-6, -8, -7, -13, 0, -21);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-13, 16, 26, 4);
      break;
    }
  }
  ctx.restore();
}
