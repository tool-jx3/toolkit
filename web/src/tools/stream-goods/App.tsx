/** 直播小物：直播時間表、資訊面板、提示動畫、訂閱徽章，一種樣子做一整套。規格：docs/refactor/specs/stream-goods.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { CHARM_IDS, type CharmId, charmName } from '@/core/vector/charms';
import { Button, Field, FieldRow, Section, Select, TextInput, Toggle } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { alertClip } from './alert';
import {
  BADGE_PX,
  badgePicture,
  badgesPicture,
  panelPicture,
  panelsPicture,
  sheetPicture,
  TIER_LABEL,
  themeFor,
} from './art';
import {
  assets,
  BADGES,
  type Day,
  dayAfter,
  type GoodsDoc,
  imageIds,
  KINDS,
  LANGS,
  LAYOUTS,
  MAX_PANELS,
  MAX_TIERS,
  MOVES,
  mondayOf,
  newPanel,
  type Panel,
  parseDate,
  RAMPS,
  SIZE_IDS,
  tool,
} from './model';
import * as L from './strings';
import { THEME_IDS, THEMES } from './themes';

const { S } = L;
const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const part = <P extends 'sheet' | 'panel' | 'alert' | 'badge'>(p: P) => {
  type T = GoodsDoc[P];
  return <K extends keyof T>(k: K) => ({
    get: (d: GoodsDoc): T[K] => (d[p] as T)[k],
    set: (d: GoodsDoc, v: T[K]) => {
      (d[p] as T)[k] = v;
    },
  });
};
const sheet = part('sheet');
const panel = part('panel');
const alert = part('alert');
const badge = part('badge');
const Col = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-4">{children}</div>
);

/* ---------- 樣子 ---------- */
function LookTab() {
  const theme = tool.use((d) => d.theme);
  const own = tool.use((d) => d.main !== null || d.sub !== null);
  const charm = tool.use((d) => d.charm);
  return (
    <Col>
      <Section title="風格" persistKey="stream-goods:theme">
        <div role="radiogroup" aria-label="風格" className="grid grid-cols-2 gap-2">
          {THEME_IDS.map((id) => {
            const t = THEMES[id];
            return (
              // biome-ignore lint/a11y/useSemanticElements: 整張小卡就是選項
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={theme === id}
                onClick={() =>
                  tool.edit((d) => {
                    d.theme = id;
                    d.main = null;
                    d.sub = null;
                    d.charm = null;
                  })
                }
                className="focus-visible:focus-ring flex min-w-0 cursor-pointer items-center gap-2 rounded-md border-2 border-border p-1.5 text-left aria-checked:border-accent"
              >
                <span
                  aria-hidden
                  className="flex h-9 w-14 flex-none items-center justify-center rounded-sm"
                  style={{ background: `linear-gradient(${t.bg[0]}, ${t.bg[1]})` }}
                >
                  <span
                    className="h-5 w-9 rounded-sm border-2"
                    style={{ background: t.card, borderColor: t.main }}
                  />
                </span>
                <span className="truncate text-sm">{t.name}</span>
              </button>
            );
          })}
        </div>
      </Section>
      <Section title="顏色與圖案" persistKey="stream-goods:color">
        <FieldRow>
          <F.Color
            label="主色"
            get={(d) => themeFor(d).main}
            set={(d, v) => {
              d.main = v;
            }}
          />
          <F.Color
            label="副色"
            get={(d) => themeFor(d).sub}
            set={(d, v) => {
              d.sub = v;
            }}
          />
        </FieldRow>
        {own ? (
          <Button
            size="sm"
            onClick={() =>
              tool.edit((d) => {
                d.main = null;
                d.sub = null;
              })
            }
          >
            用風格本來的顏色
          </Button>
        ) : null}
        <Field label="小圖案">
          <Select
            value={charm ?? 'auto'}
            onValueChange={(v) =>
              tool.edit((d) => {
                d.charm = v === 'auto' ? null : (v as CharmId);
              })
            }
            options={[
              { value: 'auto', label: `照風格（${charmName(THEMES[theme].charm)}）` },
              ...CHARM_IDS.map((value) => ({ value, label: charmName(value) })),
            ]}
          />
        </Field>
        <F.Text label="頻道的名字" maxLength={30} testId="goods-channel" {...F.on('channel')} />
      </Section>
    </Col>
  );
}

