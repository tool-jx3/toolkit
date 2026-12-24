/** 左邊的五個分頁：影片、該看的、檢查表、要改的、匯出 */
import { Check, CirclePlay, Film, Flag, Plus, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { addImageFile, loadAssetBitmaps, useAssetImage } from '@/core/assets';
import { downloadBlob, safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import {
  Button,
  cn,
  Field,
  FieldRow,
  FileDrop,
  IconButton,
  ImageDrop,
  IssueList,
  Notice,
  ProgressBar,
  Section,
  Segmented,
  Select,
  StatGrid,
  TextArea,
  TextInput,
  TextOutputPanel,
  Toggle,
  useToast,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PicturePdfButton } from '@/ui/PicturePdf';
import {
  type CheckItem,
  DEFAULT_IDS,
  FORMAT_LABEL,
  FORMATS,
  GROUPS,
  type Group,
  KIT_LABEL,
  KITS,
  type Kit,
  kitItems,
  PRESET,
  PRESETS,
  type Preset,
  type View,
} from './checks';
import type { Finding } from './findings';
import {
  assets,
  type CheckDoc,
  isSample,
  MAX_ITEMS,
  MAX_NOTES,
  MAX_REFS,
  type Note,
  newId,
  tool,
  type Video,
  videoOf,
} from './model';
import { A4, blankPages, itemText, notesCsv, notesSrt, notesText, reportPages } from './report';
import {
  addFiles,
  cancelJob,
  cutAgain,
  newVersion,
  openSample,
  removeVideo,
  useSession,
} from './session';
import {
  byGroup,
  type ItemStatus,
  itemStatus,
  nameProblems,
  openNotes,
  shotAt,
  specProblems,
  verdictOf,
} from './status';
import {
  clockText,
  codecText,
  FINDING,
  LEVEL_LABEL,
  nameText,
  S,
  STATE_LABEL,
  secondsText,
  sizeText,
  specText,
} from './strings';
import { framesOf, type Go } from './Views';

export const F = createDocFields(tool);
export const ACCEPT = 'video/*,.mkv,.mov,.m4v,image/gif,image/png,image/webp,.apng';
const editVideo = (id: string, recipe: (v: Video) => void) =>
  tool.edit((d) => {
    const v = videoOf(d, id);
    if (v) recipe(v);
  });

/* ---------- 影片 ---------- */

export function useAddFiles() {
  const toast = useToast();
  return async (list: File[]) => {
    const r = await addFiles(list);
    if (r.added) toast({ title: `加了 ${r.added} 支影片，開始看`, tone: 'success' });
    if (r.again.length)
      toast({ title: `接回「${r.again.join('、')}」，之前的紀錄都還在`, tone: 'success' });
    for (const n of r.newer)
      toast({ title: `「${n.name}」的內容不一樣，當成第 ${n.version} 版`, tone: 'success' });
    for (const f of r.failed)
      toast({ title: `讀不了「${f.name}」`, description: f.reason, tone: 'danger' });
  };
}

/** 放影片的地方 */
export function AddVideos({
  label,
  hint,
  compact,
}: {
  label: string;
  hint?: string;
  compact?: boolean;
}) {
  const add = useAddFiles();
  return (
    <FileDrop
      accept={ACCEPT}
      multiple
      paste="off"
      readNow={false}
      compact={compact}
      icon={<Film />}
      label={label}
      hint={hint}
      onFiles={add}
    />
  );
}

export function JobBar({ id }: { id: string }) {
  const job = useSession((s) => s.jobs[id]);
  if (!job) return null;
  const label =
    job.phase === 'wait' ? '排隊中' : job.phase === 'look' ? '一格一格看過去' : '做每個鏡頭的縮圖';
  return (
    <div className="flex items-center gap-3 text-sm" data-testid="check-job">
      <span className="shrink-0">{label}</span>
      <ProgressBar value={job.phase === 'wait' ? 0 : job.ratio} label={label} />
      <Button size="sm" onClick={() => cancelJob(id)}>
        取消
      </Button>
    </div>
  );
}

function VideoRow({ v, on }: { v: Video; on: boolean }) {
  const doc = tool.use((d) => d);
  const busy = useSession((s) => !!s.jobs[v.id]);
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const verdict = verdictOf(doc, v);
  const state = !v.info
    ? busy
      ? '看影片中'
      : '還沒看完'
    : verdict.ready
      ? '可以交件'
      : verdict.must
        ? `要改 ${verdict.must} 個地方`
        : `還有 ${verdict.left + verdict.look} 項`;
  return (
    <li
      className={cn(
        'flex min-w-0 items-center gap-1 rounded-md border p-1',
        on ? 'border-accent bg-accent-soft' : 'border-border bg-surface-2',
      )}
    >
      <button
        type="button"
        aria-current={on || undefined}
        className="focus-visible:focus-ring min-w-0 flex-1 cursor-pointer rounded-sm border-0 bg-transparent px-2 py-1 text-left text-fg"
        onClick={() =>
          tool.edit((d) => {
            d.current = v.id;
          })
        }
      >
        <span className="block truncate text-sm">{v.name}</span>
        <span
          className={cn(
            'block text-xs',
            verdict.ready ? 'text-success' : verdict.must ? 'text-danger' : 'text-muted',
          )}
        >
          {v.version > 1 ? `第 ${v.version} 版・` : ''}
          {state}
        </span>
      </button>
      {isSample(v) ? null : (
        <>
          <input
            ref={file}
            type="file"
            accept={ACCEPT}
            className="hidden"
            aria-label={`${v.name} 的新版`}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try {
                const n = await newVersion(v.id, f);
                toast({ title: `當成第 ${n} 版重新看，要改的清單還在`, tone: 'success' });
              } catch (err) {
                toast({
                  title: `讀不了「${f.name}」`,
                  description: err instanceof Error ? err.message : undefined,
                  tone: 'danger',
                });
              }
            }}
          />
          <IconButton
            size="sm"
            label="放新的一版"
            icon={<RotateCcw />}
            onClick={() => file.current?.click()}
          />
        </>
      )}
      <IconButton
        size="sm"
        label={`拿掉「${v.name}」`}
        icon={<Trash2 />}
        onClick={() => removeVideo(v.id)}
      />
    </li>
  );
}

