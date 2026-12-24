/** 「參考」分頁：自己的參考圖、挑哪幾張一起貼給 AI、請 AI 拆圖（規格 3.9）。 */
import { Copy, Download, Pencil, X } from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { splitImageFiles, useAssetBitmaps } from '@/core/assets';
import { copyImage } from '@/core/files';
import { pictureBlob } from '@/core/vector';
import {
  Button,
  Chips,
  Dialog,
  Field,
  FieldRow,
  IconButton,
  Notice,
  Section,
  Segmented,
  Select,
  TextInput,
  useToast,
} from '@/ui';
import { CropDialog } from '@/ui/CropDialog';
import { ImageDrop } from '@/ui/ImageDrop';
import { TextOutputPanel } from '@/ui/TextOutputPanel';
import { AIM, AIM_FIXED } from './catalog';
import { tool } from './model';
import { assets, cutRef, downloadGiven, MAX_SIDE, refFromFile, tileBlob, useBoard } from './pics';
import { alongOf, givenNow, promptOf, sceneOf } from './prompt';
import {
  findRefs,
  type Given,
  MAX_REFS,
  OWN,
  REF_KINDS,
  REF_ZH,
  type Ref,
  type RefKind,
  TEAR_KINDS,
  type TearKind,
  tagsOf,
  tearPrompt,
} from './refs';
import { patchView, useView } from './session';

const pick = (kind: RefKind, id: string | null) => {
  tool.edit((d) => {
    if (id) d.picks[kind] = id;
    else delete d.picks[kind];
  });
  /* 挑了馬上看到拼好的樣子 */
  if (id) patchView({ view: 'refs' });
};
const editRef = (id: string, change: (r: Ref) => void) =>
  tool.edit((d) => {
    const r = d.refs.find((v) => v.id === id);
    if (r) change(r);
  });
const lostToast = '有圖沒存進瀏覽器，重新整理後會不見';

function Photo({ bitmap }: { bitmap: ImageBitmap | undefined }) {
  return bitmap ? (
    <canvas
      aria-hidden
      className="block size-full object-contain"
      ref={(el) => {
        if (!el) return;
        const k = Math.min(1, 320 / Math.max(bitmap.width, bitmap.height));
        el.width = Math.max(1, Math.round(bitmap.width * k));
        el.height = Math.max(1, Math.round(bitmap.height * k));
        el.getContext('2d')?.drawImage(bitmap, 0, 0, el.width, el.height);
      }}
    />
  ) : null;
}

/* ---------- 一起貼的 ---------- */