/* ---------- 時間表 ---------- */
function DayFields({ i }: { i: number }) {
  const v = tool.use((d) => d.sheet.days[i]) as Day;
  const start = tool.use((d) => d.sheet.start);
  const at = dayAfter(start, i);
  const name = `週${'日一二三四五六'[at.week]}`;
  const field = <K extends keyof Day>(k: K) => ({
    get: (d: GoodsDoc) => (d.sheet.days[i] as Day)[k],
    set: (d: GoodsDoc, x: Day[K]) => {
      (d.sheet.days[i] as Day)[k] = x;
    },
  });
  return (
    <fieldset
      aria-label={`${name} ${at.month}/${at.date}`}
      className="m-0 flex min-w-0 flex-col gap-2 rounded-md border border-border p-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">
          {name}　<span className="text-muted">{`${at.month}/${at.date}`}</span>
        </span>
        <Toggle
          aria-label="開台"
          checked={!v.off}
          onCheckedChange={(x) =>
            tool.edit((d) => {
              (d.sheet.days[i] as Day).off = !x;
            })
          }
        />
      </div>
      {v.off ? null : (
        <>
          <div className="grid grid-cols-[92px_1fr] gap-2">
            <F.Text label="幾點" maxLength={14} {...field('time')} />
            <F.Text label="做什麼" maxLength={40} {...field('title')} />
          </div>
          <F.Text label="小字" maxLength={40} {...field('note')} />
        </>
      )}
    </fieldset>
  );
}
function SheetTab() {
  const s = tool.use((d) => d.sheet);
  const setStart = (v: string) =>
    tool.edit((d) => {
      if (parseDate(v)) d.sheet.start = v;
    });
  return (
    <Col>
      <Section title="這一週" persistKey="stream-goods:week">
        <F.Text label="標題" maxLength={24} testId="goods-title" {...sheet('title')} />
        <Field label="從哪一天開始">
          <TextInput type="date" value={s.start} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setStart(mondayOf(new Date()))}>
            這個星期
          </Button>
          <Button size="sm" onClick={() => setStart(mondayOf(new Date(), 1))}>
            下個星期
          </Button>
        </div>
        {s.days.map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 固定七天
          <DayFields key={i} i={i} />
        ))}
        <F.Text label="最下面的字" maxLength={60} {...sheet('foot')} />
        <F.Text label="沒開台的那天寫" maxLength={12} {...sheet('offText')} />
        <F.Switch label="沒開台的不要列出來" {...sheet('hideOff')} />
      </Section>
      <Section title="版面" persistKey="stream-goods:layout">
        <F.Seg label="大小" {...sheet('size')} options={opts(SIZE_IDS, L.SIZE_LABEL)} />
        <F.Seg label="排法" {...sheet('layout')} options={opts(LAYOUTS, L.LAYOUT_LABEL)} />
        <F.Seg label="星期的寫法" {...sheet('lang')} options={opts(LANGS, L.LANG_LABEL)} />
      </Section>
      <Section title="角色的圖" persistKey="stream-goods:figure">
        <DocImage
          cutout
          library="cut"
          assets={assets}
          value={s.image}
          maxSide={1600}
          label="拖放或貼上去背的立繪"
          onChange={(v) =>
            tool.edit((d) => {
              d.sheet.image = v;
            })
          }
        />
        {s.image ? (
          <>
            <F.Seg
              label="站在哪一邊"
              {...sheet('side')}
              options={[
                { value: 'left', label: '左邊' },
                { value: 'right', label: '右邊' },
              ]}
            />
            <F.Slide label="大小" min={50} max={200} step={5} unit="%" {...sheet('zoom')} />
          </>
        ) : null}
      </Section>
    </Col>
  );
}

/* ---------- 面板 ---------- */
function PanelTab() {
  const list = tool.use((d) => d.panel.list);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(list, id);
  const p = list[i];
  return (
    <Col>
      <Section title="有哪幾塊" persistKey="stream-goods:panels">
        <PickList<Panel>
          aria-label="面板"
          items={list}
          selectedId={p?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.panel.list))}
          create={() => newPanel('新的面板', 'star5')}
          name={(x) => x.title || '標題'}
          max={MAX_PANELS}
          addLabel="加一塊"
          removeLabel="拿掉這一塊"
          empty="還沒有面板。"
        />
        {p ? (
          <>
            <F.Text
              label="標題"
              maxLength={20}
              get={(d) => d.panel.list[i]?.title ?? ''}
              set={(d, v) => {
                const x = d.panel.list[i];
                if (x) x.title = v;
              }}
            />
            <Field label="圖案">
              <EmblemPicker
                value={p.emblem}
                none="沒有"
                onChange={(v) =>
                  tool.edit((d) => {
                    const x = d.panel.list[i];
                    if (x) x.emblem = v;
                  })
                }
              />
            </Field>
          </>
        ) : null}
      </Section>
      <Section title="樣子" persistKey="stream-goods:panel-look">
        <F.Slide
          label="高度"
          hint="寬度固定 320 px；存的時候是兩倍大，比較清楚。"
          min={50}
          max={160}
          step={5}
          unit="px"
          {...panel('height')}
        />
        <F.Switch label="用主色填滿" {...panel('solid')} />
      </Section>
    </Col>
  );
}