export function VideoTab({ video }: { video: Video | undefined }) {
  const videos = tool.use((d) => d.videos);
  const ready = useSession((s) => !!(video && s.measures[video.id]));
  const [busy, setBusy] = useState(false);
  const info = video?.info;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="影片" persistKey="video-check:videos">
        <AddVideos
          compact={videos.length > 0}
          label="拖放影片，可以一次放好幾支"
          hint="影片不會上傳。同名但內容不同的，會當成新的一版。"
        />
        {videos.length ? (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0" aria-label="影片清單">
            {videos.map((v) => (
              <VideoRow key={v.id} v={v} on={v === video} />
            ))}
          </ul>
        ) : (
          <Button icon={<CirclePlay />} onClick={openSample}>
            先用範例看看
          </Button>
        )}
        {video && info ? (
          <StatGrid
            columns={3}
            aria-label="這支影片"
            testId="check-info"
            items={[
              { label: '尺寸', value: `${info.width}×${info.height}` },
              { label: '長度', value: secondsText(info.seconds) },
              {
                label: '每秒',
                value: info.fps ? Math.round(info.fps * 100) / 100 : '—',
                unit: '格',
              },
              { label: '大小', value: video.size ? sizeText(video.size) : '—' },
              {
                label: '編碼',
                value:
                  [codecText(info.codec), info.sound && codecText(info.sound)]
                    .filter(Boolean)
                    .join('＋') || '—',
              },
              {
                label: '響度',
                value: video.loud && video.loud.lufs > -90 ? video.loud.lufs.toFixed(1) : '—',
                unit: 'LUFS',
              },
            ]}
          />
        ) : null}
      </Section>
      {video?.info ? (
        <Section
          title="切鏡頭"
          persistKey="video-check:cuts"
          summary={`${video.shots.length} 個鏡頭`}
        >
          <F.Slide
            label="敏感度"
            hint="切得太碎就調低，漏掉就調高。"
            min={1}
            max={10}
            step={1}
            {...F.on('sense')}
          />
          <Button
            disabled={!ready || busy}
            loading={busy}
            title={ready ? undefined : '影片要再放一次才能重新切'}
            onClick={async () => {
              setBusy(true);
              await cutAgain(video.id).finally(() => setBusy(false));
            }}
          >
            照這個敏感度重新切
          </Button>
        </Section>
      ) : null}
      <RefSection />
      <SpecSection video={video} />
    </div>
  );
}

