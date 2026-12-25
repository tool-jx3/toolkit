/** 拍照：每一格的姿勢、表情、道具、鏡頭、背景 */
import { Dices } from 'lucide-react';
import { useCallback } from 'react';
import { Button, Checkbox, Field, FieldRow, Section, Segmented, TextArea } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { BACK_LIST, BACKS, type BackId, drawBack } from './backdrop';
import { Ink, Live } from './bits';
import { Col, DollPicker, F, paintFace, useDoll } from './DollPanel';
import { actNow, editAct } from './edits';
import { MOOD_LIST, type MoodId } from './face';
import { faceNow } from './figure';
import { assets, type BoothDoc, tool } from './model';
import { type GridOption, optionsOf, PartGrid, THUMB } from './PartGrid';
import { DANCES, POSES, poseOf } from './poses';
import { PROP_LIST } from './props';
import { playScript, rollPoses, SCRIPT_LIST, SCRIPTS } from './scripts';
import { patchView, useView, viewNow } from './session';
import { newAct, wearOf } from './sets';
import { layoutOf } from './sheet';
import * as L from './strings';
import { type Act, type Back, type CutDoc, FRAMES, GAZES, GROUPS, LIGHTS } from './types';
import { listOf, WearColors } from './WearPanel';

const cutNow = (d: BoothDoc): CutDoc => (d.cuts[viewNow().cut] ?? d.cuts[0]) as CutDoc;
const editCut = (f: (c: CutDoc) => void) => tool.edit((d) => f(cutNow(d)));
const act = <K extends keyof Act>(k: K) => ({
  get: (d: BoothDoc): Act[K] => actNow(d)[k],
  set: (d: BoothDoc, v: Act[K]) => {
    actNow(d)[k] = v;
  },
});
const shot = <K extends keyof CutDoc['shot']>(k: K) => ({
  get: (d: BoothDoc): CutDoc['shot'][K] => cutNow(d).shot[k],
  set: (d: BoothDoc, v: CutDoc['shot'][K]) => {
    cutNow(d).shot[k] = v;
  },
});
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

