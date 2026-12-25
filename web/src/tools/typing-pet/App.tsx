/** 打字桌寵：跟著打字的桌面小角色，匯出成 Typing Pet 用的圖包、網頁版、OBS 版。規格：docs/refactor/specs/typing-pet.md */
import { ArrowLeft, ArrowRight, Copy, Keyboard, Trash2 } from 'lucide-react';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createAssetStore, useAssetBitmaps } from '@/core/assets';
import { ROUND_FONT } from '@/core/chibi/caption';
import { makeProp, uid } from '@/core/chibi/character';
import { clipSeconds, MOTIONS, pulse } from '@/core/chibi/motion';
import * as N from '@/core/chibi/names';
import { drawPicture, type Picture } from '@/core/vector';
import { Button, Field, FieldRow, Notice, Section } from '@/ui';
import { createChibiFields, nameOptions, ThumbButton } from '@/ui/ChibiFields';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { Segmented } from '@/ui/Segmented';
import { Tabs } from '@/ui/Tabs';
import { ThumbChoice } from '@/ui/ThumbChoice';
import { useToast } from '@/ui/Toast';
import { usePictureFonts } from '@/ui/usePictureFonts';
import {
  actClip,
  actPainter,
  actPicture,
  type Bitmaps,
  bodyAt,
  NO_BITMAPS,
  SCALE,
  STILL_AT,
  sheetPicture,
  typingClip,
} from './art';
import { ExportTab } from './ExportTab';
import { ITEM_COLOR } from './items';
import { asTrigger, COMMON_KEYS, codeName, keyLabel } from './keys';
import {
  type Act,
  applySample,
  applySet,
  furOf,
  H,
  type Item,
  imageIds,
  isState,
  MAX_ITEMS,
  MAX_PROPS,
  MAX_REACTIONS,
  makeAct,
  makeItem,
  type PetDoc,
  reactionsOf,
  STATES,
  sameKeys,
  TOOL_ID,
  tool,
  W,
} from './model';
import { petConfig, petName } from './pack';
import * as P from './parts';
import { mountPet, petCss } from './player';
import { REACTIONS, SAMPLES, SETS } from './presets';
import * as L from './strings';
import { drawAct, drawDesk, drawItem, LEFT, REST, TH, TW } from './thumbs';

const { S } = L;
const F = createDocFields(tool);
const C = createChibiFields(tool, { line: (d) => d.style.line, testId: 'pet' });
const assets = createAssetStore(TOOL_ID);
const files = docAssets(tool, assets, imageIds);
const opts = nameOptions;
const Pics = createContext<Bitmaps>(NO_BITMAPS);
const WIDE_GRID = 'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2 p-0';
const PLAIN = makeAct({ name: '' }, 'none');

/** 縮圖用的文件：晚一點才重畫；pick 裡把自己這個選單的那一項蓋掉，選了之後才不用整排重畫 */
function useThumbDoc(pick: (d: PetDoc) => Partial<PetDoc>): PetDoc {
  const text = useDeferredValue(
    tool.use((d) => JSON.stringify({ ...d, acts: [], name: '', play: 0, pack: 0, ...pick(d) })),
  );
  return useMemo(() => JSON.parse(text) as PetDoc, [text]);
}
const none = {};
/** 縮圖選單；change 是換上那個選項的樣子 */
function Choice<V extends string>({
  title,
  k,
  list,
  names,
  get,
  set,
  pick = () => none,
  change,
  act = REST,
  draw = drawAct,
  closed,
  children,
}: {
  title: string;
  k: string;
  list: readonly V[];
  names: Record<V, string>;
  get: (d: PetDoc) => V;
  set: (d: PetDoc, v: V) => void;
  pick?: (d: PetDoc) => Partial<PetDoc>;
  change: (d: PetDoc, v: V) => PetDoc;
  act?: Act;
  draw?: typeof drawAct;
  closed?: boolean;
  children?: ReactNode;
}) {
  const base = useThumbDoc(pick);
  const pics = useContext(Pics);
  const value = tool.use(get);
  // biome-ignore lint/correctness/useExhaustiveDependencies: change 每次都一樣，只看資料
  const paint = useCallback(
    (ctx: CanvasRenderingContext2D, v: V) => draw(ctx, change(base, v), act, pics),
    [base, pics, act, draw],
  );
  return (
    <Section
      title={title}
      persistKey={`typing-pet:${k}`}
      defaultOpen={!closed}
      summary={names[value]}
    >
      <ThumbChoice
        aria-label={title}
        value={value}
        onValueChange={(v) => tool.edit((d) => void set(d as PetDoc, v))}
        draw={paint}
        thumbWidth={TW}
        thumbHeight={TH}
        animate={false}
        minItemWidth={96}
        options={opts(list, names)}
      />
      {children}
    </Section>
  );
}

