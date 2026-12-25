/** 遊戲書製作：有分支的故事，傳給別人用瀏覽器玩，或印成有段落號碼的書。規格：docs/refactor/specs/gamebook.md */
import { CircleCheck, FileText, Play, Plus, Shuffle, Trash2, TriangleAlert } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { playerKit } from '@/core/interactive/playerKit';
import { puzzleFrame } from '@/core/interactive/puzzleFrame';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Field, Notice, Section, Select, TextArea, TextOutputPanel, useToast } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { PuzzleField, readPuzzles, usePuzzleHtml } from '@/ui/PuzzleField';
import { BOX, bookPages, type MapLayout, mapLayout, mapPicture, PAGE } from './art';
import { checkBook, isSerious, problemText, type Report } from './check';
import { type BookConfig, mountBook } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { toInk } from './ink';
import {
  assets,
  type BookDoc,
  type Choice,
  ENDINGS,
  fileIds,
  freshId,
  imageIds,
  LOOKS,
  MAX_CHOICES,
  MAX_PARTS,
  MAX_STATS,
  NEEDS,
  newChoice,
  newPart,
  type Part,
  partName,
  puzzleIds,
  ROLLS,
  type Stat,
  tool,
  unlinkPart,
  unlinkStat,
} from './model';
import { plainBook, readSource, writeSource } from './numbering';
import { ENDING_LABEL, LOOK_LABEL, NEED_LABEL, ROLL_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, fileIds);
const mount = (root: HTMLElement, config: BookConfig) =>
  mountBook(root, config, { kit: playerKit, frame: puzzleFrame });
const NEW = '__new';
/** 選單的「沒有」：選單的值不能是空字串 */
const NONE = '__none';
const orNone = <T,>(
  b: { get: (d: BookDoc) => string; set: (d: BookDoc, v: never) => void } & T,
) => ({
  ...b,
  get: (d: BookDoc) => b.get(d) || NONE,
  set: (d: BookDoc, v: string) => b.set(d, (v === NONE ? '' : v) as never),
});

function BookTab() {
  const stats = tool.use((d) => d.stats);
  const parts = tool.use((d) => d.parts);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(stats, id);
  const one = stats[i];
  const on = <K extends keyof Stat>(k: K) => ({
    get: (d: BookDoc) => (d.stats[i] ?? NO_STAT)[k],
    set: (d: BookDoc, v: Stat[K]) => {
      const s = d.stats[i];
      if (s) s[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="封面" persistKey="gamebook:cover">
        <F.Text label="書名" maxLength={60} testId="gamebook-title" {...F.on('title')} />
        <F.Text label="作者" maxLength={40} {...F.on('author')} />
        <F.Text label="開始之前的話" rows={4} maxLength={1000} {...F.on('intro')} />
        <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
        <F.Seg
          label="樣子"
          columns={3}
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
      </Section>
      <Section title="玩家的狀態" persistKey="gamebook:stats">
        <F.Text label="一開始就有的東西" hint="用頓號分開。" maxLength={200} {...F.on('bag')} />
        <PickList
          aria-label="數值"
          items={stats}
          selectedId={one?.id ?? null}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              const before = d.stats.map((s) => s.id);
              fn(d.stats);
              for (const gone of before)
                if (!d.stats.some((s) => s.id === gone)) unlinkStat(d, gone);
            })
          }
          create={(): Stat => ({ id: freshId('s'), name: '體力', start: 5, max: 10, zero: '' })}
          name={(s) => s.name || '數值'}
          meta={(s) => `${s.start} / ${s.max}`}
          max={MAX_STATS}
          addLabel="加一個數值"
          removeLabel="刪掉選取的"
          empty="沒有數值。體力、理智、線索數都可以。"
        />
        {one ? (
          <>
            <F.Text label="叫什麼" maxLength={10} {...on('name')} />
            <F.Num label="一開始多少" min={0} max={999} {...on('start')} />
            <F.Num label="最多多少" min={1} max={999} {...on('max')} />
            <F.Pick
              label="變成 0 時"
              {...orNone(on('zero'))}
              options={[
                { value: NONE, label: '不做事' },
                ...parts.map((p, k) => ({ value: p.id, label: `前往：${partName(p, k)}` })),
              ]}
            />
          </>
        ) : null}
      </Section>
      <Section title="讀的時候" persistKey="gamebook:reading">
        <F.Switch
          label="還不能選的選項也列出來"
          hint="變灰，並寫出需要什麼。"
          {...F.on('showLocked')}
        />
        <F.Switch label="可以退回上一段" {...F.on('back')} />
      </Section>
    </div>
  );
}
const NO_STAT: Stat = { id: '', name: '', start: 0, max: 1, zero: '' };
const NO_PART: Part = newPart();
const NO_CHOICE: Choice = newChoice();

