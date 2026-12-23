/** 風格：整套的樣子、顏色、字型 */
import { Dices } from 'lucide-react';
import { Button, Field, FontPicker, Section } from '@/ui';
import { F, onLook } from './fields';
import { type Colors, tool } from './model';
import { keysOf } from './parts';
import { PALETTES, paletteOf, THEMES, themeOf } from './presets';
import { ThemePick } from './thumbs';

const color = (k: keyof Colors) => ({
  get: (d: { look: { colors: Colors } }) => d.look.colors[k],
  set: (d: { look: { colors: Colors } }, v: string) => {
    d.look.colors[k] = v;
  },
});
const FONT_LABEL = { title: '名字', head: '標題與技能名稱', body: '內文' } as const;
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)] as T;

export function ThemeTab() {
  const theme = tool.use((d) => themeOf(d.look));
  const fonts = tool.use((d) => d.look.fonts);
  const mix = () =>
    tool.edit((d) => {
      /* 版面、技能表、紙面、顏色各從一套風格拿，字型跟著顏色那一套 */
      const from = () => THEMES[pick(keysOf(THEMES))].look;
      const [a, b, c, e] = [from(), from(), from(), from()];
      d.look = structuredClone({
        ...a,
        table: b.table,
        bracket: b.bracket,
        gap: b.gap,
        backdrop: e.backdrop,
        strength: e.strength,
        folio: e.folio,
        edge: e.edge,
        colors: c.colors,
        fonts: c.fonts,
        tint: c.tint,
        title: b.title,
      });
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整套風格" persistKey="rulebook-page:theme">
        <ThemePick
          value={theme}
          onChange={(v) =>
            tool.edit((d) => {
              d.look = structuredClone(THEMES[v].look);
            })
          }
        />
        <Button icon={<Dices />} data-testid="rule-mix" onClick={mix}>
          隨機混搭
        </Button>
      </Section>
      <Section title="顏色" persistKey="rulebook-page:color">
        <F.Pick<string>
          label="現成的配色"
          get={(d) => paletteOf(d.look.colors)}
          set={(d, v) => {
            const p = PALETTES.find(([n]) => n === v);
            if (p) d.look.colors = { ...p[1] };
          }}
          options={[
            ...PALETTES.map(([name]) => ({ value: name, label: name })),
            { value: 'custom', label: '自訂' },
          ]}
        />
        <F.Color label="紙" {...color('paper')} />
        <F.Color label="字" {...color('ink')} />
        <F.Color label="主色" hint="名字、技能的標題列。" {...color('main')} />
        <F.Color label="主色上面的字" {...color('onMain')} />
        <F.Color label="淡底" hint="欄位、敘述的底。" {...color('soft')} />
        <F.Color label="點綴" {...color('accent')} />
      </Section>
      <Section title="字型" persistKey="rulebook-page:font">
        {(['title', 'head', 'body'] as const).map((k) => (
          <Field key={k} label={FONT_LABEL[k]}>
            <FontPicker
              value={fonts[k]}
              previewText="點燈人的心得 123"
              onChange={(v) =>
                tool.edit((d) => {
                  d.look.fonts[k] = v;
                })
              }
            />
          </Field>
        ))}
      </Section>
      <Section title="立繪的效果" persistKey="rulebook-page:tint">
        <F.Seg
          label="顏色"
          columns={3}
          {...onLook('tint')}
          options={[
            { value: 'color', label: '原本的' },
            { value: 'gray', label: '灰階' },
            { value: 'duo', label: '單色' },
          ]}
        />
        <F.Slide
          label="白邊"
          hint="白邊和影子只有去背的圖才有。"
          min={0}
          max={40}
          {...onLook('halo')}
        />
        <F.Slide label="外面的影子" min={0} max={60} {...onLook('glow')} />
        <F.Switch label="後面印大紋章" {...onLook('mark')} />
      </Section>
    </div>
  );
}
