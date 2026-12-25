/** 音樂盒：打洞紙帶、立體的盒子、玩家可以自己轉的網頁。規格：docs/refactor/specs/music-box.md */
import { useEffect, useState } from 'react';
import { clearShareHash } from '@/core/share';
import { useShareHash } from '@/core/share/react';
import {
  Button,
  Chips,
  Field,
  Notice,
  Section,
  Tabs,
  TemplateGallery,
  type TemplateItem,
} from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { ImageChoice } from '@/ui/ImageChoice';
import { readShared } from './exporting';
import { Piano48 } from './Keys';
import {
  ASPECTS,
  assets,
  BACKS,
  ENDS,
  FIGURES,
  imageIds,
  KINDS,
  LIDS,
  METALS,
  type MusicBoxDoc,
  ROOMS,
  SHAPES,
  STARS,
  tool,
  WOODS,
} from './model';
import { COMB_IDS, COMBS } from './music';
import { OutputTab } from './Output';
import { Preview } from './Preview';
import { Reader } from './Reader';
import { press, recorder } from './recorder';
import { SAMPLES, type Sample, sampleDoc } from './samples';
import { live, patchView, type TabId, useView, viewNow } from './session';
import {
  ASPECT_LABEL,
  BACK_LABEL,
  COMB_LABEL,
  END_LABEL,
  FIGURE_LABEL,
  KIND_INFO,
  LID_LABEL,
  METAL_LABEL,
  ROOM_LABEL,
  S,
  SHAPE_LABEL,
  STAR_LABEL,
  WOOD_LABEL,
} from './strings';
import { TuneTab } from './Tune';
import { type ThumbKind, thumbUrl } from './thumbs';

const F = createDocFields(tool);
const pick = <V extends string>(kind: ThumbKind, list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value], image: thumbUrl(kind, value) }));
const sound = <K extends keyof MusicBoxDoc['sound']>(k: K) => ({
  get: (d: MusicBoxDoc) => d.sound[k],
  set: (d: MusicBoxDoc, v: MusicBoxDoc['sound'][K]) => {
    d.sound = { ...d.sound, [k]: v };
  },
});

/* ---------- 範本 ---------- */

const ITEMS: TemplateItem<Sample>[] = SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  thumbnail: thumbUrl('sample', s.id),
  data: s,
}));
function SamplesTab() {
  return (
    <TemplateGallery
      aria-label="範本"
      templates={ITEMS}
      confirm={false}
      onApply={(t) => {
        const next = sampleDoc(t.data);
        tool.edit((d) => Object.assign(d, next));
        live.seek(0);
      }}
    />
  );
}

/* ---------- 聲音 ---------- */