/* ---------- 提示 ---------- */
function AlertTab() {
  const a = tool.use((d) => d.alert);
  const word = (k: 'head' | 'line') => ({
    get: (d: GoodsDoc) => d.alert.words[d.alert.kind][k],
    set: (d: GoodsDoc, v: string) => {
      d.alert.words[d.alert.kind][k] = v;
    },
  });
  return (
    <Col>
      <Section title="什麼時候跳出來" persistKey="stream-goods:alert">
        <F.Seg label="種類" {...alert('kind')} options={opts(KINDS, L.KIND_LABEL)} columns={3} />
        <F.Text label="大字" maxLength={20} testId="goods-head" {...word('head')} />
        <F.Text
          label="第二行"
          hint="StreamElements、Streamlabs 會自己寫名字的話，把這一行清空。"
          maxLength={30}
          {...word('line')}
        />
      </Section>
      <Section title="怎麼動" persistKey="stream-goods:alert-move">
        <F.Pick label="進場" {...alert('move')} options={opts(MOVES, L.MOVE_LABEL)} />
        <F.Slide label="一共幾秒" min={3} max={10} step={0.5} unit="秒" {...alert('seconds')} />
        <F.Switch label="撒小圖案" {...alert('burst')} />
      </Section>
      <Section title="角色的圖" persistKey="stream-goods:alert-image">
        <DocImage
          cutout
          library="cut"
          assets={assets}
          value={a.image}
          maxSide={900}
          label="拖放或貼上去背的圖"
          onChange={(v) =>
            tool.edit((d) => {
              d.alert.image = v;
            })
          }
        />
      </Section>
    </Col>
  );
}

/* ---------- 徽章 ---------- */
function BadgeTab() {
  const emblem = tool.use((d) => d.badge.emblem);
  return (
    <Section title="訂閱徽章" persistKey="stream-goods:badge">
      <F.Pick label="形狀" {...badge('shape')} options={opts(BADGES, L.BADGE_LABEL)} />
      <Field label="中間的圖案">
        <EmblemPicker
          value={emblem}
          none="和小圖案一樣"
          onChange={(v) =>
            tool.edit((d) => {
              d.badge.emblem = v;
            })
          }
        />
      </Field>
      <F.Pick label="每一級的顏色" {...badge('ramp')} options={opts(RAMPS, L.RAMP_LABEL)} />
      <F.Slide
        label="有幾級"
        hint="最高的一級會戴皇冠。"
        min={1}
        max={MAX_TIERS}
        step={1}
        {...badge('tiers')}
      />
    </Section>
  );
}

const textOf = (d: GoodsDoc) =>
  [
    d.channel,
    d.sheet.title,
    d.sheet.foot,
    d.sheet.offText,
    ...d.sheet.days.flatMap((v) => [v.time, v.title, v.note]),
    ...d.panel.list.map((p) => p.title),
    ...Object.values(d.alert.words).flatMap((w) => [w.head, w.line]),
    ...TIER_LABEL,
    '週日一二三四五六月火水木金土SUNMOTEWDHFRA標題開台這直播時間表…–/:0123456789',
  ].join('');

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const [view, setView] = useState('sheet');
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const t = themeFor(d);
  const tick = usePictureFonts(
    [
      [t.body, t.weight === 400 ? 400 : 500],
      [t.head, t.weight],
      [t.num, t.weight],
    ],
    textOf(d),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const views = useMemo(
    () => [
      { value: 'sheet', label: S.views.sheet, picture: () => sheetPicture(d, bitmaps) },
      { value: 'panels', label: S.views.panels, picture: () => panelsPicture(d) },
      { value: 'badges', label: S.views.badges, picture: () => badgesPicture(d) },
    ],
    [d, bitmaps, tick],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const clip = useMemo(() => alertClip(d, bitmaps), [d, bitmaps, tick]);
  const goto = (tab: string) => {
    const to: Record<string, string> = {
      sheet: 'sheet',
      panels: 'panels',
      alert: 'motion',
      badges: 'badges',
    };
    if (to[tab]) setView(to[tab]);
  };
  return (
    <PictureToolShell
      tool={tool}
      id="goods"
      name={S.name}
      title={d.channel}
      usage={S.usage}
      files={files}
      stage={{ sharp: true }}
      view={view}
      onView={setView}
      onTab={goto}
      tabs={[
        { value: 'look', label: '樣子', content: <LookTab /> },
        { value: 'sheet', label: '時間表', content: <SheetTab /> },
        { value: 'panels', label: '面板', content: <PanelTab /> },
        { value: 'alert', label: '提示', content: <AlertTab /> },
        { value: 'badges', label: '徽章', content: <BadgeTab /> },
      ]}
      views={views}
      motion={{
        label: S.views.motion,
        clip,
        fps: 20,
        fpsOptions: [10, 15, 20, 25, 30],
        scaleOptions: [0.5, 0.75, 1, 1.5],
        gap: 0.8,
      }}
      bundle={{
        label: '時間表、面板、徽章（ZIP）',
        pictures: () => [
          { name: S.views.sheet, picture: sheetPicture(d, bitmaps) },
          ...d.panel.list.map((p, i) => ({
            name: `面板-${String(i + 1).padStart(2, '0')}-${p.title || '標題'}`,
            picture: panelPicture(d, p),
            exact: true,
          })),
          ...Array.from({ length: d.badge.tiers }, (_, i) =>
            BADGE_PX.map((px) => ({
              name: `徽章-${i + 1}-${TIER_LABEL[i]}-${px}`,
              picture: badgePicture(d, i, px),
              exact: true,
            })),
          ).flat(),
        ],
      }}
    />
  );
}