/* ---------- 角色 ---------- */
function Samples() {
  const line = useDeferredValue(tool.use((d) => d.style.line));
  const draws = useMemo(
    () =>
      SAMPLES.map((s) => {
        const d = tool.initial();
        d.style.line = line;
        applySample(d, s);
        return (ctx: CanvasRenderingContext2D) => drawAct(ctx, d, REST, NO_BITMAPS);
      }),
    [line],
  );
  return (
    <Section
      title="整套範例"
      description="換掉角色與桌面，做好的反應會留著。"
      persistKey="typing-pet:samples"
    >
      <ul className={WIDE_GRID} data-testid="pet-samples">
        {SAMPLES.map((s, i) => (
          <li key={s.name} className="min-w-0">
            <ThumbButton
              label={s.name}
              draw={draws[i]!}
              width={TW}
              height={TH}
              onClick={() => tool.edit((d) => applySample(d as PetDoc, s))}
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}
const onPicture = <K extends keyof PetDoc['picture']>(k: K) => ({
  get: (d: PetDoc) => d.picture[k],
  set: (d: PetDoc, v: PetDoc['picture'][K]) => {
    d.picture[k] = v;
  },
});
const onHands = <K extends keyof PetDoc['hands']>(k: K) => ({
  get: (d: PetDoc) => d.hands[k],
  set: (d: PetDoc, v: PetDoc['hands'][K]) => {
    d.hands[k] = v;
  },
});
const onFur = (k: 'fur' | 'belly' | 'patch' | 'nose') => ({
  get: (d: PetDoc) => d.critter[k],
  set: (d: PetDoc, v: string) => {
    d.critter[k] = v;
  },
});
const critterThumb = (d: PetDoc, kind: P.CritterId): PetDoc => ({
  ...d,
  critter: { ...d.critter, kind, ...furOf(kind) },
});
function CharacterTab() {
  const source = tool.use((d) => d.source);
  const ref = tool.use((d) => d.picture.ref);
  const hand = tool.use((d) => d.hands.color);
  const sleeve = tool.use((d) => d.hands.sleeve);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="誰在打字" persistKey="typing-pet:source">
        <F.Text
          label="桌寵的名字"
          hint="存檔時的檔名，不會出現在圖上。"
          maxLength={40}
          {...F.on('name')}
        />
        <F.Seg label="角色" columns={3} {...F.on('source')} options={opts(P.SOURCES, L.SOURCE)} />
      </Section>
      <Samples />
      {source === 'chibi' && (
        <>
          <C.Roll />
          <C.Samples />
          <C.Part k="shape" closed />
          <C.Part k="iris" closed />
          <C.Part k="lash" closed />
          <C.Part k="face" closed />
          <C.Part k="ear" closed />
          <C.Details />
        </>
      )}
      {source === 'critter' && (
        <>
          <Choice
            title="小動物"
            k="critter"
            list={P.CRITTERS}
            names={L.CRITTER}
            get={(d) => d.critter.kind}
            set={(d, v) => void Object.assign(d.critter, { kind: v, ...furOf(v) })}
            pick={(d) => ({ critter: { ...d.critter, ...furOf('cat'), kind: 'cat' } })}
            change={critterThumb}
          >
            <F.Switch
              label="戴上人物的帽子、眼鏡"
              hint="在「穿戴」選要戴什麼。"
              get={(d) => d.critter.wear}
              set={(d, v) => {
                d.critter.wear = v;
              }}
            />
          </Choice>
          <Section title="小動物的顏色" persistKey="typing-pet:fur">
            <FieldRow columns={2}>
              <F.Color label="身體" {...onFur('fur')} />
              <F.Color label="肚子與臉" {...onFur('belly')} />
              <F.Color label="花紋" {...onFur('patch')} />
              <F.Color label="鼻子" {...onFur('nose')} />
            </FieldRow>
            <Button
              onClick={() =>
                tool.edit(
                  (d) => void Object.assign(d.critter, furOf(d.critter.kind as P.CritterId)),
                )
              }
            >
              改回原本的顏色
            </Button>
          </Section>
        </>
      )}
      {source === 'image' && (
        <Section
          title="自己的圖"
          description="放一張去背的立繪；手、桌子和鍵盤由這裡畫。"
          persistKey="typing-pet:image"
        >
          <DocImage
            cutout
            assets={assets}
            value={ref}
            label="拖放或貼上立繪"
            onChange={(v) =>
              tool.edit((d) => {
                d.picture.ref = v;
              })
            }
          />
          <F.Slide label="圖的大小" unit="%" min={20} max={400} {...onPicture('size')} />
          <FieldRow columns={2}>
            <F.Num label="左右" min={-700} max={700} {...onPicture('x')} />
            <F.Num label="上下" min={-600} max={900} {...onPicture('y')} />
          </FieldRow>
          <F.Switch label="左右相反" {...onPicture('mirror')} />
          <F.Slide
            label="肩膀離中間多遠"
            hint="手從肩膀伸出來，對到立繪的肩膀。"
            min={0}
            max={320}
            {...onPicture('armX')}
          />
          <F.Slide label="肩膀的高度" min={80} max={360} {...onPicture('armY')} />
          <p className="m-0 text-sm text-muted">
            有表情差分時，到「反應」把那一張換成別的圖；立繪本來就有手的話，手的樣子選「沒有手」。
          </p>
        </Section>
      )}
      <Choice
        title="手的樣子"
        k="hand"
        list={P.HANDS}
        names={L.HAND}
        get={(d) => d.hands.kind}
        set={onHands('kind').set}
        pick={(d) => ({ hands: { ...d.hands, kind: 'auto' } })}
        change={(d, kind) => ({ ...d, hands: { ...d.hands, kind } })}
        act={LEFT}
        draw={drawDesk}
        closed={source !== 'image'}
      >
        <F.Slide label="手舉多高" unit="%" min={0} max={100} {...onHands('lift')} />
        <F.Switch
          label="自己選手的顏色"
          get={(d) => !!d.hands.color}
          set={(d, v) => {
            d.hands.color = v ? d.colors.skin : '';
          }}
        />
        {hand && <F.Color label="手的顏色" {...onHands('color')} />}
        <F.Switch
          label="自己選袖子的顏色"
          get={(d) => !!d.hands.sleeve}
          set={(d, v) => {
            d.hands.sleeve = v ? d.colors.cloth : '';
          }}
        />
        {sleeve && <F.Color label="袖子的顏色" {...onHands('sleeve')} />}
      </Choice>
    </div>
  );
}

/* ---------- 桌面 ---------- */
function Sets() {
  const base = useThumbDoc((d) => ({ desk: { ...d.desk, kind: 'plain' }, items: [] }));
  const pics = useContext(Pics);
  const draws = useMemo(
    () =>
      SETS.map((s) => {
        const d = structuredClone(base);
        applySet(d, s);
        return (ctx: CanvasRenderingContext2D) => drawAct(ctx, d, REST, pics);
      }),
    [base, pics],
  );
  return (
    <Section title="整套桌面" persistKey="typing-pet:sets">
      <ul className={WIDE_GRID} data-testid="pet-sets">
        {SETS.map((s, i) => (
          <li key={s.name} className="min-w-0">
            <ThumbButton
              label={s.name}
              draw={draws[i]!}
              width={TW}
              height={TH}
              onClick={() => tool.edit((d) => applySet(d as PetDoc, s))}
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}
const deskThumb = (d: PetDoc, kind: P.DeskId): PetDoc => ({ ...d, desk: { ...d.desk, kind } });
const deviceThumb = (d: PetDoc, kind: P.DeviceId): PetDoc => ({
  ...d,
  device: { ...d.device, kind },
});
function DeskTab({ id, setId }: { id: string | null; setId: (v: string) => void }) {
  const items = tool.use((d) => d.items);
  const n = pickedIndex(items, id);
  const now = items[n];
  const base = useThumbDoc(() => ({ items: [] }));
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, kind: P.ItemId) => drawItem(ctx, base, kind),
    [base],
  );
  const on = <K extends keyof Item>(k: K, f: Item[K]) => ({
    get: (d: PetDoc) => d.items[n]?.[k] ?? f,
    set: (d: PetDoc, v: Item[K]) => {
      const i = d.items[n];
      if (i) i[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Sets />
      <Choice
        title="桌子"
        k="desk"
        list={P.DESKS}
        names={L.DESK}
        get={(d) => d.desk.kind}
        set={(d, v) => {
          d.desk.kind = v;
        }}
        pick={(d) => ({ desk: { ...d.desk, kind: 'plain' }, items: [] })}
        change={deskThumb}
        draw={drawDesk}
      >
        <FieldRow columns={2}>
          <F.Color
            label="桌子的顏色"
            get={(d) => d.desk.color}
            set={(d, v) => {
              d.desk.color = v;
            }}
          />
          <F.Color
            label="桌子的花紋"
            get={(d) => d.desk.trim}
            set={(d, v) => {
              d.desk.trim = v;
            }}
          />
        </FieldRow>
        <F.Slide
          label="桌子的寬度"
          min={340}
          max={780}
          get={(d) => d.desk.width}
          set={(d, v) => {
            d.desk.width = v;
          }}
        />
      </Choice>
      <Choice
        title="在打什麼"
        k="device"
        list={P.DEVICES}
        names={L.DEVICE}
        get={(d) => d.device.kind}
        set={(d, v) => {
          d.device.kind = v;
        }}
        pick={(d) => ({ device: { ...d.device, kind: 'keyboard' }, items: [] })}
        change={deviceThumb}
        act={LEFT}
        draw={drawDesk}
      >
        <FieldRow columns={2}>
          <F.Color
            label="主要的顏色"
            get={(d) => d.device.color}
            set={(d, v) => {
              d.device.color = v;
            }}
          />
          <F.Color
            label="配色"
            get={(d) => d.device.trim}
            set={(d, v) => {
              d.device.trim = v;
            }}
          />
        </FieldRow>
      </Choice>
      <Section title="擺設" persistKey="typing-pet:items">
        <PickList
          aria-label="擺設"
          items={items}
          selectedId={now?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.items as Item[]))}
          create={() => makeItem('plant', { x: items.length % 2 ? 660 : 140 })}
          name={(x) => L.ITEM[x.kind]}
          max={MAX_ITEMS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="桌上還沒有擺設。"
        />
        {now && (
          <>
            <ThumbChoice
              aria-label="擺設的種類"
              value={now.kind}
              onValueChange={(v) =>
                tool.edit((d) => {
                  const i = d.items[n];
                  if (i) Object.assign(i, { kind: v, color: ITEM_COLOR[v] });
                })
              }
              draw={draw}
              thumbWidth={132}
              thumbHeight={132}
              animate={false}
              minItemWidth={62}
              options={opts(P.ITEMS, L.ITEM)}
            />
            <F.Color label="擺設的顏色" {...on('color', '#ffffff')} />
            <F.Slide label="大小" unit="%" min={30} max={300} {...on('size', 100)} />
            <F.Slide label="轉角度" unit="°" min={-180} max={180} {...on('rotate', 0)} />
            <F.Switch label="左右相反" {...on('mirror', false)} />
          </>
        )}
      </Section>
    </div>
  );
}

/* ---------- 反應 ---------- */
/** 按一下鍵盤設定；單獨按 Shift、Ctrl、Alt 放開才算 */
function KeyCapture({ onKey }: { onKey: (trigger: string) => void }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    let mod = '';
    const done = (t: string) => {
      setOn(false);
      if (t) onKey(t);
    };
    const down = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const name = codeName(e.code);
      if (['Ctrl', 'Alt', 'Shift'].includes(name)) {
        mod = name;
        return;
      }
      const mods = [
        e.ctrlKey || e.metaKey ? 'Ctrl' : '',
        e.altKey ? 'Alt' : '',
        e.shiftKey ? 'Shift' : '',
      ];
      done(asTrigger([...mods.filter(Boolean), name].join('+')));
    };
    const up = (e: KeyboardEvent) => {
      if (mod && codeName(e.code) === mod) done(mod);
    };
    const cancel = () => setOn(false);
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', cancel);
    };
  }, [on, onKey]);
  return (
    <Button
      icon={<Keyboard />}
      pressed={on}
      onClick={() => setOn(!on)}
      data-testid="pet-key-capture"
    >
      {on ? '按下要用的鍵…' : '按一下鍵盤來設定'}
    </Button>
  );
}
/** 縮圖下面放不下長的寫法 */
const shortKey = (t: string) => keyLabel(t).replace(/ \+ /g, '+');
function Templates({ add }: { add: (acts: Act[]) => void }) {
  const base = useThumbDoc(() => none);
  const pics = useContext(Pics);
  const count = tool.use((d) => reactionsOf(d).length);
  const draws = useMemo(
    () =>
      REACTIONS.map((t) => {
        const act = makeAct(t, 't');
        return (ctx: CanvasRenderingContext2D) => drawAct(ctx, base, act, pics);
      }),
    [base, pics],
  );
  return (
    <Section
      title="從範本加一個"
      description={`現在 ${count} 個，Typing Pet 最多 ${MAX_REACTIONS} 個。`}
      persistKey="typing-pet:templates"
    >
      <ul className={WIDE_GRID} data-testid="pet-templates">
        {REACTIONS.map((t, i) => (
          <li key={t.name} className="min-w-0">
            <ThumbButton
              label={t.key ? `${t.name} ${shortKey(t.key)}` : t.name}
              draw={draws[i]!}
              width={TW}
              height={TH}
              onClick={() => add([makeAct(t)])}
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}
function ReactionTab({ i, setId }: { i: number; setId: (id: string) => void }) {
  const act = tool.use((d) => d.acts[i]) ?? PLAIN;
  const count = tool.use((d) => d.acts.length);
  const twice = tool.use((d) => sameKeys(d).join('\n'));
  const source = tool.use((d) => d.source);
  const toast = useToast();
  const fixed = isState(act.id);
  const add = (acts: Act[], at = count) => {
    const room = MAX_REACTIONS + STATES.length - tool.now().acts.length;
    if (room < 1) {
      toast({ title: `反應最多 ${MAX_REACTIONS} 個，先刪掉一個`, tone: 'warning' });
      return;
    }
    const used = new Set(tool.now().acts.map((a) => a.trigger));
    const list = acts.slice(0, room).map((a) => (used.has(a.trigger) ? { ...a, trigger: '' } : a));
    tool.edit((d) => void (d.acts as Act[]).splice(at, 0, ...list));
    setId(list[0]!.id);
  };
  const move = (by: number) =>
    tool.edit((d) => {
      const [a] = d.acts.splice(i, 1);
      if (a) d.acts.splice(i + by, 0, a);
    });
  const setKey = useCallback(
    (v: string) =>
      tool.edit((d) => {
        const a = d.acts[i];
        if (a && i >= STATES.length) a.trigger = v;
      }),
    [i],
  );
  const keys = COMMON_KEYS.includes(act.trigger) ? COMMON_KEYS : [act.trigger, ...COMMON_KEYS];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title={fixed ? `這一張：${act.name}` : `這一張：第 ${i - STATES.length + 1} 個反應`}
        description={
          fixed
            ? act.id === 'base'
              ? '沒有按鍵時的樣子。'
              : '打字時和另一隻手輪流出現。'
            : undefined
        }
        persistKey="typing-pet:act"
      >
        {!fixed && (
          <>
            <F.Text
              label="名稱"
              maxLength={20}
              get={(d) => d.acts[i]?.name ?? ''}
              set={(d, v) => {
                const a = d.acts[i];
                if (a) a.name = v;
              }}
            />
            <F.Pick
              label="按什麼會出現"
              testId="pet-key"
              get={(d) => d.acts[i]?.trigger || '-'}
              set={(_, v) => setKey(v === '-' ? '' : v)}
              options={[
                { value: '-', label: '沒有設定' },
                ...keys.filter(Boolean).map((k) => ({ value: k, label: keyLabel(k) })),
              ]}
            />
            <KeyCapture onKey={setKey} />
            {act.trigger && twice.split('\n').includes(act.trigger) && (
              <Notice tone="warning">
                {`「${keyLabel(act.trigger)}」用在兩張以上，Typing Pet 一個鍵只能設一次。`}
              </Notice>
            )}
            {act.trigger === 'Idle' && (
              <Notice>「30 秒沒打字」只有網頁版和 OBS 版有，Typing Pet 沒有這個功能。</Notice>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button icon={<ArrowLeft />} disabled={i <= STATES.length} onClick={() => move(-1)}>
                往前移
              </Button>
              <Button icon={<ArrowRight />} disabled={i >= count - 1} onClick={() => move(1)}>
                往後移
              </Button>
              <Button
                icon={<Copy />}
                onClick={() => {
                  const a = structuredClone(tool.now().acts[i]!);
                  add(
                    [
                      {
                        ...a,
                        id: uid(),
                        trigger: '',
                        props: a.props.map((p) => ({ ...p, id: uid() })),
                      },
                    ],
                    i + 1,
                  );
                }}
              >
                複製一張
              </Button>
              <Button icon={<Trash2 />} onClick={() => tool.edit((d) => void d.acts.splice(i, 1))}>
                刪掉這張
              </Button>
            </div>
          </>
        )}
        {source === 'image' && (
          <Field
            label="這一張換別的圖"
            hint="放表情差分；不放就用「角色」的那一張。大小和位置照那一張。"
          >
            <DocImage
              cutout
              assets={assets}
              value={act.image}
              label="拖放或貼上差分"
              onChange={(v) =>
                tool.edit((d) => {
                  const a = d.acts[i];
                  if (a) a.image = v;
                })
              }
            />
          </Field>
        )}
      </Section>
      <Templates add={add} />
    </div>
  );
}

/* ---------- 表情 ---------- */
function MoodTab({ i }: { i: number }) {
  const source = tool.use((d) => d.source);
  const act = useDeferredValue(tool.use((d) => d.acts[i])) ?? PLAIN;
  const base = useThumbDoc(() => none);
  const pics = useContext(Pics);
  const fxColor = tool.use((d) => d.acts[i]?.fxColor);
  const pose = tool.use((d) => d.acts[i]?.pose ?? 'rest');
  const fx = tool.use((d) => d.acts[i]?.fx ?? 'none');
  const posed = useCallback(
    (ctx: CanvasRenderingContext2D, v: P.PetPose) =>
      drawAct(ctx, base, { ...REST, mood: act.mood, pose: v, flip: act.flip }, pics),
    [base, pics, act.mood, act.flip],
  );
  const effect = useCallback(
    (ctx: CanvasRenderingContext2D, v: P.FxId) =>
      drawAct(ctx, base, { ...REST, mood: act.mood, pose: act.pose, flip: act.flip, fx: v }, pics),
    [base, pics, act.mood, act.pose, act.flip],
  );
  const on = <K extends keyof Act>(k: K) => ({
    get: (d: PetDoc) => (d.acts[i] ?? PLAIN)[k],
    set: (d: PetDoc, v: Act[K]) => {
      const a = d.acts[i];
      if (a) a[k] = v;
    },
  });
  const choose =
    <K extends 'pose' | 'fx'>(k: K) =>
    (v: Act[K]) =>
      tool.edit((d) => void on(k).set(d as PetDoc, v));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="姿勢" persistKey="typing-pet:pose" summary={L.POSE[pose]}>
        <ThumbChoice
          aria-label="姿勢"
          value={pose}
          onValueChange={choose('pose')}
          draw={posed}
          thumbWidth={TW}
          thumbHeight={TH}
          animate={false}
          minItemWidth={96}
          options={opts(P.PET_POSES, L.POSE)}
        />
        {!P.isDeskPose(pose) && <F.Switch label="左右對調" {...on('flip')} />}
      </Section>
      <Section title="特效" persistKey="typing-pet:fx" summary={L.FX[fx]}>
        <ThumbChoice
          aria-label="特效"
          value={fx}
          onValueChange={choose('fx')}
          draw={effect}
          thumbWidth={TW}
          thumbHeight={TH}
          animate={false}
          minItemWidth={96}
          options={opts(P.FXS, L.FX)}
        />
        {fx !== 'none' && (
          <F.Switch
            label="自己選特效的顏色"
            get={(d) => !!d.acts[i]?.fxColor}
            set={(d, v) => on('fxColor').set(d, v ? '#ff5f86' : '')}
          />
        )}
        {fx !== 'none' && fxColor && <F.Color label="特效的顏色" {...on('fxColor')} />}
      </Section>
      {source !== 'image' && <C.Moods get={(d) => d.acts[i]?.mood} />}
      <Section title="動作與位置" persistKey="typing-pet:motion">
        <F.Pick label="這一張怎麼動" {...on('motion')} options={opts(MOTIONS, N.MOTION)} />
        <F.Slide label="歪頭" unit="°" min={-45} max={45} {...on('tilt')} />
        {source !== 'image' && (
          <F.Slide
            label="轉頭"
            hint="負數往左看，正數往右看。"
            min={-100}
            max={100}
            {...on('turn')}
          />
        )}
        <FieldRow columns={2}>
          <F.Num label="往右" min={-400} max={400} {...on('dx')} />
          <F.Num label="往下" min={-300} max={400} {...on('dy')} />
        </FieldRow>
      </Section>
    </div>
  );
}
function WordTab({ i, id, setId }: { i: number; id: string | null; setId: (v: string) => void }) {
  const act = tool.use((d) => d.acts[i]) ?? PLAIN;
  const n = pickedIndex(act.props, id);
  const p = act.props[n];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <C.Words get={(d) => d.acts[i]?.caption} now={act.caption} />
      <Section title="小東西" persistKey="typing-pet:props">
        <PickList
          aria-label="小東西"
          items={act.props}
          selectedId={p?.id ?? null}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              const a = d.acts[i];
              if (a) fn(a.props);
            })
          }
          create={() =>
            makeProp('heart', { x: act.props.length % 2 ? 210 : 590, y: 120, size: 100 })
          }
          name={(x) => N.PROP[x.kind]}
          max={MAX_PROPS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有小東西。"
        />
      </Section>
      {p && <C.PropPart get={(d) => d.acts[i]?.props[n]} now={p} />}
    </div>
  );
}

/* ---------- 顏色 ---------- */
const onStyle = <K extends keyof PetDoc['style']>(k: K) => ({
  get: (d: PetDoc) => d.style[k],
  set: (d: PetDoc, v: PetDoc['style'][K]) => {
    d.style[k] = v;
  },
});
function ColorTab() {
  const back = tool.use((d) => d.style.back);
  const edge = tool.use((d) => d.style.edge);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <C.Palettes />
      <C.ColorGroups />
      <Section title="線條與白邊" persistKey="typing-pet:line">
        <F.Slide label="輪廓線粗細" min={6} max={24} {...onStyle('line')} />
        <F.Slide
          label="貼紙白邊"
          hint="放在深色的桌面上比較清楚。"
          unit="px"
          min={0}
          max={24}
          {...onStyle('edge')}
        />
        {edge > 0 && <F.Color label="白邊的顏色" {...onStyle('edgeColor')} />}
        <F.Slide label="眼睛大小" unit="%" min={70} max={125} {...onStyle('eyeSize')} />
        <F.Switch
          label="有底色"
          hint="平常不用；桌寵要透明才看得到後面的視窗。"
          get={(d) => !!d.style.back}
          set={(d, v) => {
            d.style.back = v ? '#dfe9ff' : '';
          }}
        />
        {back && <F.Color label="底色" {...onStyle('back')} />}
      </Section>
      <Section title="動作的快慢與幅度" persistKey="typing-pet:speed">
        <F.Slide label="快慢" unit="%" min={50} max={200} {...onStyle('speed')} />
        <F.Slide label="幅度" unit="%" min={0} max={200} {...onStyle('power')} />
        <F.Seg
          label="每按一下跳多高"
          hint="網頁版、OBS 版和「打字中」的動圖用；Typing Pet 有自己的跳動設定。"
          get={(d) => String(d.style.hop)}
          set={(d, v) => {
            d.style.hop = Number(v);
          }}
          options={L.HOP.map((label, v) => ({ value: String(v), label }))}
        />
      </Section>
      <Section title="整張的大小與位置" persistKey="typing-pet:view">
        <F.Slide
          label="放大"
          unit="%"
          min={50}
          max={200}
          get={(d) => d.view.zoom}
          set={(d, v) => {
            d.view.zoom = v;
          }}
        />
        <FieldRow columns={2}>
          <F.Num
            label="左右"
            unit="px"
            min={-300}
            max={300}
            get={(d) => d.view.x}
            set={(d, v) => {
              d.view.x = v;
            }}
          />
          <F.Num
            label="上下"
            unit="px"
            min={-300}
            max={300}
            get={(d) => d.view.y}
            set={(d, v) => {
              d.view.y = v;
            }}
          />
        </FieldRow>
      </Section>
    </div>
  );
}

/* ---------- 預覽 ---------- */
/** 打字試試：直接畫最新的樣子，改設定不用重來 */
function TryStage({ d, bitmaps }: { d: PetDoc; bitmaps: Bitmaps }) {
  const root = useRef<HTMLDivElement>(null);
  const paint = useRef<(canvas: HTMLCanvasElement, act: number, seconds: number) => void>(
    () => undefined,
  );
  useEffect(() => {
    const made = new Map<Act, ReturnType<typeof actPainter>>();
    const long = clipSeconds(d.style.speed);
    paint.current = (canvas, n, seconds) => {
      const act = d.acts[n] ?? d.acts[0]!;
      let at = made.get(act);
      if (!at) {
        at = actPainter({ ...d, style: { ...d.style, back: '' } }, act, bitmaps);
        made.set(act, at);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const p = (Math.max(0, seconds) / long) % 1;
      const pic =
        seconds < 0
          ? at()
          : at({
              p: act.id === 'left' || act.id === 'right' ? STILL_AT : p,
              m: pulse(act.motion, p, d.style.power / 100),
            });
      drawPicture(ctx, pic, canvas.width / W);
    };
  }, [d, bitmaps]);
  /* 名稱、按鍵、設定換了才重來 */
  const config = JSON.stringify(petConfig(d, 'page', false));
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let stop = (): void => undefined;
    const t = setTimeout(() => {
      stop = mountPet(el, {
        ...JSON.parse(config),
        paint: (c, n, s) => paint.current(c, n, s),
      }).destroy;
    }, 150);
    return () => {
      clearTimeout(t);
      stop();
    };
  }, [config]);
  return (
    <>
      <style>{petCss('#pet-try')}</style>
      <div
        id="pet-try"
        ref={root}
        data-testid="pet-try"
        className="text-fg"
        style={{ maxWidth: 660 }}
      />
    </>
  );
}
function StripItem({
  base,
  act,
  label,
  pressed,
  onPick,
}: {
  base: PetDoc;
  act: Act;
  label: string;
  pressed: boolean;
  onPick: (id: string) => void;
}) {
  const pics = useContext(Pics);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => drawAct(ctx, base, act, pics),
    [base, act, pics],
  );
  return (
    <ThumbButton
      label={label}
      draw={draw}
      pressed={pressed}
      width={TW}
      height={TH}
      onClick={() => onPick(act.id)}
    />
  );
}
const actLabel = (a: Act, n: number): string =>
  n < STATES.length
    ? a.name
    : `${a.name || `反應 ${n - STATES.length + 1}`}${a.trigger ? ` ${shortKey(a.trigger)}` : ''}`;
const BODY = '#body';
const WORDS = '#words';
type View = 'try' | 'one' | 'motion' | 'typing' | 'sheet';
const VIEWS: readonly { value: View; label: string }[] = [
  { value: 'try', label: '打字試試' },
  { value: 'one', label: '這一張' },
  { value: 'motion', label: '動起來' },
  { value: 'typing', label: '打字中' },
  { value: 'sheet', label: '整組' },
];

export function App() {
  const live = tool.use((d) => d) as PetDoc;
  const d = useDeferredValue(live);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const [view, setView] = useState<View>('try');
  const [actId, setActId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const i = pickedIndex(live.acts, actId);
  const act = live.acts[i]!;
  const at = pickedIndex(d.acts, actId);
  const shown = d.acts[at]!;
  const fonts = usePictureFonts([[ROUND_FONT, 400]], d.acts.map((a) => a.caption.text).join(''));
  const base = useThumbDoc(() => none);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const picture = useMemo<Picture | null>(
    () =>
      view === 'one'
        ? actPicture(d, shown, bitmaps)
        : view === 'sheet'
          ? sheetPicture(d, bitmaps, (a) => actLabel(a, d.acts.indexOf(a)))
          : null,
    [view, d, shown, bitmaps, fonts],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const clip = useMemo(
    () => (view === 'typing' ? typingClip(d, bitmaps) : actClip(d, shown, bitmaps)),
    [view, d, shown, bitmaps, fonts],
  );
  const playback = useClipPlayback(clip);
  const choose = useCallback((id: string) => {
    setActId(id);
    setPicked(null);
    setView((v) => (v === 'one' || v === 'motion' ? v : 'one'));
  }, []);
  const { caption } = act;
  const body = bodyAt(live, act);
  const s = (SCALE * live.view.zoom) / 100;
  const rows = caption.text.split('\n');
  const long = Math.max(...rows.map((r) => [...r].length)) * caption.size;
  const tall = rows.length * caption.size * 1.2;
  const overlay = (
    <PictureHandles
      label="位置"
      width={W}
      height={H}
      selectedId={picked}
      onSelect={setPicked}
      gesture={tool.gesture}
      onMove={(id, x, y) =>
        tool.edit((v) => {
          const a = v.acts[i];
          if (!a) return;
          if (id === BODY) {
            const [dx, dy] = [Math.round((x - body.x) / s), Math.round((y - body.y) / s)];
            const to = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
            if (v.source === 'image') {
              v.picture.x = to(v.picture.x + dx, -700, 700);
              v.picture.y = to(v.picture.y + dy, -600, 900);
            } else {
              a.dx = to(a.dx + dx, -400, 400);
              a.dy = to(a.dy + dy, -300, 400);
            }
            return;
          }
          const one =
            id === WORDS
              ? a.caption
              : (a.props.find((p) => p.id === id) ?? v.items.find((p) => p.id === id));
          if (one) Object.assign(one, { x, y });
        })
      }
      items={[
        { id: BODY, label: '人物', x: body.x, y: body.y, w: 470 * s, h: 430 * s },
        ...live.items.map((p, n) => ({
          id: p.id,
          label: `擺設：${L.ITEM[p.kind]} ${n + 1}`,
          x: p.x,
          y: p.y,
          w: p.size,
          h: p.size,
        })),
        ...act.props.map((p, n) => ({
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
                w: Math.max(60, caption.vertical ? tall : long),
                h: Math.max(40, caption.vertical ? long : tall),
              },
            ]
          : []),
      ]}
    />
  );
  const chibi = live.source === 'chibi';
  const wear = chibi || (live.source === 'critter' && live.critter.wear);
  return (
    <Pics.Provider value={bitmaps}>
      <DocToolShell
        tool={tool}
        usage={S.usage}
        {...files}
        settings={
          <Tabs
            aria-label="設定分類"
            defaultValue="who"
            items={[
              { value: 'who', label: '角色', content: <CharacterTab /> },
              ...(chibi
                ? [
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
                  ]
                : []),
              ...(wear
                ? [
                    {
                      value: 'wear',
                      label: '穿戴',
                      content: (
                        <div className="flex min-w-0 flex-col gap-4">
                          {chibi && <C.Part k="clothes" />}
                          <C.Part k="hat" />
                          <C.Part k="horn" closed />
                          <C.Part k="gear" closed />
                          <C.Part k="glasses" closed />
                          <C.Part k="neck" closed />
                          <C.Part k="behind" closed />
                        </div>
                      ),
                    },
                  ]
                : []),
              { value: 'desk', label: '桌面', content: <DeskTab id={picked} setId={setPicked} /> },
              { value: 'react', label: '反應', content: <ReactionTab i={i} setId={choose} /> },
              {
                value: 'mood',
                label: '表情',
                content: (
                  <div className="flex min-w-0 flex-col gap-4">
                    <MoodTab i={i} />
                    <WordTab i={i} id={picked} setId={setPicked} />
                  </div>
                ),
              },
              { value: 'color', label: '顏色', content: <ColorTab /> },
              {
                value: 'output',
                label: '匯出',
                content: (
                  <ExportTab
                    bitmaps={bitmaps}
                    picture={picture}
                    clip={clip}
                    playback={playback}
                    name={`${petName(d)}_${view === 'sheet' ? '整組' : view === 'typing' ? '打字中' : actLabel(shown, at)}`}
                  />
                ),
              },
            ]}
          />
        }
        preview={
          <div className="flex min-w-0 flex-col gap-3">
            <Segmented
              aria-label="預覽"
              value={view}
              onValueChange={setView}
              options={VIEWS.map((v) => ({ ...v }))}
            />
            {view === 'try' ? (
              <TryStage d={d} bitmaps={bitmaps} />
            ) : picture ? (
              <PictureStage
                picture={picture}
                label={`${S.name}：${view === 'one' ? actLabel(shown, at) : '整組'}`}
                testId="pet-canvas"
              >
                {view === 'one' && overlay}
              </PictureStage>
            ) : (
              <PictureMotionStage
                clip={clip}
                label={`${S.name}：${view === 'typing' ? '打字中' : actLabel(shown, at)}`}
                testId="pet-motion"
                playback={playback}
              />
            )}
            <ul aria-label="每一張圖" data-testid="pet-strip" className={WIDE_GRID}>
              {d.acts.map((a, n) => (
                <li key={a.id} className="min-w-0">
                  <StripItem
                    base={base}
                    act={a}
                    label={actLabel(a, n)}
                    pressed={n === i}
                    onPick={choose}
                  />
                </li>
              ))}
            </ul>
          </div>
        }
      />
    </Pics.Provider>
  );
}