function SoundTab() {
  const { sound: s, comb, end } = tool.use((d) => d);
  const toggle = (p: number) => {
    const had = s.broken.includes(p);
    tool.edit((d) => {
      d.sound = {
        ...d.sound,
        broken: had
          ? d.sound.broken.filter((x) => x !== p)
          : [...d.sound.broken, p].sort((a, b) => a - b),
      };
    });
    press(p);
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="音色" fixed>
        <F.Seg
          label="哪一種音樂盒"
          hint={KIND_INFO[s.kind][1]}
          columns={2}
          options={KINDS.map((value) => ({ value, label: KIND_INFO[value][0] }))}
          {...sound('kind')}
        />
        <F.Seg
          label="音梳"
          hint={COMB_LABEL[comb][1]}
          options={COMB_IDS.map((value) => ({ value, label: COMB_LABEL[value][0] }))}
          {...F.on('comb')}
        />
        <F.Slide
          label="餘音"
          hint="越小，每個音越快停下來。"
          min={0}
          max={100}
          unit="%"
          {...sound('ring')}
        />
        <F.Slide label="顫音" min={0} max={100} unit="%" {...sound('vibrato')} />
        <F.Slide label="齒輪的聲音" min={0} max={100} unit="%" {...sound('gears')} />
        <F.Slide label="音量" min={0} max={100} unit="%" {...sound('volume')} />
      </Section>
      <Section title="在哪裡聽" fixed>
        <F.Seg
          label="房間"
          options={ROOMS.map((value) => ({ value, label: ROOM_LABEL[value] }))}
          {...sound('room')}
        />
        {s.room !== 'none' && (
          <F.Slide label="殘響" min={0} max={100} unit="%" {...sound('reverb')} />
        )}
      </Section>
      <Section title="怎麼開始、怎麼停" fixed>
        <F.Pick
          label="播完之後"
          options={ENDS.map((value) => ({ value, label: END_LABEL[value] }))}
          {...F.on('end')}
        />
        {end !== 'loop' && (
          <>
            <F.Slide label="播幾遍" min={1} max={8} {...F.on('laps')} />
            <F.Switch label="先上發條，蓋子才打開" {...F.on('wind')} />
          </>
        )}
        {end === 'slow' && (
          <F.Slide
            label="發條在哪裡停"
            hint="小於 100 時，最後一遍沒彈完就停了。"
            min={10}
            max={100}
            step={5}
            unit="%"
            {...F.on('stopAt')}
          />
        )}
      </Section>
      <Section
        title="斷掉的齒"
        persistKey="music-box:broken"
        defaultOpen={false}
        description="按一下弄斷，再按一下修好。斷掉的齒只剩喀一聲，曲子會缺音。"
      >
        <Piano48 label="弄斷或修好哪一根齒" onKey={toggle} marks={s.broken} />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() =>
              tool.edit((d) => {
                const used = [...new Set(d.notes.map((n) => n.p))].filter((p) =>
                  COMBS[d.comb].includes(p),
                );
                const out = new Set<number>();
                while (out.size < Math.min(3, used.length))
                  out.add(used[Math.floor(Math.random() * used.length)]!);
                d.sound = { ...d.sound, broken: [...out].sort((a, b) => a - b) };
              })
            }
          >
            隨機弄斷三根
          </Button>
          <Button
            size="sm"
            disabled={!s.broken.length}
            onClick={() =>
              tool.edit((d) => {
                d.sound = { ...d.sound, broken: [] };
              })
            }
          >
            全部修好
          </Button>
        </div>
      </Section>
    </div>
  );
}

/* ---------- 外觀 ---------- */

