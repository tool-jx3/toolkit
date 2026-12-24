/** 捏角色網頁：放分層的 PSD 或一組 PNG，做成大家可以自己挑零件的網頁。規格：docs/refactor/specs/picker-maker.md */
import { FileDown, Plus, X } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { downloadBlob, safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { Button, IconButton, Notice, ProgressBar, Section, useToast } from '@/ui';
import { Chips } from '@/ui/Chips';
import { ColorField } from '@/ui/ColorField';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { Field } from '@/ui/Field';
import { GestureScope } from '@/ui/GestureScope';
import { FileDrop } from '@/ui/ImageDrop';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { SortableList } from '@/ui/SortableList';
import { pickerCss } from './css';
import {
  avatarPicture,
  buildHtml,
  htmlFileName,
  mountPlay,
  type Placed,
  playConfig,
  playParts,
  samplePiece,
  sheetPicture,
  startPicture,
  toPsd,
} from './exportHtml';
import {
  type Imported,
  importFiles,
  importPsd,
  openFiles,
  readPsd,
  replaceParts,
} from './importing';
import {
  assetIds,
  assets,
  type Item,
  isSample,
  LOOKS,
  MAX,
  menuOrder,
  newItem,
  newPart,
  type Part,
  type PickerDoc,
  type Piece,
  SIZES,
  TERM_KEYS,
  tidy,
  tool,
} from './model';
import { PALETTES } from './palettes';
import { LOOK_LABEL, S, SIZE_LABEL, TERM_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, assetIds);
const NONE = '-';
/** 改完順便把指到不見的東西的設定拿掉 */
const edit = (fn: (d: PickerDoc) => void) =>
  tool.edit((d) => {
    fn(d);
    tidy(d);
  });

/* ---------- 圖的網址（試玩用） ---------- */
const sampleUrls = new Map<string, Promise<Placed>>();
const sampleUrl = (key: string): Promise<Placed> => {
  let p = sampleUrls.get(key);
  if (!p) {
    const { source, ...at } = samplePiece(key);
    p = canvasToBlob(source as HTMLCanvasElement, 'image/png').then((b) => ({
      ...at,
      src: URL.createObjectURL(b),
    }));
    sampleUrls.set(key, p);
  }
  return p;
};
function usePlaced(d: PickerDoc): ReadonlyMap<string, Placed> | null {
  const [placed, setPlaced] = useState<ReadonlyMap<string, Placed> | null>(null);
  const pieces = useMemo(() => d.parts.flatMap((p) => p.items.flatMap((i) => i.pieces)), [d.parts]);
  const key = pieces.map((p) => p.sample || p.image?.id).join(' ');
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了圖才重讀
  useEffect(() => {
    let alive = true;
    void Promise.all(
      pieces.map(async (p): Promise<[string, Placed | null]> => {
        if (p.sample) return [p.id, await sampleUrl(p.sample)];
        const src = p.image ? await assets.url(p.image.id) : null;
        return [p.id, src ? { src, x: p.x, y: p.y, w: p.w, h: p.h } : null];
      }),
    ).then((all) => {
      if (alive) setPlaced(new Map(all.filter((x): x is [string, Placed] => !!x[1])));
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return placed;
}

/* ---------- 放圖 ---------- */
function ImportTab({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const sample = tool.use(isSample);
  const count = tool.use((d) => d.parts.reduce((n, p) => n + p.items.length, 0));
  const parts = tool.use((d) => d.parts.length);
  const [busy, setBusy] = useState<{ label: string; ratio: number } | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const progress = (done: number, all: number) =>
    setBusy({ label: `正在整理零件（${done}／${all}）`, ratio: all ? done / all : 1 });
  const run = async (list: readonly File[]) => {
    if (busy) return;
    setNotes([]);
    setBusy({ label: '正在讀檔', ratio: 0 });
    try {
      const psd = list.find((f) => /\.psb?$/i.test(f.name) || /photoshop/.test(f.type));
      let got: Imported;
      if (psd) {
        if (/\.psb$/i.test(psd.name)) throw new Error('讀不了 PSB，請另存成 PSD。');
        got = await importPsd(assets, await readPsd(psd), progress);
        if (!got.parts.length) throw new Error('這個 PSD 裡沒有可以用的圖層。');
      } else got = await importFiles(assets, await openFiles(list), progress);
      if (!got.parts.length) throw new Error('找不到可以用的圖。');
      tool.edit((d) => replaceParts(d, got));
      setNotes(got.notes);
      const n = got.parts.reduce((s, p) => s + p.items.length, 0);
      toast({ title: `放好了：${got.parts.length} 個部位、${n} 個零件`, tone: 'success' });
      onDone();
    } catch (e) {
      toast({
        title: '放不進來',
        description: e instanceof Error && e.message ? e.message : '讀不了這個檔案。',
        tone: 'danger',
      });
    } finally {
      setBusy(null);
    }
  };
  const [saving, setSaving] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="分層的圖" persistKey="picker-maker:import">
        <FileDrop
          multiple
          paste="off"
          accept=".psd,.psb,.zip,.png,.webp,image/png,image/webp"
          label="拖放 PSD，或一組 PNG、ZIP"
          hint="檔案只在你的瀏覽器裡處理，不會上傳。"
          disabled={!!busy}
          onFiles={(list) => void run(list)}
        />
        {busy && (
          <div className="flex flex-col gap-1.5">
            <ProgressBar value={busy.ratio} label={busy.label} />
            <p className="m-0 text-sm text-muted">{busy.label}</p>
          </div>
        )}
        {notes.length > 0 && (
          <Notice tone="warning">
            {notes.map((n) => (
              <span key={n} className="block">
                {n}
              </span>
            ))}
          </Notice>
        )}
        <p className="m-0 text-sm text-muted" data-testid="picker-count">
          {sample ? '現在是範例：' : '現在有：'}
          {parts} 個部位、{count} 個零件。放新的檔案會換掉，可以復原；同名的部位沿用原本的設定。
        </p>
      </Section>
      <Section title="PSD 怎麼分圖層" persistKey="picker-maker:how">
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          {S.rules.map(([a, b]) => (
            <div key={a} className="contents">
              <dt className="font-medium">{a}</dt>
              <dd className="m-0 text-muted">{b}</dd>
            </div>
          ))}
        </dl>
        <Button
          size="sm"
          icon={<FileDown />}
          loading={saving}
          onClick={async () => {
            setSaving(true);
            try {
              const d = tool.now();
              downloadBlob(await toPsd(d), `${safeFileName(d.title.trim() || S.name)}.psd`);
            } catch {
              toast({ title: 'PSD 存不出來', tone: 'danger' });
            } finally {
              setSaving(false);
            }
          }}
        >
          {sample ? '下載範例的 PSD' : '把現在的內容存成 PSD'}
        </Button>
      </Section>
      <Section title="沒有 PSD" persistKey="picker-maker:png" defaultOpen={false}>
        <p className="m-0 text-sm">{S.files}</p>
      </Section>
    </div>
  );
}

/* ---------- 部位 ---------- */
const BLANK = newPart('');
const at = <K extends keyof Part>(n: number, key: K) => ({
  get: (d: PickerDoc): Part[K] => (d.parts[n] ?? BLANK)[key],
  set: (d: PickerDoc, v: Part[K]) => {
    const p = d.parts[n];
    if (p) p[key] = v;
    tidy(d);
  },
});
/** 選別的部位（空字串＝沒有） */
const other = (n: number, key: 'follow' | 'colorFrom', all: readonly Part[], none: string) => ({
  get: (d: PickerDoc) => d.parts[n]?.[key] || NONE,
  set: (d: PickerDoc, v: string) => {
    const p = d.parts[n];
    if (p) p[key] = v === NONE ? '' : v;
    tidy(d);
  },
  options: [
    { value: NONE, label: none },
    ...all.filter((_, i) => i !== n).map((p) => ({ value: p.id, label: p.name || '沒有名字' })),
  ],
});
const PieceSwitch = ({ n, m, i, label }: { n: number; m: number; i: number; label: string }) => (
  <F.Switch
    label={label}
    get={(d) => d.parts[n]?.items[m]?.pieces[i]?.tint ?? false}
    set={(d, v) => {
      const x = d.parts[n]?.items[m]?.pieces[i];
      if (x) x.tint = v;
    }}
  />
);

function PartTab({ picked, onPick }: { picked: string | null; onPick: (id: string) => void }) {
  const toast = useToast();
  const parts = tool.use((d) => d.parts);
  const menu = tool.use((d) => d.menu);
  const [itemId, setItem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const n = pickedIndex(parts, picked);
  const p = parts[n];
  const m = p ? pickedIndex(p.items, itemId) : -1;
  const it = p?.items[m];
  const nameOf = new Map(parts.map((x) => [x.id, x.name]));
  const inMenu = menuOrder({ parts, menu }).filter((id) => {
    const x = parts.find((v) => v.id === id);
    return x?.shown && !x.follow;
  });
  const addImages = async (list: readonly File[]) => {
    if (!p || busy) return;
    setBusy(true);
    try {
      const d = tool.now();
      const got = await importFiles(
        assets,
        (await openFiles(list)).map((f) => ({
          path: `x/${f.path.split('/').pop()}`,
          file: f.file,
        })),
        () => undefined,
        d,
      );
      const items = got.parts.flatMap((x) => x.items);
      edit((next) => {
        const q = next.parts.find((x) => x.id === p.id);
        q?.items.push(...items.slice(0, Math.max(0, MAX.items - q.items.length)));
      });
      if (items[0]) setItem(items[0].id);
      if (got.notes.length) toast({ title: got.notes.join(' '), tone: 'warning' });
    } catch {
      toast({ title: '讀不了這張圖', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="部位" description="越下面的畫在越前面。" persistKey="picker-maker:parts">
        <PickList<Part>
          aria-label="部位"
          items={parts}
          selectedId={p?.id ?? null}
          onSelect={onPick}
          onItems={(fn) => edit((d) => fn(d.parts))}
          create={() => newPart('新的部位')}
          name={(x) => x.name || '沒有名字'}
          meta={(x) =>
            x.follow
              ? `跟著${nameOf.get(x.follow) ?? ''}`
              : `${x.items.length} 個${x.shown ? '' : '・不在選單'}`
          }
          max={MAX.parts}
          addLabel="加一個部位"
          removeLabel="刪掉選到的部位"
          empty="還沒有部位。"
        />
      </Section>
      {p && (
        <Section title={`「${p.name}」的規則`} persistKey="picker-maker:rules">
          <F.Text label="部位的名字" maxLength={30} testId="picker-part-name" {...at(n, 'name')} />
          <F.Pick
            label="自動跟著別的部位"
            hint="帽子的前面和後面分成兩個部位時用：選同名的零件，自己不在選單裡。"
            {...other(n, 'follow', parts, '不跟，自己選')}
          />
          {!p.follow && (
            <>
              <F.Switch label="放在選單裡" {...at(n, 'shown')} />
              <F.Switch label="一定要選一個" {...at(n, 'need')} />
              <F.Switch label="可以選好幾個" {...at(n, 'multi')} />
            </>
          )}
        </Section>
      )}
      {p && (
        <Section title={`「${p.name}」的零件`} persistKey="picker-maker:items">
          <PickList<Item>
            aria-label="零件"
            items={p.items}
            selectedId={it?.id ?? null}
            onSelect={setItem}
            onItems={(fn) =>
              edit((d) => {
                const q = d.parts[n];
                if (q) fn(q.items);
              })
            }
            create={() => newItem('新的零件')}
            name={(x) => x.name || '沒有名字'}
            meta={(x) =>
              [p.start.includes(x.id) ? '一開始' : '', x.pieces.length ? '' : '沒有圖']
                .filter(Boolean)
                .join('・')
            }
            max={MAX.items}
            addLabel="加一個空的零件"
            removeLabel="刪掉選到的零件"
            empty="還沒有零件。"
          />
          <FileDrop
            compact
            multiple
            accept=".png,.webp,.zip,image/png,image/webp"
            label="拖放或貼上零件的圖"
            hint={`一張圖一個零件，和畫布一樣大（${tool.now().width} × ${tool.now().height}）。`}
            disabled={busy}
            onFiles={(list) => void addImages(list)}
          />
        </Section>
      )}
      {p && it && (
        <Section title={`「${it.name}」`} persistKey="picker-maker:item">
          <F.Text
            label="零件的名字"
            maxLength={40}
            get={(d) => d.parts[n]?.items[m]?.name ?? ''}
            set={(d, v) => {
              const x = d.parts[n]?.items[m];
              if (x) x.name = v;
            }}
          />
          {!p.follow && (
            <F.Switch
              label="一開始就選它"
              get={(d) => !!d.parts[n]?.start.includes(it.id)}
              set={(d, v) => {
                const q = d.parts[n];
                if (!q) return;
                const rest = q.start.filter((x) => x !== it.id);
                q.start = v ? (q.multi ? [...rest, it.id] : [it.id]) : rest;
                tidy(d);
              }}
            />
          )}
          <Field label="選到它時，藏起來的部位" hint="例如戴帽子時不畫獸耳。">
            <Chips
              aria-label="藏起來的部位"
              items={parts
                .filter((x) => x.id !== p.id)
                .map((x) => ({ value: x.id, label: x.name || '沒有名字' }))}
              values={it.hides}
              onPick={(id) =>
                edit((d) => {
                  const x = d.parts[n]?.items[m];
                  if (x)
                    x.hides = x.hides.includes(id)
                      ? x.hides.filter((v) => v !== id)
                      : [...x.hides, id];
                })
              }
            />
          </Field>
          {it.pieces.map((x: Piece, i) => (
            <PieceSwitch
              key={x.id}
              n={n}
              m={m}
              i={i}
              label={it.pieces.length > 1 ? `第 ${i + 1} 層跟著換色` : '跟著換色'}
            />
          ))}
        </Section>
      )}
      <Section
        title="選單的順序"
        description="網頁上的部位照這個順序排，和前後無關。"
        persistKey="picker-maker:menu"
        defaultOpen={false}
      >
        <SortableList
          aria-label="選單的順序"
          items={inMenu.map((id) => ({ id }))}
          getId={(x) => x.id}
          mode="drop"
          onMove={(a, b) =>
            edit((d) => {
              const list = [...inMenu];
              const [x] = list.splice(a, 1);
              if (x) list.splice(b, 0, x);
              d.menu = [...list, ...d.menu.filter((id) => !list.includes(id))];
            })
          }
          renderItem={(x) => (
            <span className="block truncate py-1.5 pr-2 pl-3 text-sm">{nameOf.get(x.id)}</span>
          )}
        />
      </Section>
    </div>
  );
}

/* ---------- 顏色 ---------- */
function ColorTab({ picked, onPick }: { picked: string | null; onPick: (id: string) => void }) {
  const parts = tool.use((d) => d.parts);
  const n = pickedIndex(parts, picked);
  const p = parts[n];
  if (!p) return <p className="text-sm text-muted">先在「放圖」放圖。</p>;
  const add = (colors: readonly string[]) =>
    tool.edit((d) => {
      const q = d.parts[n];
      if (q) q.colors = [...new Set([...q.colors, ...colors])].slice(0, MAX.colors);
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="換色" persistKey="picker-maker:colors">
        <Field label="哪個部位" hint="線稿的黑和亮部會留著，中間的顏色換掉。">
          <Chips
            aria-label="哪個部位"
            items={parts.map((x) => ({ value: x.id, label: x.name || '沒有名字' }))}
            value={p.id}
            onPick={onPick}
          />
        </Field>
        <F.Pick label="顏色跟著" {...other(n, 'colorFrom', parts, '自己的顏色')} />
      </Section>
      {!p.colorFrom && (
        <Section title={`「${p.name}」可以換的顏色`} persistKey="picker-maker:palette">
          <GestureScope gesture={tool.gesture}>
            <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="可以換的顏色">
              {p.colors.map((c, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 顏色沒有自己的 id，只在這一格改
                <li key={i} className="flex min-w-0 items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <ColorField
                      value={c}
                      aria-label={`第 ${i + 1} 個顏色`}
                      onChange={(v) =>
                        tool.edit((d) => {
                          const q = d.parts[n];
                          if (q) q.colors[i] = v;
                        })
                      }
                    />
                  </div>
                  <IconButton
                    label={`刪掉第 ${i + 1} 個顏色`}
                    icon={<X />}
                    onClick={() =>
                      tool.edit((d) => {
                        d.parts[n]?.colors.splice(i, 1);
                      })
                    }
                  />
                </li>
              ))}
            </ul>
          </GestureScope>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<Plus />}
              disabled={p.colors.length >= MAX.colors}
              onClick={() =>
                add(
                  ['#d9673f', '#5a86d8', '#5d8f5a', '#888888']
                    .filter((c) => !p.colors.includes(c))
                    .slice(0, 1),
                )
              }
            >
              加一個顏色
            </Button>
            {p.colors.length > 0 && (
              <Button
                size="sm"
                onClick={() =>
                  tool.edit((d) => {
                    const q = d.parts[n];
                    if (q) q.colors = [];
                  })
                }
              >
                全部拿掉
              </Button>
            )}
          </div>
          <Field label="加一整組">
            <Chips
              aria-label="加一整組顏色"
              items={PALETTES.map((x) => ({ value: x.id, label: x.name }))}
              onPick={(id) => add(PALETTES.find((x) => x.id === id)?.colors ?? [])}
            />
          </Field>
          <F.Switch label="也可以自己調顏色" {...at(n, 'free')} />
          <F.Pick
            label="一開始的顏色"
            get={(d) => d.parts[n]?.color || NONE}
            set={(d, v) => {
              const q = d.parts[n];
              if (q) q.color = v === NONE ? '' : v;
            }}
            options={[
              { value: NONE, label: '圖本來的顏色' },
              ...[...new Set([...p.colors, ...(p.color ? [p.color] : [])])].map((c) => ({
                value: c,
                label: c,
              })),
            ]}
          />
        </Section>
      )}
    </div>
  );
}

/* ---------- 網頁 ---------- */
function PageTab() {
  const avatar = tool.use((d) => d.avatar);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="標題與說明" persistKey="picker-maker:title">
        <F.Text label="標題" maxLength={60} {...F.on('title')} />
        <F.Text label="作者" maxLength={60} placeholder="你的名字或帳號" {...F.on('author')} />
        <F.Text label="給大家的話" rows={3} maxLength={400} {...F.on('note')} />
      </Section>
      <Section
        title="圖可以怎麼用"
        description="會寫在網頁上和存圖的地方。"
        persistKey="picker-maker:terms"
      >
        {TERM_KEYS.map((k) => (
          <F.Switch
            key={k}
            label={TERM_LABEL[k]}
            get={(d) => d.terms[k]}
            set={(d, v) => {
              d.terms[k] = v;
            }}
          />
        ))}
        <F.Text
          label="其他要說的"
          rows={3}
          maxLength={600}
          placeholder="例如：請標示作者的名字。"
          {...F.on('termsNote')}
        />
      </Section>
      <Section title="外觀" persistKey="picker-maker:look">
        <F.Pick
          label="配色"
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
        <F.Color label="重點色" {...F.on('accent')} />
      </Section>
      <Section title="存圖" persistKey="picker-maker:save">
        <F.Pick
          label="圖的大小"
          hint="越大檔案越大；比原本的圖大時照原本的。"
          {...F.on('size')}
          options={SIZES.map((v) => ({ value: v, label: SIZE_LABEL[v] }))}
        />
        <F.Switch label="也可以存頭像" hint="正方形，拿去當棋子或頭貼。" {...F.on('avatar')} />
        {avatar && (
          <>
            <F.Slide label="頭像的左右" min={0} max={100} unit="%" {...F.on('avatarX')} />
            <F.Slide label="頭像的上下" min={0} max={100} unit="%" {...F.on('avatarY')} />
            <F.Slide label="頭像的範圍" min={10} max={150} unit="%" {...F.on('avatarSize')} />
          </>
        )}
        <F.Switch label="造型碼" hint="一串字，貼給別人就能做出一樣的角色。" {...F.on('code')} />
      </Section>
    </div>
  );
}

export function App() {
  const d: PickerDoc = useDeferredValue(tool.use((v) => v));
  const [tab, setTab] = useState('import');
  const [view, setView] = useState('play');
  const [part, setPart] = useState<string | null>(null);
  useAssetCleanup(tool, assets, assetIds);
  const placed = usePlaced(d);
  const config = useMemo(
    () =>
      playConfig(
        d,
        playParts(d, (p) => placed?.get(p.id) ?? null),
      ),
    [d, placed],
  );
  /* 看一開始的樣子只要讀選到的，看一覽才全部讀 */
  const need = useMemo(() => {
    const list = d.parts.flatMap((p) => {
      const lead = p.follow ? d.parts.find((x) => x.id === p.follow) : undefined;
      return p.items
        .filter((i) => view === 'sheet' || lead || p.start.includes(i.id))
        .flatMap((i) => i.pieces.map((x) => x.image?.id));
    });
    return [...new Set(list.filter((x): x is string => !!x))];
  }, [d.parts, view]);
  const { bitmaps } = useAssetBitmaps(assets, need);
  const base = d.title.trim() || S.name;
  const views = useMemo(
    () => [
      {
        value: 'start',
        label: '一開始的樣子',
        name: base,
        picture: () => startPicture(d, bitmaps),
      },
      ...(d.avatar
        ? [
            {
              value: 'avatar',
              label: '頭像',
              name: `${base}-頭像`,
              picture: () => avatarPicture(d, bitmaps),
            },
          ]
        : []),
      {
        value: 'sheet',
        label: '零件一覽',
        name: `${base}-零件一覽`,
        picture: () => sheetPicture(d, bitmaps),
      },
    ],
    [d, bitmaps, base],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  const count = d.parts.reduce((n, p) => n + (p.follow ? 0 : p.items.length), 0);
  return (
    <PictureToolShell
      tool={tool}
      id="picker-maker"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tab={tab}
      onTab={setTab}
      view={view}
      onView={setView}
      tabs={[
        { value: 'import', label: '放圖', content: <ImportTab onDone={() => setTab('part')} /> },
        { value: 'part', label: '部位', content: <PartTab picked={part} onPick={setPart} /> },
        { value: 'color', label: '顏色', content: <ColorTab picked={part} onPick={setPart} /> },
        { value: 'page', label: '網頁', content: <PageTab /> },
      ]}
      play={{
        config,
        css: pickerCss,
        mount: mountPlay,
        build,
        fileName: htmlFileName(d),
        disabled: !count,
        note: '一個檔案，用瀏覽器打開就能捏角色，電腦和手機都可以。零件的圖都放在裡面，拿得到檔案的人也拿得到圖。',
      }}
      views={views}
      bundle={null}
      below={`${d.parts.filter((p) => p.shown && !p.follow).length} 個部位、${count} 個零件，畫布 ${d.width} × ${d.height}。`}
      files={files}
    />
  );
}
