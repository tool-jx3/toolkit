/** 版面：版型、紙張、邊界、字、章的開頭 */
import { Button, Field, FieldRow, FontPicker, Section, Show } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import {
  type MarginId,
  marginsOf,
  PAPER_IDS,
  PAPERS,
  type PaperId,
  STYLE_PRESETS,
  tool,
} from './model';
import { useBookCtx } from './useBook';

const F = createDocFields(tool);

function MarginNum({
  label,
  side,
}: {
  label: string;
  side: 'top' | 'bottom' | 'gutter' | 'outer';
}) {
  return (
    <F.Num
      label={label}
      min={0}
      max={80}
      step={0.5}
      unit="mm"
      get={(d) => marginsOf(d.page)[side]}
      set={(d, v) => {
        /* 改了一邊就變成自訂，其他三邊沿用現在的 */
        d.page.margins = { ...marginsOf(d.page), [side]: v };
        d.page.margin = 'custom';
      }}
    />
  );
}

export function LayoutTab() {
  const page = tool.use((d) => d.page);
  const text = tool.use((d) => d.text);
  const { book, fontFailed } = useBookCtx();
  const v = page.dir === 'v';
  const chars = Math.round(book.geo.length / book.geo.size);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section
        title="版型"
        description="一次換掉紙張、方向、字級和邊界，其他設定不動。"
        persistKey="novel-book:preset"
      >
        <div className="grid grid-cols-2 gap-2">
          {STYLE_PRESETS.map((p) => (
            <Button
              key={p.id}
              wrap
              className="flex-col items-start gap-0.5 text-left"
              onClick={() => tool.edit((d) => p.apply(d))}
            >
              <span>{p.name}</span>
              <span className="font-normal text-muted text-xs">{p.description}</span>
            </Button>
          ))}
        </div>
      </Section>
      <Section title="紙張" persistKey="novel-book:paper">
        <F.Pick<PaperId>
          label="大小"
          get={(d) => d.page.paper}
          set={(d, x) => {
            d.page.paper = x;
          }}
          options={PAPER_IDS.map((id) => ({
            value: id,
            label: id === 'custom' ? '自訂' : PAPERS[id].label,
          }))}
        />
        <Show when={page.paper === 'custom'}>
          <FieldRow>
            <F.Num
              label="寬"
              min={60}
              max={330}
              unit="mm"
              get={(d) => d.page.customW}
              set={(d, x) => {
                d.page.customW = x;
              }}
            />
            <F.Num
              label="高"
              min={60}
              max={480}
              unit="mm"
              get={(d) => d.page.customH}
              set={(d, x) => {
                d.page.customH = x;
              }}
            />
          </FieldRow>
        </Show>
        <F.Switch
          label="橫放"
          get={(d) => d.page.landscape}
          set={(d, x) => {
            d.page.landscape = x;
          }}
        />
        <F.Seg
          label="文字方向"
          get={(d) => d.page.dir}
          set={(d, x) => {
            d.page.dir = x;
          }}
          options={[
            { value: 'v', label: '直書' },
            { value: 'h', label: '橫書' },
          ]}
        />
        <F.Seg<'1' | '2'>
          label="分欄"
          get={(d) => String(d.page.columns) as '1' | '2'}
          set={(d, x) => {
            d.page.columns = x === '2' ? 2 : 1;
          }}
          options={[
            { value: '1', label: '一欄' },
            { value: '2', label: v ? '上下兩欄' : '左右兩欄' },
          ]}
        />
        <Show when={page.columns === 2}>
          <F.Slide
            label="兩欄中間"
            min={3}
            max={20}
            step={0.5}
            unit="mm"
            get={(d) => d.page.columnGap}
            set={(d, x) => {
              d.page.columnGap = x;
            }}
          />
        </Show>
        <F.Seg
          label="裝訂邊"
          hint={page.binding === 'auto' ? `自動：${v ? '直書裝右邊' : '橫書裝左邊'}` : undefined}
          get={(d) => d.page.binding}
          set={(d, x) => {
            d.page.binding = x;
          }}
          options={[
            { value: 'auto', label: '自動' },
            { value: 'right', label: '右邊' },
            { value: 'left', label: '左邊' },
          ]}
        />
      </Section>
      <Section title="邊界" persistKey="novel-book:margin">
        <F.Seg<MarginId>
          label="寬窄"
          get={(d) => d.page.margin}
          set={(d, x) => {
            if (x === 'custom') d.page.margins = { ...marginsOf(d.page) };
            d.page.margin = x;
          }}
          options={[
            { value: 'narrow', label: '窄' },
            { value: 'normal', label: '標準' },
            { value: 'wide', label: '寬' },
            { value: 'custom', label: '自訂' },
          ]}
        />
        <FieldRow>
          <MarginNum label="上" side="top" />
          <MarginNum label="下" side="bottom" />
          <MarginNum label="內側（裝訂邊）" side="gutter" />
          <MarginNum label="外側" side="outer" />
        </FieldRow>
        <p className="m-0 text-muted text-sm" data-testid="geometry" role="status">
          {book.error ?? `一行 ${chars} 字，一欄 ${book.geo.rows} 行。`}
        </p>
      </Section>
      <Section title="內文的字" persistKey="novel-book:text">
        <Field
          label="字型"
          error={
            fontFailed ? '這個字型載不到（沒有網路，或電腦上沒有），先用替代的字型。' : undefined
          }
        >
          <FontPicker
            value={text.font}
            onChange={(font) =>
              tool.edit((d) => {
                d.text.font = font;
              })
            }
            previewText="雨停之前，永遠"
          />
        </Field>
        <F.Slide
          label="字級"
          min={6}
          max={20}
          step={0.25}
          unit="pt"
          get={(d) => d.text.size}
          set={(d, x) => {
            d.text.size = x;
          }}
        />
        <F.Slide
          label="行距"
          min={1.2}
          max={3}
          step={0.05}
          unit="倍"
          get={(d) => d.text.leading}
          set={(d, x) => {
            d.text.leading = x;
          }}
        />
        <F.Slide
          label="段落開頭空幾個字"
          min={0}
          max={4}
          unit="字"
          get={(d) => d.text.indent}
          set={(d, x) => {
            d.text.indent = x;
          }}
        />
        <Show when={text.indent > 0}>
          <F.Switch
            label="「開頭的對話也空"
            get={(d) => d.text.indentTalk}
            set={(d, x) => {
              d.text.indentTalk = x;
            }}
          />
        </Show>
        <F.Switch
          label="段落間空的那一行不印"
          hint="網路上的稿子常常一段隔一行。空兩行以上的地方還是會空。"
          get={(d) => d.text.tight}
          set={(d, x) => {
            d.text.tight = x;
          }}
        />
        <F.Seg
          label="標點的位置"
          hint="台灣的書放在格子正中間，日文的書靠右上。"
          get={(d) => d.text.punct}
          set={(d, x) => {
            d.text.punct = x;
          }}
          options={[
            { value: 'tw', label: '置中（台灣）' },
            { value: 'jp', label: '右上（日文）' },
          ]}
        />
        <F.Switch
          label="行尾的句號、逗號可以凸出去"
          get={(d) => d.text.hang}
          set={(d, x) => {
            d.text.hang = x;
          }}
        />
        <Show when={v}>
          <F.Slide
            label="數字橫著排"
            hint="直書時，這個位數以內的數字擠在一格裡；0 是一律躺著。"
            min={0}
            max={4}
            unit="位"
            get={(d) => d.text.tcy}
            set={(d, x) => {
              d.text.tcy = x;
            }}
          />
        </Show>
      </Section>
      <Section title="日文的稿子" defaultOpen={false} persistKey="novel-book:jp">
        <F.Switch
          label="漢字《讀音》直接當注音"
          hint="日文小說站的寫法，不用加｜。中文稿打開的話，書名號會變成注音。"
          get={(d) => d.text.bareRuby}
          set={(d, x) => {
            d.text.bareRuby = x;
          }}
        />
        <p className="m-0 text-muted text-sm">「あ゛」這種加在假名旁的濁點：</p>
        <F.Slide
          label="濁點大小"
          min={0.4}
          max={1.3}
          step={0.05}
          unit="倍"
          get={(d) => d.text.voiced.size}
          set={(d, x) => {
            d.text.voiced.size = x;
          }}
        />
        <F.Slide
          label="濁點往右"
          min={-0.5}
          max={1}
          step={0.05}
          unit="字"
          get={(d) => d.text.voiced.right}
          set={(d, x) => {
            d.text.voiced.right = x;
          }}
        />
        <F.Slide
          label="濁點往上"
          min={-0.7}
          max={0.7}
          step={0.05}
          unit="字"
          get={(d) => d.text.voiced.top}
          set={(d, x) => {
            d.text.voiced.top = x;
          }}
        />
      </Section>
      <Section title="章的開頭" persistKey="novel-book:chapter">
        <F.Seg
          label="每一章"
          get={(d) => d.chapter.start}
          set={(d, x) => {
            d.chapter.start = x;
          }}
          options={[
            { value: 'page', label: '換新的一頁' },
            { value: 'odd', label: '換到單數頁' },
            { value: 'flow', label: '接著排' },
          ]}
        />
        <F.Switch
          label="印章名"
          get={(d) => d.chapter.showTitle}
          set={(d, x) => {
            d.chapter.showTitle = x;
          }}
        />
        <F.Slide
          label="章名大小"
          min={1}
          max={2.5}
          step={0.05}
          unit="倍"
          get={(d) => d.chapter.scale}
          set={(d, x) => {
            d.chapter.scale = x;
          }}
        />
        <F.Slide
          label="章名後面空幾行"
          min={0}
          max={10}
          unit="行"
          get={(d) => d.chapter.gap}
          set={(d, x) => {
            d.chapter.gap = x;
          }}
        />
        <F.Seg
          label="章名的位置"
          get={(d) => d.chapter.align}
          set={(d, x) => {
            d.chapter.align = x;
          }}
          options={[
            { value: 'start', label: '行首' },
            { value: 'indent', label: '空三字' },
            { value: 'center', label: '中間' },
          ]}
        />
        <F.Switch
          label="章名用粗體"
          get={(d) => d.chapter.bold}
          set={(d, x) => {
            d.chapter.bold = x;
          }}
        />
      </Section>
    </div>
  );
}