function LookTab() {
  const d = tool.use((v) => v);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="盒子" fixed>
        <ImageChoice
          label="形狀"
          value={d.shape}
          options={pick('shape', SHAPES, SHAPE_LABEL)}
          onChange={(v) =>
            tool.edit((x) => {
              x.shape = v;
            })
          }
        />
        <ImageChoice
          label="材質"
          value={d.wood}
          options={pick('wood', WOODS, WOOD_LABEL)}
          onChange={(v) =>
            tool.edit((x) => {
              x.wood = v;
            })
          }
        />
        <F.Seg
          label="金屬"
          options={METALS.map((value) => ({ value, label: METAL_LABEL[value] }))}
          {...F.on('metal')}
        />
        <F.Color label="絨布的顏色" {...F.on('velvet')} />
        <F.Seg
          label="旁邊的把手"
          options={[
            { value: 'key', label: '發條鑰匙' },
            { value: 'crank', label: '手搖把' },
          ]}
          {...F.on('handle')}
        />
      </Section>
      <Section title="小人偶" fixed>
        <ImageChoice
          label="小人偶"
          value={d.figure}
          options={pick('figure', FIGURES, FIGURE_LABEL)}
          onChange={(v) =>
            tool.edit((x) => {
              x.figure = v;
            })
          }
        />
        {d.figure === 'own' && (
          <Field label="自己的圖" hint="去背的立繪會變成一片立牌，跟著轉。">
            <DocImage
              cutout
              library="motif"
              assets={assets}
              value={d.figureImage}
              maxSide={1024}
              onChange={(v) =>
                tool.edit((x) => {
                  x.figureImage = v;
                })
              }
            />
          </Field>
        )}
      </Section>
      <Section title="蓋子裡面" fixed>
        <F.Pick
          label="放什麼"
          options={LIDS.map((value) => ({ value, label: LID_LABEL[value] }))}
          {...F.on('lid')}
        />
        {d.lid === 'own' && (
          <Field label="自己的圖">
            <DocImage
              library="photo"
              assets={assets}
              value={d.lidImage}
              maxSide={1400}
              onChange={(v) =>
                tool.edit((x) => {
                  x.lidImage = v;
                })
              }
            />
          </Field>
        )}
        <F.Text
          label="刻的字"
          maxLength={40}
          rows={2}
          placeholder="給親愛的艾莉絲"
          {...F.on('lidText')}
        />
      </Section>
      <Section title="背景與飛起來的光" fixed>
        <ImageChoice
          label="背景"
          value={d.back}
          options={pick('back', BACKS, BACK_LABEL)}
          onChange={(v) =>
            tool.edit((x) => {
              x.back = v;
            })
          }
        />
        {d.back === 'plain' && <F.Color label="背景的顏色" {...F.on('backColor')} />}
        <F.Pick
          label="每個音飛出什麼"
          options={STARS.map((value) => ({ value, label: STAR_LABEL[value] }))}
          {...F.on('star')}
        />
        <F.Color label="光的顏色" {...F.on('starColor')} />
      </Section>
      <Section title="鏡頭" persistKey="music-box:camera">
        <Field label="畫面比例">
          <Chips
            aria-label="畫面比例"
            items={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
            value={d.aspect}
            onPick={(v) =>
              tool.edit((x) => {
                x.aspect = v as MusicBoxDoc['aspect'];
              })
            }
          />
        </Field>
        <F.Slide label="左右轉" min={-180} max={180} unit="°" {...F.on('yaw')} />
        <F.Slide label="看多高" min={5} max={80} unit="°" {...F.on('pitch')} />
        <F.Slide label="放大" min={50} max={260} step={5} unit="%" {...F.on('zoom')} />
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試與拍縮圖用 */
    __musicBox?: unknown;
  }
}
const files = docAssets(tool, assets, imageIds);
function Maker({ broken, onDismiss }: { broken: boolean; onDismiss: () => void }) {
  const tab = useView((s) => s.data.tab);
  useAssetCleanup(tool, assets, imageIds);
  useEffect(() => {
    window.__musicBox = { now: tool.now, edit: tool.edit, live, recorder };
    return () => {
      window.__musicBox = undefined;
      live.pause();
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      getFiles={files.getFiles}
      beforeLoad={files.beforeLoad}
      shortcuts={[
        {
          keys: 'space',
          label: '播放／暫停',
          group: '播放',
          handler: () => (live.playing ? live.pause() : void live.play()),
        },
        { keys: 'home', label: '回到開頭', group: '播放', handler: () => live.seek(0) },
      ]}
      onReset={() => {
        const { tab: here } = viewNow();
        live.pause();
        useView.getState().reset();
        patchView({ tab: here });
      }}
      settings={
        <div className="flex min-w-0 flex-col gap-3">
          {broken && (
            <Notice
              tone="warning"
              action={
                <Button size="sm" onClick={onDismiss}>
                  知道了
                </Button>
              }
            >
              這個分享連結壞了或不完整，打不開裡面的音樂盒。
            </Notice>
          )}
          <Tabs<TabId>
            aria-label="設定分類"
            value={tab}
            onValueChange={(t) => patchView({ tab: t })}
            items={[
              { value: 'sample', label: '範本', content: <SamplesTab /> },
              { value: 'song', label: '曲子', content: <TuneTab /> },
              { value: 'sound', label: '聲音', content: <SoundTab /> },
              { value: 'look', label: '外觀', content: <LookTab /> },
              { value: 'output', label: '匯出', content: <OutputTab /> },
            ]}
          />
        </div>
      }
      preview={<Preview />}
    />
  );
}
export function App() {
  const shared = useShareHash(readShared);
  const [gone, setGone] = useState<unknown>(null);
  const leave = () => {
    clearShareHash();
    setGone(shared);
  };
  if (typeof shared === 'object' && gone !== shared) return <Reader doc={shared} onMake={leave} />;
  return <Maker broken={shared === 'broken' && gone !== shared} onDismiss={leave} />;
}
