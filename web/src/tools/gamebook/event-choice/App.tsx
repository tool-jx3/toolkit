/** 抉擇事件：有檢定的選項與分支。規格：docs/refactor/specs/event-choice.md */

import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { copyAssetImage, useAssetBitmaps } from '@/core/assets';
import { openPart } from '@/core/parts';
import { Button, Field, Section, Select, TextOutputPanel, useConfirm, useToast } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { hostPicture, resultPicture, scenePicture } from './art';
import { type EventConfig, mountEvent } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss } from './exportHtml';
import {
  assets,
  BACK,
  type Choice,
  type EventDoc,
  HINTS,
  imageIds,
  LOOKS,
  MAX_CHOICES,
  MAX_SCENES,
  newChoice,
  newScene,
  nextOf,
  type Scene,
  tool,
} from './model';
import { CHECKS, type Check, parsePeople } from './rules';
import { CHECK_LABEL, checkText, HINT_LABEL, hostText, LOOK_LABEL, S, whoOdds } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const mount = (root: HTMLElement, config: EventConfig) => mountEvent(root, config, libs);
const END = 'end';
const sceneName = (s: Scene, i: number) => s.name.trim() || `場面 ${i + 1}`;

function SceneTab({ at, onPick }: { at: number; onPick: (id: string) => void }) {
  const scenes = tool.use((d) => d.scenes);
  const one = scenes[at]!;
  const on = <K extends keyof Scene>(k: K) => ({
    get: (d: EventDoc) => (d.scenes[at] ?? newScene())[k],
    set: (d: EventDoc, v: Scene[K]) => {
      const s = d.scenes[at];
      if (s) s[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="場面" persistKey="event-choice:scenes">
        <PickList
          aria-label="場面"
          items={scenes}
          selectedId={one.id}
          onSelect={onPick}
          onItems={(fn) => tool.edit((d) => fn(d.scenes))}
          create={newScene}
          name={sceneName}
          meta={(s) => `${s.choices.length} 個選項`}
          max={MAX_SCENES}
          min={1}
          addLabel="加一個場面"
          removeLabel="拿掉這個"
        />
        <F.Text label="場面的名稱" maxLength={20} {...on('name')} />
        <F.Text label="場面的文字" rows={6} maxLength={600} testId="event-text" {...on('text')} />
        <DocImage
          library="photo"
          assets={assets}
          value={one.image}
          onChange={(v) =>
            tool.edit((d) => {
              const s = d.scenes[at];
              if (s) s.image = v;
            })
          }
        />
        <Field label="沒有圖時的紋樣">
          <EmblemPicker
            value={one.emblem}
            onChange={(v) => {
              if (v)
                tool.edit((d) => {
                  const s = d.scenes[at];
                  if (s) s.emblem = v;
                });
            }}
          />
        </Field>
      </Section>
    </div>
  );
}
function ChoiceTab({
  at,
  pick,
  onPick,
}: {
  at: number;
  pick: number;
  onPick: (id: string) => void;
}) {
  const d = usePictureDoc(tool);
  const scene = d.scenes[at]!;
  const { choices } = scene;
  const one = choices[pick];
  const on = <K extends keyof Choice>(k: K) => ({
    get: (v: EventDoc) => (v.scenes[at]?.choices[pick] ?? newChoice())[k],
    set: (v: EventDoc, x: Choice[K]) => {
      const c = v.scenes[at]?.choices[pick];
      if (c) c[k] = x;
    },
  });
  const check = <K extends keyof Check>(k: K) => ({
    get: (v: EventDoc) => (v.scenes[at]?.choices[pick] ?? newChoice()).check[k],
    set: (v: EventDoc, x: Check[K]) => {
      const c = v.scenes[at]?.choices[pick];
      if (c) c.check[k] = x;
    },
  });
  const next = (k: 'okTo' | 'badTo', label: string) => (
    <Field label={label}>
      <Select
        value={nextOf(d, one?.[k] ?? '') || END}
        options={[
          { value: END, label: '事件結束' },
          { value: BACK, label: '回到選項重選' },
          ...d.scenes.map((s, i) => ({ value: s.id, label: `到「${sceneName(s, i)}」` })),
        ]}
        onValueChange={(v) =>
          tool.edit((n) => {
            const c = n.scenes[at]?.choices[pick];
            if (c) c[k] = v === END ? '' : v;
          })
        }
      />
    </Field>
  );
  const kind = one?.check.kind;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`「${sceneName(scene, at)}」的選項`} persistKey="event-choice:choices">
        <PickList
          aria-label="選項"
          items={choices}
          selectedId={one?.id ?? null}
          onSelect={onPick}
          onItems={(fn) =>
            tool.edit((n) => {
              const s = n.scenes[at];
              if (s) fn(s.choices);
            })
          }
          create={newChoice}
          name={(c, i) => c.text.trim() || `選項 ${i + 1}`}
          meta={(c) => (c.check.kind === 'none' ? '' : c.skill.trim() || CHECK_LABEL[c.check.kind])}
          max={MAX_CHOICES}
          addLabel="加一個選項"
          removeLabel="拿掉這個"
          empty="還沒有選項。"
        />
        {one ? <F.Text label="選項的文字" maxLength={60} {...on('text')} /> : null}
      </Section>
      {one ? (
        <>
          <Section title="檢定" persistKey="event-choice:check">
            <F.Seg
              label="怎麼檢定"
              columns={2}
              {...check('kind')}
              options={CHECKS.map((v) => ({ value: v, label: CHECK_LABEL[v] }))}
            />
            {kind === 'none' ? null : (
              <>
                <F.Text
                  label="看哪一項能力"
                  hint="要和「誰去做」裡的寫法一樣；空著就不用選人。"
                  maxLength={10}
                  {...on('skill')}
                />
                {kind === 'coin' ? (
                  <>
                    <F.Num label="基礎威力" min={0} max={99} {...check('base')} />
                    <F.Num label="硬幣威力" min={0} max={99} {...check('coin')} />
                    <F.Slide label="硬幣" unit="枚" min={1} max={10} {...check('coins')} />
                    <F.Slide label="理智" min={-45} max={45} {...check('sanity')} />
                  </>
                ) : null}
                {kind === 'dice' ? (
                  <>
                    <F.Num label="幾顆骰子" min={1} max={20} {...check('n')} />
                    <F.Num label="幾面骰" min={2} max={100} {...check('sides')} />
                    <F.Num label="再加" min={-99} max={99} {...check('mod')} />
                  </>
                ) : null}
                <F.Num
                  label={kind === 'percent' ? '多少以下成功' : '多少以上成功'}
                  min={0}
                  max={999}
                  {...check('target')}
                />
                <p className="m-0 text-sm text-muted" data-testid="event-odds">
                  {checkText(one.check)}。成功率：{whoOdds(d, one.check, one.skill)}
                </p>
              </>
            )}
          </Section>
          <Section title={kind === 'none' ? '結果' : '成功的結果'} persistKey="event-choice:ok">
            <F.Text
              label={kind === 'none' ? '發生什麼事' : '成功時'}
              rows={4}
              maxLength={400}
              {...on('okText')}
            />
            {next('okTo', kind === 'none' ? '接下來' : '成功之後')}
          </Section>
          {kind === 'none' ? null : (
            <Section title="失敗的結果" persistKey="event-choice:bad">
              <F.Text label="失敗時" rows={4} maxLength={400} {...on('badText')} />
              {next('badTo', '失敗之後')}
            </Section>
          )}
        </>
      ) : null}
    </div>
  );
}
/** 接下來想寫長一點：整個事件變成遊戲書的段落 */
function GrowSection() {
  const confirm = useConfirm();
  const toast = useToast();
  const people = parsePeople(tool.use((d) => d.people));
  const [reader, setReader] = useState(0);
  const who = Math.min(reader, Math.max(0, people.length - 1));
  const grow = async () => {
    const book = await import('../model');
    const { growBook } = await import('./grow');
    const now = JSON.stringify(book.tool.now());
    const fresh = now === JSON.stringify(book.normalize(book.initialDoc()));
    if (
      !fresh &&
      !(await confirm({
        title: '換掉遊戲書裡現在的那一本？',
        description: '寫到一半的書會換成這個事件；在遊戲書按「復原」可以拿回來。',
        confirmLabel: '換成這個事件',
      }))
    )
      return;
    const next = growBook(tool.now(), who);
    for (const p of next.parts)
      p.image = (await copyAssetImage(p.image, assets, book.assets)) ?? null;
    book.tool.replace(next);
    openPart('gamebook');
    toast({ title: `長成 ${next.parts.length} 段了，可以接著寫`, tone: 'success' });
  };
  return (
    <Section title="長成一整本" persistKey="event-choice:grow">
      <p className="m-0 text-sm text-muted">
        場面和每一種結果都變成遊戲書的段落，接著加上東西、數值和更多分支。
      </p>
      {people.length ? (
        <Field label="讀的人是誰" hint="擲骰用這個人的能力。">
          <Select
            value={String(who)}
            options={people.map((p, i) => ({ value: String(i), label: p.name }))}
            onValueChange={(v) => setReader(Number(v))}
          />
        </Field>
      ) : null}
      <Button onClick={() => void grow()}>接著寫成遊戲書</Button>
    </Section>
  );
}
function LookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="事件" persistKey="event-choice:event">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開始之前的話" rows={3} maxLength={300} {...F.on('intro')} />
        <F.Text
          label="誰去做"
          hint="一行一個人：「阿光：力氣 3、觀察 1」。沒寫的能力是 0。"
          rows={5}
          maxLength={600}
          {...F.on('people')}
        />
      </Section>
      <Section title="樣子" persistKey="event-choice:look">
        <F.Seg
          label="畫面"
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
        <F.Seg
          label="成功率怎麼寫"
          hint="圖上寫最擅長的那個人的；HTML 選了人才看得到。"
          {...F.on('hint')}
          options={HINTS.map((v) => ({ value: v, label: HINT_LABEL[v] }))}
        />
      </Section>
      <GrowSection />
    </div>
  );
}