function RefThumb({ id }: { id: string }) {
  const { bitmap } = useAssetImage(assets, id);
  return (
    <canvas
      ref={(c) => {
        const g = c?.getContext('2d');
        if (!g || !bitmap) return;
        const k = Math.min(48 / bitmap.width, 48 / bitmap.height);
        g.clearRect(0, 0, 48, 48);
        g.drawImage(
          bitmap,
          24 - (bitmap.width * k) / 2,
          24 - (bitmap.height * k) / 2,
          bitmap.width * k,
          bitmap.height * k,
        );
      }}
      width={48}
      height={48}
      aria-hidden
      className="size-12 shrink-0 rounded-sm bg-surface-3"
    />
  );
}
function RefSection() {
  const refs = tool.use((d) => d.refs);
  const toast = useToast();
  return (
    <Section
      title="設定圖"
      persistKey="video-check:refs"
      description="角色、服裝、道具的設定圖，在「對設定圖」和每個鏡頭排在一起看。"
      summary={refs.length ? `${refs.length} 張` : undefined}
    >
      <ImageDrop
        compact
        multiple
        label="拖放設定圖"
        paste="focus"
        onFiles={async (files) => {
          for (const file of files) {
            if (tool.now().refs.length >= MAX_REFS) {
              toast({ title: `最多放 ${MAX_REFS} 張`, tone: 'warning' });
              return;
            }
            try {
              const { ref } = await addImageFile(assets, file, { maxSide: 1600 });
              tool.edit((d) => {
                d.refs.push({ id: newId('r'), name: file.name.replace(/\.\w+$/, ''), image: ref });
              });
            } catch {
              toast({ title: `讀不了「${file.name}」`, tone: 'danger' });
            }
          }
        }}
      />
      {refs.length ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {refs.map((r) => (
            <li key={r.id} className="flex min-w-0 items-center gap-2">
              <RefThumb id={r.image.id} />
              <TextInput
                aria-label="設定圖的名字"
                value={r.name}
                maxLength={60}
                className="flex-1"
                onFocus={tool.gesture.begin}
                onBlur={tool.gesture.commit}
                onChange={(e) =>
                  tool.edit((d) => {
                    const x = d.refs.find((q) => q.id === r.id);
                    if (x) x.name = e.target.value;
                  })
                }
              />
              <IconButton
                size="sm"
                label={`拿掉「${r.name}」`}
                icon={<Trash2 />}
                onClick={() =>
                  tool.edit((d) => {
                    d.refs = d.refs.filter((q) => q.id !== r.id);
                  })
                }
              />
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
}

function SpecSection({ video }: { video: Video | undefined }) {
  const doc = tool.use((d) => d);
  const { spec } = doc;
  const files = doc.videos.some((v) => v.size);
  const names = nameProblems(doc);
  const wrong = video?.info ? specProblems(video, spec) : [];
  const on = <K extends keyof CheckDoc['spec']>(key: K) => ({
    get: (d: CheckDoc) => d.spec[key],
    set: (d: CheckDoc, v: CheckDoc['spec'][K]) => {
      d.spec[key] = v;
      d.spec.preset = 'free';
    },
  });
  return (
    <Section title="要交的規格" persistKey="video-check:spec" summary={PRESET[spec.preset].label}>
      <F.Pick<Preset>
        label="交到哪裡"
        get={(d) => d.spec.preset}
        set={(d, v) => {
          d.spec = { ...(v === 'free' ? d.spec : PRESET[v].spec), preset: v };
          d.spec.formats = [...d.spec.formats];
        }}
        options={PRESETS.map((value) => ({ value, label: PRESET[value].label }))}
      />
      <FieldRow columns={2}>
        <F.Num label="寬" min={0} max={16384} unit="px" {...on('width')} />
        <F.Num label="高" min={0} max={16384} unit="px" {...on('height')} />
        <F.Num label="每秒幾格" min={0} max={240} step={0.001} {...on('fps')} />
        <F.Num label="最長" min={0} max={86400} unit="秒" {...on('maxSeconds')} />
        <F.Num label="最大" min={0} max={100000} step={0.1} unit="MB" {...on('maxMB')} />
      </FieldRow>
      <p className="m-0 text-xs text-muted">填 0 就是不檢查那一項。</p>
      <F.Switch label="比例對就好，尺寸不用剛好" {...on('ratioOnly')} />
      <Field label="可以交的格式" hint="都不選就是什麼格式都可以。">
        <div className="flex flex-wrap gap-1.5">
          {FORMATS.map((f) => (
            <Button
              key={f}
              size="sm"
              pressed={spec.formats.includes(f)}
              onClick={() =>
                tool.edit((d) => {
                  d.spec.formats = FORMATS.filter((x) =>
                    x === f ? !d.spec.formats.includes(x) : d.spec.formats.includes(x),
                  );
                  d.spec.preset = 'free';
                })
              }
            >
              {FORMAT_LABEL[f]}
            </Button>
          ))}
        </div>
      </Field>
      <F.Seg
        label="聲音"
        {...on('sound')}
        options={[
          { value: 'any', label: '都可以' },
          { value: 'need', label: '要有' },
          { value: 'none', label: '不要有' },
        ]}
      />
      <F.Switch label="頭尾要接得起來（循環）" {...on('loop')} />
      <F.Switch label="背景要透明" {...on('alpha')} />
      <F.Text
        label="檔名的格式"
        hint="# 是一個數字，* 是任何字。最長的一串 # 當成編號，會檢查跳號和重複。"
        placeholder="例：作品名_ep##_c###_v#"
        maxLength={120}
        {...F.on('pattern')}
      />
      {video?.info && files ? (
        <IssueList
          aria-label="規格和檔名"
          empty="規格和檔名都沒有問題。"
          items={[
            ...wrong.map((p) => ({ level: p.level, message: specText(p), id: p.key })),
            ...names.map((p) => ({
              level: 'warning' as const,
              message: nameText(p),
              id: nameText(p),
            })),
          ]}
        />
      ) : null}
    </Section>
  );
}

/* ---------- 該看的 ---------- */

const TONE: Record<Finding['level'], string> = {
  error: 'border-danger',
  warning: 'border-warning',
  info: 'border-border-strong',
};
export function FindTab({ video, go }: { video: Video | undefined; go: Go }) {
  const [all, setAll] = useState(false);
  const items = tool.use((d) => d.items);
  if (!video?.info)
    return <p className="m-0 text-sm text-muted">影片看完之後，可疑的地方會列在這裡。</p>;
  const hidden = video.findings.filter((f) => f.hidden).length;
  const list = video.findings.filter((f) => all || !f.hidden);
  const whole = list.filter((f) => f.end - f.start > (video.info?.seconds ?? 0) * 0.9);
  const spots = list.filter((f) => !whole.includes(f));
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-sm text-muted">
        程式只挑出可疑的地方，不是每一個都要改。臉像不像、動作自不自然要自己看。
      </p>
      {video.info.rough ? <Notice tone="warning">{S.rough}</Notice> : null}
      {hidden ? (
        <Field label={`也列出按過「沒關係」的（${hidden}）`} layout="inline">
          <Toggle checked={all} onCheckedChange={setAll} />
        </Field>
      ) : null}
      {list.length ? null : <Notice tone="success">沒有挑出可疑的地方。</Notice>}
      <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="該看的地方">
        {[...whole, ...spots].map((f) => {
          const at = whole.includes(f);
          return (
            <li
              key={f.id}
              data-testid="finding"
              data-code={f.code}
              className={cn(
                'flex min-w-0 flex-col gap-1.5 rounded-md border bg-surface-2 p-2.5',
                TONE[f.level],
                f.hidden && 'opacity-60',
              )}
            >
              <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <strong>{FINDING[f.code].title}</strong>
                <span className="text-xs text-muted">{LEVEL_LABEL[f.level]}</span>
                <button
                  type="button"
                  className="focus-visible:focus-ring ml-auto cursor-pointer rounded-sm border-0 bg-transparent p-0 text-accent tabular-nums underline"
                  onClick={() => go.seek(f.start)}
                >
                  {at ? '整支影片' : clockText(f.start)}
                </button>
              </div>
              <p className="m-0 text-sm">{FINDING[f.code].text(f)}</p>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  icon={<Flag />}
                  onClick={() => {
                    const item = items.find((i) => i.on && i.codes.includes(f.code));
                    go.note(f.start, item?.id, FINDING[f.code].text(f));
                    editVideo(video.id, (v) => {
                      const x = v.findings.find((q) => q.id === f.id);
                      if (x) x.hidden = true;
                    });
                  }}
                >
                  要改
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={f.hidden ? <Undo2 /> : <Check />}
                  onClick={() =>
                    editVideo(video.id, (v) => {
                      const x = v.findings.find((q) => q.id === f.id);
                      if (x) x.hidden = !x.hidden;
                    })
                  }
                >
                  {f.hidden ? '放回清單' : '沒關係'}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- 檢查表 ---------- */

const STATE_TONE: Record<ItemStatus['state'], string> = {
  todo: 'text-muted',
  ok: 'text-success',
  auto: 'text-success',
  skip: 'text-muted',
  look: 'text-warning',
  bad: 'text-danger',
};
function CheckRow({
  s,
  video,
  onView,
}: {
  s: ItemStatus;
  video: Video;
  onView: (v: View, look: boolean) => void;
}) {
  const { item, state, count } = s;
  const set = (v: 'ok' | 'skip') =>
    editVideo(video.id, (x) => {
      if (x.checks[item.id] === v) delete x.checks[item.id];
      else x.checks[item.id] = v;
    });
  return (
    <li
      className="flex min-w-0 flex-col gap-1.5 border-0 border-b border-solid border-border py-2"
      data-testid="check-item"
    >
      <div className="flex items-start gap-2">
        <span className="min-w-0 flex-1 text-sm">{item.text}</span>
        <span className={cn('shrink-0 text-xs font-medium', STATE_TONE[state])}>
          {STATE_LABEL[state]}
          {count ? ` ${count}` : ''}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" pressed={video.checks[item.id] === 'ok'} onClick={() => set('ok')}>
          過關
        </Button>
        <Button
          size="sm"
          variant="ghost"
          pressed={video.checks[item.id] === 'skip'}
          onClick={() => set('skip')}
        >
          不用看
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onView(item.view, state === 'look' && !item.machine)}
        >
          去看
        </Button>
      </div>
    </li>
  );
}
export function CheckTab({
  video,
  onView,
}: {
  video: Video | undefined;
  onView: (v: View, look: boolean) => void;
}) {
  const doc = tool.use((d) => d);
  const [edit, setEdit] = useState(false);
  if (edit)
    return (
      <div className="flex min-w-0 flex-col gap-3">
        <Button onClick={() => setEdit(false)} icon={<Check />}>
          改好了
        </Button>
        <ItemsEditor items={doc.items} />
      </div>
    );
  const status = video ? itemStatus(doc, video) : [];
  const v = video && verdictOf(doc, video);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {v && video.info ? (
        <Notice tone={v.ready ? 'success' : v.must ? 'danger' : 'info'}>
          {v.ready
            ? v.maybe
              ? `可以交件。還有 ${v.maybe} 個「可以的話」再改的地方。`
              : '全部看過了，可以交件。'
            : v.must
              ? `還有 ${v.must} 個地方一定要改。`
              : `還有 ${v.left + v.look} 項沒看完。`}
        </Notice>
      ) : (
        <p className="m-0 text-sm text-muted">
          放影片之後就可以一項一項勾。項目可以先改成自己要的。
        </p>
      )}
      <Button onClick={() => setEdit(true)}>改檢查表的項目</Button>
      {video
        ? byGroup(status).map(([group, list]) => (
            <Section
              key={group}
              title={group}
              persistKey={`video-check:group:${group}`}
              summary={`${list.filter((s) => s.state !== 'todo' && s.state !== 'look').length} / ${list.length}`}
            >
              <ul className="m-0 flex list-none flex-col p-0">
                {list.map((s) => (
                  <CheckRow key={s.item.id} s={s} video={video} onView={onView} />
                ))}
              </ul>
            </Section>
          ))
        : null}
    </div>
  );
}
function ItemsEditor({ items }: { items: readonly CheckItem[] }) {
  const [kit, setKit] = useState<Kit>('film');
  return (
    <>
      <div className="flex items-end gap-2">
        <Field label="換成現成的" hint="自己加的項目會留著。" className="flex-1">
          <Select<Kit>
            value={kit}
            onValueChange={setKit}
            options={KITS.map((value) => ({ value, label: KIT_LABEL[value] }))}
          />
        </Field>
        <Button
          className="mb-5"
          onClick={() =>
            tool.edit((d) => {
              d.items = [...kitItems(kit), ...d.items.filter((i) => !DEFAULT_IDS.has(i.id))];
            })
          }
        >
          換
        </Button>
      </div>
      {GROUPS.map((g) => (
        <ItemGroup
          key={g}
          group={g}
          items={items.filter((i) => i.group === g)}
          full={items.length >= MAX_ITEMS}
        />
      ))}
    </>
  );
}
function ItemGroup({
  group,
  items,
  full,
}: {
  group: Group;
  items: readonly CheckItem[];
  full: boolean;
}) {
  const set = (id: string, recipe: (i: CheckItem) => void) =>
    tool.edit((d) => {
      const x = d.items.find((i) => i.id === id);
      if (x) recipe(x);
    });
  return (
    <Section
      title={group}
      summary={`${items.filter((i) => i.on).length} 項`}
      persistKey={`video-check:edit:${group}`}
    >
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {items.map((i) => (
          <li key={i.id} className="flex min-w-0 items-center gap-2">
            <Toggle
              aria-label={`用「${i.text}」`}
              checked={i.on}
              onCheckedChange={(on) =>
                set(i.id, (x) => {
                  x.on = on;
                })
              }
            />
            <TextInput
              aria-label="項目"
              className="flex-1"
              value={i.text}
              maxLength={200}
              onFocus={tool.gesture.begin}
              onBlur={tool.gesture.commit}
              onChange={(e) =>
                set(i.id, (x) => {
                  x.text = e.target.value;
                })
              }
            />
            {DEFAULT_IDS.has(i.id) ? null : (
              <IconButton
                size="sm"
                label={`刪掉「${i.text}」`}
                icon={<Trash2 />}
                onClick={() =>
                  tool.edit((d) => {
                    d.items = d.items.filter((x) => x.id !== i.id);
                  })
                }
              />
            )}
          </li>
        ))}
      </ul>
      <Button
        size="sm"
        icon={<Plus />}
        disabled={full}
        onClick={() =>
          tool.edit((d) => {
            d.items.push({
              id: newId('i'),
              group,
              text: '新的項目',
              codes: [],
              machine: '',
              view: 'play',
              on: true,
            });
          })
        }
      >
        加一項
      </Button>
    </Section>
  );
}

/* ---------- 要改的 ---------- */

export function NoteTab({
  video,
  picked,
  pick,
  drawing,
  setDrawing,
  go,
}: {
  video: Video | undefined;
  picked: string | null;
  pick: (n: Note | null) => void;
  drawing: boolean;
  setDrawing: (on: boolean) => void;
  go: Go;
}) {
  const items = tool.use((d) => d.items);
  const playable = useSession((s) => !!(video && s.clips[video.id]));
  if (!video)
    return (
      <p className="m-0 text-sm text-muted">
        放影片之後，看到要改的地方就按預覽下面的「記下這一格」。
      </p>
    );
  const { notes } = video;
  const left = openNotes(video).length;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-sm text-muted" data-testid="notes-count">
        {notes.length
          ? `還有 ${left} 個要改，改好了 ${notes.length - left} 個。`
          : '看到要改的地方，就按預覽下面的「記下這一格」。'}
      </p>
      {notes.length >= MAX_NOTES ? (
        <Notice tone="warning">一支影片最多記 {MAX_NOTES} 個，要再記就先刪掉幾個。</Notice>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="要改的地方">
        {notes.map((n) => (
          <NoteCard
            key={n.id}
            n={n}
            video={video}
            items={items}
            open={n.id === picked}
            onOpen={() => {
              pick(n.id === picked ? null : n);
              if (n.id !== picked) go.seek(n.time);
            }}
            playable={playable}
            drawing={drawing}
            setDrawing={setDrawing}
          />
        ))}
      </ul>
    </div>
  );
}
function NoteCard({
  n,
  video,
  items,
  open,
  onOpen,
  playable,
  drawing,
  setDrawing,
}: {
  n: Note;
  video: Video;
  items: readonly CheckItem[];
  open: boolean;
  onOpen: () => void;
  playable: boolean;
  drawing: boolean;
  setDrawing: (on: boolean) => void;
}) {
  const set = (recipe: (x: Note) => void) =>
    editVideo(video.id, (v) => {
      const x = v.notes.find((q) => q.id === n.id);
      if (x) recipe(x);
    });
  return (
    <li
      data-testid="note"
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-md border bg-surface-2 p-2.5',
        open ? 'border-accent' : 'border-border',
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-expanded={open}
          className="focus-visible:focus-ring min-w-0 flex-1 cursor-pointer rounded-sm border-0 bg-transparent p-0 text-left text-fg"
          onClick={onOpen}
        >
          <span className="block text-xs text-muted tabular-nums">
            {clockText(n.time)}・第 {shotAt(video, n.time) + 1} 個鏡頭
            {n.version < video.version ? `・第 ${n.version} 版記的` : ''}
          </span>
          <span className={cn('block text-sm font-medium', n.done && 'line-through')}>
            {itemText(items, n.item)}
          </span>
          {open || !n.text ? null : <span className="block truncate text-sm">{n.text}</span>}
        </button>
        <Button
          size="sm"
          pressed={n.done}
          onClick={() =>
            set((x) => {
              x.done = !x.done;
            })
          }
        >
          改好了
        </Button>
      </div>
      {open ? (
        <>
          {n.version < video.version && n.frame ? <OldFrame id={n.frame} /> : null}
          <Field label="是哪一項">
            <Select
              value={items.some((i) => i.id === n.item) ? n.item : 'other'}
              onValueChange={(v) =>
                set((x) => {
                  x.item = v === 'other' ? '' : v;
                })
              }
              options={[
                ...GROUPS.map((g) => ({
                  label: g,
                  options: items
                    .filter((i) => i.group === g && (i.on || i.id === n.item))
                    .map((i) => ({ value: i.id, label: i.text || '（沒有字）' })),
                })).filter((g) => g.options.length),
                { value: 'other', label: '其他' },
              ]}
            />
          </Field>
          <Field label="要怎麼改">
            <TextArea
              rows={3}
              value={n.text}
              maxLength={2000}
              placeholder="例：左手多一根手指，請重做這個鏡頭"
              onFocus={tool.gesture.begin}
              onBlur={tool.gesture.commit}
              onChange={(e) =>
                set((x) => {
                  x.text = e.target.value;
                })
              }
            />
          </Field>
          <Segmented<'must' | 'maybe'>
            aria-label="一定要改嗎"
            fullWidth
            value={n.must ? 'must' : 'maybe'}
            onValueChange={(v) =>
              set((x) => {
                x.must = v === 'must';
              })
            }
            options={[
              { value: 'must', label: '一定要改' },
              { value: 'maybe', label: '可以的話' },
            ]}
          />
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              pressed={drawing}
              disabled={!playable}
              onClick={() => setDrawing(!drawing)}
            >
              {n.box ? '重新圈' : '在畫面上圈起來'}
            </Button>
            {n.box ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  set((x) => {
                    x.box = null;
                  })
                }
              >
                拿掉圈
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 />}
              onClick={() =>
                editVideo(video.id, (v) => {
                  v.notes = v.notes.filter((q) => q.id !== n.id);
                })
              }
            >
              刪掉
            </Button>
          </div>
        </>
      ) : null}
    </li>
  );
}
function OldFrame({ id }: { id: string }) {
  const { bitmap } = useAssetImage(assets, id);
  return bitmap ? (
    <figure className="m-0 flex flex-col gap-1">
      <canvas
        ref={(c) => c?.getContext('2d')?.drawImage(bitmap, 0, 0)}
        width={bitmap.width}
        height={bitmap.height}
        aria-label="上一版的這一格"
        role="img"
        className="block w-full rounded-sm"
      />
      <figcaption className="text-xs text-muted">上一版的這一格，和畫面上新的比比看。</figcaption>
    </figure>
  ) : null;
}

/* ---------- 匯出 ---------- */

export interface ReportSet {
  shots: boolean;
  done: boolean;
}
export function OutTab({
  video,
  set,
  setSet,
}: {
  video: Video | undefined;
  set: ReportSet;
  setSet: (s: ReportSet) => void;
}) {
  const doc = tool.use((d) => d);
  const toast = useToast();
  const [scope, setScope] = useState<'one' | 'all'>('one');
  const videos = useMemo(
    () => (scope === 'all' ? doc.videos : video ? [video] : []).filter((v) => v.info),
    [scope, doc.videos, video],
  );
  const list = notesText(doc, videos, set.done);
  const base = safeFileName(doc.title || (video?.name.replace(/\.\w+$/, '') ?? '影片檢查'));
  const save = (blob: Blob, name: string) => {
    downloadBlob(blob, name);
    toast({ title: `已下載 ${name}`, tone: 'success' });
  };
  const wrap = (children: ReactNode) => (
    <div className="flex min-w-0 flex-col gap-4">{children}</div>
  );
  const blank = (
    <Section
      title="空白的檢查表"
      persistKey="video-check:blank"
      description="印出來用筆勾的 A4，只有打開的項目。"
    >
      <PicturePdfButton
        label="存成 PDF"
        name={`${safeFileName(doc.title || '影片')}-檢查表`}
        size={A4}
        build={() => blankPages(doc).map((picture) => ({ picture }))}
        testId="blank-pdf"
      />
    </Section>
  );
  const head = (
    <Section title="寫在報告上" persistKey="video-check:head">
      <F.Text label="作品名稱" maxLength={120} {...F.on('title')} />
      <F.Text label="檢查的人" maxLength={60} {...F.on('by')} />
    </Section>
  );
  if (!video?.info) return wrap([<div key="h">{head}</div>, <div key="b">{blank}</div>]);
  return wrap(
    <>
      {head}
      <Section title="要改的清單" persistKey="video-check:list">
        {doc.videos.length > 1 ? (
          <Segmented<'one' | 'all'>
            aria-label="哪些影片"
            fullWidth
            value={scope}
            onValueChange={setScope}
            options={[
              { value: 'one', label: '這一支' },
              { value: 'all', label: `全部 ${doc.videos.length} 支` },
            ]}
          />
        ) : null}
        <Field label="改好了的也列進去" layout="inline">
          <Toggle checked={set.done} onCheckedChange={(done) => setSet({ ...set, done })} />
        </Field>
        <TextOutputPanel
          title="貼給做的人"
          text={list}
          placeholder="沒有要改的地方。"
          copyLabel="複製"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={!list}
            onClick={() =>
              save(new Blob([notesCsv(doc, videos)], { type: 'text/csv' }), `${base}-要改的.csv`)
            }
          >
            表格（CSV）
          </Button>
          <Button
            disabled={!openNotes(video).length}
            title="和影片一起放進剪輯軟體，播到要改的地方會出現字"
            onClick={() =>
              save(
                new Blob([notesSrt(doc, video)], { type: 'application/x-subrip' }),
                `${base}-要改的.srt`,
              )
            }
          >
            字幕檔（SRT）
          </Button>
          <Button
            disabled={!video.notes.some((n) => n.frame)}
            onClick={async () => {
              const entries: ZipEntry[] = [];
              for (const [i, n] of video.notes.entries()) {
                const blob = n.frame && (await assets.get(n.frame));
                if (blob)
                  entries.push({
                    name: `${String(i + 1).padStart(2, '0')}_${clockText(n.time).replace(':', '分')}.jpg`,
                    data: new Uint8Array(await blob.arrayBuffer()),
                    level: 0,
                  });
              }
              if (entries.length)
                save(
                  new Blob([zipFiles(entries)], { type: 'application/zip' }),
                  `${base}-要改的畫面.zip`,
                );
            }}
          >
            要改的畫面（ZIP）
          </Button>
        </div>
      </Section>
      <Section
        title="報告"
        persistKey="video-check:report"
        description="存之前可以先在「報告」看一次。"
      >
        <Field label="附上每個鏡頭的縮圖" layout="inline">
          <Toggle checked={set.shots} onCheckedChange={(shots) => setSet({ ...set, shots })} />
        </Field>
        <ReportPdf video={video} set={set} name={`${base}-檢查報告`} />
      </Section>
      {blank}
    </>,
  );
}
/** 圖要先讀好才能畫進 PDF */
function ReportPdf({ video, set, name }: { video: Video; set: ReportSet; name: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="primary"
      loading={busy}
      disabled={busy}
      data-testid="report-pdf"
      onClick={async () => {
        setBusy(true);
        try {
          const frames = await loadAssetBitmaps(assets, framesOf(video, set.shots));
          const { picturesPdf } = await import('@/core/vector/pdf');
          const pages = reportPages(tool.now(), video, frames, set);
          const blob = await picturesPdf(
            pages.map((picture) => ({ picture })),
            A4,
            { title: name, dpi: 180 },
          );
          downloadBlob(blob, `${name}.pdf`);
          toast({ title: `已下載 ${name}.pdf`, tone: 'success' });
        } catch (e) {
          toast({
            title: '存成 PDF 失敗',
            description: e instanceof Error ? e.message : undefined,
            tone: 'danger',
          });
        } finally {
          setBusy(false);
        }
      }}
    >
      報告存成 PDF
    </Button>
  );
}
