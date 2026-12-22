/** 檢查（規格 F04、F15、F17、F23、F34、F35）：題目做好之後的結果、要注意的地方與一鍵修正 */
import { Maximize2, Wrench } from 'lucide-react';
import { Button, type IssueItem, IssueList, Section, StatGrid, type StatItem } from '@/ui';
import type { Puzzle } from './make';
import { exits } from './maze';
import type { Doc } from './model';
import { paintBits } from './picture';
import { step } from './store';
import { placeOf, S } from './strings';
import { TECHNIQUE_LEVEL } from './sudoku';
import { parseWords } from './wordsearch';

interface Report {
  stats: StatItem[];
  issues: IssueItem[];
  /** 沒有問題時的一句 */
  ok: string;
  /** 照著加大到多少 */
  need: { cols: number; rows: number } | null;
  /** 數織：改哪幾格就好 */
  edits: number[];
}

export function reportOf(d: Doc, p: Puzzle): Report {
  const T = S.check;
  const issues: IssueItem[] = [];
  const out: Report = { stats: [], issues, ok: '', need: null, edits: [] };
  const unit = T.cellUnit;
  const needText = (need: { cols: number; rows: number } | null, capped = false) =>
    need ? T.enlarge(need.cols, need.rows) : capped ? T.noSizeYet : T.noSize;
  switch (p.kind) {
    case 'words': {
      const { entries } = parseWords(d.words.list, d.words.upper);
      const names = (list: readonly number[]) => list.map((i) => entries[i]?.text ?? '');
      out.stats = [
        { label: T.size, value: `${p.cols} × ${p.rows}` },
        { label: T.words, value: `${p.placed.length}／${entries.length}` },
        { label: T.hidden, value: p.message.length },
      ];
      if (p.unplaced.length)
        issues.push({
          level: 'error',
          message: `${T.unplaced(names(p.unplaced))}。${needText(p.need, p.capped)}`,
        });
      if (p.missing)
        issues.push({
          level: 'error',
          message: `${T.missing(p.missing)}${needText(p.need, p.capped)}`,
        });
      const name = (i: number) => entries[i]?.text ?? '';
      if (p.extra.length)
        issues.push({
          level: 'warning',
          message: T.extra(p.extra.map((x) => ({ text: name(x.word), places: x.places }))),
        });
      if (p.inner.length)
        issues.push({
          level: 'info',
          message: T.inner(p.inner.map((x) => ({ text: name(x.word), hosts: names(x.hosts) }))),
        });
      if (p.borrowed) issues.push({ level: 'info', message: T.borrowed(p.borrowed) });
      if (p.capped) issues.push({ level: 'info', message: T.capped });
      out.ok = p.inner.length ? T.allIn : T.oneEach;
      out.need = p.need;
      break;
    }
    case 'maze': {
      const ends = p.open.filter(
        (_, k) => k !== p.start && k !== p.goal && exits(p, k).length === 1,
      ).length;
      out.stats = [
        { label: T.path, value: p.path.length, unit },
        { label: T.ends, value: ends },
        { label: T.hidden, value: p.message.length },
      ];
      if (p.missing)
        issues.push({ level: 'error', message: `${T.missing(p.missing)}${needText(p.need)}` });
      out.ok = T.onePath;
      out.need = p.need;
      break;
    }
    case 'nonogram': {
      out.stats = [
        { label: T.size, value: `${p.cols} × ${p.rows}` },
        { label: T.solve, value: T.solveNames[p.verdict] },
        { label: T.givens, value: p.givens.length, unit },
      ];
      const plain = p.plain.verdict;
      out.ok = `${T.oneSolution}${T.verdict.logic}`;
      if (plain === 'logic') break;
      const mid = p.plain.unsure[Math.floor(p.plain.unsure.length / 2)];
      const where = (plain === 'many' ? T.twoWays : T.unsureAt)(
        placeOf(mid, p.cols),
        p.plain.unsure.length,
      );
      issues.push(
        p.givens.length
          ? { level: 'info', message: T.helped(p.givens.length) }
          : {
              level: plain === 'guess' ? 'info' : 'warning',
              message: `${T.verdict[plain]}${where}`,
            },
      );
      out.edits = p.edits;
      break;
    }
    default: {
      const hardest = p.steps.reduce(
        (m, s) => (TECHNIQUE_LEVEL[s.id] > TECHNIQUE_LEVEL[m] ? s.id : m),
        p.steps[0]?.id ?? 'only',
      );
      out.stats = [
        { label: T.clues, value: p.clues },
        { label: T.hardest, value: T.techniques[hardest] },
        { label: T.hidden, value: p.answer.length },
      ];
      if (p.problem)
        issues.push({
          level: p.problem === 'symbols' ? 'warning' : 'error',
          message: `${p.problem === 'symbols' ? '' : T.codeProblem}${S.sudoku.problems[p.problem]}`,
        });
      if (p.near) issues.push({ level: 'warning', message: T.near });
      out.ok = T.oneSolution;
    }
  }
  return out;
}

export function CheckPanel({
  doc,
  puzzle,
  pending,
  old,
}: {
  /** 和這張題目一致的作業 */
  doc: Doc;
  puzzle: Puzzle;
  pending: boolean;
  /** 用舊的方法產生的 */
  old: boolean;
}) {
  const r = reportOf(doc, puzzle);
  const { need } = r;
  const bad = r.issues.some((i) => i.level !== 'info');
  return (
    <Section title={S.check.title} persistKey="puzzle-sheet:check">
      <div className="flex min-w-0 flex-col gap-2" data-testid="check" aria-busy={pending}>
        <StatGrid columns={3} items={r.stats} aria-label={S.check.title} />
        {bad ? null : (
          <p className="m-0 text-sm text-success" data-testid="check-ok">
            {puzzle.kind === 'nonogram' && r.issues.length ? S.check.oneSolution : r.ok}
          </p>
        )}
        {old ? (
          <p className="m-0 text-xs text-muted" data-testid="old-puzzle">
            {S.check.old}
          </p>
        ) : null}
        <IssueList items={r.issues} aria-label={S.check.title} />
        {need && puzzle.kind !== 'nonogram' && puzzle.kind !== 'sudoku' ? (
          <Button
            size="sm"
            className="self-start"
            icon={<Maximize2 />}
            onClick={() =>
              step((x) => {
                const t = puzzle.kind === 'words' ? x.words : x.maze;
                t.cols = need.cols;
                t.rows = need.rows;
              })
            }
            data-testid="enlarge"
          >
            {S.check.enlargeDo}
          </Button>
        ) : null}
        {r.edits.length && puzzle.kind === 'nonogram' ? (
          <div className="flex min-w-0 flex-col gap-1.5" data-testid="edits">
            <p className="m-0 text-xs text-muted">{S.check.editTip}</p>
            <div className="flex flex-wrap gap-2">
              {r.edits.map((k) => (
                <Button
                  key={k}
                  size="sm"
                  icon={<Wrench />}
                  onClick={() =>
                    step((x) => {
                      const now = x.nonogram.bits[k] === '1' ? 0 : 1;
                      x.nonogram.bits = paintBits(x.nonogram.bits, [k], now);
                    })
                  }
                >
                  {S.nonogram.applyEdit(placeOf(k, puzzle.cols), puzzle.bits[k] === '1')}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Section>
  );
}
