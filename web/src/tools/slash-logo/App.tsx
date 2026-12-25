/** 斜切標題 Logo：把標題的字切開、上色，存成透明 PNG、SVG 或登場動畫。規格：docs/refactor/specs/slash-logo.md */

import { Dices, Plus, X } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { type GlyphOutline, loadOutlines, type OutlineBook } from '@/core/fonts/outline';
import { drawPicture } from '@/core/vector';
import { lightness } from '@/core/vector/kit';
import {
  Button,
  Field,
  FontPicker,
  IconButton,
  PRESSED_CLASS,
  Section,
  type StageBackground,
  ThumbChoice,
  Toggle,
} from '@/ui';
import { ColorField } from '@/ui/ColorField';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { GestureScope } from '@/ui/GestureScope';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { useOutlines } from '@/ui/useOutlines';
import { buildLogo, EM, logoPicture, subChars, titleChars } from './build';
import {
  ARRANGES,
  applyPreset,
  CHAR_CUTS,
  type CharLook,
  CUTS,
  DECORS,
  editChar,
  ICONS,
  LINE_ALIGNS,
  type LogoDoc,
  MAX_COLORS,
  MIN_COLORS,
  MOTIONS,
  normalize,
  PAINTS,
  PALETTES,
  PLAIN_CHAR,
  PRESETS,
  presetOf,
  retitle,
  shuffle,
  TITLE_MAX,
  tool,
} from './model';
import { logoClip } from './motion';
import {
  ALIGN_LABEL,
  ARRANGE_LABEL,
  CHAR_CUT_LABEL,
  CORNER_LABEL,
  CUT_LABEL,
  DECOR_LABEL,
  ICON_LABEL,
  MOTION_LABEL,
  PAINT_LABEL,
  S,
} from './strings';

const F = createDocFields(tool);
const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

/* ---------- 範本 ---------- */

/** 縮圖用標題的前幾個字 */
const thumbTitle = (title: string): string =>
  [...title.replace(/\s/g, '')].slice(0, 3).join('') || '標題';
function PresetTab() {
  const title = useDeferredValue(tool.use((d) => thumbTitle(d.title)));
  const active = tool.use(presetOf);
  const [books, setBooks] = useState<ReadonlyMap<string, OutlineBook>>(new Map());
  useEffect(() => {
    let live = true;
    for (const p of PRESETS)
      void loadOutlines(p.look.font, title).then((book) => {
        if (live) setBooks((m) => new Map(m).set(p.id, book));
      });
    return () => {
      live = false;
    };
  }, [title]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) => {
      const p = PRESETS.find((v) => v.id === id);
      const book = books.get(id);
      if (!p || !book) return;
      const d = normalize({ ...p.look, title, subLeft: '', subRight: '', icon: 'none' });
      const pic = logoPicture(d, buildLogo(d, book.glyphs));
      const { width: w, height: h } = ctx.canvas;
      ctx.fillStyle = d.background ?? '#ffffff';
      ctx.fillRect(0, 0, w, h);
      const k = Math.min(w / pic.width, h / pic.height);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(pic.width * k));
      c.height = Math.max(1, Math.round(pic.height * k));
      const g = c.getContext('2d');
      if (!g) return;
      drawPicture(g, { ...pic, background: undefined }, k);
      ctx.drawImage(c, (w - c.width) / 2, (h - c.height) / 2);
    },
    [books, title],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="標題" persistKey="slash-logo:title">
        <TitleField />
      </Section>
      <Section title="樣子" persistKey="slash-logo:preset">
        <ThumbChoice
          aria-label="樣子"
          value={active ?? ''}
          onValueChange={(id) => tool.edit((d) => applyPreset(d, id))}
          options={PRESETS.map((p) => ({ value: p.id, label: p.name }))}
          draw={draw}
          thumbWidth={300}
          thumbHeight={150}
          minItemWidth={132}
          animate={false}
        />
        <Button
          icon={<Dices />}
          data-testid="slash-shuffle"
          onClick={() => tool.edit((d) => shuffle(d, Math.random))}
        >
          換一種
        </Button>
      </Section>
    </div>
  );
}
function TitleField() {
  return (
    <F.Text
      label="標題"
      hint={`最多 ${TITLE_MAX} 個字，可以換行排成兩三行。`}
      rows={2}
      maxLength={TITLE_MAX}
      testId="slash-title"
      get={(d) => d.title}
      set={retitle}
    />
  );
}

/* ---------- 字 ---------- */

