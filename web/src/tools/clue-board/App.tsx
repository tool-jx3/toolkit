/** 線索板：照片、便條、剪報釘在板子上，用線連起來。規格：docs/refactor/specs/clue-board.md */
import { Link2, Shuffle } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Notice, Section, Segmented, Tabs } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { boardPicture, cardFace } from './art';
import {
  assets,
  BOARDS,
  type Card,
  type ClueDoc,
  imageIds,
  KINDS,
  lastStep,
  MAX_CARDS,
  MAX_LINKS,
  newCard,
  RED,
  SIZES,
  STEPS,
  tool,
  uid,
} from './model';
import { BOARD_LABEL, KIND_LABEL, S, SIZE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const cardName = (c: Card, i: number) =>
  c.title.trim() || c.text.trim().split('\n')[0] || `${KIND_LABEL[c.kind]} ${i + 1}`;

interface Pick {
  id: string | null;
  setId: (id: string | null) => void;
  linking: boolean;
  setLinking: (v: boolean) => void;
}

function CardTab({ id, setId, linking, setLinking }: Pick) {
  const cards = tool.use((d) => d.cards);
  const i = pickedIndex(cards, id);
  const c = cards[i];
  const set =
    <K extends keyof Card>(k: K) =>
    (d: ClueDoc, v: Card[K]) => {
      d.cards[i]![k] = v;
    };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="卡片" persistKey="clue-board:cards">
        <PickList
          aria-label="卡片"
          items={cards}
          selectedId={c?.id ?? null}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              fn(d.cards);
              const ids = new Set(d.cards.map((x) => x.id));
              d.links = d.links.filter((l) => ids.has(l.from) && ids.has(l.to));
            })
          }
          create={() => {
            const { width, height } = SIZES[tool.now().size];
            const n = cards.length;
            return newCard('note', width / 2 + ((n % 5) - 2) * 40, height / 2 + ((n % 3) - 1) * 40);
          }}
          name={cardName}
          meta={(x) => `${KIND_LABEL[x.kind]}${x.step > 1 ? `・第 ${x.step} 次` : ''}`}
          max={MAX_CARDS}
          addLabel="加一張"
          removeLabel="拿掉這張"
          empty="板子上還沒有東西。"
        />
        {c ? (
          <Button
            icon={<Link2 />}
            pressed={linking}
            disabled={cards.length < 2}
            onClick={() => setLinking(!linking)}
          >
            {linking ? '點另一張卡（再按一次取消）' : '從這張拉線'}
          </Button>
        ) : null}
      </Section>
      {c ? (
        <Section title="這張卡片" persistKey="clue-board:card">
          <F.Seg
            label="種類"
            columns={3}
            get={(d) => d.cards[i]?.kind ?? 'note'}
            set={(d, v) => {
              const x = d.cards[i]!;
              const next = newCard(v, 0, 0);
              if (x.color === newCard(x.kind, 0, 0).color) x.color = next.color;
              if (x.width === newCard(x.kind, 0, 0).width) x.width = next.width;
              x.kind = v;
            }}
            options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
          />
          {c.kind === 'photo' || c.kind === 'polaroid' ? (
            <Field label="照片">
              <DocImage
                library="photo"
                assets={assets}
                value={c.image}
                maxSide={1200}
                onChange={(v) =>
                  tool.edit((d) => {
                    d.cards[i]!.image = v;
                  })
                }
              />
            </Field>
          ) : null}
          <F.Text
            label="標題"
            maxLength={60}
            get={(d) => d.cards[i]?.title ?? ''}
            set={set('title')}
          />
          <F.Text
            label="內容"
            rows={4}
            maxLength={400}
            get={(d) => d.cards[i]?.text ?? ''}
            set={set('text')}
          />
          <F.Num
            label="第幾次公開"
            hint="1 是一開始就在板子上。"
            min={1}
            max={STEPS}
            get={(d) => d.cards[i]?.step ?? 1}
            set={set('step')}
          />
          <F.Slide
            label="寬度"
            unit="px"
            min={120}
            max={700}
            step={10}
            get={(d) => d.cards[i]?.width ?? 200}
            set={set('width')}
          />
          <F.Slide
            label="歪斜"
            unit="°"
            min={-45}
            max={45}
            get={(d) => d.cards[i]?.rotate ?? 0}
            set={set('rotate')}
          />
          <F.Color
            label="紙的顏色"
            get={(d) => d.cards[i]?.color ?? '#ffffff'}
            set={set('color')}
          />
          <F.Color label="圖釘" get={(d) => d.cards[i]?.pin ?? RED} set={set('pin')} />
        </Section>
      ) : null}
    </div>
  );
}

