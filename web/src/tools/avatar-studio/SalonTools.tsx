/** 美容院：自己綁頭髮、把髮飾別在任何地方（畫面下面的工具列），整頭染（「頭髮」分頁）。 */
import { Hand, Trash2, X } from 'lucide-react';
import { Button, Chips, Field, Slider, Toggle } from '@/ui';
import { ColorField } from '@/ui/ColorField';
import { createDocFields } from '@/ui/docFields';
import { GestureScope } from '@/ui/GestureScope';
import { ImageChoice } from '@/ui/ImageChoice';
import { createBarber } from './barber';
import { TRINKETS, type TrinketKind } from './gear';
import { locksOf } from './look';
import { type AvatarDoc, tool } from './model';
import {
  DYES,
  GRABS,
  type GrabKind,
  grabbed,
  knotted,
  LONG_BACKS,
  LOOKS,
  MAX_TIES,
  MAX_TRINKETS,
  TIE_KINDS,
  TIE_LIMITS,
  type Tie,
  type TieKind,
  type Trinket,
} from './salon';
import { getStudio, patchView, useView, viewNow } from './session';
import { DYE_HINT, DYE_LABEL, GRAB_LABEL, KNOT_LABEL, TRINKET_LABEL } from './strings';
import { thumbUrl } from './thumbs';

const F = createDocFields(tool);

/* ---------- 綁 ---------- */
/** 改選到的那一個；左右一起時另一邊也改 */
const changeTie = (id: string, v: Partial<Tie>) =>
  tool.edit((d) => {
    const me = d.now.ties.find((t) => t.id === id);
    if (!me) return;
    Object.assign(me, v);
    const other = viewNow().twin && d.now.ties.find((t) => t.id === me.pair);
    if (other) Object.assign(other, v);
  });
const untie = (id: string) => {
  tool.edit((d) => {
    const me = d.now.ties.find((t) => t.id === id);
    const gone = new Set([id, viewNow().twin ? me?.pair : '']);
    d.now.ties = d.now.ties.filter((t) => !gone.has(t.id));
  });
  patchView({ knot: '' });
};
const grab = (kind: GrabKind) => {
  const hair = getStudio()?.hair;
  if (hair) patchView({ grab: grabbed(hair.locks, kind, hair.head), knot: '' });
};
const tieUp = (kind: TieKind) => {
  const s = getStudio();
  if (!s) return;
  let id = '';
  tool.edit((d) => {
    id = createBarber(s, () => tool.now().now).tie(d.now, viewNow().grab, kind, viewNow().twin);
  });
  patchView({ grab: [], knot: id, flip: false });
};
const readyMade = (id: string) => {
  const rig = getStudio()?.hair && getStudio()?.rig;
  const head = getStudio()?.hair?.head;
  if (!rig || !head) return;
  tool.edit((d) => {
    d.now.hair.tail = 'none';
    if (!LONG_BACKS.includes(d.now.hair.back)) d.now.hair.back = 'long';
    d.now.ties = knotted(id, locksOf({ ...d.now, ties: [] }, rig), head);
  });
  patchView({ grab: [], knot: '' });
};

function Knot({ tie }: { tie: Tie }) {
  const band = tool.use((d) => d.now.hue.band);
  const slide = (label: string, key: keyof typeof TIE_LIMITS, hint?: string) => (
    <Field label={label} hint={hint} className="min-w-56 flex-1">
      <Slider
        min={TIE_LIMITS[key][0]}
        max={TIE_LIMITS[key][1]}
        unit="%"
        value={tie[key]}
        onChange={tool.gesture.live((v: number) => changeTie(tie.id, { [key]: v }))}
        onCommit={tool.gesture.commit}
      />
    </Field>
  );
  return (
    <div className="flex w-full flex-col gap-2" data-testid="hair-knot">
      <Chips
        aria-label="綁法"
        items={TIE_KINDS.map((value) => ({ value, label: KNOT_LABEL[value] }))}
        value={tie.kind}
        onPick={(kind) => changeTie(tie.id, { kind: kind as TieKind })}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {slide('綁多緊', 'tight')}
        {tie.kind === 'bun' ? null : slide('長度', 'length')}
        {slide('粗細', 'size')}
        <Field label="髮圈" layout="inline">
          <Toggle checked={tie.ring} onCheckedChange={(ring) => changeTie(tie.id, { ring })} />
        </Field>
        {tie.ring ? (
          <Field label="髮圈的顏色" layout="inline">
            <GestureScope gesture={tool.gesture}>
              <ColorField
                value={tie.color || band}
                onChange={(color) => changeTie(tie.id, { color })}
              />
            </GestureScope>
          </Field>
        ) : null}
        <Button size="sm" icon={<Trash2 />} onClick={() => untie(tie.id)}>
          拆掉
        </Button>
      </div>
    </div>
  );
}
export function TieTool() {
  const { grab: held, knot, flip } = useView((s) => s.data);
  const ties = tool.use((d) => d.now.ties);
  const tie = ties.find((t) => t.id === knot);
  const full = ties.length >= MAX_TIES;
  return (
    <div className="flex w-full flex-col gap-2">
      <Field label="現成的綁法">
        <Chips
          aria-label="現成的綁法"
          items={LOOKS.map((l) => ({ value: l.id, label: l.name }))}
          onPick={readyMade}
        />
      </Field>
      <Field label="自己抓：在畫面的頭髮上塗，或一次抓">
        <Chips
          aria-label="一次抓"
          items={GRABS.map((value) => ({ value, label: GRAB_LABEL[value] }))}
          onPick={(v) => grab(v as GrabKind)}
        />
      </Field>
      {held.length ? (
        <div className="flex flex-col gap-2" data-testid="hair-held">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm">抓了 {held.length} 縷</span>
            <Button
              size="sm"
              icon={<Hand />}
              aria-pressed={flip}
              onClick={() => patchView({ flip: !flip })}
            >
              {flip ? '現在塗到的會放掉' : '塗錯了，改成放掉'}
            </Button>
            <Button size="sm" icon={<X />} onClick={() => patchView({ grab: [], flip: false })}>
              全部放掉
            </Button>
          </div>
          {full ? (
            <p className="m-0 text-xs text-muted">最多綁 {MAX_TIES} 處，先拆掉一個。</p>
          ) : (
            <Field label="綁成">
              <Chips
                aria-label="綁成"
                items={TIE_KINDS.map((value) => ({ value, label: KNOT_LABEL[value] }))}
                onPick={(v) => tieUp(v as TieKind)}
              />
            </Field>
          )}
        </div>
      ) : tie ? (
        <Knot tie={tie} />
      ) : null}
    </div>
  );
}

