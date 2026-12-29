/** 載入自己下載的髮型與服裝：讀進來、挑哪幾塊、調大小與顏色；附可以下載的地方。 */
import { ExternalLink, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import {
  Button,
  buttonClass,
  Chips,
  Field,
  FileDrop,
  IconButton,
  Notice,
  ProgressBar,
  Section,
  useConfirm,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { ImageChoice } from '@/ui/ImageChoice';
import {
  type Avatar,
  CLOTH_SLOTS,
  type ClothSlot,
  MAX_OWN,
  OWN_LIMITS,
  type OwnHair,
  type OwnWear,
} from './avatar';
import { type AvatarDoc, tool } from './model';
import { LOOKS, type Look, lookOf, type Use } from './pieces/builtin';
import { SOURCES } from './pieces/links';
import { rawOf } from './pieces/now';
import { newHair, newWear, partsFor } from './pieces/pick';
import {
  dropPiece,
  openPiece,
  type Piece,
  shelfNow,
  takePiece,
  useShelf,
  wornPieces,
} from './pieces/shelf';
import { PIN_AT, type PinAt } from './pieces/wear';
import { SLOT_LABEL } from './strings';
import { thumbUrl } from './thumbs';

const F = createDocFields(tool);
const ACCEPT = '.vrm,.glb,.gltf,.fbx,.obj';
const PIN_LABEL: Record<PinAt, string> = {
  head: '頭',
  chest: '胸口與背',
  hips: '腰',
  handL: '左手',
  handR: '右手',
  footL: '左腳',
  footR: '右腳',
};
const isOn = (a: Avatar, use: Use, id: string) =>
  use === 'hair' ? a.own.hair?.file === id : a.own.wear.some((w) => w.file === id);

/** 最後按的是哪一個：連按兩個時，先按的那個比較晚下載完也不要蓋掉後按的 */
const latest: Record<Use, string> = { hair: '', wear: '' };
/** 戴上、穿上；檔案還沒打開就先打開 */
async function putOn(use: Use, piece: Pick<Piece, 'id' | 'name'>): Promise<void> {
  latest[use] = piece.id;
  await openPiece(piece.id, true);
  if (latest[use] !== piece.id) return;
  const raw = rawOf(piece.id);
  if (!raw) return;
  tool.edit((d) => {
    const { own } = d.now;
    /* 內建的整套服裝一次穿一套：換一套時前一套脫掉 */
    if (use === 'wear' && lookOf(piece.id))
      own.wear = own.wear.filter((w) => w.file === piece.id || !lookOf(w.file));
    if (use === 'hair') own.hair = newHair(raw, piece.name);
    else if (!isOn(d.now, 'wear', piece.id) && own.wear.length < MAX_OWN) {
      const made = newWear(raw, piece.name);
      own.wear.push(lookOf(piece.id) ? { ...made, off: [...CLOTH_SLOTS] } : made);
    }
  });
}
const takeOff = (use: Use, id: string) => {
  latest[use] = '';
  tool.edit((d) => {
    if (use === 'hair') d.now.own.hair = null;
    else d.now.own.wear = d.now.own.wear.filter((w) => w.file !== id);
  });
};

/** 檔案自己寫的作者與條件 */
export function TermsLine({ piece }: { piece: Piece }) {
  const { terms } = piece;
  if (!terms) return <>檔案裡沒有寫使用條件，公開前請看下載那一頁的說明。</>;
  return (
    <>
      {terms.authors.length ? `作者：${terms.authors.join('、')}。` : ''}
      {terms.notes.length ? `使用條件：${terms.notes.join('；')}。` : '檔案沒有特別的限制。'}
      {terms.url ? (
        <a className="ml-1 underline" href={terms.url} target="_blank" rel="noreferrer">
          看全文
        </a>
      ) : null}
    </>
  );
}

function Row({ piece, use }: { piece: Piece; use: Use }) {
  const on = tool.use((d) => isOn(d.now, use, piece.id));
  const full = tool.use((d) => use === 'wear' && d.now.own.wear.length >= MAX_OWN);
  const state = useShelf((s) => s.state[piece.id]);
  const confirm = useConfirm();
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-md border border-border p-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm text-fg">{piece.name}</span>
        <Button
          size="sm"
          pressed={on}
          disabled={state === 'busy' || state === 'failed' || (full && !on)}
          onClick={() => (on ? takeOff(use, piece.id) : void putOn(use, piece))}
        >
          {state === 'busy'
            ? '打開中'
            : use === 'hair'
              ? on
                ? '戴著'
                : '戴上'
              : on
                ? '穿著'
                : '穿上'}
        </Button>
        <IconButton
          size="sm"
          label={`從這個瀏覽器刪掉「${piece.name}」`}
          icon={<Trash2 />}
          onClick={async () => {
            const ok = await confirm({
              title: `刪掉「${piece.name}」？`,
              description: '只刪掉存在這個瀏覽器裡的那一份；要再用時，重新選一次檔案就好。',
              confirmLabel: '刪掉',
              danger: true,
            });
            if (!ok) return;
            tool.edit((d) => {
              if (d.now.own.hair?.file === piece.id) d.now.own.hair = null;
              d.now.own.wear = d.now.own.wear.filter((w) => w.file !== piece.id);
            });
            await dropPiece(piece.id);
          }}
        />
      </div>
      {state === 'failed' ? (
        <p className="m-0 text-xs text-warning">存著的檔案打不開，請刪掉再載入一次。</p>
      ) : null}
      <p className="m-0 text-xs text-muted">
        <TermsLine piece={piece} />
      </p>
    </div>
  );
}
/** 檔案裡有好幾塊時挑要哪幾塊 */
function PartPick({
  file,
  use,
  parts,
  onChange,
}: {
  file: string;
  use: Use;
  parts: readonly string[];
  onChange: (parts: string[]) => void;
}) {
  const raw = rawOf(file);
  const list = raw ? partsFor(raw, use) : [];
  if (list.length < 2) return null;
  return (
    <Field label="要用哪幾塊" hint="不要的點一下就拿掉。">
      <Chips
        aria-label="要用哪幾塊"
        items={list.map((p) => ({ value: p.id, label: p.label }))}
        values={parts}
        onPick={(id) =>
          onChange(parts.includes(id) ? parts.filter((p) => p !== id) : [...parts, id])
        }
      />
    </Field>
  );
}
const cm = { step: 0.1, unit: '公分' } as const;
const [MOVE_LO, MOVE_HI] = OWN_LIMITS.move;

function HairFit({ hair }: { hair: OwnHair }) {
  const f = <K extends keyof OwnHair>(k: K) => ({
    get: (d: AvatarDoc) => (d.now.own.hair ?? hair)[k],
    set: (d: AvatarDoc, v: OwnHair[K]) => {
      if (d.now.own.hair) d.now.own.hair[k] = v;
    },
  });
  return (
    <>
      <PartPick
        file={hair.file}
        use="hair"
        parts={hair.parts}
        onChange={(parts) =>
          tool.edit((d) => {
            if (d.now.own.hair) d.now.own.hair.parts = parts;
          })
        }
      />
      <F.Slide
        label="大小"
        min={OWN_LIMITS.size[0]}
        max={OWN_LIMITS.size[1]}
        unit="%"
        {...f('size')}
      />
      <F.Slide label="往上" min={MOVE_LO} max={MOVE_HI} {...cm} {...f('up')} />
      <F.Slide label="往前" min={MOVE_LO} max={MOVE_HI} {...cm} {...f('forward')} />
      <F.Slide
        label="左右轉"
        hint="臉沒有朝前面時再轉。"
        min={-180}
        max={180}
        unit="°"
        {...f('turn')}
      />
      <F.Slide label="瀏海往上收" min={0} max={100} unit="%" {...f('bangs')} />
      <F.Switch label="換成下面選的髮色" {...f('dye')} />
      <F.Switch label="內建的頭髮也留著" {...f('both')} />
    </>
  );
}
function WearFit({ wear }: { wear: OwnWear }) {
  const of = (d: AvatarDoc) => d.now.own.wear.find((w) => w.file === wear.file);
  const f = <K extends keyof OwnWear>(k: K) => ({
    get: (d: AvatarDoc) => (of(d) ?? wear)[k],
    set: (d: AvatarDoc, v: OwnWear[K]) => {
      const w = of(d);
      if (w) w[k] = v;
    },
  });
  const pin = <K extends keyof OwnWear['pin']>(k: K) => ({
    get: (d: AvatarDoc) => (of(d) ?? wear).pin[k],
    set: (d: AvatarDoc, v: OwnWear['pin'][K]) => {
      const w = of(d);
      if (w) w.pin[k] = v;
    },
  });
  const boned = !!rawOf(wear.file)?.joints.length;
  const [lo, hi] = OWN_LIMITS.place;
  return (
    <div className="flex min-w-0 flex-col gap-3 border-t border-border pt-3">
      <p className="m-0 truncate text-sm font-medium text-fg">{wear.name}</p>
      <PartPick
        file={wear.file}
        use="wear"
        parts={wear.parts}
        onChange={(parts) => tool.edit((d) => f('parts').set(d, parts))}
      />
      {boned ? (
        <>
          <F.Slide
            label="寬鬆"
            min={OWN_LIMITS.fit[0]}
            max={OWN_LIMITS.fit[1]}
            unit="%"
            {...f('fit')}
          />
          <F.Slide label="往上" min={MOVE_LO} max={MOVE_HI} {...cm} {...f('up')} />
        </>
      ) : (
        <>
          <Notice tone="info">
            這個檔案沒有骨架，整件會固定在一個地方，適合背包、帽子、道具。
          </Notice>
          <F.Pick
            label="固定在"
            {...pin('at')}
            options={PIN_AT.map((value) => ({ value, label: PIN_LABEL[value] }))}
          />
          <F.Slide
            label="大小"
            min={OWN_LIMITS.pin[0]}
            max={OWN_LIMITS.pin[1]}
            {...cm}
            {...pin('size')}
          />
          <F.Slide label="左右" min={lo} max={hi} {...cm} {...pin('x')} />
          <F.Slide label="上下" min={lo} max={hi} {...cm} {...pin('y')} />
          <F.Slide label="前後" min={lo} max={hi} {...cm} {...pin('z')} />
          <F.Slide label="左右轉" min={-180} max={180} unit="°" {...pin('turn')} />
        </>
      )}
      <F.Switch
        label="換顏色"
        get={(d) => (of(d) ?? wear).dye !== ''}
        set={(d, v) => f('dye').set(d, v ? d.now.cloth.top.main : '')}
      />
      {wear.dye ? <F.Color label="換成" {...f('dye')} /> : null}
      <Field label="脫掉內建的" hint="點一下可以穿回來。">
        <Chips
          aria-label="脫掉內建的"
          items={CLOTH_SLOTS.map((value) => ({ value, label: SLOT_LABEL[value] }))}
          values={wear.off}
          onPick={(v) =>
            tool.edit((d) => {
              const s = v as ClothSlot;
              const w = of(d);
              if (w) w.off = w.off.includes(s) ? w.off.filter((o) => o !== s) : [...w.off, s];
            })
          }
        />
      </Field>
    </div>
  );
}

function Links({ use }: { use: Use }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="m-0 text-sm font-medium text-fg">可以下載的地方</p>
      {SOURCES.filter((s) => s.kind === use).map((s) => (
        <div key={s.id} className="flex min-w-0 flex-col gap-1 rounded-md bg-surface-2 p-2">
          <a
            className={`${buttonClass('secondary', 'sm')} self-start`}
            href={s.url}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink aria-hidden className="size-4" />
            {s.name}
          </a>
          <p className="m-0 text-xs text-fg">{s.what}。</p>
          <p className="m-0 text-xs text-muted">
            {s.pick}。授權：{s.license}。
          </p>
        </div>
      ))}
    </div>
  );
}
const WORDS: Record<Use, { title: string; button: string; none: string; tip: ReactNode }> = {
  hair: {
    title: '載入髮型檔',
    button: '選擇髮型檔',
    none: '這個檔案裡沒有找到頭髮，可以到「衣服」分頁穿它的衣服。',
    tip: '可以放整個角色的 VRM，只會拿它的頭髮。',
  },
  wear: {
    title: '載入服裝檔',
    button: '選擇服裝檔',
    none: '這個檔案裡沒有找到衣服，可以到「頭髮」分頁戴它的頭髮。',
    tip: '可以放整個角色的 VRM，只會拿它的衣服，再照現在的身材改大小。',
  },
};
const NONE = 'none';
const LOOK_WORDS: Record<Use, { title: string; none: string; tip: string }> = {
  hair: {
    title: '整頂髮型',
    none: '不用',
    tip: '戴上以後，下面自己搭的髮型先收起來。',
  },
  wear: {
    title: '整套服裝',
    none: '不穿',
    tip: '穿上以後，蓋到的內建衣服先脫掉；鞋子、襪子可以單獨拿掉。',
  },
};
/** 內建的整頂髮型、整套服裝：頭髮、衣服分頁最上面 */
export function LookPick({ use }: { use: Use }) {
  const hair = tool.use((d) => d.now.own.hair);
  const wear = tool.use((d) => d.now.own.wear);
  const state = useShelf((s) => s.state);
  const [want, setWant] = useState<Look | null>(null);
  const on = use === 'hair' ? hair : wear.find((w) => lookOf(w.file));
  const now = on ? lookOf(on.file) : undefined;
  const full = use === 'wear' && !now && wear.length >= MAX_OWN;
  const w = LOOK_WORDS[use];
  const look = want ?? now;
  const status = look && state[look.id];
  return (
    <Section title={w.title} persistKey={`avatar-studio:look-${use}`} summary={now?.name}>
      <ImageChoice
        label={w.title}
        value={(want ?? now)?.id ?? NONE}
        options={[
          { value: NONE, label: w.none },
          ...LOOKS.filter((l) => l.use === use).map((l) => ({
            value: l.id,
            label: l.name,
            image: thumbUrl('look', l.id.replace('vroid-', '')),
          })),
        ]}
        onChange={async (id) => {
          const pick = lookOf(id);
          if (pick && full) return;
          setWant(pick ?? null);
          if (pick) await putOn(use, pick);
          else {
            latest[use] = '';
            if (now) takeOff(use, now.id);
          }
          /* 下載不了就留著選的那一個，才看得到是哪一個失敗 */
          if (shelfNow().state[id] !== 'failed') setWant((v) => (v === pick ? null : v));
        }}
      />
      {full ? (
        <Notice tone="info">已經穿了 {MAX_OWN} 個載入的檔案，先脫掉一個才能換整套服裝。</Notice>
      ) : null}
      {status === 'busy' ? <ProgressBar label={`正在下載「${look?.name}」`} value={null} /> : null}
      {look && status === 'failed' ? (
        <Notice
          tone="warning"
          action={
            <Button
              size="sm"
              onClick={async () => {
                await putOn(use, look);
                if (shelfNow().state[look.id] === 'ready') setWant(null);
              }}
            >
              再試一次
            </Button>
          }
        >
          「{look.name}」下載不了，請看看網路有沒有連上。
        </Notice>
      ) : null}
      <p className="m-0 text-xs text-muted">{w.tip}</p>
      {use === 'hair' && now && hair && status === 'ready' ? <HairFit hair={hair} /> : null}
      {use === 'wear' && now && status === 'ready'
        ? wear.filter((v) => v.file === now.id).map((v) => <WearFit key={v.file} wear={v} />)
        : null}
    </Section>
  );
}
/** 自己下載的檔案 */
export function OwnPieces({ use }: { use: Use }) {
  const { list, reading, note } = useShelf();
  const ownHair = tool.use((d) => d.now.own.hair);
  const hair = ownHair && !lookOf(ownHair.file) ? ownHair : null;
  const wear = tool.use((d) => d.now.own.wear).filter((w) => !lookOf(w.file));
  const state = useShelf((s) => s.state);
  const known = useShelf((s) => s.known);
  const w = WORDS[use];
  const mine = list.filter((p) => p[use]);
  const worn = use === 'hair' ? (hair ? [hair] : []) : wear;
  const gone = known ? worn.filter((o) => !list.some((p) => p.id === o.file)) : [];
  return (
    <Section
      title={w.title}
      persistKey={`avatar-studio:own-${use}`}
      defaultOpen={false}
      summary={worn.length ? worn.map((o) => o.name).join('、') : '用自己下載的'}
    >
      {gone.map((o) => (
        <Notice
          key={o.file}
          tone="warning"
          action={
            <Button size="sm" onClick={() => takeOff(use, o.file)}>
              不用了
            </Button>
          }
        >
          這個瀏覽器裡沒有「{o.name}」，先照內建的畫；要用的話，再載入一次檔案。
        </Notice>
      ))}
      {mine.map((p) => (
        <Row key={p.id} piece={p} use={use} />
      ))}
      {reading ? (
        <ProgressBar label={`正在讀「${reading}」`} value={null} />
      ) : (
        <FileDrop
          accept={ACCEPT}
          filterByAccept={false}
          paste="off"
          compact
          label="把 VRM、GLB、FBX 檔拖到這裡"
          buttonLabel={w.button}
          onFiles={async ([f]) => {
            const got = f && (await takePiece(f));
            if (!got) return;
            if (got.piece[use]) await putOn(use, got.piece);
            else if (!shelfNow().note) useShelf.setState({ note: w.none });
          }}
        />
      )}
      {note ? <Notice tone="warning">{note}</Notice> : null}
      <p className="m-0 text-xs text-muted">{w.tip}檔案只存在這個瀏覽器裡，不會上傳。</p>
      {use === 'hair' && hair && state[hair.file] === 'ready' ? <HairFit hair={hair} /> : null}
      {use === 'wear'
        ? wear
            .filter((v) => state[v.file] === 'ready')
            .map((v) => <WearFit key={v.file} wear={v} />)
        : null}
      <Links use={use} />
    </Section>
  );
}
/** 正在用的載入檔案（匯出時要提醒使用條件） */
export function useWornPieces(): Piece[] {
  useShelf();
  return wornPieces(tool.use((d) => d.now));
}
