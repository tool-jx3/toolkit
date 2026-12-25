/** 玩偶：範例、誰和誰、動物、臉、毛色、身體零件 */
import { ArrowLeft, ArrowRight, BookmarkPlus, Copy, Dices, Plus, X } from 'lucide-react';
import { type ReactNode, useCallback } from 'react';
import { Button, Field, IconButton, Notice, Section, Select, Toggle, useToast } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { ANIMALS, type AnimalId, COATS, EARS, FUR_MARKS, HORNS, MUZZLES, TAILS } from './animals';
import { Ink, Live } from './bits';
import { itemOf } from './catalog';
import {
  addDoll,
  becomeAnimal,
  dollNow,
  editDoll,
  keepDoll,
  removeDoll,
  reroll,
  swapDoll,
} from './edits';
import {
  DECO_LABEL,
  DECOS,
  type Deco,
  type DecoId,
  drawFace,
  EYE_LABEL,
  EYES,
  type Eye,
  type FaceNow,
  newDeco,
} from './face';
import { faceNow } from './figure';
import { type BoothDoc, fromSample, tool } from './model';
import { type GridOption, named, PartGrid, THUMB } from './PartGrid';
import { SAMPLE_LIST, SAMPLES, type SampleId } from './scripts';
import { patchView, useView } from './session';
import { newAct, newDoll } from './sets';
import * as L from './strings';
import sampleSheet from './thumbs/sample.webp?url';
import sheets from './thumbs/sheets.json';
import { type DollDoc, MAX_DOLLS, type Parts } from './types';

export const F = createDocFields(tool);
const doll = <K extends keyof DollDoc>(k: K) => ({
  get: (d: BoothDoc): DollDoc[K] => dollNow(d)[k],
  set: (d: BoothDoc, v: DollDoc[K]) => {
    dollNow(d)[k] = v;
  },
});
const face = <K extends keyof DollDoc['face']>(k: K) => ({
  get: (d: BoothDoc): DollDoc['face'][K] => dollNow(d).face[k],
  set: (d: BoothDoc, v: DollDoc['face'][K]) => {
    dollNow(d).face[k] = v;
  },
});
export const Col = ({ children }: { children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-4">{children}</div>
);
/** 目前這一隻（選別隻時跟著換） */
export function useDoll(): DollDoc {
  useView((s) => s.data.doll);
  return tool.use(dollNow);
}
export const dollName = (d: DollDoc, i: number) =>
  d.name || L.ANIMAL_LABEL[d.animal as AnimalId] || `第 ${i + 1} 隻`;

/** 選要改哪一隻 */
export function DollPicker({ children }: { children?: ReactNode }) {
  const dolls = tool.use((d) => d.dolls);
  const at = useView((s) => s.data.doll);
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一組按鈕（不是表單欄位）
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="要改哪一隻">
      {dolls.map((d, i) => (
        <Button
          // biome-ignore lint/suspicious/noArrayIndexKey: 位置就是第幾隻
          key={i}
          size="sm"
          pressed={i === at}
          onClick={() => patchView({ doll: i })}
          data-testid={`booth-doll-${i + 1}`}
        >
          <span
            aria-hidden
            className="size-3.5 flex-none rounded-full border border-border-strong"
            style={{ background: d.fur.a }}
          />
          {dollName(d, i)}
        </Button>
      ))}
      {children}
    </div>
  );
}

