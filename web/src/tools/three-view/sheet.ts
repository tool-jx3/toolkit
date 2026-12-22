/** GM 用的解答圖（規格 F54、3.10）：謎面與用到的每一面排成格子，下面是一致率、怎麼看、備註，最後是答案。 */
import { ensureFont } from '@/core/fonts';
import { breakText } from '@/core/typeset';
import { percentText } from './advice';
import type { BuiltSolid } from './build';
import { answerList, type Doc, usedFaces } from './model';
import { fitView } from './motion';
import { GROUND } from './shade';
import type { SolidStage } from './stage';
import { angleText, S } from './strings';
import { FACE_POSE, type Pose } from './views';

const FONT = 'Noto Sans TC';
const WIDTH = 1600;
const PAD = 56;
const GAP = 32;
/** 紙、字、灰字、線（格子的底在 GROUND.sheet） */
const PAPER = '#f7f4ee';
const INK = '#221f26';
const SOFT = '#6a6470';
const LINE = '#d6cfc4';

interface Cell {
  name: string;
  under: string;
  note: string;
  pose: Pose;
}

export async function drawSheet(
  stage: SolidStage,
  d: Doc,
  solid: BuiltSolid,
  riddle: Pose,
): Promise<HTMLCanvasElement> {
  const cells: Cell[] = [
    {
      name: S.sheet.riddle,
      under: angleText(riddle.yaw, riddle.pitch),
      note: '',
      pose: riddle,
    },
    ...usedFaces(d).map((f) => ({
      name: S.face[f],
      under: `${S.sheet.how[f]}・${S.sheet.match(percentText(solid.stats.scores[f] ?? 0))}`,
      note: d.faces[f].note.trim(),
      pose: FACE_POSE[f],
    })),
  ];
  const answers = answerList(d.riddle.answer).length ? d.riddle.answer.trim().split(/\r?\n/) : [];
  const tail = answers.length
    ? [
        `${S.sheet.answer}：${answers
          .map((a) => a.trim())
          .filter(Boolean)
          .join('／')}`,
        ...(d.riddle.reveal.trim() ? [`${S.sheet.reveal}：${d.riddle.reveal.trim()}`] : []),
      ]
    : [];
  const title = d.riddle.title.trim() || S.sheet.title;
  const words = [title, S.sheet.gm, ...cells.flatMap((c) => [c.name, c.under, c.note]), ...tail];
  await Promise.all([ensureFont(FONT, 400, words.join('')), ensureFont(FONT, 700, words.join(''))]);

  const ruler = document.createElement('canvas').getContext('2d');
  if (!ruler) throw new Error('無法建立畫布');
  const face = (weight: number, px: number) => `${weight} ${px}px "${FONT}", sans-serif`;
  const wrap = (text: string, font: string, width: number) => {
    ruler.font = font;
    return breakText(text, { limit: width, unit: (ch) => ruler.measureText(ch).width }).map((l) =>
      l.join(''),
    );
  };
  const columns = cells.length === 3 ? 3 : 2;
  const side = (WIDTH - PAD * 2 - GAP * (columns - 1)) / columns;
  const noteFont = face(400, 26);
  const notes = cells.map((c) => (c.note ? wrap(c.note, noteFont, side) : []));
  const rows = Math.ceil(cells.length / columns);
  const deep = Array.from({ length: rows }, (_, r) =>
    Math.max(...notes.slice(r * columns, (r + 1) * columns).map((n) => n.length)),
  );
  const HEAD = 150;
  const rowHeight = (r: number) => side + 96 + deep[r] * 38 + 28;
  const tailLines = tail.flatMap((t) => wrap(t, face(400, 28), WIDTH - PAD * 2));
  const height =
    HEAD +
    deep.reduce((s, _, r) => s + rowHeight(r), 0) +
    (tailLines.length ? 36 + tailLines.length * 44 : 0) +
    PAD;
  const page = document.createElement('canvas');
  page.width = WIDTH;
  page.height = Math.round(height);
  const ctx = page.getContext('2d');
  if (!ctx) throw new Error('無法建立畫布');
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, page.width, page.height);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  ctx.font = face(700, 48);
  const shown = wrap(title, ctx.font, WIDTH - PAD * 2 - 380)[0] ?? title;
  ctx.fillText(shown, PAD, 96);
  ctx.textAlign = 'right';
  ctx.font = face(700, 26);
  ctx.fillText(S.sheet.gm, WIDTH - PAD, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = LINE;
  ctx.fillRect(PAD, 122, WIDTH - PAD * 2, 3);

  let y = HEAD;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const i = r * columns + c;
      const cell = cells[i];
      if (!cell) continue;
      const x = PAD + c * (side + GAP);
      ctx.fillStyle = GROUND.sheet;
      ctx.fillRect(x, y, side, side);
      stage.shoot(
        ctx,
        { ...cell.pose, view: fitView(cell.pose, stage.dims(), 1.22) },
        Math.round(side),
        x,
        y,
      );
      ctx.fillStyle = INK;
      ctx.font = face(700, 32);
      ctx.fillText(cell.name, x, y + side + 44);
      ctx.fillStyle = SOFT;
      ctx.font = face(400, 24);
      ctx.fillText(cell.under, x, y + side + 80);
      ctx.fillStyle = INK;
      ctx.font = noteFont;
      notes[i].forEach((t, k) => {
        ctx.fillText(t, x, y + side + 122 + k * 38);
      });
    }
    y += rowHeight(r);
  }
  if (tailLines.length) {
    ctx.fillStyle = LINE;
    ctx.fillRect(PAD, y, WIDTH - PAD * 2, 3);
    ctx.fillStyle = INK;
    ctx.font = face(400, 28);
    tailLines.forEach((t, k) => {
      ctx.fillText(t, PAD, y + 52 + k * 44);
    });
  }
  return page;
}