export function App() {
  const d: EventDoc = useDeferredValue(usePictureDoc(tool));
  const live = tool.use((v) => v.scenes);
  const [sceneId, setScene] = useState<string | null>(null);
  const [choiceId, setChoice] = useState<string | null>(null);
  const at = pickedIndex(live, sceneId);
  const pick = pickedIndex(live[at]?.choices ?? [], choiceId);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const config = useMemo(() => playConfig(d, bitmaps), [d, bitmaps]);
  const { look } = d;
  const css = useMemo(() => playCss({ look }), [look]);
  const scene = d.scenes[at] ?? d.scenes[0]!;
  const choice = scene.choices[pick] ?? scene.choices[0];
  const views = useMemo(
    () => [
      { value: 'scene', label: '選項', picture: () => scenePicture(d, scene, bitmaps) },
      { value: 'ok', label: '成功', picture: () => resultPicture(d, scene, choice, true, bitmaps) },
      {
        value: 'bad',
        label: '失敗',
        picture: () => resultPicture(d, scene, choice, false, bitmaps),
      },
      { value: 'host', label: '主持人', picture: () => hostPicture(d) },
    ],
    [d, scene, choice, bitmaps],
  );
  const pictures = useCallback(() => {
    const now = tool.now();
    const base = now.title.trim() || S.name;
    return [
      ...now.scenes.map((s, i) => ({
        name: `${base}-${i + 1}-${sceneName(s, i)}`,
        picture: scenePicture(now, s, bitmaps),
      })),
      { name: `${base}-主持人`, picture: hostPicture(now) },
    ];
  }, [bitmaps]);
  const build = useCallback(() => buildHtml(tool.now(), bitmaps), [bitmaps]);
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="event"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="scene"
      tabs={[
        { value: 'scene', label: '場面', content: <SceneTab key={at} at={at} onPick={setScene} /> },
        {
          value: 'choice',
          label: '選項',
          content: <ChoiceTab key={`${at}-${pick}`} at={at} pick={pick} onPick={setChoice} />,
        },
        { value: 'look', label: '事件', content: <LookTab /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能選；結果在原始碼裡看得到。',
      }}
      views={views}
      files={files}
      bundle={{ label: '每一個場面、主持人（ZIP）', pictures }}
      output={
        <Section title="文字稿" persistKey="event-choice:text">
          <TextOutputPanel title="主持人的文字稿" text={hostText(d)} />
        </Section>
      }
    />
  );
}