const SAMPLE_W = 150;
const SAMPLE_H = 220;
function Samples() {
  const toast = useToast();
  const order: readonly string[] = (sheets as Record<string, string[]>).sample ?? SAMPLES;
  return (
    <Section
      title="範例"
      description="整組換掉：玩偶、姿勢、相紙都換；「留下來」的玩偶還在。"
      persistKey="animal-booth:samples"
    >
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2 p-0">
        {SAMPLES.map((id) => (
          <li key={id}>
            <button
              type="button"
              data-testid={`booth-sample-${id}`}
              className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1.5 text-center hover:border-accent"
              onClick={() => {
                tool.replace(fromSample(id as SampleId, tool.now()));
                patchView({ doll: 0, cut: 0, mark: null });
                toast({ title: `換成「${SAMPLE_LIST[id].label}」了`, tone: 'success' });
              }}
            >
              <span
                aria-hidden
                className="block w-full rounded-sm"
                style={{
                  aspectRatio: `${SAMPLE_W} / ${SAMPLE_H}`,
                  backgroundImage: `url(${sampleSheet})`,
                  backgroundSize: `${order.length * 100}% 100%`,
                  backgroundPosition: `${(order.indexOf(id) / Math.max(1, order.length - 1)) * 100}% 0`,
                }}
              />
              <span className="truncate text-xs text-fg">{SAMPLE_LIST[id].label}</span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
  );
}
function Who() {
  const n = tool.use((d) => d.dolls.length);
  const at = useView((s) => s.data.doll);
  const kept = tool.use((d) => d.kept);
  const toast = useToast();
  const full = n >= MAX_DOLLS;
  return (
    <Section title={`玩偶（${n} 隻）`} persistKey="animal-booth:who">
      <DollPicker>
        <Button
          size="sm"
          icon={<Plus />}
          disabled={full}
          onClick={() => addDoll(newDoll(ANIMALS[(n * 7 + 5) % ANIMALS.length] as AnimalId))}
          data-testid="booth-add"
        >
          加一隻
        </Button>
      </DollPicker>
      <F.Text label="名字" hint="只給自己看，不會印在相片上。" maxLength={20} {...doll('name')} />
      <div className="flex flex-wrap gap-1.5">
        <Button
          icon={<Dices />}
          variant="primary"
          onClick={() => reroll(false)}
          data-testid="booth-roll"
        >
          隨機一隻
        </Button>
        {n > 1 ? (
          <Button icon={<Dices />} onClick={() => reroll(true)}>
            全部隨機
          </Button>
        ) : null}
        <span className="flex-1" />
        {n > 1 ? (
          <>
            <IconButton
              label="往左站"
              icon={<ArrowLeft />}
              disabled={at === 0}
              onClick={() => swapDoll(at, -1)}
            />
            <IconButton
              label="往右站"
              icon={<ArrowRight />}
              disabled={at >= n - 1}
              onClick={() => swapDoll(at, 1)}
            />
          </>
        ) : null}
        <IconButton
          label="再做一隻一樣的"
          icon={<Copy />}
          disabled={full}
          onClick={() => addDoll(dollNow(tool.now()))}
        />
        <IconButton
          label="拿掉這一隻"
          icon={<X />}
          disabled={n < 2}
          onClick={() => removeDoll(at)}
        />
      </div>
      <F.Slide label="大小" min={0.6} max={1.4} step={0.02} unit="倍" {...doll('size')} />
      <Button
        icon={<BookmarkPlus />}
        data-testid="booth-keep"
        onClick={() =>
          keepDoll()
            ? toast({ title: '留下來了，之後可以再拿出來用', tone: 'success' })
            : toast({ title: '留太多了，先拿掉幾隻', tone: 'warning' })
        }
      >
        把這一隻留下來
      </Button>
      {kept.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="booth-kept">
          {kept.map((k, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 同一隻可以留兩次，位置就是它的身分
            <li key={i} className="flex items-center gap-1.5">
              <Button
                className="min-w-0 flex-1 justify-start gap-2"
                onClick={() =>
                  tool.edit((d) => {
                    d.dolls[Math.min(at, d.dolls.length - 1)] = structuredClone(
                      tool.now().kept[i]?.doll as DollDoc,
                    );
                    for (const [c, cut] of d.cuts.entries()) {
                      const a = cut.acts[at];
                      if (a)
                        a.prop = c % 2 ? null : structuredClone(tool.now().kept[i]?.prop ?? null);
                    }
                  })
                }
              >
                <span
                  aria-hidden
                  className="size-4 flex-none rounded-full border border-border-strong"
                  style={{ background: k.doll.fur.a }}
                />
                <span className="truncate">{dollName(k.doll, i)}</span>
                <span className="truncate text-xs font-normal text-muted">換成這一隻</span>
              </Button>
              <IconButton
                label={`加進來：${dollName(k.doll, i)}`}
                icon={<Plus />}
                disabled={full}
                onClick={() => addDoll(k.doll, k.prop)}
              />
              <IconButton
                label={`不留了：${dollName(k.doll, i)}`}
                icon={<X />}
                onClick={() =>
                  tool.edit((d) => {
                    d.kept.splice(i, 1);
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

/* ---------- 臉 ---------- */
let faceCanvas: HTMLCanvasElement | null = null;
/** 把臉畫成一張小圖：底色是毛色，畫面取眼睛到嘴巴 */
export function paintFace(
  c: CanvasRenderingContext2D,
  d: DollDoc,
  look: DollDoc['face'],
  now: FaceNow,
): void {
  faceCanvas ??= document.createElement('canvas');
  faceCanvas.width = faceCanvas.height = 1024;
  const x = faceCanvas.getContext('2d');
  if (!x) return;
  drawFace(x, look, now);
  c.fillStyle = d.fur.a;
  c.beginPath();
  c.roundRect(4, 8, THUMB - 8, THUMB - 16, 34);
  c.fill();
  c.imageSmoothingQuality = 'high';
  c.drawImage(faceCanvas, 150, 210, 724, 724, 2, 2, THUMB - 4, THUMB - 4);
}
const DECO_OPTIONS = DECOS.map((value) => ({ value, label: DECO_LABEL[value] }));
function Face() {
  const d = useDoll();
  const { decos } = d.face;
  const same = d.face.left === d.face.right;
  const eyes = useCallback(
    (c: CanvasRenderingContext2D, v: Eye) => {
      const act = newAct();
      paintFace(c, d, { ...d.face, eye: v, decos: [] }, faceNow(d, act, [0, 0]));
    },
    [d],
  );
  const deco = (i: number, f: (x: (typeof decos)[number]) => void) =>
    editDoll((x) => {
      const q = x.face.decos[i];
      if (q) f(q);
    });
  return (
    <Section title="臉" persistKey="animal-booth:face">
      <PartGrid<Eye>
        label="眼睛"
        kind="eye"
        value={d.face.eye}
        options={EYES.map((value) => ({ value, label: EYE_LABEL[value] }))}
        onChange={(v) =>
          editDoll((x) => {
            x.face.eye = v;
          })
        }
        draw={eyes}
      />
      <Field label="兩隻眼睛一樣顏色" layout="inline">
        <Toggle
          checked={same}
          onCheckedChange={(v) =>
            editDoll((x) => {
              x.face.right = v ? x.face.left : '#5b8fd6';
            })
          }
        />
      </Field>
      <F.Color
        label={same ? '眼睛的顏色' : '畫面右邊的眼睛'}
        get={(v) => dollNow(v).face.left}
        set={(v, c) => {
          const f = dollNow(v).face;
          if (f.left === f.right) f.right = c;
          f.left = c;
        }}
      />
      {same ? null : <F.Color label="畫面左邊的眼睛" {...face('right')} />}
      <F.Slide label="眼睛大小" min={0.5} max={1.7} step={0.02} unit="倍" {...face('eyeSize')} />
      <F.Slide label="兩眼的距離" min={0.6} max={1.5} step={0.02} unit="倍" {...face('gap')} />
      <F.Slide label="眼睛高低" min={-1.5} max={2} step={0.05} {...face('lift')} />
      <F.Switch label="腮紅" {...face('blush')} />
      <Field label="臉上的記號" hint={decos.length >= 12 ? '最多 12 個。' : undefined}>
        <div className="flex flex-wrap gap-1.5">
          {DECOS.map((id) => (
            <Button
              key={id}
              size="sm"
              disabled={decos.length >= 12}
              onClick={() =>
                editDoll((x) => {
                  (x.face.decos as Deco[]).push(newDeco(id));
                })
              }
            >
              {DECO_LABEL[id]}
            </Button>
          ))}
        </div>
      </Field>
      {decos.map((q, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 位置就是第幾個記號
        <div key={i} className="flex flex-col gap-2 rounded-md border border-border p-2">
          <div className="flex items-center gap-2">
            <Select<DecoId>
              aria-label="記號"
              className="min-w-0 flex-1"
              value={q.id}
              options={DECO_OPTIONS}
              onValueChange={(v) =>
                deco(i, (x) => Object.assign(x, { id: v, color: newDeco(v).color }))
              }
            />
            <Ink
              aria-label={`${DECO_LABEL[q.id]}的顏色`}
              value={q.color}
              showInput={false}
              onChange={(v) =>
                deco(i, (x) => {
                  x.color = v;
                })
              }
            />
            <IconButton
              label={`拿掉${DECO_LABEL[q.id]}`}
              icon={<X />}
              onClick={() =>
                editDoll((x) => {
                  (x.face.decos as Deco[]).splice(i, 1);
                })
              }
            />
          </div>
          {(
            [
              ['左右', 'x', -6, 6, 0.1],
              ['高低', 'y', -1, 10, 0.1],
              ['大小', 'size', 0.3, 3, 0.05],
              ['轉', 'turn', -180, 180, 5],
            ] as const
          ).map(([label, k, min, max, step]) => (
            <Field key={k} label={label}>
              <Live
                value={q[k]}
                min={min}
                max={max}
                step={step}
                onChange={(v) =>
                  deco(i, (x) => {
                    x[k] = v;
                  })
                }
              />
            </Field>
          ))}
          <Field label="左右臉都有" layout="inline">
            <Toggle
              checked={q.both}
              onCheckedChange={(v) =>
                deco(i, (x) => {
                  x.both = v;
                })
              }
            />
          </Field>
        </div>
      ))}
    </Section>
  );
}

const FUR_LABEL = {
  a: '主要的毛色',
  b: '肚子、嘴巴',
  c: '花紋、角',
  d: '耳朵裡面',
  e: '鼻子、嘴',
} as const;
const FURS: readonly [string, string, string, string][] = [
  ['奶油', '#fff1dc', '#ffffff', '#e6c39a'],
  ['蜜糖', '#e9a765', '#fff6ea', '#c9854a'],
  ['可可', '#8d6048', '#f0d9bf', '#5f3f30'],
  ['煙灰', '#a3a6b5', '#f4f4f8', '#73778a'],
  ['墨黑', '#4a4553', '#fffaf5', '#35313d'],
  ['櫻花', '#ffc9d6', '#fff3f5', '#f097ae'],
  ['薄荷', '#b4e3d0', '#f5fdf8', '#74bfa2'],
  ['天空', '#aed4f5', '#f5faff', '#6fa6dc'],
  ['薰衣草', '#cdbdf0', '#f8f4ff', '#9b85d4'],
  ['檸檬', '#ffe88f', '#fffbe6', '#e8b93d'],
];
function Fur() {
  const d = useDoll();
  return (
    <Section title="毛色與花紋" persistKey="animal-booth:fur" defaultOpen={false}>
      <div className="flex flex-wrap gap-1.5">
        {FURS.map(([name, a, b, c]) => (
          <Button
            key={name}
            size="sm"
            pressed={d.fur.a === a && d.fur.b === b}
            onClick={() => editDoll((x) => void Object.assign(x.fur, { a, b, c }))}
          >
            <span
              aria-hidden
              className="size-3.5 flex-none rounded-full border border-border-strong"
              style={{ background: `linear-gradient(135deg, ${a} 50%, ${c} 50%)` }}
            />
            {name}
          </Button>
        ))}
      </div>
      {(['a', 'b', 'c', 'd', 'e'] as const).map((k) => (
        <F.Color
          key={k}
          label={FUR_LABEL[k]}
          get={(v) => dollNow(v).fur[k]}
          set={(v, c) => {
            dollNow(v).fur[k] = c;
          }}
        />
      ))}
      <PartGrid
        label="花紋"
        kind="mark"
        value={d.parts.mark}
        options={FUR_MARKS.map((value) => ({ value, label: L.MARK_LABEL[value] }))}
        onChange={(v) =>
          editDoll((x) => {
            x.parts.mark = v;
          })
        }
      />
    </Section>
  );
}
function Body<K extends 'ears' | 'horns' | 'coat' | 'muzzle' | 'tail'>({
  k,
  title,
  list,
  labels,
}: {
  k: K;
  title: string;
  list: readonly Parts[K][];
  labels: Record<Parts[K], string>;
}) {
  const v = useDoll().parts[k];
  const options = list.map((value) => ({ value, label: labels[value] })) as GridOption<Parts[K]>[];
  return (
    <Section title={title} persistKey={`animal-booth:${k}`} defaultOpen={false} summary={labels[v]}>
      <PartGrid<Parts[K]>
        label={title}
        kind={k}
        value={v}
        options={options}
        onChange={(id) =>
          editDoll((x) => {
            x.parts[k] = id;
          })
        }
      />
    </Section>
  );
}
const ANIMAL_OPTIONS = named(L.ANIMAL_LABEL);
export function DollPanel() {
  const d = useDoll();
  const hood =
    d.wear.head &&
    itemOf('head', d.wear.head.id)?.hideEars &&
    (d.parts.ears !== 'none' || d.parts.horns !== 'none');
  return (
    <Col>
      <Samples />
      <Who />
      <Section title="動物" persistKey="animal-booth:animal">
        <PartGrid<AnimalId>
          label="動物"
          kind="animal"
          value={d.animal as AnimalId}
          options={ANIMAL_OPTIONS}
          onChange={becomeAnimal}
        />
      </Section>
      <Face />
      <Fur />
      {hood ? (
        <Notice tone="info">戴著連身帽、頭盔時看不到耳朵和角，在「衣服」拿掉就會出現。</Notice>
      ) : null}
      <Body k="ears" title="耳朵" list={EARS} labels={L.EARS_LABEL} />
      <Body k="horns" title="角與瀏海" list={HORNS} labels={L.HORNS_LABEL} />
      <Body k="muzzle" title="鼻子與嘴巴" list={MUZZLES} labels={L.MUZZLE_LABEL} />
      <Body k="coat" title="鬃毛與背上" list={COATS} labels={L.COAT_LABEL} />
      <Body k="tail" title="尾巴" list={TAILS} labels={L.TAIL_LABEL} />
    </Col>
  );
}
