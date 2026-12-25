/** 角色檔案劇場：立繪、資料、故事、技能、語音做成手機遊戲那樣的角色畫面。規格：docs/refactor/specs/chara-theater.md */
import { type ReactNode, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { addImageFile, useAssetBitmaps } from '@/core/assets';
import type { Picture } from '@/core/vector';
import { Button, Notice, Section, TextArea, useToast } from '@/ui';
import { AudioDrop } from '@/ui/AudioFile';
import { CharacterPickButton } from '@/ui/CharacterPickButton';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { Field } from '@/ui/Field';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { type Art, backPicture, charaPicture, samplePicture } from './art';
import { theaterCss } from './css';
import { mountTheater } from './engine';
import { buildHtml, htmlFileName, playConfig } from './exportHtml';
import {
  assetIds,
  assets,
  type Chara,
  COMMON_LINES,
  charaFrom,
  type Line,
  MAX,
  newChara,
  newLine,
  newPose,
  newSkill,
  newStory,
  type Pose,
  type Skill,
  type SoundRef,
  type Story,
  THEMES,
  type TheaterDoc,
  TOOL_ID,
  tool,
} from './model';
import { BACK_OPTIONS, S, THEME_LABEL, TIME_NAME } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, assetIds);
const MAX_SOUND = 20 * 1024 * 1024;

