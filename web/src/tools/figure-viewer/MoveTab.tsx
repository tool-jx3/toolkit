/** 動作與姿勢 */
import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, type Entry } from '@/core/doll/library';
import { DollStage } from '@/core/doll/stage';
import { Chips, Field, FileDrop, Notice, Section, Select, TextInput } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EntryThumb } from '@/ui/PoseThumbs';
import { TemplateGallery, type TemplateItem } from '@/ui/TemplateGallery';
import { takeMotion } from './crew';
import { type MoveRef, SAMPLE_IDS, tool } from './model';
import { SOLO } from './moves';
import { useLive } from './session';
import { CATEGORY_LABEL, SAMPLE_LABEL } from './strings';

const F = createDocFields(tool);
const setMove = (m: MoveRef) =>
  tool.edit((d) => {
    d.move = m;
  });

function Library({ active }: { active: string | null }) {
  const [stage, setStage] = useState<DollStage | null>(null);
  useEffect(() => {
    let made: DollStage | null = null;
    try {
      made = new DollStage(document.createElement('canvas'));
    } catch {
      return;
    }
    setStage(made);
    return () => {
      setStage(null);
      made?.dispose();
    };
  }, []);
  const items = useMemo(
    () =>
      SOLO.map(
        (e): TemplateItem<Entry> => ({
          id: e.id,
          name: e.name,
          tags: [CATEGORY_LABEL[e.cat]],
          thumbnail: <EntryThumb stage={stage} entry={e} />,
          data: e,
        }),
      ),
    [stage],
  );
  return (
    <TemplateGallery
      aria-label="姿勢"
      templates={items}
      size="sm"
      activeId={active}
      confirm={false}
      defaultTag={CATEGORY_LABEL.stand}
      tagOrder={CATEGORIES.map((c) => CATEGORY_LABEL[c])}
      search={{
        label: '找姿勢',
        placeholder: '找姿勢：劍、跪、跳…',
        match: (t, q) => `${t.name}${t.tags?.join('')}`.includes(q),
        empty: '這一類裡找不到。換成「全部」再找一次。',
      }}
      onApply={(t) => setMove({ kind: 'pose', id: t.id })}
    />
  );
}
function DazPoses() {
  const daz = useLive((s) => s.daz);
  const who = tool.use((d) => d.who.kind);
  const move = tool.use((d) => d.move);
  const [query, setQuery] = useState('');
  const all = useMemo(() => daz?.entries.filter((e) => e.shelf === 'pose') ?? [], [daz]);
  if (who !== 'daz' || !all.length) return null;
  const list = all.filter((e) => e.path.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Section title="DAZ 的姿勢檔" fixed>
      {all.length > 12 ? (
        <TextInput
          aria-label="找姿勢檔"
          placeholder="找名字或資料夾"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      ) : null}
      <Chips
        aria-label="姿勢檔"
        className="max-h-60 overflow-y-auto"
        items={list.slice(0, 200).map((e) => ({ value: e.path, label: e.label, title: e.path }))}
        value={move.kind === 'daz' ? move.path : null}
        onPick={(path) => setMove({ kind: 'daz', path })}
      />
    </Section>
  );
}

export function MoveTab() {
  const d = tool.use((v) => v);
  const body = useLive((s) => s.body);
  const motion = useLive((s) => s.motion);
  const error = useLive((s) => s.motionError);
  const [open, setOpen] = useState(d.move.kind === 'pose');
  const { move } = d;
  const human = !!body?.human.size;
  const clips = motion?.body.clips ?? [];
  const moving = move.kind === 'sample' || move.kind === 'own' || move.kind === 'file';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {body && !human ? (
        <Notice tone="info">
          這個模型認不出人的骨架，只能轉著看{body.clips.length ? '，或播它自己附的動作' : ''}
          。是人的話，到「角色」按「裝上骨架」就能動。
        </Notice>
      ) : null}
      <Section title="附的動作" fixed>
        <Chips
          aria-label="附的動作"
          items={[
            { value: 'stand', label: '原本的站姿' },
            ...SAMPLE_IDS.map((id) => ({ value: id, label: SAMPLE_LABEL[id] })),
          ]}
          value={move.kind === 'sample' ? move.id : move.kind === 'stand' ? 'stand' : null}
          onPick={(v) =>
            setMove(
              v === 'stand'
                ? { kind: 'stand' }
                : { kind: 'sample', id: v as (typeof SAMPLE_IDS)[number] },
            )
          }
        />
      </Section>
      {body?.clips.length ? (
        <Section title="這個檔案裡的動作" fixed>
          <Chips
            aria-label="檔案裡的動作"
            items={body.clips.map((c, i) => ({ value: c.name, label: c.name || `動作 ${i + 1}` }))}
            value={move.kind === 'own' ? move.name : null}
            onPick={(name) => setMove({ kind: 'own', name })}
          />
        </Section>
      ) : null}
      <DazPoses />
      <Section
        title="姿勢"
        description="和站內「人物姿勢參考」同一套，挑不用椅子和道具的。"
        open={open}
        onOpenChange={setOpen}
      >
        {open ? <Library active={move.kind === 'pose' ? move.id : null} /> : null}
      </Section>
      <Section
        title="自己的動作檔"
        fixed
        description="BVH、FBX（例如 Mixamo 下載的）、GLB、VRMA。站內「影片動作捕捉」存的 BVH 也可以。"
      >
        <FileDrop
          label={move.kind === 'file' ? move.name : '拖放動作檔到這裡'}
          buttonLabel={move.kind === 'file' ? '換一個動作檔' : '選擇動作檔'}
          accept=".bvh,.fbx,.glb,.vrma"
          compact
          mine={false}
          mineFiles="motion"
          paste="off"
          onFiles={(l) => l[0] && takeMotion(l[0])}
        />
        {error ? <Notice tone="danger">{error}</Notice> : null}
        {move.kind === 'file' && clips.length > 1 ? (
          <Field label="哪一段">
            <Select
              value={move.clip}
              onValueChange={(clip) => setMove({ ...move, clip })}
              options={clips.map((c) => ({ value: c.name, label: c.name }))}
            />
          </Field>
        ) : null}
      </Section>
      <Section title="播放" fixed>
        {moving ? (
          <>
            <F.Slide label="速度" min={25} max={300} step={5} unit="%" {...F.on('speed')} />
            <F.Switch label="留在原地" hint="關掉就照動作往前走。" {...F.on('stay')} />
          </>
        ) : (
          <F.Slide
            label="一輪幾秒"
            hint="站著不動時，匯出的動圖有多長。"
            min={1}
            max={20}
            step={0.5}
            unit="秒"
            {...F.on('seconds')}
          />
        )}
        {body?.source === 'vrm' ? <F.Switch label="自己眨眼" {...F.on('blink')} /> : null}
      </Section>
    </div>
  );
}
