/** 日誌對話劇：CCFOLIA 的日誌 → 台本 → 會播放的對話劇網頁。規格：docs/refactor/specs/log-theater.md */
import { ClipboardCopy, ListPlus } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { type CcfoliaLog, logChannelName, mergeCcfoliaLogs, parseCcfoliaLog } from '@/ccfolia';
import { addImageFile, useAssetBitmaps } from '@/core/assets';
import { copyText } from '@/core/files';
import { SCENE_OPTIONS, TIME_OPTIONS } from '@/core/vector/scenery';
import { Button, Checkbox, Notice, Section, Select, TextArea, useToast } from '@/ui';
import { AudioDrop } from '@/ui/AudioFile';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { Field } from '@/ui/Field';
import { FileDrop } from '@/ui/ImageDrop';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { playCss } from './css';
import { mountPlay } from './engine';
import { buildHtml, compiled, coverPicture, htmlFileName, playConfig } from './exportHtml';
import {
  assetIds,
  assets,
  type Back,
  BOXES,
  type Cast,
  colorAt,
  MAX,
  type Music,
  newBack,
  newCast,
  newMusic,
  newPose,
  type Pose,
  RATIOS,
  type TheaterDoc,
  tool,
} from './model';
import { FX, FX_WORD, fromLog, type LogLine, poseName, SIDES } from './script';
import { BOX_LABEL, CHANNEL_NAMES, S, SIDE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, assetIds);
const MAX_SOUND = 20 * 1024 * 1024;

/** 素材的物件網址（還沒讀好的是空的） */
function useUrls(ids: readonly string[]): ReadonlyMap<string, string> {
  const [urls, setUrls] = useState<ReadonlyMap<string, string>>(new Map());
  const key = [...new Set(ids)].sort().join(' ');
  useEffect(() => {
    let alive = true;
    const list = key ? key.split(' ') : [];
    void Promise.all(list.map(async (id) => [id, (await assets.url(id)) ?? ''] as const)).then(
      (all) => {
        if (alive) setUrls(new Map(all));
      },
    );
    return () => {
      alive = false;
    };
  }, [key]);
  return urls;
}
interface Loaded {
  name: string;
  messages: LogLine[];
  channels: { code: string; name: string; count: number }[];
}
function readLogs(list: { name: string; text: string }[]): Loaded | null {
  const logs: CcfoliaLog[] = list.map((f) => parseCcfoliaLog(f.text));
  const v2 = logs.filter((l) => l.format === 'v2' && l.messages.length);
  const count = (messages: readonly LogLine[], code: string) =>
    messages.filter((m) => m.channel === code).length;
  if (v2.length) {
    const m = mergeCcfoliaLogs(v2, { defaultChannelNames: CHANNEL_NAMES });
    return {
      name: m.roomName ?? list[0]!.name.replace(/\.html?$/i, ''),
      messages: m.messages,
      channels: m.channels.map((code) => ({
        code,
        name: logChannelName(m, code),
        count: count(m.messages, code),
      })),
    };
  }
  const one = logs.find((l) => l.messages.length);
  if (!one) return null;
  return {
    name: list[logs.indexOf(one)]!.name.replace(/\.html?$/i, ''),
    messages: one.messages,
    channels: one.channels.map((code) => ({
      code,
      name: (CHANNEL_NAMES as Record<string, string>)[code] ?? code,
      count: count(one.messages, code),
    })),
  };
}
const CHAT = /^(other|閒聊|雜談|雑談|잡담)$/i;