function LetterTab() {
  const [font, title, arrange, vertical, lines, corner] = [
    tool.use((d) => d.font),
    tool.use((d) => d.title),
    tool.use((d) => d.arrange),
    tool.use((d) => d.vertical),
    tool.use((d) => d.title.includes('\n')),
    tool.use((d) => d.cornerSize),
  ];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="字型" persistKey="slash-logo:font">
        <Field label="標題的字型">
          <FontPicker
            value={font}
            previewText={title.replace(/\n/g, '')}
            onChange={(v) =>
              tool.edit((d) => {
                d.font = v;
              })
            }
          />
        </Field>
        <F.Slide label="傾斜" min={-30} max={30} unit="°" {...F.on('skew')} />
        <F.Slide label="字寬" min={60} max={170} unit="%" {...F.on('wide')} />
        <F.Slide label="字距" min={-20} max={60} unit="%" {...F.on('gap')} />
      </Section>
      <Section title="筆畫" persistKey="slash-logo:stroke">
        <F.Slide
          label="稜角"
          hint="越大，彎的地方越像用直線切出來的。"
          min={0}
          max={100}
          unit="%"
          {...F.on('facet')}
        />
        <F.Slide label="修角" min={0} max={60} unit="%" {...F.on('cornerSize')} />
        {corner ? (
          <F.Seg
            label="角的樣子"
            {...F.on('corner')}
            options={options(['round', 'chamfer'] as const, CORNER_LABEL)}
          />
        ) : null}
        <F.Slide
          label="頭尾拉長"
          hint="第一個字往前、最後一個字往後拉長筆畫；沒有合適的筆畫時不會變。"
          min={0}
          max={150}
          unit="%"
          {...F.on('flair')}
        />
      </Section>
      <Section title="排列" persistKey="slash-logo:arrange">
        <F.Switch label="直排" {...F.on('vertical')} />
        <F.Pick label="高低大小" {...F.on('arrange')} options={options(ARRANGES, ARRANGE_LABEL)} />
        {arrange === 'flat' ? null : (
          <F.Slide label="起伏" min={0} max={100} unit="%" {...F.on('bounce')} />
        )}
        <F.Slide label="第一個字的大小" min={60} max={220} unit="%" {...F.on('first')} />
        <F.Slide label="假名的大小" min={60} max={120} unit="%" {...F.on('kana')} />
        {lines ? (
          <>
            <F.Seg
              label={vertical ? '各行上下對齊' : '各行左右對齊'}
              {...F.on('lineAlign')}
              options={options(LINE_ALIGNS, ALIGN_LABEL)}
            />
            <F.Slide
              label="下一行往後退"
              hint="對齊選「靠頭」時才有作用。"
              min={0}
              max={300}
              unit="%"
              {...F.on('indent')}
            />
            <F.Slide label="行距" min={-30} max={100} unit="%" {...F.on('lineGap')} />
          </>
        ) : null}
      </Section>
    </div>
  );
}

/* ---------- 切法與顏色 ---------- */

const flowCss = (colors: readonly string[]) =>
  colors.length > 1 ? `linear-gradient(90deg, ${colors.join(', ')})` : colors[0];
