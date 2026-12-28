/** 角色：放檔案、素材庫的清單、身上有什麼 */
import { Eye, EyeOff, FolderOpen, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { pickFolder } from '@/core/files/pickFolder';
import { SAMPLES } from '@/tools/avatar-studio/characters';
import {
  Button,
  Chips,
  Field,
  FileDrop,
  IconButton,
  Notice,
  Section,
  Select,
  Slider,
  TextInput,
} from '@/ui';
import type { Shelf } from './body';
import { takeFiles } from './crew';
import { DazBody } from './daz/body';
import type { Shelf as DazShelf, Entry } from './daz/pack';
import { FitPanel } from './FitPanel';
import { MODEL_ACCEPT } from './kinds';
import { setWho, tool } from './model';
import { useLive } from './session';
import { S, SHELF_LABEL } from './strings';

/** 縮圖：看得到的那幾張才讀 */
function Thumb({ entry }: { entry: Entry }) {
  const box = useRef<HTMLSpanElement>(null);
  const client = useLive((s) => s.daz?.client);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !client || !entry.thumb) return;
    let on = true;
    let made = '';
    const watch = new IntersectionObserver((l) => {
      if (!l.some((x) => x.isIntersecting)) return;
      watch.disconnect();
      void client.bytes(entry.thumb!).then((b) => {
        if (!on || !b) return;
        made = URL.createObjectURL(new Blob([b], { type: 'image/png' }));
        setUrl(made);
      });
    });
    watch.observe(el);
    return () => {
      on = false;
      watch.disconnect();
      if (made) URL.revokeObjectURL(made);
    };
  }, [client, entry.thumb]);
  return (
    <span
      ref={box}
      className="block aspect-square w-full overflow-hidden rounded-sm bg-surface-3"
      aria-hidden
    >
      {url ? <img src={url} alt="" className="block size-full object-contain" /> : null}
    </span>
  );
}
const ORDER: readonly DazShelf[] = ['figure', 'hair', 'wear', 'prop', 'look'];
const PAGE = 60;

function DazList() {
  const daz = useLive((s) => s.daz);
  const busy = useLive((s) => !!s.busy);
  const who = tool.use((d) => d.who);
  const wears = tool.use((d) => d.wears);
  const looks = tool.use((d) => d.looks);
  const [shelf, setShelf] = useState<DazShelf>('figure');
  const [query, setQuery] = useState('');
  const [most, setMost] = useState(PAGE);
  const entries = daz?.entries;
  const shelves = useMemo(
    () => ORDER.filter((s) => entries?.some((e) => e.shelf === s)),
    [entries],
  );
  if (!entries) return null;
  const at = shelves.includes(shelf) ? shelf : shelves[0];
  const q = query.trim().toLowerCase();
  const list = entries.filter((e) => e.shelf === at && (!q || e.path.toLowerCase().includes(q)));
  const on = (e: Entry): boolean =>
    e.shelf === 'figure'
      ? who.kind === 'daz' && who.path === e.path
      : (e.shelf === 'look' ? looks : wears).includes(e.path);
  const pick = (e: Entry) =>
    tool.edit((d) => {
      if (e.shelf === 'figure') return setWho(d, { kind: 'daz', path: e.path });
      const key = e.shelf === 'look' ? 'looks' : 'wears';
      /* 材質後面的蓋掉前面的：再按一次放到最後 */
      const rest = d[key].filter((p) => p !== e.path);
      d[key] = key === 'wears' && rest.length < d[key].length ? rest : [...rest, e.path];
    });
  return (
    <Section title="素材裡有的" fixed description={`${daz.files.toLocaleString('zh-TW')} 個檔案`}>
      <Chips
        aria-label="種類"
        items={shelves.map((s) => ({ value: s, label: SHELF_LABEL[s] }))}
        value={at}
        onPick={(v) => {
          setShelf(v as DazShelf);
          setMost(PAGE);
        }}
      />
      {entries.length > 20 ? (
        <TextInput
          aria-label="找素材"
          placeholder="找名字或資料夾"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setMost(PAGE);
          }}
        />
      ) : null}
      {/* biome-ignore lint/a11y/useSemanticElements: 一組按鈕，不是表單分組 */}
      <div
        className="grid max-h-[420px] grid-cols-3 gap-2 overflow-y-auto"
        role="group"
        aria-label={at ? SHELF_LABEL[at] : '素材'}
      >
        {list.slice(0, most).map((e) => (
          <button
            key={e.path}
            type="button"
            title={e.path}
            aria-pressed={on(e)}
            disabled={busy}
            onClick={() => pick(e)}
            className="focus-visible:focus-ring flex min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1.5 text-center hover:border-accent disabled:cursor-progress aria-pressed:border-accent aria-pressed:bg-accent-soft"
          >
            <Thumb entry={e} />
            <span className="line-clamp-2 break-words text-xs">{e.label}</span>
          </button>
        ))}
      </div>
      {list.length > most ? (
        <Button size="sm" className="self-start" onClick={() => setMost(most + PAGE)}>
          再顯示 {Math.min(PAGE, list.length - most)} 個
        </Button>
      ) : null}
      {!list.length ? <p className="m-0 text-sm text-muted">這一類找不到。</p> : null}
      <p className="m-0 text-sm text-muted">{S.licence}</p>
    </Section>
  );
}
const PART_LABEL: Record<Shelf, string> = {
  figure: '身體',
  hair: '頭髮',
  wear: '衣服',
  prop: '道具',
};
function Parts() {
  const body = useLive((s) => s.body);
  useLive((s) => s.turn);
  const hidden = tool.use((d) => d.hidden);
  const wears = tool.use((d) => d.wears);
  const puff = tool.use((d) => d.puff);
  if (!body || body.parts.length < 2) return null;
  const daz = body instanceof DazBody;
  return (
    <Section title="身上有什麼" fixed>
      <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="parts">
        {body.parts.map((p) => {
          const off = hidden.includes(p.id);
          return (
            <li key={p.id} className="flex min-w-0 items-center gap-2 text-sm">
              <span className="w-10 flex-none text-muted">{PART_LABEL[p.shelf]}</span>
              <span className={`min-w-0 flex-1 truncate ${off ? 'text-muted line-through' : ''}`}>
                {p.label}
              </span>
              <IconButton
                size="sm"
                label={off ? `顯示${p.label}` : `藏起${p.label}`}
                icon={off ? <EyeOff /> : <Eye />}
                onClick={() =>
                  tool.edit((d) => {
                    d.hidden = off ? d.hidden.filter((x) => x !== p.id) : [...d.hidden, p.id];
                  })
                }
              />
            </li>
          );
        })}
      </ul>
      {daz && wears.length ? (
        <>
          <Field label="衣服放鬆" hint="皮膚從衣服裡穿出來時調大一點。">
            <Slider
              min={0}
              max={20}
              unit="mm"
              value={puff}
              onChange={tool.gesture.live((v: number) =>
                tool.edit((d) => {
                  d.puff = v;
                }),
              )}
              onCommit={tool.gesture.commit}
            />
          </Field>
          <Button
            size="sm"
            icon={<X />}
            className="self-start"
            onClick={() =>
              tool.edit((d) => {
                d.wears = [];
              })
            }
          >
            穿上的全部拿掉
          </Button>
        </>
      ) : null}
    </Section>
  );
}