function PartsTab({
  picked,
  onPick,
  onTry,
}: {
  picked: string | null;
  onPick: (id: string) => void;
  onTry: (id: string) => void;
}) {
  const parts = tool.use((d) => d.parts);
  const stats = tool.use((d) => d.stats);
  const i = pickedIndex(parts, picked);
  const one = parts[i]!;
  const on = <K extends keyof Part>(k: K) => ({
    get: (d: BookDoc) => (d.parts[i] ?? NO_PART)[k],
    set: (d: BookDoc, v: Part[K]) => {
      const p = d.parts[i];
      if (p) p[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="段落" persistKey="gamebook:parts">
        <div className="max-h-[38dvh] overflow-auto">
          <PickList
            aria-label="段落"
            data-testid="gamebook-parts"
            items={parts}
            selectedId={one.id}
            onSelect={onPick}
            onItems={(fn) =>
              tool.edit((d) => {
                const before = d.parts.map((p) => p.id);
                fn(d.parts);
                /* 刪掉的那一段：接到它的地方一起清掉 */
                for (const gone of before)
                  if (!d.parts.some((p) => p.id === gone)) unlinkPart(d, gone);
              })
            }
            create={() => newPart()}
            name={(p, k) => partName(p, k)}
            meta={(p, k) =>
              k === 0 ? '開頭' : p.ending ? ENDING_LABEL[p.ending] : `${p.choices.length} 個選項`
            }
            min={1}
            max={MAX_PARTS}
            addLabel="加一段"
            removeLabel="刪掉選取的"
          />
        </div>
      </Section>
      <Section title="這一段" persistKey="gamebook:part">
        <F.Text label="名字" hint="自己認的，玩家看不到。" maxLength={30} {...on('name')} />
        <F.Text label="內文" rows={9} maxLength={4000} testId="gamebook-text" {...on('text')} />
        <Field label="插圖">
          <DocImage
            assets={assets}
            value={one.image}
            maxSide={1200}
            library="photo"
            onChange={(v) =>
              tool.edit((d) => {
                const p = d.parts[i];
                if (p) p.image = v;
              })
            }
          />
        </Field>
        <Field label="謎題" hint="玩家在這一段直接解；選項要等解開才出現。">
          <PuzzleField
            assets={assets}
            value={one.puzzle}
            onChange={(v) =>
              tool.edit((d) => {
                const p = d.parts[i];
                if (p) p.puzzle = v;
              })
            }
          />
        </Field>
        <F.Pick
          label="是不是結局"
          {...orNone(on('ending'))}
          options={ENDINGS.map((v) => ({
            value: v || NONE,
            label: v ? ENDING_LABEL[v] : '不是，還會繼續',
          }))}
        />
        <Button icon={<Play />} onClick={() => onTry(one.id)} data-testid="gamebook-try">
          從這一段開始試玩
        </Button>
      </Section>
      {one.ending ? null : (
        <Section
          title={`選項（${one.choices.length}）`}
          persistKey="gamebook:choices"
          data-testid="gamebook-choices"
        >
          {one.choices.map((c, k) => (
            <ChoiceEditor key={c.id} part={i} index={k} onPick={onPick} />
          ))}
          <Button
            icon={<Plus />}
            disabled={one.choices.length >= MAX_CHOICES}
            onClick={() =>
              tool.edit((d) => {
                d.parts[i]?.choices.push(newChoice());
              })
            }
          >
            加一個選項
          </Button>
        </Section>
      )}
      <Section title="走到這裡會發生" persistKey="gamebook:effects">
        <F.Text label="拿到的東西" hint="用頓號分開。" maxLength={200} {...on('gain')} />
        <F.Text label="失去的東西" maxLength={200} {...on('lose')} />
        {stats.map((s) => (
          <F.Num
            key={s.id}
            label={`${s.name || '數值'}加減`}
            min={-999}
            max={999}
            get={(d) => d.parts[i]?.change[s.id] ?? 0}
            set={(d, v) => {
              const p = d.parts[i];
              if (!p) return;
              if (v) p.change[s.id] = v;
              else delete p.change[s.id];
            }}
          />
        ))}
        <F.Switch label="只算第一次走到" {...on('once')} />
      </Section>
    </div>
  );
}
function ChoiceEditor({
  part,
  index,
  onPick,
}: {
  part: number;
  index: number;
  onPick: (id: string) => void;
}) {
  const parts = tool.use((d) => d.parts);
  const stats = tool.use((d) => d.stats);
  const c = tool.use((d) => d.parts[part]?.choices[index] ?? NO_CHOICE);
  const gate = tool.use((d) => !!d.parts[part]?.puzzle?.gate);
  const on = <K extends keyof Choice>(k: K) => ({
    get: (d: BookDoc) => (d.parts[part]?.choices[index] ?? NO_CHOICE)[k],
    set: (d: BookDoc, v: Choice[K]) => {
      const x = d.parts[part]?.choices[index];
      if (x) x[k] = v;
    },
  });
  const target = (k: 'to' | 'fail', label: string) => (
    <Field label={label}>
      <Select
        value={c[k] || NONE}
        data-testid={`gamebook-${k}-${index}`}
        options={[
          { value: NONE, label: '還沒決定' },
          { value: NEW, label: '＋ 新的段落', disabled: parts.length >= MAX_PARTS },
          ...parts.map((p, n) => ({ value: p.id, label: partName(p, n) })),
        ]}
        onValueChange={(v) => {
          const made = v === NEW ? newPart(c.text.slice(0, 30)) : null;
          tool.edit((d) => {
            if (made) d.parts.push(made);
            const x = d.parts[part]?.choices[index];
            if (x) x[k] = made?.id ?? (v === NONE ? '' : v);
          });
        }}
      />
    </Field>
  );
  const statOptions = stats.map((s) => ({ value: s.id, label: s.name || '數值' }));
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 rounded-md border border-border p-3">
      <legend className="px-1 text-sm text-muted">第 {index + 1} 個</legend>
      <F.Text label="文字" maxLength={120} testId={`gamebook-choice-${index}`} {...on('text')} />
      {target('to', c.roll === 'none' ? '前往' : '成功時前往')}
      <F.Pick
        label="什麼時候可以選"
        {...on('need')}
        options={NEEDS.filter((v) => v !== 'stat' || stats.length).map((v) => ({
          value: v,
          label: NEED_LABEL[v],
        }))}
      />
      {c.need === 'has' || c.need === 'lacks' ? (
        <F.Text label="哪一樣東西" maxLength={30} {...on('item')} />
      ) : null}
      {c.need === 'stat' ? (
        <>
          <F.Pick
            label="哪一個數值"
            {...orNone(on('stat'))}
            options={[{ value: NONE, label: '還沒選' }, ...statOptions]}
          />
          <F.Num label="至少多少" min={0} max={999} {...on('least')} />
        </>
      ) : null}
      {gate ? <F.Switch label="謎題沒解開也能選" hint="放棄、求助的路。" {...on('early')} /> : null}
      <F.Pick
        label="擲骰"
        {...on('roll')}
        options={ROLLS.map((v) => ({ value: v, label: ROLL_LABEL[v] }))}
      />
      {c.roll === 'sum' ? (
        <>
          <F.Num label="幾顆" min={1} max={10} {...on('dice')} />
          <F.Num label="幾面" min={2} max={100} {...on('sides')} />
        </>
      ) : null}
      {c.roll !== 'none' ? (
        <>
          {stats.length ? (
            <F.Pick
              label={c.roll === 'sum' ? '加上哪個數值' : '和什麼比'}
              {...orNone(on('bonus'))}
              options={[
                { value: NONE, label: c.roll === 'sum' ? '不加' : '固定的數字' },
                ...statOptions,
              ]}
            />
          ) : null}
          {c.roll === 'sum' || !c.bonus ? (
            <F.Num
              label={c.roll === 'sum' ? '多少以上算成功' : '多少以下算成功'}
              min={1}
              max={c.roll === 'under' ? 100 : 999}
              {...on('target')}
            />
          ) : null}
          {target('fail', '失敗時前往')}
        </>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {c.to ? (
          <Button size="sm" onClick={() => onPick(c.to)}>
            改那一段
          </Button>
        ) : null}
        <Button
          size="sm"
          icon={<Trash2 />}
          onClick={() =>
            tool.edit((d) => {
              d.parts[part]?.choices.splice(index, 1);
            })
          }
        >
          刪掉這個選項
        </Button>
      </div>
    </fieldset>
  );
}
function SourceTab() {
  const toast = useToast();
  const [draft, setDraft] = useState<string | null>(null);
  const doc = tool.use((d) => d);
  const value = draft ?? writeSource(doc);
  const parsed = useMemo(() => (draft === null ? null : readSource(draft, tool.now())), [draft]);
  return (
    <Section title="整本用文字寫" persistKey="gamebook:source">
      <TextArea
        aria-label="整本的文字"
        data-testid="gamebook-source"
        rows={22}
        value={value}
        onChange={(e) => setDraft(e.target.value)}
        className="font-mono text-sm"
        spellCheck={false}
      />
      {parsed?.notes.length ? (
        <Notice tone="warning">
          <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
            {parsed.notes.slice(0, 8).map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Notice>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          icon={<FileText />}
          disabled={!parsed}
          data-testid="gamebook-apply"
          onClick={() => {
            if (!parsed) return;
            tool.edit((d) => {
              const ids = new Set(parsed.parts.map((p) => p.id));
              d.parts = parsed.parts;
              d.stats = parsed.stats.map((s) => ({ ...s, zero: ids.has(s.zero) ? s.zero : '' }));
            });
            setDraft(null);
            toast({ title: `換成新的 ${parsed.parts.length} 段了`, tone: 'success' });
          }}
        >
          換成這一份
        </Button>
        {draft === null ? null : <Button onClick={() => setDraft(null)}>不要這些修改</Button>}
      </div>
      <pre className="m-0 whitespace-pre-wrap rounded-md bg-surface-2 p-3 text-xs text-muted">
        {SYNTAX}
      </pre>
    </Section>
  );
}
const SYNTAX = `# 段落的名字（第一段是開頭）
內文，可以分很多段。
+ 鑰匙、手電筒　　走到這裡拿到
- 手機　　　　　　走到這裡失去
@ 體力 -2　　　　 走到這裡加減
* 敲門 -> 門廳
* 開鎖 [有 鑰匙] -> 密室
* 偷看 [沒有 手機] -> 窗邊
* 硬闖 [體力 >= 5] -> 大廳
* 撬開 [2D6+體力 >= 9] -> 密室 | 走廊
* 聆聽 [1D100 <= 40] -> 暗號 | 走廊
= 好結局　　　　　（好結局、結局、壞結局）
\\- 手機　　　　　　前面加 \\：這一行是內文，不是記號`;

function CheckTab({
  d,
  report,
  onPick,
}: {
  d: BookDoc;
  report: Report;
  onPick: (id: string) => void;
}) {
  const by = new Map(d.parts.map((p, i) => [p.id, partName(p, i)]));
  const list = [...report.problems].sort((a, b) => Number(isSerious(b)) - Number(isSerious(a)));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="要看一下的地方" persistKey="gamebook:problems">
        {list.length ? (
          <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="gamebook-problems">
            {list.map((p, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 同一段可能有同樣的問題
              <li key={i} className="flex min-w-0 items-start gap-2 text-sm">
                <TriangleAlert
                  aria-hidden
                  className={`mt-0.5 size-4 shrink-0 ${isSerious(p) ? 'text-danger' : 'text-muted'}`}
                />
                <span className="min-w-0 flex-1">{problemText(d, p)}</span>
                {'part' in p ? (
                  <Button size="sm" onClick={() => onPick(p.part)}>
                    去改
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 flex items-center gap-2 text-sm" data-testid="gamebook-fine">
            <CircleCheck aria-hidden className="size-4 text-accent" />
            每一段都接好了，走得到結局。
          </p>
        )}
      </Section>
      <Section title="每一個結局" persistKey="gamebook:endings">
        <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
          {report.endings.map((e) => (
            <li key={e.id} className="flex min-w-0 gap-2">
              <span className="min-w-0 flex-1 truncate">
                {ENDING_LABEL[e.kind]}：{by.get(e.id)}
              </span>
              <span className="shrink-0 text-muted">
                {e.steps === null ? '走不到' : `最少選 ${e.steps} 次`}
              </span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
/** 地圖上可以點的段落 */
function Spots({
  d,
  layout,
  picked,
  onPick,
}: {
  d: BookDoc;
  layout: MapLayout;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <fieldset aria-label="選一段來改" className="absolute inset-0 m-0 border-0 p-0">
      {d.parts.map((p, i) => {
        const at = layout.at.get(p.id)!;
        return (
          <button
            key={p.id}
            type="button"
            aria-label={partName(p, i)}
            aria-pressed={p.id === picked}
            onClick={() => onPick(p.id)}
            className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-md border-2 border-transparent bg-transparent p-0 hover:border-accent focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent"
            style={{
              left: pct(at.x, layout.width),
              top: pct(at.y, layout.height),
              width: pct(BOX.w + 10, layout.width),
              height: pct(BOX.h + 10, layout.height),
            }}
          />
        );
      })}
    </fieldset>
  );
}

const readImage = (blob: Blob): Promise<string> =>
  new Promise((done, fail) => {
    const r = new FileReader();
    r.onload = () => done(String(r.result));
    r.onerror = () => fail(r.error);
    r.readAsDataURL(blob);
  });
/** 匯出的 HTML：用到的圖嵌進檔案裡 */
async function exportHtml() {
  const d = tool.now();
  const pictures = new Map<string, string>();
  for (const p of d.parts) {
    if (!p.image || pictures.has(p.image.id)) continue;
    const blob = await assets.get(p.image.id);
    if (blob) pictures.set(p.image.id, await readImage(blob));
  }
  return buildHtml(d, pictures, await readPuzzles(assets, puzzleIds(d)));
}

export function App() {
  const d: BookDoc = useDeferredValue(tool.use((v) => v));
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useState('book');
  const [view, setView] = useState('play');
  const [from, setFrom] = useState('');
  useAssetCleanup(tool, assets, fileIds);
  const ids = useMemo(() => imageIds(d).filter((x): x is string => !!x), [d]);
  const { bitmaps } = useAssetBitmaps(assets, ids);
  const pictures = useMemo(() => {
    const out = new Map<string, string>();
    for (const [id, b] of bitmaps) {
      const c = document.createElement('canvas');
      c.width = b.width;
      c.height = b.height;
      c.getContext('2d')?.drawImage(b, 0, 0);
      out.set(id, c.toDataURL('image/webp', 0.9));
    }
    return out;
  }, [bitmaps]);
  const puzzles = usePuzzleHtml(assets, puzzleIds(d));
  const report = useMemo(() => checkBook(d), [d]);
  const start = d.parts.findIndex((p) => p.id === from);
  const config = useMemo(
    () => playConfig(d, pictures, { from: start, puzzles }),
    [d, pictures, start, puzzles],
  );
  const { look } = d;
  const css = useMemo(() => playCss({ look }), [look]);
  const pick = useCallback((id: string) => {
    setPicked(id);
    setTab('parts');
  }, []);
  const pages = useMemo(
    () =>
      bookPages(
        d,
        new Map(
          [...bitmaps].map(([id, b]) => [id, { source: b, width: b.width, height: b.height }]),
        ),
      ),
    [d, bitmaps],
  );
  const [page, setPage] = useState(0);
  const at = Math.min(page, pages.length - 1);
  const views = useMemo(
    () => [
      {
        value: 'map',
        label: '地圖',
        picture: () => mapPicture(d, report),
        overlay: (
          <Spots
            d={d}
            layout={mapLayout(d)}
            picked={tab === 'parts' ? (picked ?? d.parts[0]!.id) : null}
            onPick={pick}
          />
        ),
      },
      { value: 'page', label: '印成書', picture: () => pages[at]! },
    ],
    [d, report, pages, at, picked, tab, pick],
  );
  const serious = report.problems.filter(isSerious).length;
  const build = useCallback(() => exportHtml(), []);
  const title = d.title.trim() || S.name;
  return (
    <PictureToolShell
      tool={tool}
      id="gamebook"
      name={S.name}
      title={d.title}
      usage={S.usage}
      files={files}
      tab={tab}
      onTab={setTab}
      view={view}
      onView={(v) => {
        setView(v);
        setFrom('');
      }}
      tabs={[
        { value: 'book', label: '這本書', content: <BookTab /> },
        {
          value: 'parts',
          label: '段落',
          content: (
            <PartsTab
              picked={picked}
              onPick={setPicked}
              onTry={(id) => {
                setFrom(id);
                setView('play');
              }}
            />
          ),
        },
        { value: 'source', label: '純文字', content: <SourceTab /> },
        {
          value: 'check',
          label: serious ? `檢查 ${serious}` : '檢查',
          content: <CheckTab d={d} report={report} onPick={pick} />,
        },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '一個檔案，傳給別人用瀏覽器就能玩；會記得讀到哪裡、看過哪些結局。',
      }}
      views={views}
      bundle={null}
      stage={{ sharp: true }}
      below={
        view === 'page' ? (
          <span className="flex flex-wrap items-center justify-center gap-2">
            <Button size="sm" disabled={at <= 0} onClick={() => setPage(at - 1)}>
              上一頁
            </Button>
            <span>
              {at ? `第 ${at} 頁` : '封面'}（共 {pages.length - 1} 頁）
            </span>
            <Button size="sm" disabled={at >= pages.length - 1} onClick={() => setPage(at + 1)}>
              下一頁
            </Button>
          </span>
        ) : (
          `${d.parts.length} 段、${report.endings.length} 個結局、${report.words.toLocaleString('en-US')} 字${serious ? `，${serious} 個地方還沒接好` : ''}`
        )
      }
      output={
        <Section title="印成書" persistKey="gamebook:print">
          <F.Switch
            label="段落號碼打散"
            hint="開頭一定是 1，其他的不照順序，翻到隔壁也不會看到下一段。"
            {...F.on('shuffle')}
          />
          <Button
            icon={<Shuffle />}
            disabled={!d.shuffle}
            onClick={() =>
              tool.edit((n) => {
                n.seed = (n.seed % 9999) + 1;
              })
            }
          >
            重新打散
          </Button>
          <PicturePdfButton
            label={`存成 PDF（A5，${pages.length} 頁）`}
            name={title}
            size={PAGE.mm}
            dpi={250}
            testId="gamebook-pdf"
            build={() => pages.map((picture) => ({ picture }))}
          />
          <TextOutputPanel title="整本的文字" text={plainBook(d)} />
          <TextOutputPanel
            title="ink 的寫法"
            hint="貼到「ink 分支劇情」的內文，可以再加變數、條件，或拿去遊戲引擎用。"
            text={toInk(d)}
          />
        </Section>
      }
    />
  );
}
