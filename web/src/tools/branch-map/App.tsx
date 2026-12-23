/** 分岔路線圖：一層一層選路的節點圖。規格：docs/refactor/specs/branch-map.md */
import { Footprints, Shuffle, Undo2 } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { withKit } from '@/core/interactive/playerKit';
import { Button, Field, Section, Select, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { type Layout, layoutOf, mapPicture } from './art';
import { mountBranch } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import {
  type BranchDoc,
  FOGS,
  KIND_NAME,
  LOOKS,
  listText,
  nameOf,
  type Spot,
  spotsOf,
  tool,
  walkOf,
} from './model';
import { KINDS, type Kind, PICKABLE } from './rules';
import { FOG_LABEL, LOOK_LABEL, S } from './strings';

const F = createDocFields(tool);
const mount = withKit(mountBranch);

/** 換了形狀的設定：個別改過的格子與走過的路對不上了，一起清掉 */
const shape = <K extends 'layers' | 'lanes' | 'paths' | 'seed'>(k: K) => ({
  get: (d: BranchDoc) => d[k],
  set: (d: BranchDoc, v: number) => {
    d[k] = v;
    d.edits = {};
    d.walk = [];
  },
});
function ShapeTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="路線" persistKey="branch-map:shape">
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="branch-next"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
              d.edits = {};
              d.walk = [];
            })
          }
        >
          換一張
        </Button>
        <F.Slide label="中間幾層" hint="不含起點和頭目。" min={2} max={15} {...shape('layers')} />
        <F.Slide label="最多幾列" min={2} max={6} {...shape('lanes')} />
        <F.Slide
          label="幾條路"
          hint="越多分岔越多；有些會走到一起。"
          min={2}
          max={8}
          {...shape('paths')}
        />
        <F.Num label="圖的編號" min={1} max={99999} {...shape('seed')} />
        <F.Switch label="頭目之前一定能休息" {...F.on('restBefore')} />
      </Section>
      <Section title="多常出現" persistKey="branch-map:weights">
        {PICKABLE.map((k) => (
          <F.Slide
            key={k}
            label={KIND_NAME[k]}
            min={0}
            max={100}
            get={(d) => d.weights[k as Exclude<Kind, 'boss'>]}
            set={(d, v) => {
              d.weights[k as Exclude<Kind, 'boss'>] = v;
            }}
          />
        ))}
      </Section>
      <Section title="樣子" persistKey="branch-map:look">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="出發之前的話" rows={2} maxLength={300} {...F.on('intro')} />
        <F.Seg
          label="背景"
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
        <F.Switch label="由下往上走" {...F.on('upright')} />
      </Section>
    </div>
  );
}
function ListsTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {KINDS.map((k) => (
        <Section key={k} title={KIND_NAME[k]} persistKey={`branch-map:list-${k}`}>
          <F.Text
            label={`「${KIND_NAME[k]}」叫什麼`}
            maxLength={6}
            get={(d) => d.names[k]}
            set={(d, v) => {
              d.names[k] = v;
            }}
          />
          <F.Text
            label={`${KIND_NAME[k]}的內容`}
            hint="一行一個，用完會從頭再用。"
            rows={k === 'boss' ? 2 : 4}
            maxLength={1500}
            get={(d) => d.lists[k]}
            set={(d, v) => {
              d.lists[k] = v;
            }}
          />
        </Section>
      ))}
    </div>
  );
}
function RunTab({
  spots,
  picked,
  onPick,
}: {
  spots: readonly Spot[];
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const d = tool.use((v) => v);
  const walk = walkOf(d, spots);
  const by = new Map(spots.map((s) => [s.id, s]));
  const here = by.get(walk[walk.length - 1]!)!;
  const one = picked ? by.get(picked) : undefined;
  const row = (s: Spot) => {
    const same = spots.filter((x) => x.layer === s.layer);
    return same.length > 1 ? String.fromCharCode(65 + same.indexOf(s)) : '';
  };
  const write = (s: Spot, v: Partial<{ kind: Kind; text: string }>) =>
    tool.edit((n) => {
      const old = n.edits[s.id] ?? { kind: s.kind as Kind, text: '' };
      n.edits[s.id] = { ...old, ...v };
    });
  const editable = spots.filter((s) => s.kind !== 'start');
  const now = one && one.kind !== 'start' ? one : editable[0]!;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="走到哪裡" persistKey="branch-map:walk">
        <p className="m-0 text-sm" role="status" data-testid="branch-here">
          第 {here.layer} 層：{nameOf(d, here)}
          {here.text ? `，${here.text}` : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          {here.next.map((id) => {
            const s = by.get(id)!;
            return (
              <Button
                key={id}
                icon={<Footprints />}
                onClick={() =>
                  tool.edit((n) => {
                    n.walk = [...walk, id];
                  })
                }
              >
                {`走到 ${s.layer}${row(s)} ${nameOf(d, s)}`}
              </Button>
            );
          })}
          {walk.length > 1 ? (
            <Button
              icon={<Undo2 />}
              onClick={() =>
                tool.edit((n) => {
                  n.walk = walk.slice(0, -1);
                })
              }
            >
              退一步
            </Button>
          ) : null}
        </div>
        <F.Seg
          label="還沒走到的看得到多少"
          columns={2}
          {...F.on('fog')}
          options={FOGS.map((v) => ({ value: v, label: FOG_LABEL[v] }))}
        />
      </Section>
      <Section title="改一格" persistKey="branch-map:edit">
        <Field label="哪一格" hint="也可以直接點主持人圖上的格子。">
          <Select
            value={now.id}
            data-testid="branch-spot"
            options={editable.map((s) => ({
              value: s.id,
              label: `${s.layer}${row(s)}　${nameOf(d, s)}`,
            }))}
            onValueChange={onPick}
          />
        </Field>
        <Field label="種類">
          <Select
            value={now.kind}
            options={KINDS.map((k) => ({ value: k, label: KIND_NAME[k] }))}
            onValueChange={(v) => write(now, { kind: v as Kind })}
          />
        </Field>
        <F.Text
          key={now.id}
          label="這一格的內容"
          hint={`空著就用清單的：${now.text || '（清單是空的）'}`}
          rows={3}
          maxLength={120}
          get={(n) => n.edits[now.id]?.text ?? ''}
          set={(n, v) => {
            const old = n.edits[now.id] ?? { kind: now.kind as Kind, text: '' };
            n.edits[now.id] = { ...old, text: v };
          }}
        />
        {d.edits[now.id] ? (
          <Button
            onClick={() =>
              tool.edit((n) => {
                delete n.edits[now.id];
              })
            }
          >
            還原這一格
          </Button>
        ) : null}
      </Section>
    </div>
  );
}
/** 主持人圖上可以點的格子 */
function Spots({
  d,
  spots,
  layout,
  picked,
  onPick,
}: {
  d: BranchDoc;
  spots: readonly Spot[];
  layout: Layout;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <fieldset aria-label="選一格來改" className="absolute inset-0 m-0 border-0 p-0">
      {spots
        .filter((s) => s.kind !== 'start')
        .map((s) => {
          const p = layout.at.get(s.id)!;
          return (
            <button
              key={s.id}
              type="button"
              aria-label={`第 ${s.layer} 層 ${nameOf(d, s)}：${s.text || '沒有內容'}`}
              aria-pressed={s.id === picked}
              onClick={() => onPick(s.id)}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-2 border-dashed border-transparent bg-transparent p-0 hover:border-accent focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent"
              style={{
                left: pct(p.x, layout.width),
                top: pct(p.y, layout.height),
                width: pct(p.r * 2.5, layout.width),
                aspectRatio: '1',
                minWidth: 24,
              }}
            />
          );
        })}
    </fieldset>
  );
}

export function App() {
  const d: BranchDoc = useDeferredValue(tool.use((v) => v));
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useState('shape');
  const { layers, lanes, paths, seed, weights, restBefore, lists, edits } = d;
  const spots = useMemo(
    () => spotsOf({ layers, lanes, paths, seed, weights, restBefore, lists, edits }),
    [layers, lanes, paths, seed, weights, restBefore, lists, edits],
  );
  const config = useMemo(() => playConfig(d, spots), [d, spots]);
  const { look } = d;
  const css = useMemo(() => playCss({ look }), [look]);
  const views = useMemo(
    () => [
      {
        value: 'host',
        label: '主持人',
        picture: () => mapPicture(d, spots, { walk: walkOf(d, spots), host: true }),
        overlay: (
          <Spots
            d={d}
            spots={spots}
            layout={layoutOf(d, spots)}
            picked={tab === 'run' ? picked : null}
            onPick={(id) => {
              setPicked(id);
              setTab('run');
            }}
          />
        ),
      },
      {
        value: 'player',
        label: '玩家看到的',
        picture: () => mapPicture(d, spots, { walk: walkOf(d, spots), host: false }),
      },
    ],
    [d, spots, picked, tab],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  return (
    <PictureToolShell
      tool={tool}
      id="branch"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="host"
      tab={tab}
      onTab={setTab}
      tabs={[
        { value: 'shape', label: '路線', content: <ShapeTab /> },
        { value: 'lists', label: '內容', content: <ListsTab /> },
        {
          value: 'run',
          label: '帶團',
          content: <RunTab spots={spots} picked={picked} onPick={setPicked} />,
        },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能選路，每次打開都從起點開始。',
      }}
      views={views}
      output={
        <Section title="文字清單" persistKey="branch-map:text">
          <TextOutputPanel title="每一格的內容" text={listText(d, spots)} />
        </Section>
      }
    />
  );
}
