/** 細節：版面、名字、技能表、紙面 */
import { Section } from '@/ui';
import { F, onLook, onTable, opts } from './fields';
import { tool } from './model';
import {
  BACKDROPS,
  BORDERS,
  BRACKETS,
  type BracketId,
  EFFECTS,
  FLAVORS,
  HEADS,
  keysOf,
  LAYOUT_NOTE,
  PARAMS,
  tableLook,
  tableOf,
} from './parts';
import { BackdropPick, LayoutPick, TablePick, TitlePick } from './thumbs';

export function DetailTab() {
  const look = tool.use((d) => d.look);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="版面" persistKey="rulebook-page:layout">
        <LayoutPick
          value={look.layout}
          onChange={(v) =>
            tool.edit((d) => {
              d.look.layout = v;
            })
          }
        />
        <p className="m-0 text-sm text-muted">{LAYOUT_NOTE[look.layout]}</p>
      </Section>
      <Section title="名字" persistKey="rulebook-page:title">
        <TitlePick
          value={look.title}
          onChange={(v) =>
            tool.edit((d) => {
              d.look.title = v;
            })
          }
        />
        <F.Slide label="大小" min={40} max={200} unit="%" {...onLook('titleSize')} />
        <F.Slide label="斜幾度" min={-30} max={30} unit="°" {...onLook('tilt')} />
      </Section>
      <Section title="技能表" persistKey="rulebook-page:table">
        <TablePick
          value={tableOf(look.table)}
          onChange={(v) =>
            tool.edit((d) => {
              d.look.table = tableLook(v);
            })
          }
        />
        <F.Pick label="名稱" {...onTable('head')} options={opts(HEADS)} />
        <F.Pick label="欄位" {...onTable('params')} options={opts(PARAMS)} />
        <F.Pick label="效果" {...onTable('effect')} options={opts(EFFECTS)} />
        <F.Pick label="敘述" {...onTable('flavor')} options={opts(FLAVORS)} />
        <F.Pick label="外框" {...onTable('border')} options={opts(BORDERS)} />
        <F.Pick<BracketId>
          label="名稱的括號"
          {...onLook('bracket')}
          options={keysOf(BRACKETS).map((value) => ({ value, label: BRACKETS[value][0] }))}
        />
        <F.Seg<string>
          label="一排幾個"
          columns={4}
          get={(d) => String(d.look.columns)}
          set={(d, v) => {
            d.look.columns = Number(v);
          }}
          options={['0', '1', '2', '3'].map((v) => ({ value: v, label: v === '0' ? '照版面' : v }))}
        />
        <F.Slide label="技能之間的空隙" min={0} max={300} step={5} unit="%" {...onLook('gap')} />
      </Section>
      <Section title="紙面" persistKey="rulebook-page:backdrop">
        <BackdropPick
          value={look.backdrop}
          onChange={(v) =>
            tool.edit((d) => {
              d.look.backdrop = v;
            })
          }
        />
        {look.backdrop !== 'none' && (
          <F.Slide
            label={`「${BACKDROPS[look.backdrop]}」的濃淡`}
            min={10}
            max={200}
            step={5}
            unit="%"
            {...onLook('strength')}
          />
        )}
      </Section>
    </div>
  );
}