function LogTab({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const [log, setLog] = useState<Loaded | null>(null);
  const [on, setOn] = useState<ReadonlySet<string>>(new Set());
  const [dice, setDice] = useState(false);
  const [system, setSystem] = useState(false);
  const [merge, setMerge] = useState(true);
  const [busy, setBusy] = useState(false);
  const make = async () => {
    if (!log) return;
    setBusy(true);
    try {
      const r = fromLog(log.messages, { channels: on, dice, system, merge });
      if (!r.lines) {
        toast({ title: '選到的分頁沒有發言', tone: 'warning' });
        return;
      }
      const old = new Map(tool.now().cast.map((c) => [c.name, c]));
      const cast: Cast[] = [];
      let lost = 0;
      for (const [i, draft] of r.cast.slice(0, MAX.cast).entries()) {
        const keep = old.get(draft.name);
        const poses: Pose[] = [];
        for (const [n, url] of draft.avatars.entries()) {
          const pose = newPose(poseName(n));
          try {
            const blob = url.startsWith('data:') ? await (await fetch(url)).blob() : null;
            if (blob) {
              const added = await addImageFile(
                assets,
                new File([blob], `${draft.name} ${pose.name}.png`, { type: blob.type }),
                { maxSide: 1600 },
              );
              pose.image = added.ref;
            } else lost++;
          } catch {
            lost++;
          }
          poses.push(pose);
        }
        cast.push(
          keep && keep.sample < 0
            ? {
                ...keep,
                poses: keep.poses.some((p) => p.image) || !poses.length ? keep.poses : poses,
              }
            : {
                ...newCast(draft.name, i),
                color: /^#[0-9a-f]{6}$/i.test(draft.color) ? lighten(draft.color) : colorAt(i),
                narrator: draft.narrator,
                poses: poses.length ? poses : [newPose()],
                /* 正方形的頭像：縮小、抬到對話框上面 */
                ...(square(poses[0]) ? { scale: 46, dy: -36 } : {}),
              },
        );
      }
      tool.edit((d) => {
        d.script = `${d.backs[0] ? `@背景 ${d.backs[0].name}\n` : ''}${r.script}`.slice(
          0,
          MAX.script,
        );
        d.cast = cast;
        if (d.title === '第七圈的燈塔' || !d.title) d.title = log.name.slice(0, 60);
      });
      toast({
        title: `做好了：${r.lines} 句、${cast.length} 個人`,
        description: lost ? `有 ${lost} 張頭像讀不到，請在「角色」放圖。` : undefined,
        tone: 'success',
      });
      onDone();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="日誌" persistKey="log-theater:log">
        <FileDrop
          compact
          multiple
          mineFiles="log"
          paste="off"
          accept=".html,.htm,text/html"
          label="拖放 CCFOLIA 的日誌"
          hint="房間選單的「ログ出力」存下來的 HTML。檔案只在你的瀏覽器裡讀。"
          onFiles={async (list) => {
            const texts = await Promise.all(
              list.map(async (f) => ({ name: f.name, text: await f.text() })),
            );
            const l = readLogs(texts);
            if (!l) {
              toast({ title: '這個檔案裡找不到發言', tone: 'danger' });
              return;
            }
            setLog(l);
            const main = l.channels.filter((c) => !CHAT.test(c.code) && !CHAT.test(c.name));
            setOn(new Set((main.length ? main : l.channels).map((c) => c.code)));
          }}
        />
        {log && (
          <div className="flex min-w-0 flex-col gap-3" data-testid="log-theater-import">
            <p className="text-sm">
              {log.name}：{log.messages.length} 則
            </p>
            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">要放進來的分頁</legend>
              {log.channels.map((c) => (
                <Checkbox
                  key={c.code}
                  label={`${c.name}（${c.count} 則）`}
                  checked={on.has(c.code)}
                  onCheckedChange={(v) => {
                    const next = new Set(on);
                    if (v) next.add(c.code);
                    else next.delete(c.code);
                    setOn(next);
                  }}
                />
              ))}
            </fieldset>
            <Checkbox label="同一個人連續說話接在一起" checked={merge} onCheckedChange={setMerge} />
            <Checkbox label="放進擲骰的結果" checked={dice} onCheckedChange={setDice} />
            <Checkbox
              label="放進系統訊息（數值變更）"
              checked={system}
              onCheckedChange={setSystem}
            />
            <Button
              variant="primary"
              loading={busy}
              disabled={!on.size}
              onClick={() => void make()}
              data-testid="log-theater-make"
            >
              做成台本
            </Button>
            <p className="text-sm text-muted">
              會換掉現在的台本與角色，可以復原。同名角色放過的立繪會留著。
            </p>
          </div>
        )}
      </Section>
      <Section title="沒有日誌" persistKey="log-theater:nolog" defaultOpen={false}>
        <p className="text-sm">直接到「台本」分頁打字也可以，格式寫在那裡。</p>
      </Section>
    </div>
  );
}
const square = (p: Pose | undefined): boolean => !!p?.image && p.image.width / p.image.height > 0.8;
/** 名字的底色要能放深色的字：太暗的往白色調 */
function lighten(hex: string): string {
  const v = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const l = 0.299 * v[0]! + 0.587 * v[1]! + 0.114 * v[2]!;
  const t = l >= 150 ? 0 : (150 - l) / (255 - l);
  return `#${v
    .map((x) =>
      Math.round(x + (255 - x) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
function ScriptTab({
  line,
  onLine,
  problems,
  count,
}: {
  line: number;
  onLine: (n: number) => void;
  problems: { line: number; text: string }[];
  count: number;
}) {
  const toast = useToast();
  const script = tool.use((d) => d.script);
  const cast = tool.use((d) => d.cast);
  const backs = tool.use((d) => d.backs);
  const music = tool.use((d) => d.music);
  const ref = useRef<HTMLTextAreaElement>(null);
  const caret = () => {
    const el = ref.current;
    if (el) onLine(el.value.slice(0, el.selectionStart).split('\n').length - 1);
  };
  /** 在游標那一行的前面插一行 */
  const insert = (text: string) => {
    const el = ref.current;
    const lines = tool.now().script.split('\n');
    const n = el ? el.value.slice(0, el.selectionStart).split('\n').length - 1 : lines.length;
    lines.splice(n, 0, text);
    tool.edit((d) => {
      d.script = lines.join('\n').slice(0, MAX.script);
    });
    onLine(n);
    requestAnimationFrame(() => {
      const pos = lines.slice(0, n + 1).join('\n').length;
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  };
  const quick = [
    ...backs.map((b) => `@背景 ${b.name}`),
    ...cast
      .filter((c) => !c.narrator && !c.hidden)
      .slice(0, 8)
      .flatMap((c) => [`@登場 ${c.name}`, `@退場 ${c.name}`]),
    '@退場 全部',
    ...music.map((m) => `@音樂 ${m.name}`),
    ...FX.map((f) => `@效果 ${FX_WORD[f][0]}`),
    '@章節 新的一章',
    '@等待 2',
  ];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="台本" persistKey="log-theater:script">
        <Field label="在游標前面插入">
          <Select
            value=""
            placeholder="背景、登場、效果…"
            onValueChange={(v) => insert(v)}
            options={quick.map((v) => ({ value: v, label: v }))}
          />
        </Field>
        <Field
          label={`一行一句，目前 ${count} 頁`}
          hint={`游標在第 ${line + 1} 行，右邊會從這裡播。`}
        >
          <TextArea
            ref={ref}
            rows={22}
            value={script}
            maxLength={MAX.script}
            spellCheck={false}
            data-testid="log-theater-script"
            onFocus={tool.gesture.begin}
            onBlur={tool.gesture.commit}
            onSelect={caret}
            onChange={(e) => {
              const v = e.target.value;
              tool.edit((d) => {
                d.script = v;
              });
              caret();
            }}
          />
        </Field>
        {problems.length > 0 && (
          <Notice tone="warning">
            {problems.slice(0, 5).map((p) => (
              <span key={`${p.line}-${p.text}`} className="block">
                第 {p.line + 1} 行：{p.text}
              </span>
            ))}
            {problems.length > 5 && <span className="block">還有 {problems.length - 5} 個。</span>}
          </Notice>
        )}
        <Button
          size="sm"
          icon={<ClipboardCopy />}
          onClick={async () => {
            await copyText(script);
            toast({ title: '已複製台本', tone: 'success' });
          }}
        >
          複製台本
        </Button>
      </Section>
      <Section title="寫法" persistKey="log-theater:help">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          {S.help.map(([a, b]) => (
            <div key={a} className="contents">
              <dt className="font-mono text-xs leading-6">{a}</dt>
              <dd className="text-muted">{b}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}
const castAt = <K extends keyof Cast>(n: number, key: K) => ({
  get: (d: TheaterDoc) => (d.cast[n] ?? BLANK)[key],
  set: (d: TheaterDoc, v: Cast[K]) => {
    const c = d.cast[n];
    if (c) c[key] = v;
  },
});
const BLANK = newCast();

function CastTab({ missing }: { missing: string[] }) {
  const cast = tool.use((d) => d.cast);
  const [id, setId] = useState<string | null>(null);
  const [poseId, setPose] = useState<string | null>(null);
  const n = pickedIndex(cast, id);
  const c = cast[n];
  const p = c ? pickedIndex(c.poses, poseId) : -1;
  const pose = c?.poses[p];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="角色" persistKey="log-theater:cast">
        <PickList<Cast>
          aria-label="角色"
          items={cast}
          selectedId={c?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.cast))}
          create={() => newCast('新的角色', cast.length)}
          name={(x) => x.name}
          meta={(x) =>
            x.narrator
              ? '旁白'
              : x.poses.some((q) => q.image)
                ? '有立繪'
                : x.sample >= 0
                  ? '範例'
                  : '沒有圖'
          }
          max={MAX.cast}
          addLabel="加一個角色"
          removeLabel="刪掉選到的角色"
          empty="還沒有角色。"
        />
        {missing.length > 0 && (
          <div className="flex flex-col gap-2">
            <Notice tone="info">
              台本裡有、但是還沒設定的名字：{missing.slice(0, 8).join('、')}
            </Notice>
            <Button
              size="sm"
              icon={<ListPlus />}
              onClick={() =>
                tool.edit((d) => {
                  for (const m of missing)
                    if (d.cast.length < MAX.cast) d.cast.push(newCast(m, d.cast.length));
                })
              }
            >
              全部加成角色
            </Button>
          </div>
        )}
      </Section>
      {c && (
        <>
          <Section title="設定" persistKey="log-theater:castset">
            <F.Text label="台本裡的名字" maxLength={24} {...castAt(n, 'name')} />
            <F.Text
              label="畫面上的名字"
              placeholder={c.name}
              maxLength={24}
              {...castAt(n, 'label')}
            />
            <F.Color label="名字的顏色" {...castAt(n, 'color')} />
            <F.Switch label="當成旁白（不顯示名字）" {...castAt(n, 'narrator')} />
            <F.Switch label="不站上畫面，只有台詞" {...castAt(n, 'hidden')} />
            <F.Seg
              label="站的位置"
              {...castAt(n, 'side')}
              options={SIDES.map((v) => ({ value: v, label: SIDE_LABEL[v] }))}
            />
          </Section>
          <Section title="立繪與表情" persistKey="log-theater:poses">
            <PickList<Pose>
              aria-label="表情"
              items={c.poses}
              selectedId={pose?.id ?? null}
              onSelect={setPose}
              onItems={(fn) => tool.edit((d) => d.cast[n] && fn(d.cast[n].poses))}
              create={() => newPose(poseName(c.poses.length))}
              name={(x) => x.name}
              meta={(x) => (x.image ? '' : '沒有圖')}
              max={MAX.poses}
              min={1}
              addLabel="加一個表情"
              removeLabel="刪掉選到的表情"
            />
            {pose && (
              <>
                <F.Text
                  label="表情的名字"
                  maxLength={20}
                  get={(d) => d.cast[n]?.poses[p]?.name ?? ''}
                  set={(d, v) => {
                    const x = d.cast[n]?.poses[p];
                    if (x) x.name = v;
                  }}
                />
                <DocImage
                  cutout
                  assets={assets}
                  value={pose.image}
                  label="拖放或貼上立繪"
                  onChange={(v) =>
                    tool.edit((d) => {
                      const x = d.cast[n]?.poses[p];
                      if (x) x.image = v;
                    })
                  }
                />
              </>
            )}
            <F.Slide label="大小" min={30} max={300} unit="%" {...castAt(n, 'scale')} />
            <F.Slide label="上下" min={-80} max={80} {...castAt(n, 'dy')} />
            <F.Switch label="左右反過來" {...castAt(n, 'mirror')} />
          </Section>
        </>
      )}
    </div>
  );
}
function BackTab() {
  const toast = useToast();
  const backs = tool.use((d) => d.backs);
  const music = tool.use((d) => d.music);
  const [id, setId] = useState<string | null>(null);
  const [songId, setSong] = useState<string | null>(null);
  const n = pickedIndex(backs, id);
  const b = backs[n];
  const m = pickedIndex(music, songId);
  const song = music[m];
  const at = <K extends keyof Back>(key: K) => ({
    get: (d: TheaterDoc) => (d.backs[n] ?? BLANK_BACK)[key],
    set: (d: TheaterDoc, v: Back[K]) => {
      const x = d.backs[n];
      if (x) x[key] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="背景" persistKey="log-theater:backs">
        <PickList<Back>
          aria-label="背景"
          items={backs}
          selectedId={b?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.backs))}
          create={() => newBack(backs.length + 1)}
          name={(x) => x.name}
          meta={(x) => (x.image ? '自己的圖' : '')}
          max={MAX.backs}
          addLabel="加一張背景"
          removeLabel="刪掉選到的背景"
          empty="還沒有背景。"
        />
        {b && (
          <>
            <F.Text
              label="背景的名字"
              hint={`台本裡寫「@背景 ${b.name}」。`}
              maxLength={30}
              {...at('name')}
            />
            <DocImage
              assets={assets}
              value={b.image}
              label="拖放或貼上背景"
              library="photo"
              onChange={(v) => tool.edit((d) => at('image').set(d, v))}
            />
            {!b.image && (
              <div className="grid grid-cols-2 gap-3">
                <F.Pick label="內建的風景" {...at('scene')} options={SCENE_OPTIONS} />
                <F.Pick label="時間" {...at('time')} options={TIME_OPTIONS} />
              </div>
            )}
          </>
        )}
      </Section>
      <Section title="音樂" persistKey="log-theater:music">
        <PickList<Music>
          aria-label="音樂"
          items={music}
          selectedId={song?.id ?? null}
          onSelect={setSong}
          onItems={(fn) => tool.edit((d) => fn(d.music))}
          create={() => newMusic(music.length + 1)}
          name={(x) => x.name}
          meta={(x) => (x.sound ? '' : '沒有音檔')}
          max={MAX.music}
          addLabel="加一首音樂"
          removeLabel="刪掉選到的音樂"
          empty="還沒有音樂。"
        />
        {song && (
          <>
            <F.Text
              label="音樂的名字"
              hint={`台本裡寫「@音樂 ${song.name}」。`}
              maxLength={30}
              get={(d) => d.music[m]?.name ?? ''}
              set={(d, v) => {
                const x = d.music[m];
                if (x) x.name = v;
              }}
            />
            <AudioDrop
              label="音樂的檔案"
              hint="MP3、OGG 等，20 MB 以內。會整個放進匯出的 HTML。"
              status={song.sound ? { tone: 'success', message: song.sound.name } : null}
              onFile={async (file) => {
                if (file.size > MAX_SOUND) {
                  toast({ title: '聲音檔超過 20 MB', tone: 'danger' });
                  return;
                }
                const added = await assets.add(file);
                tool.edit((d) => {
                  const x = d.music[m];
                  if (x) x.sound = { id: added.id, name: file.name };
                });
              }}
            />
          </>
        )}
      </Section>
    </div>
  );
}
const BLANK_BACK = newBack();
function LookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="標題" persistKey="log-theater:title">
        <F.Text label="標題" maxLength={60} testId="log-theater-title" {...F.on('title')} />
        <F.Text label="標題上面的小字" maxLength={60} {...F.on('sub')} />
        <F.Text
          label="結尾的感謝名單"
          rows={3}
          maxLength={300}
          placeholder={'KP：\nPL：\n劇本：'}
          {...F.on('credit')}
        />
      </Section>
      <Section title="畫面" persistKey="log-theater:look">
        <F.Pick
          label="對話框"
          {...F.on('box')}
          options={BOXES.map((v) => ({ value: v, label: BOX_LABEL[v] }))}
        />
        <F.Color label="重點色" {...F.on('accent')} />
        <F.Seg
          label="畫面比例"
          {...F.on('ratio')}
          options={RATIOS.map((v) => ({ value: v, label: v }))}
        />
        <F.Slide label="字的大小" min={60} max={180} unit="%" {...F.on('textSize')} />
        <F.Switch label="名字用角色的顏色" {...F.on('nameColor')} />
        <F.Switch label="沒在說話的人變暗" {...F.on('dim')} />
      </Section>
      <Section title="播放" persistKey="log-theater:play">
        <F.Slide
          label="出字的速度"
          min={0}
          max={150}
          unit="毫秒"
          hint="一個字隔多久；0 是一次全部出現。"
          {...F.on('speed')}
        />
        <F.Slide label="同時最多幾個人在畫面上" min={1} max={5} {...F.on('crowd')} />
        <F.Slide
          label="一頁最多幾個字"
          min={0}
          max={400}
          hint="太長的台詞在句尾分頁；0 是不分。"
          {...F.on('page')}
        />
      </Section>
    </div>
  );
}
export function App() {
  const d: TheaterDoc = useDeferredValue(tool.use((v) => v));
  const [tab, setTab] = useState('log');
  const [line, setLine] = useState(-1);
  useAssetCleanup(tool, assets, assetIds);
  const { script, cast, crowd, page } = d;
  const c = useMemo(() => compiled({ script, cast, crowd, page }), [script, cast, crowd, page]);
  const ids = useMemo(() => assetIds(d).filter((x): x is string => !!x), [d]);
  const urls = useUrls(ids);
  const { bitmaps } = useAssetBitmaps(
    assets,
    useMemo(
      () =>
        [
          d.backs[0]?.image?.id,
          ...d.cast.slice(0, 8).map((x) => x.poses.find((p) => p.image)?.image?.id),
        ].filter((x): x is string => !!x),
      [d.backs, d.cast],
    ),
  );
  /* 游標那一行（或之後第一個）的那一頁 */
  const start = useMemo(() => {
    if (line < 0) return -1;
    const i = c.steps.findIndex((s) => s.line >= line);
    return i < 0 ? c.steps.length - 1 : i;
  }, [c, line]);
  const config = useMemo(
    () => playConfig(d, c.steps, (id) => urls.get(id) ?? '', start),
    [d, c, urls, start],
  );
  const missing = useMemo(
    () => [...new Set(c.steps.filter((s) => s.kind === 'say' && s.who < 0).map((s) => s.name))],
    [c],
  );
  const views = useMemo(
    () => [
      {
        value: 'cover',
        label: '封面圖',
        name: `${d.title.trim() || S.name}-封面`,
        picture: () => coverPicture(d, bitmaps),
      },
    ],
    [d, bitmaps],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  const minutes = Math.max(
    1,
    Math.round(c.steps.reduce((n, s) => n + 1.2 + Array.from(s.text).length * 0.13, 0) / 60),
  );
  return (
    <PictureToolShell
      tool={tool}
      id="log-theater"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tab={tab}
      onTab={setTab}
      tabs={[
        {
          value: 'log',
          label: '日誌',
          content: (
            <LogTab
              onDone={() => {
                setLine(-1);
                setTab('script');
              }}
            />
          ),
        },
        {
          value: 'script',
          label: '台本',
          content: (
            <ScriptTab
              line={Math.max(0, line)}
              onLine={setLine}
              problems={c.problems}
              count={c.steps.length}
            />
          ),
        },
        { value: 'cast', label: '角色', content: <CastTab missing={missing} /> },
        { value: 'back', label: '背景與音樂', content: <BackTab /> },
        { value: 'look', label: '畫面', content: <LookTab /> },
      ]}
      play={{
        config,
        css: playCss,
        mount: mountPlay,
        build,
        fileName: htmlFileName(d),
        disabled: !c.steps.length,
        note: '用瀏覽器打開就能看，手機也可以。只放台本裡用到的圖與音樂，會記住上次看到哪裡。',
      }}
      views={views}
      below={`${c.steps.length} 頁，自動播放大約 ${minutes} 分鐘。`}
      files={files}
    />
  );
}