function LinkTab() {
  const cards = tool.use((d) => d.cards);
  const links = tool.use((d) => d.links);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(links, id);
  const nameOf = (x: string) => {
    const k = cards.findIndex((c) => c.id === x);
    return cards[k] ? cardName(cards[k], k) : '？';
  };
  const options = cards.map((c, k) => ({ value: c.id, label: cardName(c, k) }));
  if (cards.length < 2) return <Notice tone="info">先放兩張以上的卡片。</Notice>;
  return (
    <Section title="連線" persistKey="clue-board:links">
      <PickList
        aria-label="連線"
        items={links}
        selectedId={links[i]?.id ?? null}
        onSelect={setId}
        onItems={(fn) => tool.edit((d) => fn(d.links))}
        create={() => ({
          id: uid(),
          from: cards[0]!.id,
          to: cards[1]!.id,
          label: '',
          color: RED,
          dashed: false,
        })}
        name={(l) => `${nameOf(l.from)} － ${nameOf(l.to)}`}
        meta={(l) => l.label}
        max={MAX_LINKS}
        addLabel="加一條線"
        removeLabel="拿掉這條"
        empty="還沒有連線。"
      />
      {links[i] ? (
        <>
          <F.Pick
            label="從"
            get={(d) => d.links[i]?.from ?? ''}
            set={(d, v) => {
              const l = d.links[i]!;
              if (l.to === v) l.to = l.from;
              l.from = v;
            }}
            options={options}
          />
          <F.Pick
            label="到"
            get={(d) => d.links[i]?.to ?? ''}
            set={(d, v) => {
              const l = d.links[i]!;
              if (l.from === v) l.from = l.to;
              l.to = v;
            }}
            options={options}
          />
          <F.Text
            label="關係"
            hint="寫在線的中間，可以不寫。"
            maxLength={30}
            get={(d) => d.links[i]?.label ?? ''}
            set={(d, v) => {
              d.links[i]!.label = v;
            }}
          />
          <F.Color
            label="線的顏色"
            get={(d) => d.links[i]?.color ?? RED}
            set={(d, v) => {
              d.links[i]!.color = v;
            }}
          />
          <F.Switch
            label="虛線"
            hint="還不確定的關係。"
            get={(d) => d.links[i]?.dashed ?? false}
            set={(d, v) => {
              d.links[i]!.dashed = v;
            }}
          />
        </>
      ) : null}
    </Section>
  );
}

function BoardTab() {
  return (
    <Section title="板子" persistKey="clue-board:board">
      <F.Text label="標題" hint="貼在上面的紙條，可以不寫。" maxLength={40} {...F.on('title')} />
      <F.Seg
        label="材質"
        columns={2}
        {...F.on('board')}
        options={BOARDS.map((b) => ({ value: b, label: BOARD_LABEL[b] }))}
      />
      <F.Pick
        label="大小"
        get={(d) => d.size}
        set={(d, v) => {
          /* 卡片照比例搬過去 */
          const [a, b] = [SIZES[d.size], SIZES[v]];
          for (const c of d.cards) {
            c.x = Math.round((c.x * b.width) / a.width);
            c.y = Math.round((c.y * b.height) / a.height);
          }
          d.size = v;
        }}
        options={(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((v) => ({
          value: v,
          label: SIZE_LABEL[v],
        }))}
      />
      <Button
        icon={<Shuffle />}
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 9999) + 1;
            for (const [i, c] of d.cards.entries()) c.rotate = ((d.seed * 7 + i * 13) % 13) - 6;
          })
        }
      >
        隨手釘歪一點
      </Button>
    </Section>
  );
}

