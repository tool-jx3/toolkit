/** 編輯首頁：標題、簡介、樣式，旁邊直接看得到首頁 */
import { Button, Field, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { FONTS, MAX, THEMES } from './model';
import { tool } from './store';
import { FONT_NAMES, THEME_NAMES, themeSwatch } from './themes';

const F = createDocFields(tool);

export function WikiSettings() {
  const theme = tool.use((d) => d.theme);
  const accent = tool.use((d) => d.accent);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title="首頁" persistKey="lore-wiki:home">
        <div className="flex flex-col gap-3">
          <F.Text
            label="維基的名字"
            maxLength={MAX.title}
            get={(d) => d.title}
            set={(d, v) => {
              d.title = v;
            }}
          />
          <F.Text
            label="一句簡介"
            maxLength={200}
            get={(d) => d.lead}
            set={(d, v) => {
              d.lead = v;
            }}
          />
          <F.Text
            label="介紹"
            hint="空一行＝分段。可以用 [[頁面]] 連結、||遮字||。"
            rows={6}
            maxLength={MAX.text}
            get={(d) => d.about}
            set={(d, v) => {
              d.about = v;
            }}
          />
        </div>
      </Section>
      <Section title="樣式" persistKey="lore-wiki:theme">
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
            {THEMES.map((t) => {
              const s = themeSwatch(t);
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={theme === t}
                  onClick={() =>
                    tool.edit((d) => {
                      d.theme = t;
                    })
                  }
                  className="flex cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface p-1.5 text-left text-sm hover:border-accent focus-visible:focus-ring aria-pressed:border-accent aria-pressed:bg-accent-soft"
                >
                  <span
                    aria-hidden
                    className="block w-full overflow-hidden rounded-sm p-1.5"
                    style={{ background: s.bg, fontFamily: s.font }}
                  >
                    <span
                      className="flex items-center gap-2 rounded-sm px-2 py-1.5"
                      style={{ background: s.paper, color: s.ink }}
                    >
                      <span className="flex-1 font-bold">設定</span>
                      <span className="h-6 w-5 rounded-sm" style={{ background: s.accent }} />
                    </span>
                  </span>
                  <span className="px-0.5">{THEME_NAMES[t]}</span>
                </button>
              );
            })}
          </div>
          <Field label="主色" layout="inline">
            <Button
              size="sm"
              pressed={!accent}
              onClick={() =>
                tool.edit((d) => {
                  d.accent = d.accent ? '' : themeSwatch(d.theme).accent;
                })
              }
            >
              跟著樣式
            </Button>
          </Field>
          {accent ? (
            <F.Color
              label="自訂主色"
              get={(d) => d.accent || '#2f6f9f'}
              set={(d, v) => {
                d.accent = v;
              }}
            />
          ) : null}
          <F.Seg
            label="字型"
            get={(d) => d.font}
            set={(d, v) => {
              d.font = v;
            }}
            options={FONTS.map((f) => ({ value: f, label: FONT_NAMES[f] }))}
          />
          <F.Switch
            label="標題加編號"
            hint="1、1.1 這樣的編號，目錄也會有"
            get={(d) => d.numbers}
            set={(d, v) => {
              d.numbers = v;
            }}
          />
        </div>
      </Section>
    </div>
  );
}