function ColorsField() {
  const colors = tool.use((d) => d.colors);
  return (
    <Field label="漸層的顏色" hint="從頭到尾依序變化，最多 6 個；只留一個就是單色。">
      <div className="flex min-w-0 flex-col gap-2">
        {colors.map((c, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 顏色只有順序，沒有自己的編號
          <div key={i} className="flex min-w-0 items-center gap-2">
            <div className="min-w-0 flex-1">
              <GestureScope gesture={tool.gesture}>
                <ColorField
                  aria-label={`第 ${i + 1} 個顏色`}
                  value={c}
                  onChange={(v) =>
                    tool.edit((d) => {
                      d.colors[i] = v;
                    })
                  }
                />
              </GestureScope>
            </div>
            <IconButton
              label={`拿掉第 ${i + 1} 個顏色`}
              icon={<X />}
              disabled={colors.length <= MIN_COLORS}
              onClick={() =>
                tool.edit((d) => {
                  d.colors.splice(i, 1);
                })
              }
            />
          </div>
        ))}
        <Button
          icon={<Plus />}
          disabled={colors.length >= MAX_COLORS}
          onClick={() =>
            tool.edit((d) => {
              d.colors.push(d.colors[d.colors.length - 1]!);
            })
          }
        >
          加一個顏色
        </Button>
      </div>
    </Field>
  );
}
function CutTab() {
  const [cut, colors, edge, shadow, clear] = [
    tool.use((d) => d.cut),
    tool.use((d) => d.colors.join()),
    tool.use((d) => d.edge),
    tool.use((d) => d.shadow),
    tool.use((d) => d.background === null),
  ];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="切法" persistKey="slash-logo:cut">
        <F.Pick
          label="切哪裡"
          testId="slash-cut"
          {...F.on('cut')}
          options={options(CUTS, CUT_LABEL)}
        />
        {cut === 'none' || cut === 'first' ? null : (
          <>
            <F.Slide label="上色多少" min={5} max={95} unit="%" {...F.on('amount')} />
            <F.Slide label="切線的角度" min={-60} max={60} unit="°" {...F.on('angle')} />
            <F.Slide
              label="不整齊"
              hint="每個字切的深淺與角度差多少。"
              min={0}
              max={100}
              unit="%"
              {...F.on('jitter')}
            />
            <F.Slide label="切口的縫" min={0} max={60} unit="%" {...F.on('seam')} />
            <Button
              onClick={() =>
                tool.edit((d) => {
                  d.seed = (d.seed % 99999) + 1;
                })
              }
            >
              重新切一次
            </Button>
          </>
        )}
      </Section>
      <Section title="顏色" persistKey="slash-logo:color">
        <Field label="現成的漸層">
          <div className="grid grid-cols-4 gap-2">
            {PALETTES.map((p) => (
              <button
                key={p.name}
                type="button"
                aria-pressed={p.colors.join() === colors}
                className={`focus-visible:focus-ring flex min-w-0 flex-col items-center gap-1 rounded-md border p-1 text-xs ${
                  p.colors.join() === colors ? PRESSED_CLASS : 'border-border'
                }`}
                onClick={() =>
                  tool.edit((d) => {
                    d.colors = [...p.colors];
                  })
                }
              >
                <span
                  aria-hidden
                  className="h-5 w-full rounded-sm"
                  style={{ background: flowCss(p.colors) }}
                />
                {p.name}
              </button>
            ))}
          </div>
        </Field>
        <ColorsField />
        <F.Seg label="怎麼上" {...F.on('paint')} options={options(PAINTS, PAINT_LABEL)} />
        <F.Color label="字的顏色" {...F.on('ink')} />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.colors = [d.ink];
            })
          }
        >
          全部變成單色
        </Button>
      </Section>
      <Section title="外框、影子與裝飾" persistKey="slash-logo:around">
        <F.Slide
          label="外框"
          hint="疊在花的背景上時，加一圈才看得清楚。"
          min={0}
          max={100}
          unit="%"
          {...F.on('edge')}
        />
        {edge ? <F.Color label="外框的顏色" {...F.on('edgeColor')} /> : null}
        <F.Slide label="影子" min={0} max={100} unit="%" {...F.on('shadow')} />
        {shadow ? <F.Color label="影子的顏色" {...F.on('shadowColor')} /> : null}
        <F.Seg label="裝飾" columns={2} {...F.on('decor')} options={options(DECORS, DECOR_LABEL)} />
      </Section>
      <Section title="背景" persistKey="slash-logo:back">
        <Field label="透明" layout="inline">
          <Toggle
            checked={clear}
            onCheckedChange={(on) =>
              tool.edit((d) => {
                d.background = on ? null : '#ffffff';
              })
            }
          />
        </Field>
        {clear ? null : (
          <F.Color
            label="背景的顏色"
            get={(d) => d.background ?? '#ffffff'}
            set={(d, v) => {
              d.background = v;
            }}
          />
        )}
      </Section>
    </div>
  );
}

/* ---------- 單字 ---------- */

