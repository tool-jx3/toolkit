/** 指令呼叫器：亂碼一個字一個字變成指令，玩家回報完成或違背。規格：docs/refactor/specs/prescript-pager.md */
import { Dices } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { playerKit } from '@/core/interactive/playerKit';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Field, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { listPicture, pagerClip, pagerPicture } from './art';
import { mountPager, type PagerConfig } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { BODIES, MAX_ORDERS, newOrder, type Order, type PagerDoc, TURNS, tool } from './model';
import { GLYPH_SETS, scramble } from './rules';
import { BODY_LABEL, GLYPH_LABEL, MOOD_LABEL, S, TURN_LABEL } from './strings';
import { drawOrder, MOODS } from './tables';

const F = createDocFields(tool);
const mount = (root: HTMLElement, config: PagerConfig) =>
  mountPager(root, config, { kit: playerKit, scramble });

function OrdersTab({ picked, onPick }: { picked: string | null; onPick: (id: string) => void }) {
  const orders = tool.use((d) => d.orders);
  const i = pickedIndex(orders, picked);
  const on = <K extends keyof Order>(k: K) => ({
    get: (d: PagerDoc) => (d.orders[i] ?? newOrder())[k],
    set: (d: PagerDoc, v: Order[K]) => {
      const x = d.orders[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="指令" persistKey="prescript-pager:orders">
        <PickList
          aria-label="指令"
          items={orders}
          selectedId={orders[i]?.id ?? null}
          onSelect={onPick}
          onItems={(fn) => tool.edit((d) => fn(d.orders))}
          create={newOrder}
          name={(x) => x.text.trim() || '（還沒寫）'}
          meta={(x) => (x.limit ? `${x.limit} 秒` : '')}
          max={MAX_ORDERS}
          min={1}
          addLabel="加一則"
          removeLabel="拿掉這則"
        />
        <F.Text label="寫什麼" rows={3} maxLength={120} testId="pager-text" {...on('text')} />
        <F.Num
          label="幾秒內做完"
          hint="0 是不限時；時間到算違背。"
          unit="秒"
          min={0}
          max={3600}
          {...on('limit')}
        />
      </Section>
      <Section title="抽指令" persistKey="prescript-pager:draw">
        <F.Seg
          label="哪一種"
          columns={2}
          {...F.on('mood')}
          options={MOODS.map((v) => ({ value: v, label: MOOD_LABEL[v] }))}
        />
        <Button
          icon={<Dices />}
          variant="primary"
          data-testid="pager-draw"
          disabled={orders.length >= MAX_ORDERS}
          onClick={() => {
            const o = newOrder(drawOrder(tool.now().mood, Math.random()));
            tool.edit((d) => {
              if (d.orders.length < MAX_ORDERS) d.orders.push(o);
            });
            onPick(o.id);
          }}
        >
          抽一則
        </Button>
      </Section>
      <Section title="怎麼發" persistKey="prescript-pager:turn">
        <F.Seg
          label="順序"
          {...F.on('turn')}
          options={TURNS.map((v) => ({ value: v, label: TURN_LABEL[v] }))}
        />
      </Section>
    </div>
  );
}
function LookTab() {
  const emblem = tool.use((d) => d.emblem);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="機身" persistKey="prescript-pager:body">
        <F.Seg
          label="材質"
          columns={2}
          {...F.on('body')}
          options={BODIES.map((v) => ({ value: v, label: BODY_LABEL[v] }))}
        />
        <F.Text label="刻的字" maxLength={16} {...F.on('mark')} />
        <Field label="紋樣">
          <EmblemPicker
            value={emblem}
            onChange={(v) => {
              if (v)
                tool.edit((d) => {
                  d.emblem = v;
                });
            }}
          />
        </Field>
      </Section>
      <Section title="螢幕" persistKey="prescript-pager:screen">
        <F.Color label="字的顏色" {...F.on('color')} />
        <F.Seg
          label="亂碼"
          columns={2}
          {...F.on('glyphs')}
          options={GLYPH_SETS.map((v) => ({ value: v, label: GLYPH_LABEL[v] }))}
        />
        <F.Slide label="多久變成字" unit="秒" min={0.4} max={6} step={0.1} {...F.on('reveal')} />
      </Section>
    </div>
  );
}
function TextTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="開場與結束" persistKey="prescript-pager:text">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開場的說明" rows={2} maxLength={300} {...F.on('intro')} />
        <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
        <F.Text label="發完之後" maxLength={60} {...F.on('endText')} />
      </Section>
      <Section title="回報" persistKey="prescript-pager:answer">
        <F.Text label="完成的按鈕" maxLength={8} {...F.on('done')} />
        <F.Text label="按了完成之後" maxLength={40} {...F.on('doneText')} />
        <F.Text label="違背的按鈕" maxLength={8} {...F.on('fail')} />
        <F.Text label="按了違背之後" maxLength={40} {...F.on('failText')} />
        <F.Switch label="記下各幾次" {...F.on('tally')} />
        <F.Switch label="嗶嗶聲" {...F.on('sound')} />
      </Section>
    </div>
  );
}

export function App() {
  const d: PagerDoc = useDeferredValue(tool.use((v) => v));
  const [picked, setPicked] = useState<string | null>(null);
  const order = d.orders[pickedIndex(d.orders, picked)]?.text ?? '';
  const config = useMemo(() => playConfig(d), [d]);
  const { body, color } = d;
  const css = useMemo(() => playCss({ body, color }), [body, color]);
  const clip = useMemo(() => pagerClip(d, order), [d, order]);
  const views = useMemo(
    () => [
      {
        value: 'order',
        label: '這一則',
        picture: () => pagerPicture(d, order, { shown: 999, tick: 0, lit: true }),
      },
      {
        value: 'half',
        label: '解讀到一半',
        picture: () =>
          pagerPicture(d, order, { shown: Array.from(order).length / 3, tick: 5, lit: true }),
      },
      {
        value: 'off',
        label: '收到訊號',
        picture: () => pagerPicture(d, order, { shown: null, tick: 0, lit: true }),
      },
      { value: 'list', label: '清單', picture: () => listPicture(d) },
    ],
    [d, order],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  return (
    <PictureToolShell
      tool={tool}
      id="pager"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        {
          value: 'orders',
          label: '指令',
          content: <OrdersTab picked={picked} onPick={setPicked} />,
        },
        { value: 'look', label: '外觀', content: <LookTab /> },
        { value: 'text', label: '文字與聲音', content: <TextTab /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能收指令，手機也可以。',
        disabled: !config.orders.length,
      }}
      motion={{ label: '動畫', clip, fps: 20 }}
      views={views}
    />
  );
}