/** 素材的物件網址（還沒讀好的是空的） */
function useUrls(ids: readonly string[]): ReadonlyMap<string, string> {
  const [urls, setUrls] = useState<ReadonlyMap<string, string>>(new Map());
  const key = [...new Set(ids)].sort().join(' ');
  useEffect(() => {
    let alive = true;
    const list = key ? key.split(' ') : [];
    void Promise.all(list.map(async (id) => [id, (await assets.url(id)) ?? ''] as const)).then(
      (all) => {
        if (alive) setUrls(new Map(all));
      },
    );
    return () => {
      alive = false;
    };
  }, [key]);
  return urls;
}
function Sound({
  value,
  onChange,
  label,
}: {
  value: SoundRef | null;
  onChange: (v: SoundRef | null) => void;
  label: string;
}) {
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <AudioDrop
        label={label}
        aria-label={label}
        hint="MP3、OGG 等，20 MB 以內。會整個放進玩家的 HTML。"
        onFile={async (file) => {
          if (file.size > MAX_SOUND) {
            toast({ title: '聲音檔超過 20 MB', tone: 'danger' });
            return;
          }
          const added = await assets.add(file);
          onChange({ id: added.id, name: file.name });
          if (!added.persisted)
            toast({ title: '這個聲音沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
        }}
      />
      {value && (
        <div className="flex items-center gap-2 text-sm">
          <span className="min-w-0 flex-1 truncate">{value.name}</span>
          <Button size="sm" onClick={() => onChange(null)}>
            拿掉
          </Button>
        </div>
      )}
    </div>
  );
}
/** 角色的一個欄位 */
const at = <K extends keyof Chara>(i: number, key: K) => ({
  get: (d: TheaterDoc) => (d.charas[i] ?? d.charas[0]!)[key],
  set: (d: TheaterDoc, v: Chara[K]) => {
    const c = d.charas[i];
    if (c) c[key] = v;
  },
});
type ListKey = 'poses' | 'skills' | 'stories' | 'lines';
type ItemOf<L extends ListKey> = Chara[L][number];
/** 角色底下一個清單裡、選到的那一項的一個欄位 */
const within = <L extends ListKey, K extends keyof ItemOf<L>>(
  i: number,
  list: L,
  n: number,
  key: K,
) => ({
  get: (d: TheaterDoc) => {
    const c = d.charas[i] ?? d.charas[0]!;
    return (c[list] as ItemOf<L>[])[n]?.[key] as ItemOf<L>[K];
  },
  set: (d: TheaterDoc, v: ItemOf<L>[K]) => {
    const item = (d.charas[i]?.[list] as ItemOf<L>[] | undefined)?.[n];
    if (item) item[key] = v;
  },
});
const editList =
  <L extends ListKey>(i: number, list: L) =>
  (fn: (l: ItemOf<L>[]) => void) =>
    tool.edit((d) => {
      const c = d.charas[i];
      if (c) fn(c[list] as ItemOf<L>[]);
    });

function CharaTab({ index, onPick }: { index: number; onPick: (id: string) => void }) {
  const charas = tool.use((d) => d.charas);
  const c = charas[index]!;
  const [poseId, setPose] = useState<string | null>(null);
  const n = pickedIndex(c.poses, poseId);
  const pose = c.poses[n];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="角色" persistKey="chara-theater:charas">
        <PickList<Chara>
          aria-label="角色"
          data-testid="theater-charas"
          items={charas}
          selectedId={c.id}
          onSelect={onPick}
          onItems={(fn) => tool.edit((d) => fn(d.charas))}
          create={() => newChara(charas.length)}
          name={(x) => x.name || '？？？'}
          meta={(x) => '★'.repeat(x.stars)}
          max={MAX.charas}
          min={1}
          addLabel="加一個角色"
          removeLabel="刪掉選到的角色"
        />
        <CharacterPickButton
          tool={TOOL_ID}
          fills="名字、立繪、代表色、年齡、身高、職業與能力值"
          multiple
          disabled={charas.length >= MAX.charas}
          onPick={async (who, file) => {
            const image = file ? (await addImageFile(assets, file)).ref : null;
            const made = charaFrom(who, image, charas.length);
            tool.edit((d) => {
              if (d.charas.length < MAX.charas) d.charas.push(made);
            });
            onPick(made.id);
          }}
        />
      </Section>
      <Section title="基本" persistKey="chara-theater:basic">
        <F.Text label="名字" maxLength={24} testId="theater-name" {...at(index, 'name')} />
        <F.Text label="背後的大字（英文、羅馬字）" maxLength={40} {...at(index, 'latin')} />
        <F.Text label="稱號" maxLength={30} {...at(index, 'title')} />
        <F.Text label="一句話" rows={2} maxLength={80} {...at(index, 'quote')} />
        <F.Text
          label="聲音"
          placeholder="聲優、語音來源；不寫就不顯示"
          maxLength={30}
          {...at(index, 'voice')}
        />
        <F.Slide label="星級" min={0} max={6} {...at(index, 'stars')} />
        <F.Color label="代表色" {...at(index, 'color')} />
        <Field label="標誌">
          <EmblemPicker
            value={c.mark}
            onChange={(v) => v && tool.edit((d) => at(index, 'mark').set(d, v))}
          />
        </Field>
      </Section>
      <Section title="立繪與造型" persistKey="chara-theater:poses">
        <PickList<Pose>
          aria-label="造型"
          items={c.poses}
          selectedId={pose?.id ?? null}
          onSelect={setPose}
          onItems={editList(index, 'poses')}
          create={() => newPose(c.poses.length + 1)}
          name={(p) => p.name || '造型'}
          meta={(p) => (p.image ? '' : '範例')}
          max={MAX.poses}
          min={1}
          addLabel="加一個造型"
          removeLabel="刪掉選到的造型"
        />
        {pose && (
          <>
            <F.Text label="造型的名稱" maxLength={20} {...within(index, 'poses', n, 'name')} />
            <DocImage
              cutout
              assets={assets}
              label="拖放或貼上立繪（去背 PNG）"
              value={pose.image}
              onChange={(v) => tool.edit((d) => within(index, 'poses', n, 'image').set(d, v))}
            />
            <F.Text
              label="造型的說明"
              rows={2}
              maxLength={200}
              {...within(index, 'poses', n, 'note')}
            />
          </>
        )}
        <F.Slide label="立繪大小" min={30} max={300} unit="%" {...at(index, 'scale')} />
        <F.Slide label="左右" min={-50} max={50} {...at(index, 'dx')} />
        <F.Slide label="上下" min={-60} max={60} {...at(index, 'dy')} />
        <F.Switch label="左右反過來" {...at(index, 'mirror')} />
        <F.Slide
          label="小圖往上移"
          hint="一覽與「造型」裡的小圖：臉太低就往上移。"
          min={-10}
          max={60}
          unit="%"
          {...at(index, 'face')}
        />
      </Section>
    </div>
  );
}
function Lines({ index }: { index: number }) {
  const c = tool.use((d) => d.charas[index]!);
  const [id, setId] = useState<string | null>(null);
  const [bulk, setBulk] = useState('');
  const n = pickedIndex(c.lines, id);
  const line = c.lines[n];
  const edit = editList(index, 'lines');
  const add = (list: Line[]) => edit((l) => l.push(...list.slice(0, MAX.lines - l.length)));
  return (
    <Section title="語音" persistKey="chara-theater:lines">
      <PickList<Line>
        aria-label="語音"
        items={c.lines}
        selectedId={line?.id ?? null}
        onSelect={setId}
        onItems={edit}
        create={() => newLine()}
        name={(l) => l.title || '沒有標題'}
        meta={(l) =>
          [l.sound ? '有聲音' : '', l.need ? `${l.need}` : ''].filter(Boolean).join('・')
        }
        max={MAX.lines}
        addLabel="加一句語音"
        removeLabel="刪掉選到的語音"
        empty="還沒有語音。"
      />
      {line && (
        <>
          <F.Text label="語音的標題" maxLength={20} {...within(index, 'lines', n, 'title')} />
          <F.Text
            label="台詞"
            rows={2}
            maxLength={200}
            testId="theater-line"
            {...within(index, 'lines', n, 'text')}
          />
          <F.Slide
            label="好感度到多少才公開"
            min={0}
            max={100}
            {...within(index, 'lines', n, 'need')}
          />
          <Sound
            label="這一句的聲音檔"
            value={line.sound}
            onChange={(v) => tool.edit((d) => within(index, 'lines', n, 'sound').set(d, v))}
          />
        </>
      )}
      <Field label="一次貼好幾句" hint="一行一句，寫成「標題：台詞」。">
        <TextArea
          rows={3}
          value={bulk}
          placeholder={'早上：早安。\n勝利：贏了！'}
          onChange={(e) => setBulk(e.target.value)}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={!bulk.trim() || c.lines.length >= MAX.lines}
          onClick={() => {
            add(
              bulk
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .map((l) => {
                  const m = /^(.{1,20}?)[：:](.+)$/.exec(l);
                  return m
                    ? newLine(m[1]!.trim(), m[2]!.trim().slice(0, 200))
                    : newLine('台詞', l.slice(0, 200));
                }),
            );
            setBulk('');
          }}
        >
          加進語音
        </Button>
        <Button
          size="sm"
          disabled={c.lines.length >= MAX.lines}
          onClick={() =>
            add(
              COMMON_LINES.filter((t) => !c.lines.some((l) => l.title === t)).map((t) =>
                newLine(t),
              ),
            )
          }
        >
          加入常用的標題
        </Button>
      </div>
    </Section>
  );
}
function ContentTab({ index }: { index: number }) {
  const c = tool.use((d) => d.charas[index]!);
  const [skillId, setSkill] = useState<string | null>(null);
  const [storyId, setStory] = useState<string | null>(null);
  const s = pickedIndex(c.skills, skillId);
  const t = pickedIndex(c.stories, storyId);
  const skill = c.skills[s];
  const story = c.stories[t];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-sm text-muted">正在改：{c.name || '？？？'}</p>
      <Section title="資料與能力" persistKey="chara-theater:facts">
        <F.Text
          label="資料"
          rows={7}
          maxLength={MAX.text}
          hint={`一行一項，寫成「欄位：內容」，最多 ${MAX.facts} 項。`}
          testId="theater-facts"
          {...at(index, 'facts')}
        />
        <F.Text
          label="能力"
          rows={5}
          maxLength={MAX.text}
          hint={`一行一項，寫成「名稱：數字」，最多 ${MAX.stats} 項。`}
          {...at(index, 'stats')}
        />
        <F.Num
          label="能力的滿分（全部角色一樣）"
          min={5}
          max={999}
          get={(d) => d.statMax}
          set={(d, v) => {
            d.statMax = v;
          }}
        />
      </Section>
      <Section title="故事" persistKey="chara-theater:stories">
        <PickList<Story>
          aria-label="故事"
          items={c.stories}
          selectedId={story?.id ?? null}
          onSelect={setStory}
          onItems={editList(index, 'stories')}
          create={() => newStory(c.stories.length + 1)}
          name={(x) => x.title || '沒有標題'}
          meta={(x) => (x.need ? `好感度 ${x.need}` : '')}
          max={MAX.stories}
          addLabel="加一篇故事"
          removeLabel="刪掉選到的故事"
          empty="還沒有故事。"
        />
        {story && (
          <>
            <F.Text label="故事的標題" maxLength={30} {...within(index, 'stories', t, 'title')} />
            <F.Text
              label="內容"
              rows={6}
              maxLength={2000}
              {...within(index, 'stories', t, 'text')}
            />
            <F.Slide
              label="好感度到多少才公開"
              min={0}
              max={100}
              {...within(index, 'stories', t, 'need')}
            />
          </>
        )}
      </Section>
      <Lines index={index} />
      <Section title="技能" persistKey="chara-theater:skills" defaultOpen={false}>
        <PickList<Skill>
          aria-label="技能"
          items={c.skills}
          selectedId={skill?.id ?? null}
          onSelect={setSkill}
          onItems={editList(index, 'skills')}
          create={newSkill}
          name={(x) => x.name || '沒有名稱'}
          meta={(x) => x.kind}
          max={MAX.skills}
          addLabel="加一個技能"
          removeLabel="刪掉選到的技能"
          empty="還沒有技能。"
        />
        {skill && (
          <>
            <F.Text label="技能的名稱" maxLength={20} {...within(index, 'skills', s, 'name')} />
            <F.Text label="種類" maxLength={10} {...within(index, 'skills', s, 'kind')} />
            <F.Text label="效果" rows={3} maxLength={240} {...within(index, 'skills', s, 'text')} />
            <Field label="圖示">
              <EmblemPicker
                value={skill.icon}
                onChange={(v) =>
                  v && tool.edit((d) => within(index, 'skills', s, 'icon').set(d, v))
                }
              />
            </Field>
          </>
        )}
      </Section>
    </div>
  );
}
function LookTab() {
  const d = tool.use((v) => v);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="畫面" persistKey="chara-theater:look">
        <F.Text label="標題" maxLength={30} testId="theater-title" {...F.on('title')} />
        <F.Text label="標題上面的小字" maxLength={40} {...F.on('sub')} />
        <F.Pick
          label="畫面樣式"
          {...F.on('theme')}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Pick label="背景" {...F.on('back')} options={BACK_OPTIONS} />
        {d.back === 'image' && (
          <DocImage
            assets={assets}
            label="拖放或貼上背景"
            library="photo"
            value={d.backImage}
            onChange={(v) =>
              tool.edit((x) => {
                x.backImage = v;
              })
            }
          />
        )}
        {d.back !== 'theme' && d.back !== 'image' && (
          <F.Pick
            label="時間"
            {...F.on('time')}
            options={Object.entries(TIME_NAME).map(([value, label]) => ({
              value: value as TheaterDoc['time'],
              label,
            }))}
          />
        )}
        {d.back !== 'theme' && (
          <F.Slide label="背景壓暗" min={0} max={90} unit="%" {...F.on('dim')} />
        )}
      </Section>
      <Section title="好感度" persistKey="chara-theater:love">
        <F.Slide
          label="點一下角色加多少"
          min={0}
          max={100}
          hint="0 是不要好感度：故事與語音全部公開。"
          {...F.on('love')}
        />
        <F.Text label="叫做什麼" maxLength={8} {...F.on('loveName')} />
      </Section>
      <Section title="背景音樂" persistKey="chara-theater:bgm">
        <Sound
          label="背景音樂的檔案"
          value={d.bgm}
          onChange={(v) =>
            tool.edit((x) => {
              x.bgm = v;
            })
          }
        />
        <p className="text-sm text-muted">玩家按「♪」才會播放；角色說話時音樂會變小聲。</p>
      </Section>
    </div>
  );
}
/** 圖要用的立繪與背景 */
function artOf(
  d: TheaterDoc,
  c: Chara,
  images: ReadonlyMap<string, ImageBitmap>,
): [Art | null, Art | null] {
  const p = c.poses[0];
  const b = p?.image ? images.get(p.image.id) : undefined;
  const back = d.back === 'image' && d.backImage ? images.get(d.backImage.id) : undefined;
  return [
    b ? { source: b, width: b.width, height: b.height } : null,
    back ? { source: back, width: back.width, height: back.height } : null,
  ];
}
function cardPicture(d: TheaterDoc, c: Chara, images: ReadonlyMap<string, ImageBitmap>): Picture {
  const [art, back] = artOf(d, c, images);
  return charaPicture(
    d,
    c,
    art ?? (c.poses[0]?.image ? null : samplePicture(c.sample)),
    back ?? backPicture(d, 1920, 1080),
  );
}
export function App() {
  const live = tool.use((v) => v);
  const d: TheaterDoc = useDeferredValue(live);
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useState('chara');
  useAssetCleanup(tool, assets, assetIds);
  const index = pickedIndex(live.charas, picked);
  const ids = useMemo(() => assetIds(d).filter((x): x is string => !!x), [d]);
  const urls = useUrls(ids);
  const { bitmaps: images } = useAssetBitmaps(
    assets,
    useMemo(
      () =>
        [d.backImage?.id, ...d.charas.map((c) => c.poses[0]?.image?.id)].filter(
          (x): x is string => !!x,
        ),
      [d],
    ),
  );
  const start = picked ? pickedIndex(d.charas, picked) : -1;
  const config = useMemo(() => playConfig(d, (id) => urls.get(id) ?? '', start), [d, urls, start]);
  const views = useMemo(
    () =>
      d.charas.map((c, i) => ({
        value: c.id,
        label: c.name.trim() || `角色 ${i + 1}`,
        picture: () => cardPicture(d, c, images),
      })),
    [d, images],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  const locked: ReactNode =
    d.love > 0
      ? `點角色 ${Math.ceil(100 / d.love)} 次，${d.loveName}就會滿。`
      : `${d.charas.length} 個角色。`;
  return (
    <PictureToolShell
      tool={tool}
      id="theater"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tab={tab}
      onTab={setTab}
      tabs={[
        { value: 'chara', label: '角色', content: <CharaTab index={index} onPick={setPicked} /> },
        { value: 'content', label: '內容', content: <ContentTab index={index} /> },
        { value: 'look', label: '畫面', content: <LookTab /> },
      ]}
      play={{
        config,
        css: theaterCss,
        mount: mountTheater,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能看，手機也可以。立繪、語音、音樂都在這一個檔案裡。',
      }}
      views={views}
      below={locked}
      output={
        d.back === 'image' && !d.backImage ? (
          <Notice tone="warning">還沒有放背景圖。</Notice>
        ) : undefined
      }
      files={files}
    />
  );
}