function CharTab({ picked, onPick }: { picked: number; onPick: (i: number) => void }) {
  const title = tool.use((d) => d.title);
  const chars = [...title];
  const raw = tool.use((d) => d.chars[picked] ?? null);
  const c = raw ?? PLAIN_CHAR;
  const char = chars[picked];
  const valid = !!char?.trim();
  const on = <K extends keyof CharLook>(key: K) => ({
    get: (d: LogoDoc) => (d.chars[picked] ?? PLAIN_CHAR)[key],
    set: (d: LogoDoc, v: CharLook[K]) =>
      editChar(d, picked, (x) => {
        x[key] = v;
      }),
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="哪一個字" description={S.pickChar} persistKey="slash-logo:which">
        <fieldset className="m-0 flex min-w-0 flex-wrap gap-1 border-0 p-0" aria-label="標題的字">
          {chars.map((ch, i) =>
            ch.trim() ? (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: 同一個字可以出現好幾次，位置就是編號
                key={i}
                type="button"
                aria-pressed={i === picked}
                aria-label={`第 ${i + 1} 個字「${ch}」`}
                onClick={() => onPick(i)}
                className={`focus-visible:focus-ring size-9 rounded-md border text-base ${
                  i === picked ? PRESSED_CLASS : 'border-border bg-surface-2'
                }`}
              >
                {ch}
              </button>
            ) : null,
          )}
        </fieldset>
      </Section>
      {valid ? (
        <>
          <Section title={`「${char}」`} persistKey="slash-logo:char">
            <F.Slide label="大小" min={40} max={220} unit="%" {...on('size')} />
            <F.Slide label="左右移" min={-300} max={300} unit="%" {...on('dx')} />
            <F.Slide label="上下移" min={-300} max={300} unit="%" {...on('dy')} />
            <F.Pick
              label="切哪裡"
              testId="slash-char-cut"
              {...on('cut')}
              options={options(CHAR_CUTS, CHAR_CUT_LABEL)}
            />
            {['auto', 'whole', 'none'].includes(c.cut) ? null : (
              <F.Slide label="上色多少" min={5} max={95} unit="%" {...on('amount')} />
            )}
            <Field label="自己的顏色" layout="inline">
              <Toggle
                checked={c.color !== null}
                onCheckedChange={(v) =>
                  tool.edit((d) =>
                    editChar(d, picked, (x) => {
                      x.color = v ? d.colors[0]! : null;
                    }),
                  )
                }
              />
            </Field>
            {c.color === null ? null : (
              <F.Color
                label="切下來的顏色"
                get={(d) => d.chars[picked]?.color ?? '#000000'}
                set={(d, v) =>
                  editChar(d, picked, (x) => {
                    x.color = v;
                  })
                }
              />
            )}
          </Section>
          <Section title="拉長筆畫" description={S.stretchHint} persistKey="slash-logo:stretch">
            <F.Slide label="往左" min={0} max={300} unit="%" {...on('left')} />
            <F.Slide label="往右" min={0} max={300} unit="%" {...on('right')} />
            <F.Slide label="往上" min={0} max={300} unit="%" {...on('up')} />
            <F.Slide label="往下" min={0} max={300} unit="%" {...on('down')} />
          </Section>
          <Button
            disabled={!raw}
            onClick={() =>
              tool.edit((d) => {
                d.chars[picked] = null;
              })
            }
          >
            這個字改回原樣
          </Button>
        </>
      ) : null}
    </div>
  );
}

/* ---------- 副標、動畫 ---------- */

function SubTab() {
  const [emblem, font, sample, icon] = [
    tool.use((d) => d.emblem),
    tool.use((d) => d.subFont),
    tool.use((d) => `${d.subLeft} ${d.subRight}`),
    tool.use((d) => d.icon),
  ];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="副標" persistKey="slash-logo:sub">
        <F.Text label="前半" maxLength={40} testId="slash-sub" {...F.on('subLeft')} />
        <F.Text label="後半" maxLength={40} {...F.on('subRight')} />
        <F.Seg label="中間的圖示" {...F.on('icon')} options={options(ICONS, ICON_LABEL)} />
        {icon === 'emblem' ? (
          <Field label="圖案">
            <EmblemPicker
              value={emblem}
              onChange={(v) =>
                v &&
                tool.edit((d) => {
                  d.emblem = v;
                })
              }
            />
          </Field>
        ) : null}
        <Field label="副標的字型">
          <FontPicker
            value={font}
            previewText={sample}
            onChange={(v) =>
              tool.edit((d) => {
                d.subFont = v;
              })
            }
          />
        </Field>
        <F.Slide label="大小" min={6} max={50} unit="%" {...F.on('subSize')} />
        <F.Slide
          label="寬度"
          hint="佔標題的幾成；字距會撐開來配合。"
          min={20}
          max={120}
          unit="%"
          {...F.on('subWidth')}
        />
        <F.Slide label="離標題多遠" min={0} max={80} unit="%" {...F.on('subGap')} />
        <F.Switch label="放在標題上面" {...F.on('subAbove')} />
        <F.Switch label="跟著標題傾斜" {...F.on('subSlant')} />
      </Section>
      <Section title="登場動畫" persistKey="slash-logo:motion">
        <F.Pick
          label="怎麼出現"
          testId="slash-motion-kind"
          {...F.on('motion')}
          options={options(MOTIONS, MOTION_LABEL)}
        />
        <F.Slide
          label="登場幾秒"
          min={0.5}
          max={5}
          step={0.1}
          unit="秒"
          get={(d) => d.enter / 10}
          set={(d, v) => {
            d.enter = Math.round(v * 10);
          }}
        />
        <F.Slide
          label="完成後停幾秒"
          min={0}
          max={6}
          step={0.1}
          unit="秒"
          get={(d) => d.hold / 10}
          set={(d, v) => {
            d.hold = Math.round(v * 10);
          }}
        />
      </Section>
    </div>
  );
}

