/** 音效板：一按就響的音效。規格：docs/refactor/specs/sound-board.md */
import { Plus, Repeat, Square, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Field, Notice, Section, Tabs } from '@/ui';
import { AudioExport } from '@/ui/AudioExport';
import { AudioDrop } from '@/ui/AudioFile';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { useToast } from '@/ui/Toast';
import { assets, clipIds, KEYS, MAX_PADS, makePad, type Pad, padName, tool } from './model';
import { rendered, setVolume, stopAll, stopPad, trigger, usePlaying } from './player';
import { S, SOUND_NAME } from './strings';
import { SOUND_IDS, type SoundId } from './synth';

const F = createDocFields(tool);
const files = docAssets(tool, assets, clipIds);
const typing = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement &&
  !!e.target.closest(
    'input, textarea, select, [contenteditable], [role="combobox"], [role="listbox"], [role="slider"], [role="dialog"]',
  );

function PadTab({ pad }: { pad: Pad }) {
  const toast = useToast();
  const on = <K extends keyof Pad>(k: K) => ({
    get: () => pad[k],
    set: (d: { pads: Pad[] }, v: Pad[K]) => {
      const p = d.pads.find((x) => x.id === pad.id);
      if (p) p[k] = v;
    },
  });
  return (
    <Section title={padName(pad)} persistKey="sound-board:pad">
      <F.Pick<SoundId>
        label="內建的聲音"
        {...on('sound')}
        disabled={!!pad.file}
        options={SOUND_IDS.map((v) => ({ value: v, label: SOUND_NAME[v] }))}
        testId="sound-pick"
      />
      <Field label="自己的音檔">
        <AudioDrop
          label="把音檔拖到這裡"
          onFile={async (f) => {
            try {
              const { id, persisted } = await assets.add(f);
              tool.edit((d) => {
                const p = d.pads.find((x) => x.id === pad.id);
                if (p) p.file = { id, name: f.name.slice(0, 120) };
              });
              if (!persisted)
                toast({ title: '這個音檔沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
            } catch {
              toast({ title: `讀不了「${f.name}」`, tone: 'danger' });
            }
          }}
        />
      </Field>
      {pad.file && (
        <Button
          size="sm"
          onClick={() =>
            tool.edit((d) => {
              const p = d.pads.find((x) => x.id === pad.id);
              if (p) p.file = null;
            })
          }
        >
          拿掉「{pad.file.name}」，用內建的
        </Button>
      )}
      <F.Text
        label="名字"
        maxLength={20}
        placeholder={padName({ ...pad, name: '' })}
        {...on('name')}
        testId="sound-name"
      />
      <F.Pick
        label="按鍵"
        hint="選了別格在用的鍵，就換成這一格的。"
        get={() => pad.key || '-'}
        set={(d, v) => {
          for (const p of d.pads) {
            if (p.id === pad.id) p.key = v === '-' ? '' : v;
            else if (p.key === v) p.key = '';
          }
        }}
        options={[{ value: '-', label: '沒有' }, ...[...KEYS].map((k) => ({ value: k, label: k }))]}
        testId="sound-key"
      />
      <F.Slide label="音量" min={0} max={200} unit="%" {...on('volume')} />
      <F.Slide label="快慢" hint="越慢越低沉。" min={40} max={220} unit="%" {...on('rate')} />
      <F.Switch label="重複到再按一次" {...on('loop')} />
      <F.Color label="顏色" {...on('color')} />
      <Button
        icon={<Trash2 />}
        onClick={() => {
          stopPad(pad.id);
          tool.edit((d) => {
            if (d.pads.length > 1) d.pads = d.pads.filter((p) => p.id !== pad.id);
          });
        }}
      >
        拿掉這一格
      </Button>
    </Section>
  );
}
export function App() {
  const { pads, title } = tool.use((d) => d);
  const volume = tool.use((d) => d.volume);
  const { on, missing } = usePlaying();
  const [picked, setPicked] = useState(pads[0]!.id);
  const pad = pads.find((p) => p.id === picked) ?? pads[0]!;
  useAssetCleanup(tool, assets, clipIds);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 音量變了就調
  useEffect(setVolume, [volume]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing(e)) return;
      if (e.key === 'Escape') return stopAll();
      const p = tool.now().pads.find((x) => x.key && x.key === e.key.toUpperCase());
      if (!p) return;
      e.preventDefault();
      void trigger(p);
    };
    window.addEventListener('keydown', down);
    return () => {
      window.removeEventListener('keydown', down);
      stopAll();
    };
  }, []);
  const add = () => {
    const id = `p${Date.now().toString(36)}`;
    tool.edit((d) => {
      const used = new Set(d.pads.map((p) => p.key));
      d.pads.push(
        makePad(
          id,
          d.pads.length,
          SOUND_IDS[d.pads.length % SOUND_IDS.length]!,
          [...KEYS].find((k) => !used.has(k)) ?? '',
        ),
      );
    });
    setPicked(id);
  };
  const lost = pads.filter((p) => missing[p.id]);
  const playing = Object.keys(on).length > 0;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="pad"
          items={[
            { value: 'pad', label: '這一格', content: <PadTab key={pad.id} pad={pad} /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <Section title="下載聲音" persistKey="sound-board:output">
                  <F.Text label="名稱" placeholder={S.name} maxLength={40} {...F.on('title')} />
                  <AudioExport
                    testId="sound-audio"
                    current={{ name: padName(pad), build: () => rendered(pad) }}
                    bundle={{
                      label: `全部 ${pads.length} 格（ZIP）`,
                      name: title.trim() || S.name,
                      build: () =>
                        pads.map((p) => ({ name: padName(p), build: () => rendered(p) })),
                    }}
                  />
                </Section>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-48 flex-1">
              <F.Slide label="總音量" min={0} max={100} unit="%" {...F.on('volume')} />
            </div>
            <Button
              icon={<Square />}
              disabled={!playing}
              onClick={stopAll}
              data-testid="sound-stop"
            >
              全部停止（Esc）
            </Button>
          </div>
          {lost.length > 0 && (
            <Notice tone="warning">找不到音檔：{lost.map(padName).join('、')}。請再選一次。</Notice>
          )}
          <fieldset
            aria-label="音效"
            className="m-0 grid min-w-0 grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2.5 border-0 p-0"
            data-testid="sound-pads"
          >
            {pads.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-label={`${padName(p)}${p.key ? `（${p.key}）` : ''}`}
                data-on={on[p.id] ? '' : undefined}
                aria-current={p.id === pad.id}
                onClick={() => {
                  setPicked(p.id);
                  void trigger(p);
                }}
                className="relative flex min-h-22 cursor-pointer flex-col justify-end overflow-hidden rounded-lg border-0 p-3 text-left font-bold text-[#fff] transition-transform outline-offset-2 active:scale-97 focus-visible:outline-2 focus-visible:outline-focus aria-[current=true]:ring-2 aria-[current=true]:ring-accent aria-[current=true]:ring-offset-2 aria-[current=true]:ring-offset-bg data-on:brightness-140"
                style={{
                  background: `linear-gradient(rgba(0,0,0,.06), rgba(0,0,0,.34)), ${p.color}`,
                }}
              >
                {p.key && (
                  <kbd className="absolute top-2 left-3 font-mono text-sm font-bold text-[#ffffffbf]">
                    {p.key}
                  </kbd>
                )}
                {p.loop && (
                  <Repeat
                    aria-hidden
                    className="absolute top-2.5 right-3 size-4 text-[#ffffffbf]"
                  />
                )}
                <span className="min-w-0 break-words">{padName(p)}</span>
              </button>
            ))}
            {pads.length < MAX_PADS && (
              <button
                type="button"
                onClick={add}
                className="flex min-h-22 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border-strong bg-transparent text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"
              >
                <Plus aria-hidden className="size-4" />
                加一格
              </button>
            )}
          </fieldset>
        </div>
      }
    />
  );
}