/* ---------- 別髮飾 ---------- */
const charms = TRINKETS.map((value) => ({
  value,
  label: TRINKET_LABEL[value],
  image: thumbUrl('trinket', value),
}));
export function TrinketTool() {
  const { trinket, charm } = useView((s) => s.data);
  const list = tool.use((d) => d.now.trinkets);
  const me = list.find((t) => t.id === trinket);
  const now = me ?? charm;
  /** 改選到的；沒有選就是下一個要別的 */
  const change = (v: Partial<Trinket>) => {
    const { turn: _, ...next } = v;
    patchView({ charm: { ...viewNow().charm, ...next } });
    if (!me) return;
    tool.edit((d) => {
      const it = d.now.trinkets.find((t) => t.id === me.id);
      if (!it) return;
      Object.assign(it, v);
      const other = viewNow().twin && d.now.trinkets.find((t) => t.id === it.pair);
      if (other) Object.assign(other, v, v.turn === undefined ? {} : { turn: -v.turn || 0 });
    });
  };
  const live = (key: 'size' | 'turn') => tool.gesture.live((v: number) => change({ [key]: v }));
  return (
    <div className="flex w-full flex-col gap-2" data-testid="hair-trinket">
      <ImageChoice
        label="髮飾"
        value={now.kind}
        options={charms}
        onChange={(kind: TrinketKind) => change({ kind })}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Field label="大小" className="min-w-56 flex-1">
          <Slider
            min={30}
            max={250}
            unit="%"
            value={now.size}
            onChange={live('size')}
            onCommit={tool.gesture.commit}
          />
        </Field>
        {me ? (
          <Field label="轉幾度" className="min-w-56 flex-1">
            <Slider
              min={-180}
              max={180}
              unit="°"
              value={me.turn}
              onChange={live('turn')}
              onCommit={tool.gesture.commit}
            />
          </Field>
        ) : null}
        <GestureScope gesture={tool.gesture}>
          <Field label="主色" layout="inline">
            <ColorField value={now.a} onChange={(a) => change({ a })} />
          </Field>
          <Field label="點綴" layout="inline">
            <ColorField value={now.b} onChange={(b) => change({ b })} />
          </Field>
        </GestureScope>
        {me ? (
          <>
            <Button size="sm" onClick={() => patchView({ trinket: '' })}>
              再別一個
            </Button>
            <Button
              size="sm"
              icon={<Trash2 />}
              onClick={() => {
                const gone = new Set([me.id, viewNow().twin ? me.pair : '']);
                tool.edit((d) => {
                  d.now.trinkets = d.now.trinkets.filter((t) => !gone.has(t.id));
                });
                patchView({ trinket: '' });
              }}
            >
              拿掉
            </Button>
          </>
        ) : null}
      </div>
      {list.length >= MAX_TRINKETS ? (
        <p className="m-0 text-xs text-muted">最多別 {MAX_TRINKETS} 個，先拿掉一個。</p>
      ) : null}
    </div>
  );
}

/* ---------- 整頭染 ---------- */
export function WholeDye() {
  const kind = tool.use((d) => d.now.dye.kind);
  const color = {
    get: (d: AvatarDoc) => d.now.dye.color,
    set: (d: AvatarDoc, v: string) => {
      d.now.dye.color = v;
    },
  };
  return (
    <>
      <Chips
        aria-label="整頭染法"
        size="md"
        items={DYES.map((value) => ({ value, label: DYE_LABEL[value] }))}
        value={kind}
        onPick={(v) =>
          tool.edit((d) => {
            d.now.dye.kind = v as (typeof DYES)[number];
          })
        }
      />
      {kind === 'none' ? null : (
        <>
          <F.Color label="染成" {...color} />
          {kind === 'streak' || kind === 'root' ? (
            <F.Slide
              label={kind === 'streak' ? '染幾成' : '染多長'}
              min={5}
              max={80}
              unit="%"
              get={(d) => d.now.dye.amount}
              set={(d, v) => {
                d.now.dye.amount = v;
              }}
            />
          ) : null}
          <p className="m-0 text-xs text-muted">{DYE_HINT[kind]}</p>
        </>
      )}
    </>
  );
}
