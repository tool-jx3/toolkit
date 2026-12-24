/** 動畫那一頁：選現成的動作，或把幾個姿勢接起來（規格 3.13）。 */
import { useState } from 'react';
import { poseOf } from '@/core/doll/library';
import { MOTIONS, type MotionId } from '@/core/doll/motions';
import { ENDS, type End, momentOf } from '@/core/doll/tween';
import { Button, Chips, Field, Section, Segmented, Select } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { frameFilm } from './actions';
import { filmTiming, MAX_STEPS, SOURCES, type Source, type Step } from './film';
import { type Figure, newId, tool } from './model';
import { savedOf, useMine } from './session';
import { END_HINT, END_LABEL, SOURCE_LABEL } from './strings';

const F = createDocFields(tool);
const OVER = MOTIONS.filter((m) => m.make.kind === 'over');
const WHOLE = MOTIONS.filter((m) => m.make.kind !== 'over');
const chips = (list: readonly { id: string; name: string }[]) =>
  list.map((m) => ({ value: m.id, label: m.name }));
const stepOf = (figures: readonly Figure[]): Step => ({
  id: newId('s'),
  stay: 0.4,
  go: 0.6,
  figures: figures.map(momentOf),
});
const sec = (v: number) => `${Math.round(v * 10) / 10} 秒`;

function Ready() {
  const motion = tool.use((d) => d.film.motion);
  const figures = tool.use((d) => d.figures);
  const who = tool.use((d) => d.film.who);
  const pick = (id: string) => {
    tool.edit((d) => {
      d.film.motion = id as MotionId;
    });
    frameFilm();
  };
  return (
    <>
      <Field label="加在現在的姿勢上" hint="站著、坐著、拿著東西都可以。">
        <Chips
          aria-label="加在現在的姿勢上"
          size="md"
          items={chips(OVER)}
          value={motion}
          onPick={pick}
        />
      </Field>
      <Field label="整個身體一起動" hint="姿勢會換成動作自己的；手上的東西留著。">
        <Chips
          aria-label="整個身體一起動"
          size="md"
          items={chips(WHOLE)}
          value={motion}
          onPick={pick}
        />
      </Field>
      <F.Slide
        label="幅度"
        min={20}
        max={160}
        step={5}
        unit="%"
        get={(d) => d.film.power}
        set={(d, v) => {
          d.film.power = v;
        }}
      />
      <F.Slide
        label="快慢"
        min={25}
        max={300}
        step={5}
        unit="%"
        get={(d) => d.film.speed}
        set={(d, v) => {
          d.film.speed = v;
        }}
      />
      {figures.length > 1 && (
        <Field label="誰在動">
          <Segmented
            fullWidth
            value={figures.some((f) => f.id === who) ? who : ''}
            onValueChange={(id) =>
              tool.edit((d) => {
                d.film.who = id;
              })
            }
            options={[
              { value: '', label: '所有人' },
              ...figures.map((f, i) => ({ value: f.id, label: `第 ${i + 1} 個` })),
            ]}
          />
        </Field>
      )}
    </>
  );
}

function Steps() {
  const steps = tool.use((d) => d.film.steps);
  const end = tool.use((d) => d.film.end);
  const mine = useMine((s) => s.data.items);
  const [picked, setPicked] = useState<string | null>(null);
  const i = pickedIndex(steps, picked);
  const now = steps[i];
  const full = steps.length >= MAX_STEPS;
  const slide = (label: string, key: 'stay' | 'go', min: number) => (
    <F.Slide
      label={label}
      min={min}
      max={5}
      step={0.1}
      unit="秒"
      get={(d) => d.film.steps[i]?.[key] ?? 0}
      set={(d, v) => {
        const s = d.film.steps[i];
        if (s) s[key] = v;
      }}
    />
  );
  return (
    <>
      <PickList<Step>
        aria-label="接起來的姿勢"
        data-testid="film-steps"
        items={steps}
        selectedId={now?.id ?? null}
        onSelect={setPicked}
        onItems={(fn) => {
          tool.edit((d) => fn(d.film.steps));
          frameFilm();
        }}
        create={() => {
          const s = stepOf(tool.now().figures);
          setPicked(s.id);
          return s;
        }}
        name={(v, k) => `${k + 1}. ${poseOf(v.figures[0]!.pose)?.name ?? '自己擺的'}`}
        meta={(v) => sec(v.stay + v.go)}
        max={MAX_STEPS}
        addLabel="把現在的姿勢接在後面"
        removeLabel="拿掉選取的"
        empty="先到「姿勢」擺好一個，回來按下面的按鈕，再換下一個。兩個以上就會動。"
      />
      {now && (
        <>
          {slide('停在這個姿勢', 'stay', 0)}
          {(i < steps.length - 1 || end === 'loop') && slide('換到下一個', 'go', 0.1)}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  const s = d.film.steps[i];
                  if (s) s.figures = d.figures.map(momentOf);
                })
              }
            >
              換成現在的姿勢
            </Button>
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  const s = d.film.steps[i];
                  if (s)
                    d.figures = d.figures.map((f, k) => ({ ...f, ...s.figures[k], bond: null }));
                })
              }
            >
              把人偶擺成這個
            </Button>
          </div>
        </>
      )}
      {mine.length > 0 && !full && (
        <Field label="接上「我的姿勢」">
          <Select
            value=""
            placeholder="選一個存過的姿勢"
            onValueChange={(id) => {
              const v = mine.find((x) => x.id === id);
              if (!v) return;
              const s = stepOf(savedOf(v).figures);
              tool.edit((d) => {
                d.film.steps.push(s);
              });
              setPicked(s.id);
              frameFilm();
            }}
            options={mine.map((v) => ({ value: v.id, label: v.name || '（沒有名稱）' }))}
          />
        </Field>
      )}
      <F.Seg<End>
        label="最後一個之後"
        hint={END_HINT[end]}
        get={(d) => d.film.end}
        set={(d, v) => {
          d.film.end = v;
        }}
        options={ENDS.map((value) => ({ value, label: END_LABEL[value] }))}
      />
      <F.Switch
        label="慢慢開始、慢慢停"
        get={(d) => d.film.soft}
        set={(d, v) => {
          d.film.soft = v;
        }}
      />
    </>
  );
}

export function FilmTab() {
  const source = tool.use((d) => d.film.source);
  const film = tool.use((d) => d.film);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="怎麼動"
        fixed
        description="人偶、深度圖、骨架、線稿都會動。到「匯出」的「動畫」存成動圖或影片。"
      >
        <Segmented<Source>
          aria-label="怎麼動"
          fullWidth
          value={source}
          onValueChange={(v) => {
            tool.edit((d) => {
              d.film.source = v;
            });
            frameFilm();
          }}
          options={SOURCES.map((value) => ({ value, label: SOURCE_LABEL[value] }))}
        />
        {source === 'ready' ? <Ready /> : <Steps />}
      </Section>
      <Section title="鏡頭" fixed>
        <F.Switch
          label="整個場面轉一圈"
          hint="看得到每一面。"
          get={(d) => d.film.orbit}
          set={(d, v) => {
            d.film.orbit = v;
          }}
        />
        <Button size="sm" className="self-start" onClick={() => frameFilm()}>
          整段動作都放進畫面
        </Button>
        <p className="m-0 text-sm text-muted">一輪 {sec(filmTiming(film).total)}。</p>
      </Section>
    </div>
  );
}
