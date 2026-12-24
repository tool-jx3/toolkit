/** 「人物」分頁：身分、頭髮、臉（規格 3.1）。 */
import { X } from 'lucide-react';
import { useCallback } from 'react';
import { Chips, FieldRow, IconButton, Section, TextInput } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { AGE, BANG, BUILD, EYE, keysOf, MOOD, SEX, type Term } from './catalog';
import { EYE_TINTS, HAIR_TINTS, SKINS } from './colors';
import { Hue, OptionalHue, Picks } from './fields';
import {
  BANGS,
  type BangId,
  EYES,
  type EyeId,
  HAIR_BY_ID,
  HAIRS,
  MOODS,
  type MoodId,
  RACE_BY_ID,
  RACES,
} from './figure/head';
import { type Chara, MAX_FACTS, MAX_HEIGHT, tool } from './model';
import { HAIR_GROUP } from './strings';
import { type Base, drawLook } from './thumbs';

const F = createDocFields(tool);
const options = <K extends string>(o: Record<K, Term>, list: readonly K[] = keysOf(o)) =>
  list.map((value) => ({ value, label: o[value].zh }));
const of = <K extends keyof Chara>(k: K) => ({
  get: (d: { now: Chara }) => d.now[k],
  set: (d: { now: Chara }, v: Chara[K]) => {
    d.now[k] = v;
  },
});
const put = <K extends keyof Chara>(k: K, v: Chara[K]) =>
  tool.edit((d) => {
    d.now[k] = v;
  });

