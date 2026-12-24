/** 聲音：整份的配法，與每一層用什麼聲音 */
import { Play, Square } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button, Chips, Field, Notice, Section, useToast } from '@/ui';
import { AudioExport } from '@/ui/AudioExport';
import { soundOf, wholeSound } from './clip';
import { layerName } from './LayerTab';
import { layerOf, tool } from './model';
import { SOUND_LIMITS, type Sound, STYLES, TAKES, VOICES } from './rules';
import { F, type Focus } from './shared';
import { autoVoice } from './sound/score';
import type { Speaker } from './sound/speaker';
import { STYLE_HINT, STYLE_LABEL, VOICE_LABEL } from './strings';

const AMOUNTS = [
  ['attack', '打擊的瞬間'],
  ['body', '主要的聲音'],
  ['detail', '細碎的聲音'],
  ['space', '回音'],
] as const;
const SOUND_FIELDS = [
  ['gain', '大小聲', 'dB'],
  ['pitch', '高低', '半音'],
  ['delay', '比畫面晚', '秒'],
  ['pan', '左右'],
] as const satisfies readonly (readonly [keyof Sound, string, string?])[];
/** 按一下試聽、再按停下 */
function useTry(speaker: Speaker) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => () => speaker.stop(), [speaker]);
  return {
    busy,
    async run(id: string, solo: number | null) {
      speaker.wake();
      setBusy(id);
      try {
        const d = tool.now();
        const pcm = solo === null ? await soundOf(d) : await wholeSound(d, solo);
        speaker.load(pcm);
        /* 只聽一層時從它開始的地方播，不用等 */
        const first = pcm.channels.map((c) => c.findIndex((v) => Math.abs(v) > 2e-4));
        const at = Math.min(...first.filter((i) => i >= 0), Number.POSITIVE_INFINITY);
        if (!Number.isFinite(at)) toast({ title: '這一層沒有聲音', tone: 'info' });
        else speaker.play(solo === null ? 0 : Math.max(0, at / pcm.sampleRate - 0.05));
      } catch (e) {
        toast({
          title: '聲音播不出來',
          description: e instanceof Error ? e.message : undefined,
          tone: 'danger',
        });
      } finally {
        setBusy(null);
      }
    },
  };
}
export function SoundTab({
  focus,
  speaker,
  name,
}: {
  focus: Focus;
  /** 試聽用的，和預覽的聲音分開 */
  speaker: Speaker;
  name: string;
}) {
  const mix = tool.use((d) => d.mix);
  const spell = tool.use((d) => d.spell);
  const looped = tool.use((d) => d.loop && d.play === 'whole');
  const layer = spell.layers.find((l) => l.id === focus.id) ?? spell.layers.at(-1)!;
  const auto = useMemo(() => autoVoice(spell, layer), [spell, layer]);
  const listen = useTry(speaker);
  const { id } = layer;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="整份的聲音"
        persistKey="skill-fx:mix"
        description="聲音照每一層的動作、顏色和時間自動配好，改了特效會跟著變。"
      >
        <F.Switch
          label="有聲音"
          get={(d) => d.mix.on}
          set={(d, v) => {
            d.mix.on = v;
          }}
        />
        {mix.on && (
          <>
            <div className="flex flex-wrap gap-2">
              <Button
                icon={<Play />}
                loading={listen.busy === 'all'}
                disabled={!!listen.busy}
                onClick={() => listen.run('all', null)}
              >
                試聽
              </Button>
              <Button icon={<Square />} onClick={() => speaker.stop()}>
                停下
              </Button>
            </div>
            <F.Seg
              label="風格"
              hint={STYLE_HINT[mix.style]}
              get={(d) => d.mix.style}
              set={(d, v) => {
                d.mix.style = v;
              }}
              options={STYLES.map((value) => ({ value, label: STYLE_LABEL[value] }))}
            />
            <Field label="配法" hint="同樣的特效換別的錄音和一點點高低，挑一個喜歡的。">
              <Chips
                aria-label="配法"
                size="md"
                items={Array.from({ length: TAKES }, (_, i) => String(i + 1))}
                value={String(mix.take + 1)}
                onPick={(v) =>
                  tool.edit((d) => {
                    d.mix.take = Number(v) - 1;
                  })
                }
              />
            </Field>
            {AMOUNTS.map(([key, label]) => (
              <F.Slide
                key={key}
                label={label}
                min={0}
                max={200}
                unit="%"
                get={(d) => Math.round(d.mix[key] * 100)}
                set={(d, v) => {
                  d.mix[key] = v / 100;
                }}
              />
            ))}
          </>
        )}
      </Section>
      {mix.on ? (
        <>
          <Section title="一層一層調" persistKey="skill-fx:voices">
            <F.Pick<string>
              label="哪一層"
              get={() => String(id)}
              set={(_, v) => focus.set(Number(v))}
              options={spell.layers.map((l, i) => ({
                value: String(l.id),
                label: `${i + 1}. ${layerName(l)}${l.on ? '' : '（隱藏）'}`,
              }))}
            />
            {!layer.on && <Notice>這一層是隱藏的，不會出聲。</Notice>}
            <F.Pick
              label="用什麼聲音"
              get={(d) => layerOf(d, id).sound.voice}
              set={(d, v) => {
                layerOf(d, id).sound.voice = v;
              }}
              options={[
                { value: 'auto', label: `自動（${VOICE_LABEL[auto]}）` },
                { value: 'silent', label: '不要聲音' },
                ...VOICES.map((value) => ({ value, label: VOICE_LABEL[value] })),
              ]}
            />
            {layer.sound.voice !== 'silent' &&
              SOUND_FIELDS.map(([key, label, unit]) => (
                <F.Slide
                  key={key}
                  label={label}
                  hint={
                    key === 'pan'
                      ? '-1 是左邊，1 是右邊；特效在畫面上移動時聲音也會跟著移。'
                      : undefined
                  }
                  min={SOUND_LIMITS[key][0]}
                  max={SOUND_LIMITS[key][1]}
                  step={SOUND_LIMITS[key][2]}
                  unit={unit}
                  get={(d) => layerOf(d, id).sound[key]}
                  set={(d, v) => {
                    layerOf(d, id).sound[key] = v;
                  }}
                />
              ))}
            <Button
              icon={<Play />}
              loading={listen.busy === 'one'}
              disabled={!!listen.busy || !layer.on || layer.sound.voice === 'silent'}
              onClick={() => listen.run('one', id)}
            >
              只聽這一層
            </Button>
          </Section>
          <Section title="下載聲音" persistKey="skill-fx:audio">
            <p className="m-0 text-sm text-muted">
              長度和動畫一樣，從同一個時間開始。CCFOLIA
              的動圖沒有聲音，可以把這個檔案放進音效一起播。
            </p>
            <AudioExport
              current={{ name, build: () => soundOf(tool.now()), loop: looped }}
              testId="skill-audio"
            />
          </Section>
        </>
      ) : null}
    </div>
  );
}