function GivenRow({ n, given, children }: { n: number; given: Given; children: ReactNode }) {
  const used = n > 0;
  return (
    <li className="flex min-w-0 items-center gap-2 rounded-md border border-border bg-surface-2 px-2 py-1.5">
      <span
        className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
          used ? 'bg-accent text-accent-contrast' : 'border border-border text-muted'
        }`}
      >
        {used ? n : '–'}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">
        {REF_ZH[given.kind]}
        <span className="text-muted">
          ：
          {given.ref
            ? given.ref.name || given.ref.note || '沒有取名'
            : given.kind === 'pose'
              ? '「畫面」挑的姿勢（人偶）'
              : '這一頁的設定圖'}
          {used ? '' : '（現在的畫法用不到）'}
        </span>
      </span>
      {children}
    </li>
  );
}
function Together() {
  const d = tool.use((v) => v);
  const lang = useView((s) => s.data.lang);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const board = useBoard(d);
  const all = useMemo(() => givenNow(d), [d]);
  const fixed = AIM_FIXED.includes(d.shot.aim);
  const hasPose = !!sceneOf(d.shot);
  const copy = async (blob: Promise<Blob | null>) => {
    const r = await copyImage(
      blob.then((b) => {
        if (!b) throw new Error('圖還沒讀好');
        return b;
      }),
    );
    toast(
      r.ok
        ? { title: '圖複製好了，貼到 AI 的對話框' }
        : { title: '沒辦法複製，請改用下載', tone: 'warning' },
    );
  };
  return (
    <Section
      title={`一起貼給 AI 的圖${all.length ? `（${all.length}）` : ''}`}
      persistKey="chara-prompt:together"
      description="挑好之後，提示詞會寫清楚第幾張圖負責什麼；有圖的部分照圖，沒有圖的照左邊挑的寫。"
    >
      {all.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="chara-given">
          {all.map((g) => {
            const n = board.list.findIndex((v) => v.given.kind === g.kind) + 1;
            return (
              <GivenRow key={g.kind} n={n} given={g}>
                {n > 0 && !d.board && (
                  <IconButton
                    size="sm"
                    label={`複製${REF_ZH[g.kind]}的圖`}
                    icon={<Copy />}
                    onClick={() => copy(tileBlob(board.list[n - 1]!.tile))}
                  />
                )}
                <IconButton
                  size="sm"
                  label={`不用${REF_ZH[g.kind]}的圖`}
                  icon={<X />}
                  onClick={() => pick(g.kind, null)}
                />
              </GivenRow>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">還沒有挑。點上面的圖，或用這一頁畫好的：</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          pressed={d.picks.chara === OWN}
          onClick={() => pick('chara', d.picks.chara === OWN ? null : OWN)}
        >
          用設定圖當角色
        </Button>
        <Button
          size="sm"
          pressed={d.picks.pose === OWN}
          disabled={!hasPose}
          onClick={() => pick('pose', d.picks.pose === OWN ? null : OWN)}
        >
          用人偶當姿勢
        </Button>
      </div>
      {fixed && all.length > 0 && (
        <Notice>
          「{AIM[d.shot.aim].zh}」有固定的貼圖方式，用不到這裡挑的圖。想把這些圖合成一個人，請選「
          {AIM.cast.zh}」。
        </Notice>
      )}
      {!fixed && all.length > 0 && d.shot.aim !== 'cast' && (
        <Button
          size="sm"
          onClick={() =>
            tool.edit((v) => {
              v.shot.aim = 'cast';
            })
          }
        >
          把這些圖合成一張出場圖
        </Button>
      )}
      {board.list.length > 0 && (
        <>
          <Field
            label="怎麼貼"
            hint={
              d.board
                ? '拼成一張有編號的圖，只要貼一次。圖多的時候每一格會變小。'
                : '照編號的順序一張一張貼，細節比較清楚。'
            }
          >
            <Segmented
              aria-label="怎麼貼"
              value={d.board ? 'one' : 'each'}
              onValueChange={(v) =>
                tool.edit((x) => {
                  x.board = v === 'one';
                })
              }
              options={[
                { value: 'each', label: '一張一張' },
                { value: 'one', label: '拼成一張' },
              ]}
            />
          </Field>
          {d.board ? (
            <Button
              icon={<Copy />}
              variant="primary"
              onClick={() => copy(pictureBlob(board.picture(), 'png').then((r) => r.blob))}
            >
              複製拼好的圖
            </Button>
          ) : (
            <Button
              icon={<Download />}
              variant="primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const lost = await downloadGiven(
                    board.list,
                    promptOf(d.now, d.shot, lang, alongOf(d)),
                    `${d.now.name.trim() || '角色'}-參考圖.zip`,
                  );
                  if (lost) toast({ title: `有 ${lost} 張圖讀不到，沒有放進去`, tone: 'warning' });
                } catch {
                  toast({ title: '打包失敗，請再試一次', tone: 'danger' });
                } finally {
                  setBusy(false);
                }
              }}
            >
              下載編好號的圖和提示詞（ZIP）
            </Button>
          )}
        </>
      )}
    </Section>
  );
}

/* ---------- 我的參考圖 ---------- */

function EditRef({ item, onClose }: { item: Ref; onClose: () => void }) {
  const toast = useToast();
  const [cutting, setCutting] = useState(false);
  const { bitmaps } = useAssetBitmaps(assets, [item.image.id]);
  const bitmap = bitmaps.get(item.image.id);
  const { id } = item;
  return (
    <>
      <Dialog
        title="參考圖"
        open={!cutting}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        footer={
          <>
            <Button
              variant="danger"
              onClick={() => {
                tool.edit((d) => {
                  d.refs = d.refs.filter((r) => r.id !== id);
                  for (const k of REF_KINDS) if (d.picks[k] === id) delete d.picks[k];
                });
                onClose();
              }}
            >
              刪除
            </Button>
            <Button onClick={onClose}>完成</Button>
          </>
        }
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="h-52 rounded-md border border-border bg-surface-2 p-2">
            <Photo bitmap={bitmap} />
          </div>
          <Button disabled={!bitmap} onClick={() => setCutting(true)}>
            從這張裁一塊出來
          </Button>
          <FieldRow columns={2}>
            <Field label="分類">
              <Select
                aria-label="分類"
                value={item.kind}
                options={REF_KINDS.map((value) => ({ value, label: REF_ZH[value] }))}
                onValueChange={(v) =>
                  tool.edit((d) => {
                    const r = d.refs.find((x) => x.id === id);
                    if (!r) return;
                    /* 換了分類就不算挑起來的那一張 */
                    if (d.picks[r.kind] === id) delete d.picks[r.kind];
                    r.kind = v as RefKind;
                  })
                }
              />
            </Field>
            <Field label="名字">
              <TextInput
                value={item.name}
                maxLength={40}
                placeholder="例：黑色長大衣"
                onChange={(e) =>
                  editRef(id, (r) => {
                    r.name = e.target.value;
                  })
                }
              />
            </Field>
          </FieldRow>
          <Field label="標籤" hint="用空格隔開，找圖的時候用。">
            <TextInput
              value={item.tags}
              maxLength={120}
              placeholder="例：冬天 正式 黑色"
              onChange={(e) =>
                editRef(id, (r) => {
                  r.tags = e.target.value;
                })
              }
            />
          </Field>
          <Field label="重點" hint="選填，會寫進提示詞：這張圖只看哪裡、要改哪裡。">
            <TextInput
              value={item.note}
              maxLength={120}
              placeholder="例：只要外套，釦子改成金色"
              onChange={(e) =>
                editRef(id, (r) => {
                  r.note = e.target.value;
                })
              }
            />
          </Field>
        </div>
      </Dialog>
      <CropDialog
        open={cutting}
        onOpenChange={(open) => setCutting(open)}
        image={bitmap ?? null}
        title="裁一塊出來"
        confirmLabel="變成新的一張"
        freeDraw
        onConfirm={async (rect) => {
          if (!bitmap) return;
          if (tool.now().refs.length >= MAX_REFS) {
            toast({ title: `最多 ${MAX_REFS} 張，先刪掉幾張`, tone: 'warning' });
            return;
          }
          try {
            const { ref, persisted } = await cutRef(item, bitmap, rect);
            tool.edit((d) => {
              d.refs.unshift(ref);
            });
            toast({
              title: persisted ? '裁好了，排在最前面。記得改分類' : lostToast,
              tone: persisted ? 'success' : 'warning',
            });
            onClose();
          } catch {
            toast({ title: '裁切失敗，請再試一次', tone: 'danger' });
          }
        }}
      />
    </>
  );
}
function Shelf() {
  const refs = tool.use((d) => d.refs);
  const picks = tool.use((d) => d.picks);
  const kind = useView((s) => s.data.kind);
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const list = useMemo(() => findRefs(refs, kind, query), [refs, kind, query]);
  const tags = useMemo(() => {
    const n = new Map<string, number>();
    for (const r of refs)
      if (!kind || r.kind === kind)
        for (const t of new Set(tagsOf(r))) n.set(t, (n.get(t) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).slice(0, 16);
  }, [refs, kind]);
  const { bitmaps } = useAssetBitmaps(
    assets,
    list.map((r) => r.image.id),
  );
  const target = kind || 'chara';
  const add = async (files: File[]) => {
    const { images, others } = await splitImageFiles(files);
    const room = MAX_REFS - tool.now().refs.length;
    const bad = others.map((f) => f.name);
    const made: Ref[] = [];
    let lost = false;
    for (const f of images.slice(0, room))
      try {
        const { ref, persisted } = await refFromFile(f, target);
        made.push(ref);
        lost ||= !persisted;
      } catch {
        bad.push(f.name);
      }
    if (made.length)
      tool.edit((d) => {
        d.refs.unshift(...made);
      });
    if (images.length > room)
      toast({ title: `最多 ${MAX_REFS} 張，後面的沒有放進來`, tone: 'warning' });
    if (bad.length) toast({ title: `讀不了：${bad.join('、')}`, tone: 'danger' });
    if (lost) toast({ title: lostToast, tone: 'warning' });
  };
  const current = refs.find((r) => r.id === editing);
  return (
    <Section
      title={`我的參考圖${refs.length ? `（${refs.length}）` : ''}`}
      persistKey="chara-prompt:refs"
      description="把喜歡的髮型、衣服、鞋子分類存起來，之後混搭。圖只存在這個瀏覽器和你的專案檔裡。"
    >
      <Chips
        aria-label="參考圖的分類"
        size="md"
        items={[
          { value: '', label: '全部' },
          ...REF_KINDS.map((value) => ({ value, label: REF_ZH[value] })),
        ]}
        value={kind}
        onPick={(v) => patchView({ kind: v as RefKind | '' })}
      />
      <ImageDrop
        compact
        multiple
        label={`放進${REF_ZH[target]}`}
        hint={`可以一次放很多張；長邊超過 ${MAX_SIDE} px 會縮小。`}
        onFiles={add}
      />
      {refs.length > 0 && (
        <>
          <TextInput
            value={query}
            aria-label="找參考圖"
            placeholder="找名字、標籤、重點…"
            onChange={(e) => setQuery(e.target.value)}
          />
          {tags.length > 0 && (
            <Chips
              aria-label="標籤"
              items={tags.map(([value, n]) => ({ value, label: `${value} ${n}` }))}
              value={query}
              onPick={(v) => setQuery(query === v ? '' : v)}
            />
          )}
        </>
      )}
      {list.length > 0 ? (
        <ul
          className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-4 lg:grid-cols-3"
          data-testid="chara-refs"
        >
          {list.map((r) => {
            const on = picks[r.kind] === r.id;
            const label = r.name || `沒有取名的${REF_ZH[r.kind]}`;
            return (
              <li key={r.id} className="relative min-w-0">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(r.kind, on ? null : r.id)}
                  className={`focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border p-1.5 text-center hover:border-accent ${
                    on ? 'border-accent bg-accent-soft' : 'border-border bg-surface-2'
                  }`}
                >
                  <span className="block aspect-square w-full">
                    <Photo bitmap={bitmaps.get(r.image.id)} />
                  </span>
                  <span className="w-full truncate text-xs text-fg">{label}</span>
                  <span className="w-full truncate text-xs text-muted">{REF_ZH[r.kind]}</span>
                </button>
                <span className="absolute top-1 right-1">
                  <IconButton
                    size="sm"
                    variant="secondary"
                    label={`編輯${label}`}
                    icon={<Pencil />}
                    onClick={() => setEditing(r.id)}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        refs.length > 0 && <p className="m-0 text-sm text-muted">這裡沒有符合的圖。</p>
      )}
      {current && <EditRef item={current} onClose={() => setEditing(null)} />}
    </Section>
  );
}

/* ---------- 請 AI 拆圖 ---------- */

function Tear() {
  const [kind, setKind] = useState<TearKind>('wear');
  const lang = useView((s) => s.data.lang);
  return (
    <Section
      title="請 AI 把一張圖拆開"
      persistKey="chara-prompt:tear"
      defaultOpen={false}
      description="手上只有一張完整的角色圖時用：把圖和這段文字一起貼給 AI，畫好的再放回上面的「我的參考圖」。"
    >
      <Chips
        aria-label="要拆出什麼"
        size="md"
        items={TEAR_KINDS.map((value) => ({ value, label: REF_ZH[value] }))}
        value={kind}
        onPick={(v) => setKind(v as TearKind)}
      />
      <TextOutputPanel
        title="拆圖提示詞"
        text={tearPrompt(kind, lang === 'zh')}
        copyLabel="複製拆圖提示詞"
        count={null}
      />
      <p className="m-0 text-sm text-muted">
        請用自己畫的、委託的，或作者允許這樣用的圖。只要其中一塊時，也可以按圖上的鉛筆自己裁。
      </p>
    </Section>
  );
}

export function RefsTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Shelf />
      <Together />
      <Tear />
    </div>
  );
}