function Hair() {
  const c = tool.use((d) => d.now);
  const cut = useCallback(
    (ctx: CanvasRenderingContext2D, b: Base, hair: string) => drawLook(ctx, b, 'hair', { hair }),
    [],
  );
  const fringe = useCallback(
    (ctx: CanvasRenderingContext2D, b: Base, bangs: BangId) => drawLook(ctx, b, 'bangs', { bangs }),
    [],
  );
  const bare = HAIR_BY_ID.get(c.hair)?.bare;
  return (
    <>
      <Section title="髮型" persistKey="chara-prompt:hair" summary={HAIR_BY_ID.get(c.hair)?.zh}>
        <FieldRow columns={2}>
          <Hue
            label="髮色"
            tints={HAIR_TINTS}
            value={c.hairColor}
            onChange={(d, v) => {
              d.now.hairColor = v;
            }}
          />
        </FieldRow>
        <OptionalHue
          label="髮尾不同色"
          hue="髮尾"
          tints={HAIR_TINTS}
          value={c.hairTip}
          first="#efb0c3"
          onChange={(d, v) => {
            d.now.hairTip = v;
          }}
        />
        {keysOf(HAIR_GROUP).map((g) => (
          <div key={g} className="flex min-w-0 flex-col gap-1.5">
            <span className="text-sm text-muted">{HAIR_GROUP[g]}</span>
            <Picks
              label={`髮型：${HAIR_GROUP[g]}`}
              view="hair"
              value={c.hair}
              options={HAIRS.filter((h) => h.group === g).map((h) => ({
                value: h.id,
                label: h.zh,
              }))}
              onPick={(v) => put('hair', v)}
              draw={cut}
            />
          </div>
        ))}
      </Section>
      {!bare && (
        <Section title="瀏海" persistKey="chara-prompt:bangs" summary={BANG[c.bangs].zh}>
          <Picks
            label="瀏海"
            view="bangs"
            value={c.bangs}
            options={options(BANG, BANGS)}
            onPick={(v) => put('bangs', v)}
            draw={fringe}
          />
        </Section>
      )}
    </>
  );
}
function Face() {
  const c = tool.use((d) => d.now);
  const shape = useCallback(
    (ctx: CanvasRenderingContext2D, b: Base, eyeShape: EyeId) =>
      drawLook(ctx, b, 'face', { eyeShape, mood: 'calm', hair: 'low-bun', bangs: 'none' }),
    [],
  );
  const mood = useCallback(
    (ctx: CanvasRenderingContext2D, b: Base, v: MoodId) =>
      drawLook(ctx, b, 'face', { mood: v, hair: 'low-bun', bangs: 'none' }),
    [],
  );
  return (
    <Section title="臉" persistKey="chara-prompt:face" summary={MOOD[c.mood].zh}>
      <Hue
        label={c.eye2 ? '右眼（圖上的左邊）' : '眼睛的顏色'}
        tints={EYE_TINTS}
        value={c.eye}
        onChange={(d, v) => {
          d.now.eye = v;
        }}
      />
      <OptionalHue
        label="異色瞳"
        hue="左眼"
        tints={EYE_TINTS}
        value={c.eye2}
        first="#c2333b"
        onChange={(d, v) => {
          d.now.eye2 = v;
        }}
      />
      <span className="text-sm text-muted">眼型</span>
      <Picks
        label="眼型"
        view="face"
        value={c.eyeShape}
        options={options(EYE, EYES)}
        onPick={(v) => put('eyeShape', v)}
        draw={shape}
      />
      <span className="text-sm text-muted">表情</span>
      <Picks
        label="表情"
        view="face"
        value={c.mood}
        options={options(MOOD, MOODS)}
        onPick={(v) => put('mood', v)}
        draw={mood}
      />
    </Section>
  );
}
/** 常用的項目，按一下加一列 */
const FACTS = ['職業', '年齡', '生日', '出身', '個性', '喜歡', '討厭', '口頭禪', '祕密'];
function Facts() {
  const facts = tool.use((d) => d.now.facts);
  const full = facts.length >= MAX_FACTS;
  return (
    <Section
      title="個人資料"
      persistKey="chara-prompt:facts"
      defaultOpen={false}
      summary={facts.length ? `${facts.length} 項` : undefined}
      description="寫在「經典設定表」的資料欄；性別、年紀、身高、體型會自己帶進去。"
    >
      {facts.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="chara-facts">
          {facts.map((f, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 項目可以同名，只有位置分得出來
            <li key={i} className="flex min-w-0 items-center gap-1.5">
              <span className="w-20 shrink-0">
                <TextInput
                  value={f.k}
                  aria-label={`第 ${i + 1} 項的名稱`}
                  maxLength={12}
                  onChange={(e) =>
                    tool.edit((d) => {
                      d.now.facts[i]!.k = e.target.value;
                    })
                  }
                />
              </span>
              <span className="min-w-0 flex-1">
                <TextInput
                  value={f.v}
                  aria-label={f.k || `第 ${i + 1} 項的內容`}
                  maxLength={60}
                  onChange={(e) =>
                    tool.edit((d) => {
                      d.now.facts[i]!.v = e.target.value;
                    })
                  }
                />
              </span>
              <IconButton
                size="sm"
                label={`拿掉${f.k || `第 ${i + 1} 項`}`}
                icon={<X />}
                onClick={() =>
                  tool.edit((d) => {
                    d.now.facts.splice(i, 1);
                  })
                }
              />
            </li>
          ))}
        </ul>
      )}
      {full ? (
        <p className="m-0 text-sm text-muted">最多 {MAX_FACTS} 項。</p>
      ) : (
        <Chips
          aria-label="加一項"
          items={[
            ...FACTS.filter((k) => !facts.some((f) => f.k === k)).map((k) => ({
              value: k,
              label: `＋${k}`,
            })),
            { value: '', label: '＋自己寫' },
          ]}
          onPick={(k) =>
            tool.edit((d) => {
              d.now.facts.push({ k, v: '' });
            })
          }
        />
      )}
    </Section>
  );
}
export function PersonTab() {
  const c = tool.use((d) => d.now);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, b: Base, race: string) =>
      drawLook(ctx, b, 'race', { race, skin: RACE_BY_ID.get(race)?.skin ?? b.skin }),
    [],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="身分" persistKey="chara-prompt:who">
        <F.Seg label="性別" {...of('sex')} options={options(SEX, ['f', 'm', 'n'])} />
        <FieldRow columns={2}>
          <F.Pick label="年紀" {...of('age')} options={options(AGE)} />
          <F.Pick label="體型" {...of('build')} options={options(BUILD)} />
          <F.Num label="身高（公分）" hint="0 ＝不寫" {...of('height')} min={0} max={MAX_HEIGHT} />
        </FieldRow>
        <Hue
          label="膚色"
          tints={SKINS}
          value={c.skin}
          onChange={(d, v) => {
            d.now.skin = v;
          }}
        />
        <F.Text
          label="還有什麼特徵"
          hint="選填，寫進中文的提示詞。"
          placeholder="例：左手少一根手指、總是帶著舊懷錶"
          maxLength={200}
          rows={2}
          {...of('moreZh')}
        />
        <F.Text
          label="特徵的英文"
          hint="選填，寫進英文和標籤。"
          placeholder="e.g. missing left ring finger, carries an old pocket watch"
          maxLength={300}
          rows={2}
          {...of('moreEn')}
        />
      </Section>
      <Facts />
      <Section
        title="種族"
        persistKey="chara-prompt:race"
        summary={RACE_BY_ID.get(c.race)?.zh}
        defaultOpen={false}
      >
        <Picks
          label="種族"
          view="race"
          value={c.race}
          options={RACES.map((r) => ({ value: r.id, label: r.zh }))}
          onPick={(v) =>
            tool.edit((d) => {
              const old = RACE_BY_ID.get(d.now.race)?.skin;
              const skin = RACE_BY_ID.get(v)?.skin;
              d.now.race = v;
              /* 有自己膚色的種族換上；換回來時還原成一般的 */
              if (skin) d.now.skin = skin;
              else if (old && d.now.skin === old) d.now.skin = SKINS[1]!.hex;
            })
          }
          draw={draw}
        />
      </Section>
      <Hair />
      <Face />
    </div>
  );
}
