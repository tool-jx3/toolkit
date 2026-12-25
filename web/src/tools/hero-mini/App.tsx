/** 立體冒險者棋子：捏一個角色，存成 STL 印出來。規格：docs/refactor/specs/hero-mini.md */

import { BookmarkPlus, Dices, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import {
  Button,
  ExportPanel,
  type ExportSettings,
  Field,
  FieldRow,
  IconButton,
  Notice,
  Section,
  Segmented,
  StatGrid,
  Tabs,
  useToast,
  useWebpSupport,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { SpinPageButton } from '@/ui/SpinPageButton';
import { BASES, GROUNDS } from './base';
import {
  exportModel,
  exportView,
  isMoving,
  nameOf,
  partyZip,
  spinAround,
  viewSize,
} from './exporting';
import { canHold, type Hero } from './figure';
import { EMBLEMS, ITEMS, SHIELDS } from './gear';
import { BEARDS, HAIRS } from './head';
import {
  ASPECTS,
  FINE,
  FINISHES,
  MAX_KEPT,
  type MiniDoc,
  type Piece,
  samplePiece,
  tool,
} from './model';
import { PartGrid, thumbUrl } from './PartGrid';
import { Preview } from './Preview';
import { POSES, poseOf } from './poses';
import { COLORS, HAIR_COLORS, PALETTES, type RollPart, rollLook, SAMPLES } from './presets';
import { BUILDS, RACES, raceOf } from './races';
import { getStage, type OutputKind, patchView, type TabId, useView, viewNow } from './session';
import * as L from './strings';
import { BACKS, BELTS, BOTTOMS, GLOVES, HATS, SHOES, SHOULDERS, TOPS } from './wear';

const { S } = L;
const F = createDocFields(tool);
const hero = <K extends keyof Hero>(k: K) => ({
  get: (d: MiniDoc): Hero[K] => d.now.hero[k],
  set: (d: MiniDoc, v: Hero[K]) => {
    d.now.hero[k] = v;
  },
});
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const Col = ({ children }: { children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-4">{children}</div>
);

/** 一段縮圖選單 */
function Part<K extends keyof Hero>({
  k,
  label,
  list,
  names,
  closed,
  after,
}: {
  k: K;
  label: string;
  list: readonly (Hero[K] & string)[];
  names: Record<string, string>;
  closed?: boolean;
  after?: (d: MiniDoc) => void;
}) {
  const value = tool.use((d) => d.now.hero[k]) as Hero[K] & string;
  const kind = k === 'right' || k === 'left' ? 'item' : k;
  return (
    <Section
      title={label}
      persistKey={`hero-mini:${k}`}
      defaultOpen={!closed}
      summary={names[value]}
    >
      <PartGrid
        label={label}
        value={value}
        options={list.map((v) => ({
          value: v,
          label: names[v] as string,
          image: thumbUrl(kind, v),
        }))}
        onChange={(v) =>
          tool.edit((d) => {
            d.now.hero[k] = v;
            after?.(d);
          })
        }
      />
    </Section>
  );
}

/* ---------- 開始 ---------- */
const newSeed = () => 1 + Math.floor(Math.random() * 1e8);
function roll(part: RollPart) {
  const { now, base: floor } = tool.now();
  const seed = newSeed();
  const r = rollLook(seed, { hero: now.hero, colors: now.colors, ground: floor.ground }, part);
  tool.edit((d) => {
    /* 範例的名字不跟著；自己取的留著 */
    if (part === 'all' && SAMPLES.some((s) => s.name === now.name)) d.now.name = '';
    d.now.hero = r.hero;
    d.now.colors = r.colors;
    if (part !== 'color') d.now.seed = seed;
    if (part === 'all') d.base.ground = r.ground as MiniDoc['base']['ground'];
  });
}
const load = (p: Piece, ground?: string) =>
  tool.edit((d) => {
    d.now = structuredClone(p);
    if (ground) d.base.ground = ground as MiniDoc['base']['ground'];
  });
const about = (p: Piece) => `${L.RACE_LABEL[p.hero.race]}・${poseOf(p.hero.pose).name}`;
function StartTab() {
  const kept = tool.use((d) => d.kept);
  const toast = useToast();
  return (
    <Col>
      <Section title="抽一個" persistKey="hero-mini:roll">
        <div className="grid grid-cols-2 gap-2">
          {(['all', 'look', 'gear', 'color'] as const).map((p) => (
            <Button
              key={p}
              variant={p === 'all' ? 'primary' : undefined}
              icon={p === 'all' ? <Dices /> : undefined}
              onClick={() => roll(p)}
              data-testid={`mini-roll-${p}`}
            >
              {L.ROLL_LABEL[p]}
            </Button>
          ))}
        </div>
        <F.Text
          label="名字"
          hint="當檔名；也可以在「底座」刻上去。"
          maxLength={24}
          get={(d) => d.now.name}
          set={(d, v) => {
            d.now.name = v;
          }}
        />
        <Button
          icon={<BookmarkPlus />}
          data-testid="mini-keep"
          onClick={() => {
            if (tool.now().kept.length >= MAX_KEPT) {
              toast({ title: `最多留 ${MAX_KEPT} 個`, tone: 'warning' });
              return;
            }
            tool.edit((d) => {
              d.kept.push(structuredClone(tool.now().now));
            });
            toast({ title: '留下來了', tone: 'success' });
          }}
        >
          留下來
        </Button>
      </Section>
      {kept.length ? (
        <Section title={`留下來的 ${kept.length} 個`} persistKey="hero-mini:kept">
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="mini-kept">
            {kept.map((p, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 同一個角色可以留兩次，位置就是它的身分
              <li key={i} className="flex items-center gap-1.5">
                <Button className="min-w-0 flex-1 justify-start gap-2" onClick={() => load(p)}>
                  <span
                    aria-hidden
                    className="size-4 flex-none rounded-full border border-border-strong"
                    style={{
                      background: `linear-gradient(135deg, ${p.colors.main} 50%, ${p.colors.second} 50%)`,
                    }}
                  />
                  <span className="truncate">{p.name || '還沒取名字'}</span>
                  <span className="truncate text-xs font-normal text-muted">{about(p)}</span>
                </Button>
                <IconButton
                  label={`拿掉第 ${i + 1} 個`}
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
        </Section>
      ) : null}
      <Section title="範例" persistKey="hero-mini:samples">
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2 p-0">
          {SAMPLES.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => load(samplePiece(i), s.ground)}
                className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1.5 text-center hover:border-accent"
              >
                <img
                  src={thumbUrl('sample', s.id)}
                  alt=""
                  width={132}
                  height={176}
                  loading="lazy"
                  className="block h-auto w-full rounded-sm"
                />
                <span className="truncate text-xs text-fg">{s.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </Col>
  );
}

/* ---------- 人物、衣服、裝備、姿勢 ---------- */
function BodyTab() {
  const form = tool.use((d) => d.now.hero.form);
  const race = tool.use((d) => d.now.hero.race);
  const hat = tool.use((d) => d.now.hero.hat);
  const hairy = raceOf(race).hairy;
  return (
    <Col>
      <Part
        k="race"
        label="種族"
        list={RACES}
        names={L.RACE_LABEL}
        after={(d) => {
          d.now.colors.skin = raceOf(d.now.hero.race).skin;
        }}
      />
      <Section title="體格" persistKey="hero-mini:body">
        <F.Seg
          label="性別"
          get={(d) => d.now.hero.form}
          set={(d, v) => {
            d.now.hero.form = v;
            if (v === 'f' && d.now.hero.top === 'bare') d.now.hero.top = 'wrap';
          }}
          options={opts(['m', 'f'] as const, L.FORM_LABEL)}
        />
        <F.Seg label="體型" {...hero('build')} options={opts(BUILDS, L.BUILD_LABEL)} />
      </Section>
      {hairy ? (
        <>
          {hat === 'great' || hat === 'hood' ? (
            <Notice tone="info">現在的帽子把頭髮全部遮住了，在「衣服」那一頁換。</Notice>
          ) : null}
          <Part k="hair" label="頭髮" list={HAIRS} names={L.HAIR_LABEL} />
          {form === 'm' ? (
            <Part k="beard" label="鬍子" list={BEARDS} names={L.BEARD_LABEL} closed />
          ) : null}
        </>
      ) : null}
    </Col>
  );
}
function WearTab() {
  const form = tool.use((d) => d.now.hero.form);
  return (
    <Col>
      <Part
        k="top"
        label="上衣與盔甲"
        list={TOPS.filter((t) => t !== 'bare' || form === 'm')}
        names={L.TOP_LABEL}
      />
      <Part k="bottom" label="褲子與裙子" list={BOTTOMS} names={L.BOTTOM_LABEL} />
      <Part k="hat" label="帽子與頭盔" list={HATS} names={L.HAT_LABEL} />
      <Part k="shoulders" label="肩甲" list={SHOULDERS} names={L.SHOULDERS_LABEL} closed />
      <Part k="gloves" label="手套" list={GLOVES} names={L.GLOVES_LABEL} closed />
      <Part k="shoes" label="鞋子" list={SHOES} names={L.SHOES_LABEL} closed />
      <Part k="belt" label="腰帶" list={BELTS} names={L.BELT_LABEL} closed />
      <Part k="back" label="背上" list={BACKS} names={L.BACK_LABEL} />
    </Col>
  );
}
function GearTab() {
  const h = tool.use((d) => d.now.hero);
  const pose = poseOf(h.pose);
  const r = canHold(h.pose, 'R');
  const l = canHold(h.pose, 'L');
  return (
    <Col>
      {!r || !l ? (
        <Notice tone="info">
          {pose.two
            ? `「${pose.name}」是兩隻手握同一樣東西，只用右手的。`
            : `「${pose.name}」的${!r && !l ? '兩隻手' : r ? '左手' : '右手'}沒辦法拿東西；要拿的話到「姿勢」換一個。`}
        </Notice>
      ) : null}
      {r ? (
        <Part
          k="right"
          label={pose.two ? '兩手拿的' : '右手拿的'}
          list={ITEMS}
          names={L.ITEM_LABEL}
        />
      ) : null}
      {l ? <Part k="left" label="左手拿的" list={ITEMS} names={L.ITEM_LABEL} /> : null}
      {(r && SHIELDS.includes(h.right)) || (l && SHIELDS.includes(h.left)) ? (
        <Section title="盾牌的紋章" persistKey="hero-mini:emblem">
          <F.Seg label="紋章" {...hero('emblem')} options={opts(EMBLEMS, L.EMBLEM_LABEL)} />
        </Section>
      ) : null}
    </Col>
  );
}
const POSE_NAMES = Object.fromEntries(POSES.map((p) => [p.id, p.name]));
const POSE_IDS = POSES.map((p) => p.id);
const PoseTab = () => (
  <Col>
    <Part
      k="pose"
      label="姿勢"
      list={POSE_IDS}
      names={POSE_NAMES}
      after={(d) => {
        /* 這兩個姿勢沒有東西會很怪 */
        if (d.now.hero.pose === 'bow') d.now.hero.left = 'bow';
        if (d.now.hero.pose === 'lute') d.now.hero.left = 'lute';
      }}
    />
  </Col>
);

/* ---------- 底座、顏色 ---------- */
const base = <K extends keyof MiniDoc['base']>(k: K) => ({
  get: (d: MiniDoc): MiniDoc['base'][K] => d.base[k],
  set: (d: MiniDoc, v: MiniDoc['base'][K]) => {
    d.base[k] = v;
  },
});
const BASE_SIZES = [25, 28, 32, 40, 50];
function BaseTab() {
  const b = tool.use((d) => d.base);
  return (
    <Col>
      <Section title="底座" persistKey="hero-mini:base">
        <F.Seg label="形狀" {...base('shape')} options={opts(BASES, L.BASE_LABEL)} />
        {b.shape === 'none' ? (
          <p className="m-0 text-sm text-muted">只在腳下留薄薄一片，可以黏到自己的底座上。</p>
        ) : (
          <>
            <F.Slide label="直徑或邊長" min={15} max={120} step={1} unit="mm" {...base('size')} />
            <div className="flex flex-wrap gap-1.5">
              {BASE_SIZES.map((v) => (
                <Button
                  key={v}
                  size="sm"
                  pressed={b.size === v}
                  onClick={() =>
                    tool.edit((d) => {
                      d.base.size = v;
                    })
                  }
                >
                  {v} mm
                </Button>
              ))}
            </div>
            <F.Switch label="把名字刻在前面" {...base('engrave')} />
          </>
        )}
      </Section>
      {b.shape === 'none' ? null : (
        <>
          <Section title="地面" persistKey="hero-mini:ground">
            <PartGrid
              label="地面"
              value={b.ground}
              options={GROUNDS.map((v) => ({
                value: v,
                label: L.GROUND_LABEL[v],
                image: thumbUrl('ground', v),
              }))}
              onChange={(v) =>
                tool.edit((d) => {
                  d.base.ground = v;
                })
              }
            />
          </Section>
          <Section
            title="磁鐵洞"
            description="底下留一個圓洞，印好再黏磁鐵。洞要比磁鐵大一點點，例如 5 mm 的磁鐵用 5.2。"
            persistKey="hero-mini:magnet"
            defaultOpen={false}
          >
            <F.Switch
              label="留磁鐵洞"
              get={(d) => d.base.magnet > 0}
              set={(d, v) => {
                d.base.magnet = v ? 5.2 : 0;
              }}
            />
            {b.magnet > 0 ? (
              <FieldRow>
                <F.Num label="直徑" min={1} max={12} step={0.1} unit="mm" {...base('magnet')} />
                <F.Num label="深度" min={0.5} max={5} step={0.1} unit="mm" {...base('depth')} />
              </FieldRow>
            ) : null}
          </Section>
        </>
      )}
    </Col>
  );
}
function ColorTab() {
  const colors = tool.use((d) => d.now.colors);
  const finish = tool.use((d) => d.finish);
  return (
    <Col>
      <Section title="看起來像" persistKey="hero-mini:finish">
        <F.Seg
          label="表面"
          get={(d) => d.finish}
          set={(d, v) => {
            d.finish = v;
          }}
          options={opts(FINISHES, { paint: '上好色', resin: '灰色樹脂', bronze: '銅像' })}
        />
      </Section>
      {finish === 'paint' ? (
        <>
          <Section title="配色" persistKey="hero-mini:palette">
            <div className="grid grid-cols-2 gap-2">
              {PALETTES.map((p) => (
                <Button
                  key={p.id}
                  className="justify-start gap-2"
                  pressed={Object.entries(p.colors).every(
                    ([k, v]) => colors[k as keyof typeof colors] === v,
                  )}
                  onClick={() =>
                    tool.edit((d) => {
                      Object.assign(d.now.colors, p.colors);
                    })
                  }
                >
                  <span
                    aria-hidden
                    className="flex flex-none overflow-hidden rounded-sm border border-border-strong"
                  >
                    {[p.colors.main, p.colors.second, p.colors.metal, p.colors.trim].map((c) => (
                      <span key={c} className="h-4 w-2.5" style={{ background: c }} />
                    ))}
                  </span>
                  <span className="truncate">{p.name}</span>
                </Button>
              ))}
            </div>
            <Field label="頭髮的顏色">
              <div className="flex flex-wrap gap-1.5">
                {HAIR_COLORS.map((c, i) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`髮色 ${i + 1}`}
                    aria-pressed={colors.hair === c}
                    className="focus-visible:focus-ring size-8 cursor-pointer rounded-full border-2 border-border aria-pressed:border-accent"
                    style={{ background: c }}
                    onClick={() =>
                      tool.edit((d) => {
                        d.now.colors.hair = c;
                      })
                    }
                  />
                ))}
              </div>
            </Field>
          </Section>
          <Section title="一樣一樣改" persistKey="hero-mini:colors" defaultOpen={false}>
            {COLORS.map((k) => (
              <F.Color
                key={k}
                label={L.COLOR_LABEL[k]}
                get={(d) => d.now.colors[k]}
                set={(d, v) => {
                  d.now.colors[k] = v;
                }}
              />
            ))}
          </Section>
        </>
      ) : null}
    </Col>
  );
}

/* ---------- 匯出 ---------- */
const start = (format: string): ExportSettings => ({
  format,
  fps: 20,
  plays: 0,
  scale: 1,
  quantize: false,
});
const HUMANS = [
  { mm: 28, label: '28 mm' },
  { mm: 32, label: '32 mm' },
  { mm: 54, label: '54 mm' },
  { mm: 75, label: '75 mm' },
];
function PrintOutput() {
  const d = tool.use((v) => v);
  const { stats } = useView((s) => s.data);
  const [set, setSet] = useState(start('stl'));
  const party = d.kept.length > 0;
  return (
    <>
      <Section title="尺寸" persistKey="hero-mini:size">
        <F.Num
          label="身高 172 公分的人是幾 mm"
          hint="別的種族照比例：矮人比較矮、巨人比較高。"
          min={20}
          max={120}
          unit="mm"
          get={(v) => v.human}
          set={(v, x) => {
            v.human = x;
          }}
        />
        <div className="flex flex-wrap gap-1.5">
          {HUMANS.map((v) => (
            <Button
              key={v.mm}
              size="sm"
              pressed={d.human === v.mm}
              onClick={() =>
                tool.edit((x) => {
                  /* 底座跟著放大 */
                  x.base.size = Math.min(
                    120,
                    Math.max(15, Math.round((x.base.size * v.mm) / x.human)),
                  );
                  x.human = v.mm;
                })
              }
            >
              {v.label}
            </Button>
          ))}
        </div>
        <F.Seg
          label="細緻度"
          hint="越細檔案越大、算得越久；32 mm 用「一般」就很夠。"
          get={(v) => v.fine}
          set={(v, x) => {
            v.fine = x;
          }}
          options={opts(FINE, { draft: '粗略', normal: '一般', fine: '很細' })}
        />
        {stats ? (
          <StatGrid
            items={[
              { label: '高', value: `${stats.high[1].toFixed(1)} mm` },
              { label: '用料', value: `約 ${(stats.volume / 1000).toFixed(1)} ml` },
            ]}
          />
        ) : null}
        {stats && stats.pieces > 1 ? (
          <Notice tone="warning">
            有 {stats.pieces - 1} 塊沒有連在棋子上，印出來會掉；請換一個姿勢或零件。
          </Notice>
        ) : null}
        {d.human < 40 && set.format === 'stl' ? (
          <p className="m-0 text-xs text-muted">
            這個大小適合光固化（樹脂）印表機；用線材印會看不清楚臉與手指。
          </p>
        ) : null}
      </Section>
      <ExportPanel
        formats={[
          {
            id: 'stl',
            label: 'STL',
            description: '給 3D 列印：一整塊封閉的模型，單位 mm，沒有顏色。',
            sized: false,
          },
          {
            id: 'glb',
            label: 'GLB',
            description: '有顏色的 3D 檔，給 Blender、VTT 或 3D 檢視器。',
            sized: false,
          },
          {
            id: 'zip',
            label: '全部的 STL',
            description: party
              ? `「留下來的」${d.kept.length} 個，各存一個 STL，放在一個 ZIP。`
              : '',
            sized: false,
            disabled: !party,
            disabledReason: party ? undefined : '先在「開始」按「留下來」。',
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) =>
          s.format === 'zip' ? partyZip(tool.now(), ctx) : exportModel(tool.now(), s.format, ctx)
        }
      />
    </>
  );
}
function ImageOutput() {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [set, setSet] = useState(start('png'));
  const moving = isMoving(set.format);
  return (
    <>
      <Section title="畫面" persistKey="hero-mini:frame">
        <F.Seg
          label="比例"
          get={(v) => v.aspect}
          set={(v, x) => {
            v.aspect = x;
          }}
          options={ASPECTS.map((value) => ({ value, label: value }))}
        />
        <F.Switch
          label="有底色"
          hint="關掉就是透明的。"
          get={(v) => v.backdrop}
          set={(v, x) => {
            v.backdrop = x;
          }}
        />
        {d.backdrop ? (
          <F.Color
            label="底色"
            get={(v) => v.back}
            set={(v, x) => {
              v.back = x;
            }}
          />
        ) : null}
        <F.Slide
          label="光從哪邊來"
          min={-180}
          max={180}
          step={5}
          unit="°"
          get={(v) => v.sun}
          set={(v, x) => {
            v.sun = x;
          }}
        />
        {moving ? (
          <F.Slide
            label="轉一圈幾秒"
            min={2}
            max={12}
            step={0.5}
            unit="秒"
            get={(v) => v.seconds}
            set={(v, x) => {
              v.seconds = x;
            }}
          />
        ) : null}
      </Section>
      <ExportPanel
        formats={[
          { id: 'png', label: 'PNG', description: '最清楚；關掉底色就是透明的。' },
          { id: 'jpeg', label: 'JPEG', description: '檔案小，不能透明。' },
          {
            id: 'webp',
            label: '動態 WebP',
            description: '轉一圈，檔案小、顏色完整；CCFOLIA 可以用。',
            animated: true,
            supportsLoop: true,
            disabled: !webp,
            disabledReason: webp ? undefined : '這個瀏覽器不支援輸出 WebP。',
          },
          {
            id: 'gif',
            label: 'GIF',
            description: '轉一圈，哪裡都能貼；最多 256 色。',
            animated: true,
            supportsLoop: true,
          },
          {
            id: 'apng',
            label: 'APNG',
            description: '轉一圈，最清楚，檔案最大。',
            animated: true,
            supportsLoop: true,
          },
          { id: 'mp4', label: 'MP4', description: '影片，不能透明。', animated: true },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={viewSize(d, set.format)}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 1.5, 2, 2.5]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => {
          const stage = getStage();
          if (!stage) throw new Error(S.noWebgl);
          return exportView(stage, tool.now(), s, ctx);
        }}
      />
      <SpinPageButton
        from="hero-mini"
        title={nameOf(d.now)}
        around={(make) => {
          const stage = getStage();
          if (!stage) throw new Error(S.noWebgl);
          return spinAround(stage, tool.now(), make);
        }}
      />
    </>
  );
}
function OutputTab() {
  const kind = useView((s) => s.data.output);
  return (
    <Col>
      <Segmented<OutputKind>
        aria-label="要匯出什麼"
        fullWidth
        value={kind}
        onValueChange={(output) => patchView({ output })}
        options={[
          { value: 'print', label: '3D 檔（列印）' },
          { value: 'image', label: '圖片與動畫' },
        ]}
      />
      {kind === 'print' ? <PrintOutput /> : <ImageOutput />}
    </Col>
  );
}

declare global {
  interface Window {
    /** 拍縮圖、測試用 */
    __mini?: {
      now: typeof tool.now;
      edit: typeof tool.edit;
      stage: typeof getStage;
      view: typeof viewNow;
      patch: typeof patchView;
    };
  }
}
export function App() {
  const tab = useView((s) => s.data.tab);
  useEffect(() => {
    window.__mini = {
      now: tool.now,
      edit: tool.edit,
      stage: getStage,
      view: viewNow,
      patch: patchView,
    };
    return () => {
      window.__mini = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(v) => patchView({ tab: v })}
          items={[
            { value: 'start', label: '開始', content: <StartTab /> },
            { value: 'body', label: '人物', content: <BodyTab /> },
            { value: 'wear', label: '衣服', content: <WearTab /> },
            { value: 'gear', label: '裝備', content: <GearTab /> },
            { value: 'pose', label: '姿勢', content: <PoseTab /> },
            { value: 'base', label: '底座', content: <BaseTab /> },
            { value: 'color', label: '顏色', content: <ColorTab /> },
            { value: 'output', label: '匯出', content: <OutputTab /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
