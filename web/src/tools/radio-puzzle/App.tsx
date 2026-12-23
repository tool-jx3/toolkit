/** 收音機謎題：轉旋鈕找出藏在雜訊裡的電台。規格：docs/refactor/specs/radio-puzzle.md */
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Notice, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { tablePicture } from './art';
import { mountRadio } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import {
  BANDS,
  type Band,
  changeBand,
  freqText,
  MAX_STATIONS,
  MELODIES,
  newStation,
  type RadioDoc,
  STATION_KINDS,
  tooClose,
  tool,
} from './model';
import { stationProblem } from './sound';
import { BAND_LABEL, KIND_HINT, KIND_LABEL, MELODY_LABEL, S, THEME_LABEL } from './strings';

const F = createDocFields(tool);

function StationTab() {
  const list = tool.use((d) => d.stations);
  const band = tool.use((d) => d.band);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(list, id);
  const s = list[i];
  const b = BANDS[band];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="電台" persistKey="radio-puzzle:stations">
        <PickList
          aria-label="電台"
          items={list}
          selectedId={s?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.stations))}
          create={() => {
            /* 放在最空的地方 */
            const at = [b.min, ...list.map((x) => x.freq).sort((x, y) => x - y), b.max];
            let best = 1;
            for (let k = 2; k < at.length; k++)
              if (at[k]! - at[k - 1]! > at[best]! - at[best - 1]!) best = k;
            return newStation(band, (at[best]! + at[best - 1]!) / 2);
          }}
          name={(x) => x.name.trim() || KIND_LABEL[x.kind]}
          meta={(x) => freqText(band, x.freq)}
          max={MAX_STATIONS}
          addLabel="加一台"
          removeLabel="拿掉這台"
          empty="現在只有雜訊。"
        />
      </Section>
      {s ? (
        <Section title="這一台" persistKey="radio-puzzle:station">
          <F.Num
            label={`頻率（${b.unit}）`}
            min={b.min}
            max={b.max}
            step={b.step}
            get={(d) => d.stations[i]?.freq ?? b.min}
            set={(d, v) => {
              d.stations[i]!.freq = v;
            }}
          />
          <F.Text
            label="電台名稱"
            hint="接近時出現在螢幕右上角，可以不寫。"
            maxLength={30}
            get={(d) => d.stations[i]?.name ?? ''}
            set={(d, v) => {
              d.stations[i]!.name = v;
            }}
          />
          <F.Pick
            label="聽到什麼"
            hint={KIND_HINT[s.kind]}
            get={(d) => d.stations[i]?.kind ?? 'voice'}
            set={(d, v) => {
              d.stations[i]!.kind = v;
            }}
            options={STATION_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
          />
          {s.kind === 'melody' ? (
            <F.Pick
              label="曲子"
              get={(d) => d.stations[i]?.melody ?? 'lullaby'}
              set={(d, v) => {
                d.stations[i]!.melody = v;
              }}
              options={MELODIES.map((k) => ({ value: k, label: MELODY_LABEL[k] }))}
            />
          ) : null}
          {s.kind === 'melody' && s.melody === 'custom' ? (
            <F.Text
              label="音名"
              hint="用空白隔開，例如 C4 E4 G4；- 是停一拍，# 是升、b 是降。"
              rows={2}
              maxLength={300}
              error={stationProblem(s)}
              get={(d) => d.stations[i]?.notes ?? ''}
              set={(d, v) => {
                d.stations[i]!.notes = v;
              }}
            />
          ) : null}
          <F.Text
            label={s.kind === 'melody' || s.kind === 'eerie' ? '字幕' : '內容'}
            rows={4}
            maxLength={400}
            error={s.kind === 'melody' ? undefined : stationProblem(s)}
            get={(d) => d.stations[i]?.text ?? ''}
            set={(d, v) => {
              d.stations[i]!.text = v;
            }}
          />
          <F.Switch
            label="螢幕上看得到字"
            hint="關掉的話，玩家只能用耳朵聽。"
            get={(d) => d.stations[i]?.caption ?? true}
            set={(d, v) => {
              d.stations[i]!.caption = v;
            }}
          />
        </Section>
      ) : null}
    </div>
  );
}

function RadioTab() {
  const band = tool.use((d) => d.band);
  const b = BANDS[band];
  return (
    <Section title="收音機" persistKey="radio-puzzle:radio">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Text label="前情" rows={2} maxLength={300} {...F.on('intro')} />
      <F.Seg
        label="波段"
        get={(d) => d.band}
        set={(d, v) => changeBand(d, v)}
        options={(Object.keys(BANDS) as Band[]).map((v) => ({ value: v, label: BAND_LABEL[v] }))}
      />
      <F.Num
        label={`一開始停在（${b.unit}）`}
        min={b.min}
        max={b.max}
        step={b.step}
        {...F.on('start')}
      />
      <F.Slide
        label="好不好找"
        hint="越小，要轉得越準才聽得到。"
        unit="%"
        min={30}
        max={200}
        step={10}
        {...F.on('width')}
      />
      <F.Switch
        label="播報用語音唸出來"
        hint="聲音是玩家電腦內建的，每台不一樣。"
        {...F.on('speak')}
      />
      <F.Seg
        label="外殼"
        {...F.on('theme')}
        options={(['wood', 'army', 'black'] as const).map((v) => ({
          value: v,
          label: THEME_LABEL[v],
        }))}
      />
    </Section>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d: RadioDoc = useDeferredValue(live);
  const [view, setView] = useState<'play' | 'table'>('play');
  const config = useMemo(() => playConfig(d), [d]);
  const picture = useMemo(() => tablePicture(d), [d]);
  const near = tooClose(d);
  const name = d.title.trim() || S.name;
  const html = useCallback(async () => buildHtml(tool.now()), []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="stations"
          items={[
            { value: 'stations', label: '電台', content: <StationTab /> },
            { value: 'radio', label: '收音機', content: <RadioTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="給玩家" persistKey="radio-puzzle:html">
                    <PlayerHtmlButton
                      build={html}
                      fileName={htmlFileName(d)}
                      note="玩家要按「電源」才會有聲音。"
                      testId="radio-html"
                    />
                  </Section>
                  <PictureExport current={{ name: `${name}-頻率表`, picture }} />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<'play' | 'table'>
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'play', label: '收音機' },
              { value: 'table', label: '頻率表' },
            ]}
          />
          {near ? (
            <Notice tone="warning">
              {freqText(d.band, near[0].freq)} 和 {freqText(d.band, near[1].freq)}{' '}
              太近，兩台會混在一起。
            </Notice>
          ) : null}
          {view === 'play' ? (
            <MountedPlay
              id="radio-play"
              css={playCss}
              mount={mountRadio}
              config={config}
              testId="radio-play"
            />
          ) : (
            <PictureStage picture={picture} label="頻率表預覽" testId="radio-canvas" />
          )}
        </div>
      }
    />
  );
}
