/** 變身寶石：外形、框、混濁的階段。規格：docs/refactor/specs/magic-gem.md */

import { ClipboardCopy, Dices } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { copyText } from '@/core/files';
import { charmOptions, METAL_LABEL, METALS } from '@/core/vector/charms';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { MagicPickButton } from '@/ui/MagicPickButton';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { useToast } from '@/ui/Toast';
import { avatarPicture, gemPicture, stagesPicture } from './art';
import { BACKS, CUTS, drawGem, FRAMES, SCENES, stageLevels, tool } from './model';
import {
  BACK_LABEL,
  CUT_LABEL,
  ccfoliaGem,
  FRAME_LABEL,
  faceLabel,
  gaugeName,
  S,
  SCENE_LABEL,
} from './strings';

const F = createDocFields(tool);

function StoneTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="寶石" persistKey="magic-gem:stone">
        <Button
          variant="primary"
          icon={<Dices />}
          data-testid="gem-draw"
          onClick={() =>
            tool.edit((d) => {
              Object.assign(d, drawGem(Math.floor(Math.random() * 1e9)));
            })
          }
        >
          隨機抽一顆
        </Button>
        <MagicPickButton
          tool="magic-gem"
          fills="顏色、配色、象徵，名字寫成「某某的寶石」"
          onPick={(m) =>
            tool.edit((d) => {
              d.color = m.main;
              d.sub = m.sub;
              if (m.charm) d.charm = m.charm;
              if (m.name) d.name = `${m.name.slice(0, 21)}的寶石`;
            })
          }
        />
        <F.Text label="名字" maxLength={24} {...F.on('name')} />
        <F.Seg
          label="形狀"
          columns={4}
          {...F.on('cut')}
          options={CUTS.map((v) => ({ value: v, label: CUT_LABEL[v] }))}
        />
        <F.Color label="顏色" {...F.on('color')} />
        <F.Slide label="發光" min={0} max={100} unit="%" {...F.on('glow')} />
        <F.Switch label="寶石裡面放象徵" {...F.on('inside')} />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 9999) + 1;
            })
          }
        >
          換一種切面
        </Button>
      </Section>
      <Section title="象徵與框" persistKey="magic-gem:frame">
        <F.Pick label="象徵" {...F.on('charm')} options={charmOptions()} />
        <F.Switch label="框的上面放象徵" {...F.on('top')} />
        <F.Seg
          label="外框"
          columns={3}
          {...F.on('frame')}
          options={FRAMES.map((v) => ({ value: v, label: FRAME_LABEL[v] }))}
        />
        <F.Seg
          label="金屬"
          {...F.on('metal')}
          options={METALS.map((v) => ({ value: v, label: METAL_LABEL[v] }))}
        />
        <F.Color label="配色" hint="緞帶與小墜子。" {...F.on('sub')} />
        <F.Switch label="掛成項鍊" {...F.on('chain')} />
        <F.Seg
          label="底"
          {...F.on('back')}
          options={BACKS.map((v) => ({ value: v, label: BACK_LABEL[v] }))}
        />
      </Section>
    </div>
  );
}
function AvatarTab() {
  return (
    <Section title="頭像" persistKey="magic-gem:avatar">
      <F.Seg
        label="背景"
        columns={3}
        {...F.on('scene')}
        options={SCENES.map((v) => ({ value: v, label: SCENE_LABEL[v] }))}
      />
      <F.Switch label="圓形的金屬框" {...F.on('ring')} />
      <F.Switch label="寫名字" {...F.on('label')} />
    </Section>
  );
}
function TaintTab() {
  const doc = usePictureDoc(tool);
  const toast = useToast();
  return (
    <Section title="混濁" persistKey="magic-gem:taint">
      <F.Slide label="現在" min={0} max={100} unit="%" {...F.on('taint')} />
      <F.Text
        label="這個數值叫什麼"
        hint="寫在差分的名稱與棋子的狀態條上。"
        maxLength={8}
        {...F.on('gauge')}
      />
      <F.Slide label="分成幾階" min={2} max={11} unit="階" {...F.on('stages')} />
      <F.Color label="混濁的顏色" {...F.on('taintColor')} />
      <p className="m-0 text-sm text-muted">
        差分：
        {stageLevels(doc.stages)
          .map((v) => faceLabel(doc, v))
          .join('、')}
      </p>
      <Button
        icon={<ClipboardCopy />}
        data-testid="gem-ccfolia"
        onClick={async () => {
          const ok = await copyText(ccfoliaGem(tool.now())).then(
            (v) => v !== false,
            () => false,
          );
          toast(
            ok
              ? { title: '複製好了，到 CCFOLIA 房間貼上', tone: 'success' }
              : { title: '複製失敗，瀏覽器擋住了剪貼簿', tone: 'danger' },
          );
        }}
      >
        複製成棋子
      </Button>
    </Section>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const views = useMemo(
    () => [
      { value: 'now', label: '現在', picture: () => gemPicture(d, d.taint) },
      { value: 'avatar', label: '頭像', picture: () => avatarPicture(d) },
      { value: 'stages', label: '每一階', picture: () => stagesPicture(d) },
    ],
    [d],
  );
  const base = d.name.trim() || S.name;
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="gem"
      name={S.name}
      title={d.name}
      usage={S.usage}
      tabs={[
        { value: 'stone', label: '寶石', content: <StoneTab /> },
        { value: 'avatar', label: '頭像', content: <AvatarTab /> },
        { value: 'taint', label: '混濁', content: <TaintTab /> },
      ]}
      views={views}
      below={`${gaugeName(d)} ${d.taint}%`}
      bundle={{
        label: `每一階各一張，共 ${d.stages} 張（ZIP）`,
        pictures: () =>
          stageLevels(d.stages).map((v) => ({
            name: `${base}-${faceLabel(d, v)}`,
            picture: gemPicture(d, v),
          })),
      }}
    />
  );
}