function CutPicker() {
  const at = useView((s) => s.data.cut);
  const n = tool.use((d) => layoutOf(d.paper.layout).cells.length);
  return (
    <Segmented
      aria-label="調哪一格"
      value={String(Math.min(at, n - 1))}
      options={Array.from({ length: n }, (_, i) => ({ value: String(i), label: `第 ${i + 1} 格` }))}
      onValueChange={(v) => patchView({ cut: Number(v) })}
    />
  );
}
function Booth() {
  const { surprise, sound } = useView((s) => s.data);
  const dolls = tool.use((d) => d.dolls.length);
  return (
    <Section
      title="一次擺好全部"
      description="挑一輪姿勢，每一格的姿勢、表情、鏡頭一起換；衣服、道具和背景不動。"
      persistKey="animal-booth:scripts"
    >
      <div className="grid grid-cols-2 gap-1.5">
        {SCRIPTS.map((id) => (
          <Button
            key={id}
            className="h-auto min-w-0 flex-col items-start gap-0.5 py-1.5 text-left"
            data-testid={`booth-script-${id}`}
            onClick={() =>
              tool.edit((d) => {
                playScript(d.cuts, id, dolls);
              })
            }
          >
            <span>{SCRIPT_LIST[id].label}</span>
            <span className="w-full whitespace-normal text-xs font-normal text-muted">
              {SCRIPT_LIST[id].note}
            </span>
          </Button>
        ))}
      </div>
      <Button
        icon={<Dices />}
        data-testid="booth-roll-poses"
        onClick={() =>
          tool.edit((d) => {
            rollPoses(d.cuts);
          })
        }
      >
        每一格隨機
      </Button>
      <Checkbox
        label="按「開拍」時每一格都換隨機的姿勢"
        checked={surprise}
        onCheckedChange={(v) => patchView({ surprise: v === true })}
      />
      <Checkbox
        label="開拍時有倒數和快門的聲音"
        checked={sound}
        onCheckedChange={(v) => patchView({ sound: v === true })}
      />
    </Section>
  );
}
const POSE_OPTIONS: GridOption<string>[] = POSES.map((value) => ({
  value,
  label: poseOf(value).label,
}));
const DANCE_OPTIONS: GridOption<string>[] = DANCES.map((value) => ({
  value,
  label: poseOf(value).label,
}));
const MOOD_OPTIONS = optionsOf(MOOD_LIST);
function Pose() {
  const a = useAct();
  const dance = a.pose.startsWith('d-');
  const pick = (id: string) =>
    editAct((x) => {
      x.pose = id;
    });
  return (
    <>
      <Section title="姿勢" persistKey="animal-booth:pose" summary={poseOf(a.pose).label}>
        <F.Switch label="左右相反" {...act('flip')} />
        <PartGrid label="姿勢" kind="pose" value={a.pose} options={POSE_OPTIONS} onChange={pick} />
      </Section>
      <Section
        title="舞蹈"
        description="存成 GIF 或影片時會一直跳；照片停在你選的那一刻。"
        persistKey="animal-booth:dance"
        defaultOpen={false}
        summary={dance ? poseOf(a.pose).label : undefined}
      >
        <PartGrid
          label="舞蹈"
          kind="dance"
          value={a.pose}
          options={DANCE_OPTIONS}
          onChange={pick}
        />
        {dance ? (
          <F.Slide label="停在哪一刻" min={0} max={1} step={0.02} {...act('moment')} />
        ) : null}
      </Section>
    </>
  );
}
function useAct(): Act {
  useView((s) => `${s.data.doll}-${s.data.cut}`);
  return tool.use(actNow);
}
function Mood() {
  const a = useAct();
  const d = useDoll();
  const draw = useCallback(
    (c: CanvasRenderingContext2D, v: MoodId) => {
      paintFace(c, d, d.face, faceNow(d, newAct('stand', v), [0, 0]));
    },
    [d],
  );
  return (
    <Section title="表情" persistKey="animal-booth:mood" summary={MOOD_LIST[a.mood].label}>
      <PartGrid<MoodId>
        label="表情"
        kind="mood"
        value={a.mood}
        options={MOOD_OPTIONS}
        onChange={(v) =>
          editAct((x) => {
            x.mood = v;
          })
        }
        draw={draw}
      />
      <F.Pick label="看哪裡" {...act('gaze')} options={opts(GAZES, L.GAZE_LABEL)} />
    </Section>
  );
}
const PROP_OPTIONS = listOf('prop').map((o) => (o.value === 'none' ? { ...o, label: '不拿' } : o));
function Prop() {
  const a = useAct();
  const p = a.prop;
  const sign = p && (PROP_LIST as Record<string, { text?: boolean }>)[p.id]?.text;
  return (
    <Section
      title="手上拿的"
      persistKey="animal-booth:prop"
      summary={p ? (PROP_LIST as Record<string, { label: string }>)[p.id]?.label : '不拿'}
    >
      <PartGrid
        label="手上拿的"
        kind="prop"
        value={p?.id ?? 'none'}
        options={PROP_OPTIONS}
        onChange={(id) =>
          editAct((x) => {
            x.prop = id === 'none' ? null : wearOf('prop', id);
          })
        }
      />
      {p ? (
        <>
          {sign ? (
            <Field label="牌子上的字" hint="最多四行，按 Enter 換行。">
              <TextArea
                rows={2}
                maxLength={40}
                value={a.text}
                onChange={(e) =>
                  editAct((x) => {
                    x.text = e.target.value;
                  })
                }
                onFocus={tool.gesture.begin}
                onBlur={tool.gesture.commit}
                data-testid="booth-sign"
              />
            </Field>
          ) : null}
          {sign ? <F.Color label="字的顏色" {...act('ink')} /> : null}
          <WearColors
            slot="prop"
            wear={p}
            onChange={(f) =>
              editAct((x) => {
                x.prop && f(x.prop);
              })
            }
          />
          <F.Switch label="拿低一點" {...act('low')} />
          <Button
            size="sm"
            onClick={() =>
              tool.edit((d) => {
                const now = structuredClone(actNow(tool.now()));
                const i = Math.min(viewNow().doll, d.dolls.length - 1);
                for (const c of d.cuts) {
                  const x = c.acts[i];
                  if (x)
                    Object.assign(x, {
                      prop: structuredClone(now.prop),
                      text: now.text,
                      ink: now.ink,
                      low: now.low,
                    });
                }
              })
            }
          >
            每一格都拿這個
          </Button>
        </>
      ) : null}
    </Section>
  );
}
function Place() {
  const n = tool.use((d) => d.dolls.length);
  return (
    <Section title="站的位置" persistKey="animal-booth:place" defaultOpen={false}>
      {n > 1 ? (
        <F.Seg
          label="大家怎麼站"
          get={(d) => cutNow(d).group}
          set={(d, v) => {
            cutNow(d).group = v;
          }}
          options={opts(
            GROUPS.filter((g) => g !== 'rows' || n >= 3),
            L.GROUP_LABEL,
          )}
        />
      ) : null}
      <F.Slide label="轉身" min={-180} max={180} step={2} unit="°" {...act('turn')} />
      <F.Slide label="左右" min={-20} max={20} step={0.2} {...act('x')} />
      <F.Slide label="高低" min={-10} max={20} step={0.2} {...act('y')} />
      <F.Slide label="前後" min={-20} max={20} step={0.2} {...act('z')} />
    </Section>
  );
}
function Lens() {
  return (
    <Section title="鏡頭" description="直接拖曳右邊的畫面也可以。" persistKey="animal-booth:lens">
      <F.Seg label="拍多大" {...shot('frame')} options={opts(FRAMES, L.FRAME_LABEL)} />
      <F.Switch label="廣角" hint="靠很近拍，頭會變大，像大頭貼。" {...shot('wide')} />
      <F.Slide label="從旁邊拍" min={-180} max={180} step={1} unit="°" {...shot('yaw')} />
      <F.Slide label="從上面拍" min={-20} max={70} step={1} unit="°" {...shot('pitch')} />
      <F.Slide label="歪一點" min={-45} max={45} step={1} unit="°" {...shot('roll')} />
      <F.Slide label="遠近" min={0.4} max={3} step={0.02} unit="倍" {...shot('zoom')} />
    </Section>
  );
}

