/** Q 版貼圖：一個角色、一整組粗線 Q 版表情貼圖。規格：docs/refactor/specs/chibi-sticker.md */
import { ArrowLeft, ArrowRight, Copy, FlipHorizontal2, Package, Trash2 } from 'lucide-react';
import {
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ROUND_FONT } from '@/core/chibi/caption';
import { makeProp, uid } from '@/core/chibi/character';
import { MOTIONS } from '@/core/chibi/motion';
import * as N from '@/core/chibi/names';
import type * as P from '@/core/chibi/parts';
import { downloadBlob, safeFileName } from '@/core/files';
import { Button, Field, FieldRow, Section } from '@/ui';
import { createChibiFields, nameOptions, THUMB_GRID, ThumbButton } from '@/ui/ChibiFields';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { useToast } from '@/ui/Toast';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { cardClip, cardPicture, sheetPicture, signSpot } from './art';
import {
  type Card,
  type ChibiDoc,
  FRAMES,
  type Frame,
  type FrameId,
  MAX_CARDS,
  MAX_PROPS,
  makeCard,
  SCENES,
  SIZE,
  type Style,
  tool,
} from './model';
import { cardNames, discordPack } from './pack';
import { TEMPLATES } from './presets';
import * as L from './strings';
import { drawCard, drawTemplate } from './thumbs';

const { S } = L;
const F = createDocFields(tool);
const C = createChibiFields(tool, { line: (d) => d.style.line, testId: 'chibi' });
const opts = nameOptions;
const plainCard = makeCard(
  { name: '', mood: {}, frame: 'close', at: { zoom: 78, y: 350 } },
  'plain',
);

/* ---------- 角色 ---------- */
const CharacterTab = () => (
  <div className="flex min-w-0 flex-col gap-4">
    <C.Roll>
      <F.Text
        label="角色的名字"
        hint="存檔時的檔名，不會出現在圖上。"
        maxLength={40}
        {...F.on('name')}
      />
    </C.Roll>
    <C.Samples />
    <C.Part k="shape" />
    <C.Part k="iris" />
    <C.Part k="lash" closed />
    <C.Part k="face" closed />
    <C.Part k="ear" closed />
    <C.Details />
  </div>
);

/* ---------- 顏色與畫風 ---------- */
const onStyle = <K extends keyof Style>(k: K) => ({
  get: (d: ChibiDoc) => d.style[k],
  set: (d: ChibiDoc, v: Style[K]) => {
    d.style[k] = v;
  },
});
function ColorTab() {
  const scene = tool.use((d) => d.style.scene);
  const sheetBack = tool.use((d) => d.style.sheetBack);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <C.Palettes />
      <C.ColorGroups />
      <Section title="線條與白邊" persistKey="chibi-sticker:line">
        <F.Slide label="輪廓線粗細" min={6} max={28} {...onStyle('line')} />
        <F.Slide
          label="貼紙白邊"
          hint="貼在深色背景上時比較清楚。"
          unit="px"
          min={0}
          max={30}
          {...onStyle('edge')}
        />
        <F.Color label="白邊的顏色" {...onStyle('edgeColor')} />
        <F.Slide label="眼睛大小" unit="%" min={70} max={125} {...onStyle('eyeSize')} />
      </Section>
      <Section title="底" persistKey="chibi-sticker:scene">
        <F.Pick label="每一張的底" {...onStyle('scene')} options={opts(SCENES, L.SCENE)} />
        {scene !== 'none' && (
          <FieldRow columns={2}>
            <F.Color label="底色" {...onStyle('back')} />
            {scene !== 'solid' && scene !== 'circle' && (
              <F.Color label="花紋的顏色" {...onStyle('back2')} />
            )}
          </FieldRow>
        )}
        <F.Switch
          label="整組的圖有底色"
          get={(d) => !!d.style.sheetBack}
          set={(d, v) => {
            d.style.sheetBack = v ? '#fff4f7' : '';
          }}
        />
        {sheetBack && <F.Color label="整組的底色" {...onStyle('sheetBack')} />}
      </Section>
    </div>
  );
}