export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const [tab, setTab] = useState('start');
  const [picked, setPicked] = useState(0);
  /* 預覽的底先挑看得到字的那一種；自己選過就照選的 */
  const [back, setBack] = useState<StageBackground | null>(null);
  const main = useOutlines(d.font, titleChars(d));
  const small = useOutlines(d.subFont, subChars(d));
  const logo = useMemo(() => {
    const none = new Map<string, GlyphOutline>();
    return buildLogo(d, main.book?.glyphs ?? none, small.book?.glyphs ?? none);
  }, [d, main.book, small.book]);
  const pick = useCallback((id: string) => {
    setPicked(Number(id));
    setTab('char');
  }, []);
  const views = useMemo(
    () => [
      {
        value: 'logo',
        label: 'Logo',
        name: d.title.replace(/\s+/g, '') || S.name,
        picture: () => logoPicture(d, logo),
        overlay: (
          <PictureHandles
            width={logo.width}
            height={logo.height}
            label="標題的字"
            items={logo.pieces.map((p) => ({
              id: String(p.index),
              label: `第 ${p.index + 1} 個字「${p.char}」`,
              x: (p.box.x0 + p.box.x1) / 2,
              y: (p.box.y0 + p.box.y1) / 2,
              w: p.box.x1 - p.box.x0,
              h: p.box.y1 - p.box.y0,
            }))}
            selectedId={tab === 'char' ? String(picked) : null}
            onSelect={pick}
            onMove={(id, x, y) => {
              const p = logo.pieces.find((v) => v.index === Number(id));
              if (!p) return;
              const by = [
                ((x - (p.box.x0 + p.box.x1) / 2) / EM) * 100,
                ((y - (p.box.y0 + p.box.y1) / 2) / EM) * 100,
              ] as const;
              tool.edit((doc) =>
                editChar(doc, Number(id), (c) => {
                  c.dx = Math.round(Math.min(300, Math.max(-300, c.dx + by[0])));
                  c.dy = Math.round(Math.min(300, Math.max(-300, c.dy + by[1])));
                }),
              );
            }}
            gesture={tool.gesture}
          />
        ),
      },
    ],
    [d, logo, tab, picked, pick],
  );
  const motion = useMemo(
    () => ({ label: '登場動畫', clip: logoClip(d, logo), fps: 30, gap: 0.6 }),
    [d, logo],
  );
  const notes = [
    main.loading || small.loading ? S.loading : '',
    !d.title.trim() ? S.empty : '',
    main.book?.failed
      ? main.book.glyphs.size
        ? S.failed
        : S.offline
      : main.book?.borrowed
        ? S.borrowed(main.book.borrowed)
        : '',
    main.book?.missing && main.book.glyphs.size ? S.missing(main.book.missing) : '',
    small.book?.missing && small.book.glyphs.size ? S.missing(small.book.missing) : '',
  ].filter(Boolean);
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="slash"
      name={S.name}
      title={d.title.replace(/\s+/g, '')}
      usage={S.usage}
      start="logo"
      tab={tab}
      onTab={setTab}
      tabs={[
        { value: 'start', label: '範本', content: <PresetTab /> },
        { value: 'cut', label: '顏色', content: <CutTab /> },
        { value: 'letters', label: '字', content: <LetterTab /> },
        { value: 'char', label: '單字', content: <CharTab picked={picked} onPick={setPicked} /> },
        { value: 'sub', label: '副標', content: <SubTab /> },
      ]}
      views={views}
      stage={{
        background: back ?? { kind: d.background || lightness(d.ink) > 0.55 ? 'dark' : 'light' },
        onBackgroundChange: setBack,
      }}
      motion={motion}
      bundle={null}
      pictureFonts={false}
      below={`${logo.width} × ${logo.height} px${notes.length ? `。${notes.join('')}` : ''}`}
    />
  );
}