/* ---------- 背景 ---------- */
const drawScene = (c: CanvasRenderingContext2D, v: string) => {
  c.save();
  c.beginPath();
  c.roundRect(3, 3, THUMB - 6, THUMB - 6, 14);
  c.clip();
  const b = BACK_LIST[v as BackId];
  drawBack(c, THUMB, THUMB, { id: v, a: b.a, b: b.b, image: null, blur: 0 }, null);
  c.restore();
};
/** 選背景：相紙也用這個 */
export function BackPicker({
  label,
  value,
  onChange,
  image = true,
}: {
  label: string;
  value: Back;
  onChange: (f: (b: Back) => void) => void;
  image?: boolean;
}) {
  const images = tool.use((d) => d.images);
  const own = value.id === 'image' ? (images.find((i) => i.id === value.image) ?? null) : null;
  return (
    <>
      {(['plain', 'pattern', 'scene'] as const).map((kind) => (
        <Field key={kind} label={L.BACK_KIND[kind]}>
          <PartGrid
            label={`${label}：${L.BACK_KIND[kind]}`}
            kind="scene"
            value={value.id}
            options={BACKS.filter((id) => BACK_LIST[id].kind === kind).map((id) => ({
              value: id as string,
              label: BACK_LIST[id].label,
            }))}
            onChange={(id) =>
              onChange(
                (b) =>
                  void Object.assign(b, {
                    id,
                    a: BACK_LIST[id as BackId].a,
                    b: BACK_LIST[id as BackId].b,
                    image: null,
                  }),
              )
            }
            draw={drawScene}
          />
        </Field>
      ))}
      {value.id === 'image' ? null : (
        <FieldRow>
          <Field label="顏色">
            <Ink
              value={value.a}
              onChange={(v) =>
                onChange((b) => {
                  b.a = v;
                })
              }
            />
          </Field>
          <Field label="第二個顏色">
            <Ink
              value={value.b}
              onChange={(v) =>
                onChange((b) => {
                  b.b = v;
                })
              }
            />
          </Field>
        </FieldRow>
      )}
      {image ? (
        <Field label="自己的圖">
          <DocImage
            assets={assets}
            value={own}
            maxSide={1800}
            label="放一張圖當背景"
            library="photo"
            onChange={(ref) => {
              if (ref)
                tool.edit((d) => {
                  if (!d.images.some((i) => i.id === ref.id)) d.images.push(ref);
                });
              onChange(
                (b) =>
                  void Object.assign(
                    b,
                    ref ? { id: 'image', image: ref.id } : { id: 'plain', image: null },
                  ),
              );
            }}
          />
        </Field>
      ) : null}
      {own ? (
        <Field label="背景模糊">
          <Live
            value={value.blur}
            min={0}
            max={10}
            step={0.5}
            onChange={(v) =>
              onChange((b) => {
                b.blur = v;
              })
            }
          />
        </Field>
      ) : null}
    </>
  );
}
function Scene() {
  useView((s) => s.data.cut);
  const back = tool.use((d) => cutNow(d).back);
  return (
    <Section
      title="背景與燈光"
      persistKey="animal-booth:back"
      summary={back.id === 'image' ? '自己的圖' : BACK_LIST[back.id as BackId]?.label}
    >
      <F.Pick
        label="燈光"
        get={(d) => cutNow(d).light}
        set={(d, v) => {
          cutNow(d).light = v;
        }}
        options={opts(LIGHTS, L.LIGHT_LABEL)}
      />
      <BackPicker label="背景" value={back} onChange={(f) => editCut((c) => f(c.back))} />
      <Button
        size="sm"
        onClick={() =>
          tool.edit((d) => {
            const now = structuredClone(cutNow(tool.now()));
            for (const c of d.cuts) {
              c.back = structuredClone(now.back);
              c.light = now.light;
            }
          })
        }
      >
        每一格都用這個背景
      </Button>
    </Section>
  );
}
export function ShootPanel() {
  const n = tool.use((d) => d.dolls.length);
  return (
    <Col>
      <CutPicker />
      {n > 1 ? <DollPicker /> : null}
      <Booth />
      <Pose />
      <Mood />
      <Prop />
      <Lens />
      <Place />
      <Scene />
    </Col>
  );
}