/* ---------- 整組 ---------- */
function SetTab({ i, setId }: { i: number; setId: (id: string) => void }) {
  const a = C.useBase();
  const count = tool.use((d) => d.cards.length);
  const names = tool.use((d) => d.cards.map((c) => c.name).join('\n'));
  const toast = useToast();
  const draws = useMemo(
    () => TEMPLATES.map((t) => (ctx: CanvasRenderingContext2D) => drawTemplate(ctx, a, t)),
    [a],
  );
  const add = (card: Card, at = count) => {
    if (count >= MAX_CARDS) {
      toast({ title: `一組最多 ${MAX_CARDS} 張`, tone: 'warning' });
      return;
    }
    tool.edit((d) => void d.cards.splice(at, 0, card));
    setId(card.id);
  };
  const move = (by: number) =>
    tool.edit((d) => {
      const [c] = d.cards.splice(i, 1);
      if (c) d.cards.splice(i + by, 0, c);
    });
  const has = new Set(names.split('\n'));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`這一張（第 ${i + 1} 張，共 ${count} 張）`} persistKey="chibi-sticker:card">
        <F.Text
          label="名稱"
          hint="檔名會是「角色_名稱」。"
          maxLength={20}
          get={(d) => d.cards[i]?.name ?? ''}
          set={(d, v) => {
            const c = d.cards[i];
            if (c) c.name = v;
          }}
        />
        <div className="grid grid-cols-2 gap-2">
          <Button icon={<ArrowLeft />} disabled={i === 0} onClick={() => move(-1)}>
            往前移
          </Button>
          <Button icon={<ArrowRight />} disabled={i >= count - 1} onClick={() => move(1)}>
            往後移
          </Button>
          <Button
            icon={<Copy />}
            onClick={() => {
              const c = structuredClone(tool.now().cards[i]!);
              add({ ...c, id: uid(), props: c.props.map((p) => ({ ...p, id: uid() })) }, i + 1);
            }}
          >
            複製一張
          </Button>
          <Button
            icon={<Trash2 />}
            disabled={count < 2}
            onClick={() => tool.edit((d) => void d.cards.splice(i, 1))}
          >
            刪掉這張
          </Button>
        </div>
      </Section>
      <Section title="從範本加一張" persistKey="chibi-sticker:templates">
        <Button
          disabled={TEMPLATES.every((t) => has.has(t.name)) || count >= MAX_CARDS}
          onClick={() =>
            tool.edit((d) => {
              for (const t of TEMPLATES)
                if (!has.has(t.name) && d.cards.length < MAX_CARDS) d.cards.push(makeCard(t));
            })
          }
        >
          還沒有的全部加進來
        </Button>
        <ul className={THUMB_GRID} data-testid="chibi-templates">
          {TEMPLATES.map((t, n) => (
            <li key={t.name} className="min-w-0">
              <ThumbButton label={t.name} draw={draws[n]!} onClick={() => add(makeCard(t))} />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

/* ---------- 表情 ---------- */
function MoodTab({ i }: { i: number }) {
  const toast = useToast();
  const onFrame = <K extends keyof Frame>(k: K) => ({
    get: (d: ChibiDoc) => (d.cards[i] ?? plainCard).frame[k],
    set: (d: ChibiDoc, v: Frame[K]) => {
      const c = d.cards[i];
      if (c) c.frame[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <C.Moods get={(d) => d.cards[i]?.mood} />
      <C.Pose get={(d) => d.cards[i]} />
      <Section
        title="動作"
        description="整組一起動，看「動起來」。"
        persistKey="chibi-sticker:motion"
      >
        <F.Pick
          label="這一張怎麼動"
          get={(d) => d.cards[i]?.motion ?? 'none'}
          set={(d, v) => {
            const c = d.cards[i];
            if (c) c.motion = v;
          }}
          options={opts(MOTIONS, N.MOTION)}
        />
        <F.Slide
          label="快慢"
          hint="整組一起改。"
          unit="%"
          min={50}
          max={200}
          {...onStyle('speed')}
        />
        <F.Slide
          label="幅度"
          hint="整組一起改。"
          unit="%"
          min={0}
          max={200}
          {...onStyle('power')}
        />
      </Section>
      <Section title="構圖" persistKey="chibi-sticker:frame">
        <Field label="拍多近">
          <div className="grid grid-cols-4 gap-1.5">
            {(Object.keys(FRAMES) as FrameId[]).map((f) => (
              <Button
                key={f}
                size="sm"
                onClick={() =>
                  tool.edit((d) => {
                    const c = d.cards[i];
                    if (c) Object.assign(c.frame, FRAMES[f]);
                  })
                }
              >
                {L.FRAME[f]}
              </Button>
            ))}
          </div>
        </Field>
        <F.Slide label="放大" unit="%" min={30} max={220} {...onFrame('zoom')} />
        <F.Slide label="歪頭" unit="°" min={-60} max={60} {...onFrame('tilt')} />
        <F.Slide
          label="轉頭"
          hint="負數往左看，正數往右看。"
          min={-100}
          max={100}
          {...onFrame('turn')}
        />
        <FieldRow columns={2}>
          <F.Num label="左右" unit="px" min={0} max={SIZE} {...onFrame('x')} />
          <F.Num label="上下" unit="px" min={0} max={SIZE} {...onFrame('y')} />
        </FieldRow>
        <div className="grid grid-cols-2 gap-2">
          <Button
            icon={<FlipHorizontal2 />}
            onClick={() => tool.edit((d) => onFrame('mirror').set(d, !onFrame('mirror').get(d)))}
          >
            左右翻轉
          </Button>
          <Button
            onClick={() => {
              tool.edit((d) => {
                const f = { ...(d.cards[i]?.frame ?? plainCard.frame) };
                for (const c of d.cards) c.frame = { ...f };
              });
              toast({ title: '整組的構圖都一樣了', tone: 'success' });
            }}
          >
            套用到整組
          </Button>
        </div>
      </Section>
    </div>
  );
}

/* ---------- 字與小東西 ---------- */
function WordTab({ i, id, setId }: { i: number; id: string | null; setId: (v: string) => void }) {
  const card = tool.use((d) => d.cards[i]) ?? plainCard;
  const n = pickedIndex(card.props, id);
  const p = card.props[n];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <C.Words
        get={(d) => d.cards[i]?.caption}
        now={card.caption}
        extra={
          card.pose === 'sign' && (
            <Button
              onClick={() =>
                tool.edit((d) => {
                  const c = d.cards[i];
                  if (c)
                    Object.assign(c.caption, signSpot(c), {
                      style: 'plain',
                      rotate: 0,
                      vertical: false,
                    });
                })
              }
            >
              寫在牌子上
            </Button>
          )
        }
      />
      <Section title="小東西" persistKey="chibi-sticker:props">
        <PickList
          aria-label="小東西"
          items={card.props}
          selectedId={p?.id ?? null}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              const c = d.cards[i];
              if (c) fn(c.props);
            })
          }
          create={() =>
            makeProp('heart', {
              x: card.props.length % 2 ? 96 : 546,
              y: 110 + Math.floor(card.props.length / 2) * 110,
            })
          }
          name={(x) => N.PROP[x.kind]}
          max={MAX_PROPS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有小東西。"
        />
      </Section>
      {p && <C.PropPart get={(d) => d.cards[i]?.props[n]} now={p} />}
    </div>
  );
}

/* ---------- 匯出：Discord ---------- */
function DiscordPack() {
  const count = tool.use((d) => d.cards.length);
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  const run = async (moving: boolean) => {
    const c = new AbortController();
    stop.current = c;
    setBusy('準備中');
    try {
      const d = tool.now();
      const r = await discordPack(d, moving, {
        signal: c.signal,
        onProgress: (done, total) => setBusy(`${done}／${total}`),
      });
      const name = `${safeFileName(d.name.trim() || S.name)}-Discord${moving ? '動態' : ''}貼圖.zip`;
      downloadBlob(r.blob, name);
      toast(
        r.heavy.length
          ? {
              title: `${r.heavy.length} 張超過 512 KB，Discord 不收`,
              description: r.heavy.join('、'),
              tone: 'warning',
            }
          : { title: `已下載 ${name}`, tone: 'success' },
      );
    } catch (e) {
      if (!c.signal.aborted)
        toast({
          title: '打包失敗',
          description: e instanceof Error ? e.message : undefined,
          tone: 'danger',
        });
    } finally {
      setBusy(null);
    }
  };
  return (
    <Section
      title="Discord 貼圖"
      description="320 × 320、每張 512 KB 以內，可以直接上傳到伺服器。"
      persistKey="chibi-sticker:discord"
    >
      <div className="grid gap-2">
        <Button
          icon={<Package />}
          disabled={!!busy}
          data-testid="chibi-discord"
          onClick={() => void run(false)}
        >
          {`${count} 張不動的（ZIP）`}
        </Button>
        <Button
          icon={<Package />}
          disabled={!!busy}
          data-testid="chibi-discord-moving"
          onClick={() => void run(true)}
        >
          {`${count} 張會動的（ZIP）`}
        </Button>
        {busy && (
          <Button onClick={() => stop.current?.abort()} data-testid="chibi-discord-stop">
            {`取消（${busy}）`}
          </Button>
        )}
      </div>
    </Section>
  );
}

/* ---------- 預覽下面的縮圖列 ---------- */
function Strip({ i, setId }: { i: number; setId: (id: string) => void }) {
  const d = useDeferredValue(tool.use((v) => v));
  const { look, colors, style, cards } = d;
  return (
    <ul
      aria-label="整組貼圖"
      data-testid="chibi-strip"
      className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-1.5 p-0"
    >
      {cards.map((c, n) => (
        <li key={c.id} className="min-w-0">
          <StripItem
            card={c}
            look={look}
            colors={colors}
            style={style}
            pressed={n === i}
            label={c.name || `第 ${n + 1} 張`}
            setId={setId}
          />
        </li>
      ))}
    </ul>
  );
}
function StripItem({
  card,
  look,
  colors,
  style,
  pressed,
  label,
  setId,
}: {
  card: Card;
  look: P.Look;
  colors: P.Colors;
  style: Style;
  pressed: boolean;
  label: string;
  setId: (id: string) => void;
}): ReactNode {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => drawCard(ctx, { look, colors }, card, style),
    [look, colors, card, style],
  );
  return <ThumbButton label={label} draw={draw} pressed={pressed} onClick={() => setId(card.id)} />;
}

const PERSON = '#person';
const WORDS = '#words';
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [cardId, setCardId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const i = pickedIndex(live.cards, cardId);
  const card = live.cards[i]!;
  const shown = d.cards[pickedIndex(d.cards, cardId)]!;
  const fonts = usePictureFonts([[ROUND_FONT, 400]], d.cards.map((c) => c.caption.text).join(''));
  const { frame, caption } = card;
  const rows = caption.text.split('\n');
  const long = Math.max(...rows.map((r) => [...r].length)) * caption.size;
  const [w, h] = caption.vertical
    ? [rows.length * caption.size * 1.2, long]
    : [long, rows.length * caption.size * 1.2];
  const head = Math.min(560, 5 * frame.zoom);
  const overlay = (
    <PictureHandles
      label="位置"
      width={SIZE}
      height={SIZE}
      selectedId={picked}
      onSelect={setPicked}
      gesture={tool.gesture}
      onMove={(id, x, y) =>
        tool.edit((v) => {
          const c = v.cards[i];
          const at =
            id === PERSON
              ? c?.frame
              : id === WORDS
                ? c?.caption
                : c?.props.find((p) => p.id === id);
          if (at) Object.assign(at, { x, y });
        })
      }
      items={[
        { id: PERSON, label: '人物', x: frame.x, y: frame.y, w: head, h: head },
        ...card.props.map((p, n) => ({
          id: p.id,
          label: `${N.PROP[p.kind]} ${n + 1}`,
          x: p.x,
          y: p.y,
          w: p.size,
          h: p.size,
        })),
        ...(caption.text.trim()
          ? [
              {
                id: WORDS,
                label: '字',
                x: caption.x,
                y: caption.y,
                w: Math.max(60, w),
                h: Math.max(40, h),
              },
            ]
          : []),
      ]}
    />
  );
  const { look, colors, style } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const clip = useMemo(
    () => cardClip({ look, colors }, shown, style),
    [look, colors, shown, style, fonts],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const views = useMemo(() => {
    const names = cardNames(d);
    const at = d.cards.indexOf(shown);
    return [
      {
        value: 'one',
        label: '這一張',
        name: names[at],
        picture: () => cardPicture({ look, colors }, shown, style),
      },
      {
        value: 'sheet',
        label: '整組',
        name: safeFileName(`${d.name.trim() || S.name}_整組`),
        picture: () => sheetPicture(d),
      },
    ];
  }, [d, look, colors, shown, style, fonts]);
  const choose = (id: string) => {
    setCardId(id);
    setPicked(null);
  };
  return (
    <PictureToolShell
      tool={tool}
      id="chibi"
      name={S.name}
      title={cardNames(d)[d.cards.indexOf(shown)] ?? S.name}
      usage={S.usage}
      start="one"
      tabs={[
        { value: 'who', label: '角色', content: <CharacterTab /> },
        {
          value: 'hair',
          label: '頭髮',
          content: (
            <div className="flex min-w-0 flex-col gap-4">
              <C.Part k="bangs" />
              <C.Part k="backHair" />
              <C.Part k="side" />
              <C.Part k="top" closed />
              <C.Part k="shine" closed />
            </div>
          ),
        },
        {
          value: 'wear',
          label: '穿戴',
          content: (
            <div className="flex min-w-0 flex-col gap-4">
              <C.Part k="clothes" />
              <C.Part k="hat" />
              <C.Part k="horn" closed />
              <C.Part k="gear" closed />
              <C.Part k="glasses" closed />
              <C.Part k="neck" closed />
              <C.Part k="behind" closed />
            </div>
          ),
        },
        { value: 'color', label: '顏色', content: <ColorTab /> },
        { value: 'set', label: '整組', content: <SetTab i={i} setId={choose} /> },
        { value: 'mood', label: '表情', content: <MoodTab i={i} /> },
        { value: 'words', label: '字', content: <WordTab i={i} id={picked} setId={setPicked} /> },
      ]}
      views={views.map((v) => (v.value === 'one' ? { ...v, overlay } : v))}
      motion={{ label: '動起來', clip }}
      strip={<Strip i={i} setId={choose} />}
      bundle={{
        label: `整組 ${d.cards.length} 張（ZIP）`,
        pictures: () => {
          const names = cardNames(d);
          return [
            ...d.cards.map((c, n) => ({ name: names[n]!, picture: cardPicture(d, c, d.style) })),
            { name: safeFileName(`${d.name.trim() || S.name}_整組`), picture: sheetPicture(d) },
          ];
        },
      }}
      output={<DiscordPack />}
    />
  );
}
