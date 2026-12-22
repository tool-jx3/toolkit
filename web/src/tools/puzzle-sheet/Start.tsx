/** 開頁的範本畫面與範例：四種謎題各一個（縮圖本站自己畫） */
import type { ReactNode } from 'react';
import { TemplateStart } from '@/ui';
import { blankDoc, type PuzzleKind } from './model';
import { SAMPLE_IDS, SAMPLES, type SampleId, sampleDoc } from './samples';
import { start, step, useDoc } from './store';
import { S } from './strings';
import { THEMES } from './themes';

const gridMarks = (list: string[]): [number, number, string][] =>
  list.flatMap((row, r) => Array.from(row, (c, i): [number, number, string] => [i, r, c]));

/** 縮圖：示意的小題目（SVG，160 × 90） */
function Thumb({ id, kind }: { id: SampleId; kind: PuzzleKind }) {
  const c = THEMES[SAMPLES[id].look.theme];
  let art: ReactNode;
  if (kind === 'words')
    art = (
      <>
        <path d="M54 25H86" stroke={c.tint} strokeWidth="13" strokeLinecap="round" />
        <path d="M70 41l32 32" stroke={c.tint} strokeWidth="13" strokeLinecap="round" />
        {gridMarks(['圖書館片', '木懷雨錶', '借月錶匙', '第三排鐘']).map(([x, y, ch]) => (
          <text
            key={`${x}${y}`}
            x={54 + x * 16}
            y={25 + y * 16 + 4.4}
            fontSize="12"
            textAnchor="middle"
            fill={y === 3 && x < 3 ? c.accent : c.ink}
          >
            {ch}
          </text>
        ))}
      </>
    );
  else if (kind === 'maze')
    art = (
      <>
        <path
          d="M56 14V30H72V62H88V46H104V76"
          fill="none"
          stroke={c.accent}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M64 14H112V70M48 14V78H96M64 22V38H48M64 54V70H80V54H64V46M80 14V30H96M80 38H96V70M112 38H104"
          fill="none"
          stroke={c.ink}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </>
    );
  else if (kind === 'nonogram')
    art = (
      <>
        {gridMarks(['.###.', '#...#', '.###.', '..#..', '..##.']).map(([x, y, ch]) => (
          <rect
            key={`${x}${y}`}
            x={62 + x * 11}
            y={26 + y * 11}
            width="11"
            height="11"
            fill={ch === '#' ? c.ink : c.cell}
            stroke={c.line}
          />
        ))}
        {/* 上面與左邊的數字：[字, x, y, 對齊] */}
        {(
          [
            ['1', 67.5, 21, 'middle'],
            ['1 1', 78.5, 21, 'middle'],
            ['4', 89.5, 21, 'middle'],
            ['2', 100.5, 21, 'middle'],
            ['1', 111.5, 21, 'middle'],
            ['3', 58, 35, 'end'],
            ['1 1', 58, 46, 'end'],
            ['3', 58, 57, 'end'],
            ['1', 58, 68, 'end'],
            ['2', 58, 79, 'end'],
          ] as const
        ).map(([t, x, y, anchor]) => (
          <text key={`${x}-${y}`} x={x} y={y} fontSize="8" textAnchor={anchor} fill={c.ink}>
            {t}
          </text>
        ))}
      </>
    );
  else
    art = (
      <>
        <rect x="47" y="12" width="66" height="66" fill={c.cell} />
        <circle cx="80" cy="45" r="9" fill={c.tint} stroke={c.accent} strokeWidth="1.6" />
        <path
          d="M47 12H113V78H47zM69 12V78M91 12V78M47 34H113M47 56H113"
          fill="none"
          stroke={c.ink}
          strokeWidth="2"
        />
        {[
          [58, 28, '7'],
          [102, 28, '3'],
          [80, 72, '5'],
          [58, 50, '1'],
          [102, 72, '9'],
        ].map(([x, y, t]) => (
          <text
            key={`${x}${y}`}
            x={x}
            y={y}
            fontSize="14"
            fontWeight="700"
            textAnchor="middle"
            fill={c.ink}
          >
            {t}
          </text>
        ))}
      </>
    );
  return (
    <svg viewBox="0 0 160 90" className="block h-auto w-full" aria-hidden>
      <rect width="160" height="90" fill={c.paper} />
      {art}
    </svg>
  );
}

export const sampleItems = SAMPLE_IDS.map((id) => ({
  id,
  name: S.start.samples[id].name,
  description: S.start.samples[id].text,
  thumbnail: <Thumb id={id} kind={SAMPLES[id].kind} />,
  data: id,
}));

/** 換成範例（一步復原） */
export function applySample(id: SampleId): void {
  useDoc.endGesture();
  useDoc.getState().replace(sampleDoc(id));
}

export function Start({ onOpenFile }: { onOpenFile: () => void }) {
  const { previous } = start.use();
  return (
    <TemplateStart<SampleId>
      eyebrow={S.start.eyebrow}
      title={S.start.title}
      lead={S.start.lead}
      steps={S.start.steps}
      templates={sampleItems}
      gallery={{ filter: false, 'aria-label': S.start.aria }}
      onApply={(t) => applySample(t.data)}
      blank={{
        label: S.start.blank,
        onSelect: () => {
          step((d) => Object.assign(d, blankDoc()));
          start.start();
        },
      }}
      onOpenFile={onOpenFile}
      resume={previous ? { savedAt: previous.savedAt, onResume: start.resume } : null}
    />
  );
}