export function WhoTab() {
  const who = tool.use((d) => d.who);
  const busy = useLive((s) => s.busy);
  const error = useLive((s) => s.error);
  const notes = useLive((s) => s.notes);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="自己的角色"
        fixed
        description="檔案留在這台裝置上讀，不會傳出去。單一的模型檔會記住，下次打開還在；DAZ 的素材太大，下次要再放一次。"
      >
        <FileDrop
          label="拖放 DAZ 的 ZIP，或 .vrm、.glb、.fbx、.obj、.stl、.ply"
          buttonLabel="選擇檔案"
          accept={`.zip,.duf,.dsf,${MODEL_ACCEPT}`}
          multiple
          compact
          mine={false}
          readNow={false}
          filterByAccept={false}
          hint="DAZ 角色的本體和衣服可以一次放好幾個 ZIP。"
          onFiles={(list) => takeFiles(list)}
        />
        <Button
          icon={<FolderOpen />}
          className="self-start"
          disabled={!!busy}
          onClick={() => void pickFolder().then(takeFiles)}
        >
          選 DAZ 素材庫的資料夾
        </Button>
        {busy ? (
          <p className="m-0 text-sm text-muted tabular-nums" role="status">
            {busy}
          </p>
        ) : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}
        {notes.length ? (
          <Notice tone="warning">
            有些東西沒有放上來：
            <ul className="m-0 pl-4">
              {notes.map((n) => (
                <li key={n} className="break-all">
                  {n}
                </li>
              ))}
            </ul>
          </Notice>
        ) : null}
      </Section>
      <FitPanel />
      <DazList />
      <Parts />
      <Section title="附的角色" fixed description="站內「立體捏角色」裡現成的人，先拿來試。">
        <Field label="換一個">
          <Select
            value={who.kind === 'demo' ? who.id : ''}
            placeholder="選一個"
            onValueChange={(id) => tool.edit((d) => setWho(d, { kind: 'demo', id }))}
            options={SAMPLES.map((s) => ({ value: s.id, label: s.name }))}
          />
        </Field>
      </Section>
    </div>
  );
}
