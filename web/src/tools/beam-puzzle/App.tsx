/**
 * 光束機關：推鏡子、轉鏡子，把光束引到水晶的房間。出題時就確認解得開，附解答圖、步驟與能動手玩的 HTML。
 * 規格：docs/refactor/specs/beam-puzzle.md。
 */
import { Code2, Copy, Dices } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { copyText } from '@/core/files';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import { Button, Chips, FieldRow, Notice, Section, Segmented, Tabs, useToast } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { InteractiveHtmlDialog } from '@/ui/InteractiveHtmlDialog';
import type { Puzzle } from './core';
import { mountBeam } from './engine';
import { beamConfig, beamCss, buildHtml, htmlFileName } from './exportHtml';
import { type GenOptions, generate, type Level, type Mode } from './generate';
import type { GenerateWorkerApi } from './generate.worker';
import { BEAMS, type BeamDoc, LIMITS, THEMES, type ThemeId, tool } from './model';
import { gmText, riskyMoves, roomPicture, stepNotes, VERSION_NAME, type Version } from './picture';
import { S } from './strings';

const F = createDocFields(tool);
const opt = <K extends keyof GenOptions>(k: K) => ({
  get: (d: BeamDoc): GenOptions[K] => d.options[k],
  set: (d: BeamDoc, v: GenOptions[K]) => {
    d.options[k] = v;
  },
});
const size = (k: keyof typeof LIMITS) => ({
  min: LIMITS[k][0],
  max: LIMITS[k][1],
  step: 1,
  ...opt(k),
});

const USAGE = [
  '「題目」分頁選難度與鏡子的種類，按「出一題」。不喜歡就再按一次，或用復原回到上一題。',
  '每一題出好時都照步驟做過一遍，確定光打得到水晶。',
  '預覽上方切換起始圖（給玩家）、解答圖、空房間（當戰鬥地圖的底圖）和「動手玩」。',
  '「主持人」分頁有解法的步驟、危險的動作與光束經過的格子。',
  '「匯出」存圖片、整組 ZIP，或做成玩家自己推的 HTML。',
];

/* ---------- 出題 ---------- */

let worker: WorkerHandle<GenerateWorkerApi> | null = null;
async function makePuzzle(o: GenOptions): Promise<Puzzle> {
  if (!worker && canUseWorker())
    try {
      worker = wrapWorker<GenerateWorkerApi>(
        new Worker(new URL('./generate.worker.ts', import.meta.url), {
          type: 'module',
          name: '出題',
        }),
      );
    } catch {
      worker = null;
    }
  if (worker) return (await worker.api.generate(o)) as Puzzle;
  await new Promise((r) => setTimeout(r, 30));
  return generate(o);
}

function PuzzleTab() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const o = { ...tool.now().options, seed: Math.floor(Math.random() * 1e6) };
      const p = await makePuzzle(o);
      tool.edit((d) => {
        d.options = o;
        d.puzzle = p;
      });
    } catch (e) {
      toast({
        title: '這次沒有排出題目',
        description: e instanceof Error ? e.message : undefined,
        tone: 'warning',
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="beam-puzzle:puzzle">
        <F.Seg<Level>
          label="難度"
          options={[
            { value: 'easy', label: '簡單' },
            { value: 'normal', label: '普通' },
            { value: 'hard', label: '困難' },
          ]}
          {...opt('level')}
        />
        <F.Seg<Mode>
          label="鏡子"
          options={[
            { value: 'turn', label: '只能轉' },
            { value: 'push', label: '只能推' },
            { value: 'mix', label: '混著' },
          ]}
          {...opt('mode')}
        />
        <FieldRow columns={2}>
          <F.Num label="寬" unit="格" {...size('cols')} />
          <F.Num label="高" unit="格" {...size('rows')} />
        </FieldRow>
        <F.Slide label="不相干的鏡子" hint="用來混淆，最多幾面。" {...size('decoys')} />
        <F.Slide label="陷阱水晶" hint="放在做錯時光會打到的地方。" {...size('traps')} />
        <F.Slide label="坑與玻璃" {...size('pits')} />
        <Button
          variant="primary"
          icon={<Dices />}
          loading={busy}
          disabled={busy}
          onClick={() => void make()}
          data-testid="beam-generate"
        >
          出一題
        </Button>
        <p className="m-0 text-xs text-muted">改了上面的設定之後要按「出一題」才會換。</p>
      </Section>
    </div>
  );
}

function LookTab() {
  const color = tool.use((d) => d.beamColor);
  const name = tool.use((d) => d.beamName);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="光束" persistKey="beam-puzzle:beam">
        <Chips
          aria-label="光束的種類"
          items={BEAMS.map((b) => ({ value: b.id, label: b.label }))}
          value={BEAMS.find((b) => b.color === color && b.label === name)?.id}
          onPick={(id) => {
            const b = BEAMS.find((x) => x.id === id);
            if (b)
              tool.edit((d) => {
                d.beamName = b.label;
                d.beamColor = b.color;
              });
          }}
        />
        <FieldRow columns={2}>
          <F.Text label="叫做" maxLength={12} {...F.on('beamName')} />
          <F.Color label="顏色" {...F.on('beamColor')} />
        </FieldRow>
      </Section>
      <Section title="地圖" persistKey="beam-puzzle:map">
        <F.Seg<ThemeId>
          label="樣子"
          options={(Object.keys(THEMES) as ThemeId[]).map((k) => ({
            value: k,
            label: THEMES[k].label,
          }))}
          {...F.on('theme')}
        />
        <F.Switch label="座標" hint="欄是字母、列是數字；筆記用同一套。" {...F.on('labels')} />
        <F.Switch label="圖例" {...F.on('legend')} />
        <F.Switch label="起始圖畫出光束" {...F.on('startBeam')} />
      </Section>
      <Section title="文字" persistKey="beam-puzzle:text">
        <F.Text label="標題" maxLength={60} {...F.on('title')} />
        <F.Text label="開頭的說明" rows={3} maxLength={400} {...F.on('intro')} />
        <F.Text label="解開時" rows={2} maxLength={200} {...F.on('winText')} />
        <F.Text label="打到陷阱時" rows={2} maxLength={200} {...F.on('trapText')} />
      </Section>
    </div>
  );
}

