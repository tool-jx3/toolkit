/** 立體技能特效：立體的魔法陣、光束、火球、斬擊……配好聲音的透明動畫，還能自己按著試放。規格：docs/refactor/specs/skill-fx.md */
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { spellRenderer } from '@/core/spellfx';
import { Field, Notice, Tabs, Toggle } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { CameraPad } from './CameraPad';
import { rangeOf } from './cast';
import { clipOf, soundOf, wholeSound } from './clip';
import { LayerTab, layerName } from './LayerTab';
import { assets, imageIds, layerOf, type SkillDoc, tool } from './model';
import { OpenFile } from './OpenFile';
import { OutputTab } from './OutputTab';
import { PICKING, PickTab } from './PickTab';
import { type Fired, PlayPad } from './PlayPad';
import type { Marks, Outcome } from './rules';
import { SoundTab } from './SoundTab';
import type { Focus, Tab } from './shared';
import { S } from './strings';
import { TryTab } from './TryTab';
import { useFollow, useHeard, useSpeaker } from './useSound';
import { ViewTab } from './ViewTab';

const files = docAssets(tool, assets, imageIds);
export function App() {
  const now = tool.use((v) => v);
  const later = useDeferredValue(now);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps: pics, missing } = useAssetBitmaps(
    assets,
    imageIds(later).filter((x): x is string => !!x),
  );
  const [tab, setTab] = useState<Tab>('pick');
  const [picking, setPicking] = useState(PICKING);
  const [picked, setPicked] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<Outcome>('hit');
  const [fired, setFired] = useState<{ spell: SkillDoc['spell']; shot: Fired } | null>(null);
  const focus: Focus = { id: layerOf(now, picked ?? now.spell.layers[0]!.id).id, set: setPicked };

  /* 只改聲音、標題時畫面不用重算 */
  const { mix: _mix, title: _title, ...look } = later;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 逐項比較，內容一樣就用同一份
  const drawn = useMemo(() => later, Object.values(look));
  const clip = useMemo(() => clipOf(drawn, { pics }), [drawn, pics]);
  const fine = useMemo(() => clipOf(drawn, { pics, fine: true }), [drawn, pics]);
  const name = `${S.name}-${later.title || '自己做的特效'}`;
  const parts = useMemo(
    () =>
      drawn.spell.layers
        .filter((l) => l.on)
        .map((l, i) => ({
          name: `${name}-${i + 1}-${layerName(l)}`,
          clip: clipOf(drawn, { pics, fine: true, only: l.id }),
        })),
    [drawn, pics, name],
  );
  const playback = useClipPlayback(clip, clip.loop ? 0 : 0.4);

  /* 停住的時候換特效：跳到看得到的那一刻，不要停在演完的空白 */
  const poster = useRef<number | null>(null);
  const { playing, onTimeChange } = playback;
  useEffect(() => {
    const at = poster.current;
    poster.current = null;
    if (at !== null && !playing) onTimeChange(Math.min(at, clip.duration));
  }, [clip, playing, onTimeChange]);

  const range = useMemo(() => later.marks && rangeOf(later.spell, later.marks), [later]);
  const trying = tab === 'try' && !!range;
  const make = useCallback((d: SkillDoc) => (trying ? wholeSound(d) : soundOf(d)), [trying]);
  const heard = useHeard(later, make, trying ? 'try' : 'clip');
  useFollow(heard, playback, !trying && tab !== 'sound');
  const audition = useSpeaker();
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs<Tab>
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            {
              value: 'pick',
              label: '特效',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <PickTab
                    focus={focus}
                    picking={picking}
                    onPicking={setPicking}
                    onWear={(at) => {
                      poster.current = at;
                    }}
                  />
                  <OpenFile focus={focus} />
                </div>
              ),
            },
            {
              value: 'layers',
              label: '圖層',
              content: <LayerTab focus={focus} pics={pics} missing={missing} />,
            },
            { value: 'view', label: '畫面', content: <ViewTab /> },
            {
              value: 'try',
              label: '試放',
              content: (
                <TryTab
                  focus={focus}
                  outcome={outcome}
                  onOutcome={setOutcome}
                  last={fired?.spell === now.spell ? fired.shot : null}
                />
              ),
            },
            {
              value: 'sound',
              label: '聲音',
              content: <SoundTab focus={focus} speaker={audition} name={name} />,
            },
            {
              value: 'output',
              label: '匯出',
              content: <OutputTab clip={fine} parts={parts} name={name} playback={playback} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {spellRenderer() ? null : (
            <Notice tone="danger">
              這個瀏覽器不能用 WebGL2，畫不出特效。請更新瀏覽器，或打開「硬體加速」再試一次。
            </Notice>
          )}
          {trying ? (
            <PlayPad
              doc={later as SkillDoc & { marks: Marks }}
              pics={pics}
              outcome={outcome}
              speaker={heard.speaker}
              onFired={(shot) => setFired({ spell: later.spell, shot })}
            />
          ) : (
            <PictureMotionStage
              clip={clip}
              playback={playback}
              label={`${S.name}：${later.title}`}
              testId="fx-canvas"
              surface="plain"
              defaultBackground={{ kind: 'dark' }}
            >
              <CameraPad />
            </PictureMotionStage>
          )}
          <Field
            label="預覽時播放聲音"
            hint={
              !later.mix.on
                ? '這份特效的聲音關掉了，到「聲音」打開。'
                : heard.busy
                  ? '正在準備聲音。'
                  : undefined
            }
            error={heard.error ?? undefined}
            layout="inline"
          >
            <Toggle checked={heard.on} onCheckedChange={heard.toggle} />
          </Field>
        </div>
      }
    />
  );
}