/** 圖上的操作：點選、拖曳、方向鍵、拉線 */
function Overlay({
  d,
  heights,
  step,
  pick,
}: {
  d: ClueDoc;
  heights: Map<string, number>;
  step: number;
  pick: Pick;
}) {
  const { width, height } = SIZES[d.size];
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const at = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * width) / r.width,
      ((e.clientY - r.top) * height) / r.height,
    ] as const;
  };
  const move = (id: string, x: number, y: number) =>
    tool.edit((n) => {
      const c = n.cards.find((v) => v.id === id);
      if (!c) return;
      c.x = Math.round(Math.min(width, Math.max(0, x)));
      c.y = Math.round(Math.min(height, Math.max(0, y)));
    });
  const connect = (to: string) => {
    const from = pick.id;
    pick.setLinking(false);
    if (!from || from === to) return;
    tool.edit((n) => {
      const same = n.links.some(
        (l) => (l.from === from && l.to === to) || (l.from === to && l.to === from),
      );
      if (!same && n.links.length < MAX_LINKS)
        n.links.push({ id: uid(), from, to, label: '', color: RED, dashed: false });
    });
  };
  const onKey = (e: KeyboardEvent, c: Card) => {
    const by = e.shiftKey ? 40 : 8;
    const go = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[
      e.key
    ];
    if (go) {
      e.preventDefault();
      move(c.id, c.x + go[0]!, c.y + go[1]!);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (pick.linking) connect(c.id);
      else pick.setId(c.id);
    }
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: SVG 不能放 fieldset
    <svg
      ref={svg}
      viewBox={`0 0 ${width} ${height}`}
      className="absolute inset-0 size-full"
      aria-label="板子上的卡片"
      role="group"
    >
      {d.cards
        .filter((c) => c.step <= step)
        .map((c, i) => {
          const h = heights.get(c.id) ?? 100;
          const on = c.id === pick.id;
          return (
            // biome-ignore lint/a11y/useSemanticElements: SVG 裡沒有 button
            <rect
              key={c.id}
              x={-c.width / 2}
              y={-h / 2}
              width={c.width}
              height={h}
              transform={`translate(${c.x} ${c.y}) rotate(${c.rotate})`}
              fill="transparent"
              stroke={on ? 'var(--accent)' : 'transparent'}
              strokeWidth={5}
              strokeDasharray={pick.linking && on ? '14 8' : undefined}
              className="cursor-move touch-none outline-none focus-visible:stroke-focus"
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={cardName(c, i)}
              onKeyDown={(e) => onKey(e, c)}
              onPointerDown={(e) => {
                if (e.button) return;
                e.stopPropagation();
                if (pick.linking) {
                  connect(c.id);
                  return;
                }
                pick.setId(c.id);
                const [x, y] = at(e);
                drag.current = { id: c.id, dx: c.x - x, dy: c.y - y };
                e.currentTarget.setPointerCapture(e.pointerId);
                tool.gesture.begin();
              }}
              onPointerMove={(e) => {
                if (drag.current?.id !== c.id) return;
                const [x, y] = at(e);
                move(c.id, x + drag.current.dx, y + drag.current.dy);
              }}
              onPointerUp={() => {
                if (drag.current) tool.gesture.commit();
                drag.current = null;
              }}
              onPointerCancel={() => {
                if (drag.current) tool.gesture.commit();
                drag.current = null;
              }}
            />
          );
        })}
    </svg>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [id, setId] = useState<string | null>(null);
  const [linking, setLinking] = useState(false);
  const last = lastStep(live);
  const [chosen, setStep] = useState<number | null>(null);
  const step = Math.min(chosen ?? last, last);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const tick = usePictureFonts(
    [['LXGW WenKai TC', 400]],
    [d.title, ...d.cards.flatMap((c) => [c.title, c.text]), ...d.links.map((l) => l.label)].join(
      '',
    ),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick）之後要重畫
  const picture = useMemo(() => boardPicture(d, bitmaps, step), [d, bitmaps, step, tick]);
  const heights = useMemo(
    () => new Map(live.cards.map((c) => [c.id, cardFace(c, bitmaps).height])),
    [live.cards, bitmaps],
  );
  const pick: Pick = { id: id ?? live.cards[0]?.id ?? null, setId, linking, setLinking };
  const name = d.title.trim() || S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="cards"
          items={[
            { value: 'cards', label: '卡片', content: <CardTab {...pick} /> },
            { value: 'links', label: '連線', content: <LinkTab /> },
            { value: 'board', label: '板子', content: <BoardTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{ name: last > 1 ? `${name}-第${step}次` : name, picture }}
                  bundle={
                    last > 1
                      ? {
                          label: `每次公開各一張（${last} 張，ZIP）`,
                          name,
                          build: () => ({
                            pictures: Array.from({ length: last }, (_, k) => ({
                              name: `${name}-第${k + 1}次`,
                              picture: boardPicture(tool.now(), bitmaps, k + 1),
                            })),
                          }),
                        }
                      : undefined
                  }
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {last > 1 ? (
            <Segmented
              aria-label="第幾次公開"
              value={String(step)}
              onValueChange={(v) => setStep(Number(v))}
              options={Array.from({ length: last }, (_, k) => ({
                value: String(k + 1),
                label: `第 ${k + 1} 次`,
              }))}
            />
          ) : null}
          <PictureStage picture={picture} label="線索板預覽" testId="clue-canvas">
            <Overlay d={live} heights={heights} step={step} pick={pick} />
          </PictureStage>
          <p className="m-0 px-1 text-xs text-muted">拖曳卡片移動；選到之後也可以用方向鍵。</p>
        </div>
      }
    />
  );
}