function GmTab() {
  const toast = useToast();
  const d = tool.use((x) => x);
  const steps = useMemo(() => stepNotes(d), [d]);
  const risky = useMemo(() => riskyMoves(d.puzzle), [d.puzzle]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="解法" persistKey="beam-puzzle:steps">
        <p className="m-0 text-sm text-muted">
          最少要動 {d.puzzle.least} 面鏡子。
          {d.puzzle.unsafe ? '找不到完全不碰陷阱的順序。' : '照這個順序不會碰到陷阱。'}
          可能還有別的解法。
        </p>
        <ol
          className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm"
          data-testid="beam-steps"
        >
          {steps.map((s, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 步驟照順序，不會重排
            <li key={i}>
              {s.text}
              {s.warn ? <span className="block text-xs text-warning">{s.warn}</span> : null}
            </li>
          ))}
        </ol>
      </Section>
      {risky.length ? (
        <Section title="危險的動作" persistKey="beam-puzzle:risky">
          <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm">
            {risky.map((r) => (
              <li key={r}>{r}。</li>
            ))}
          </ul>
        </Section>
      ) : null}
      <Button
        icon={<Copy />}
        onClick={async () => {
          const ok = await copyText(gmText(d));
          toast(
            ok
              ? { title: '已複製主持人筆記', tone: 'success' }
              : { title: '複製失敗，請改用匯出的 ZIP', tone: 'warning' },
          );
        }}
      >
        複製主持人筆記
      </Button>
    </div>
  );
}

function ExportTab({ d, version }: { d: BeamDoc; version: Version }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const picture = useMemo(() => roomPicture(d, version).picture, [d, version]);
  const build = useCallback(async () => buildHtml(d), [d]);
  const base = d.title.trim() || S.name;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="給玩家動手玩" persistKey="beam-puzzle:html">
        <Button
          ref={trigger}
          variant="primary"
          icon={<Code2 />}
          onClick={() => setOpen(true)}
          data-testid="beam-html"
        >
          玩家的 HTML
        </Button>
        <p className="m-0 text-xs text-muted">玩家自己推鏡子，光束會跟著變。檔案裡沒有解答。</p>
      </Section>
      <PictureExport
        current={{ name: `${base}-${VERSION_NAME[version]}`, picture }}
        bundle={{
          label: '全部打包（ZIP，含主持人筆記）',
          name: base,
          build: () => ({
            pictures: (['start', 'solution', 'room'] as const).map((v, i) => ({
              name: `${i + 1}-${VERSION_NAME[v]}`,
              picture: roomPicture(d, v).picture,
            })),
            files: [{ name: '主持人筆記.txt', data: new TextEncoder().encode(gmText(d)) }],
          }),
        }}
      />
      <InteractiveHtmlDialog
        open={open}
        onOpenChange={setOpen}
        strings={S.html}
        build={build}
        fileName={htmlFileName(d)}
        returnFocus={trigger.current}
        data-testid="beam-html-dialog"
      />
    </div>
  );
}

function Play({ d }: { d: BeamDoc }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const h = mountBeam(el, beamConfig(d));
    return () => h.destroy();
  }, [d]);
  return (
    <>
      <style>{beamCss('#beam-play')}</style>
      <div id="beam-play" ref={root} data-testid="beam-play" />
    </>
  );
}

export function App() {
  const now = tool.use((x) => x);
  const d = useDeferredValue(now);
  const [view, setView] = useState<Version | 'play'>('start');
  const version = view === 'play' ? 'start' : view;
  const picture = useMemo(() => roomPicture(d, version).picture, [d, version]);
  return (
    <DocToolShell
      tool={tool}
      usage={USAGE}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="puzzle"
          items={[
            { value: 'puzzle', label: '題目', content: <PuzzleTab /> },
            { value: 'look', label: '外觀', content: <LookTab /> },
            { value: 'gm', label: '主持人', content: <GmTab /> },
            { value: 'export', label: '匯出', content: <ExportTab d={d} version={version} /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<Version | 'play'>
            aria-label="看哪一張"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'start', label: '起始圖' },
              { value: 'solution', label: '解答圖' },
              { value: 'room', label: '空房間' },
              { value: 'play', label: '動手玩' },
            ]}
          />
          {view === 'play' ? (
            <Play d={d} />
          ) : (
            <PictureStage
              picture={picture}
              label={VERSION_NAME[version]}
              testId="beam-canvas"
              maxViewportHeight="calc(100dvh - 12rem)"
            />
          )}
          {view === 'solution' ? (
            <Notice tone="info">虛線框是鏡子原本的位置。步驟在「主持人」分頁。</Notice>
          ) : null}
        </div>
      }
    />
  );
}
