/** 「畫面」分頁：姿勢、鏡頭、背景、畫風；和預覽下面的提示詞（規格 3.4、3.5）。 */
import { ExternalLink } from 'lucide-react';
import { CATEGORY_LABEL, HELD_LABEL, SCENERY_LABEL } from '@/core/doll/labels';
import { CATEGORIES, type Entry, POSES } from '@/core/doll/library';
import { CHARA_PROMPT_ID, POSE_DOLL_ID, sendPose } from '@/core/doll/share';
import {
  Button,
  Chips,
  Field,
  FieldRow,
  Notice,
  Section,
  Segmented,
  TemplateGallery,
  type TemplateItem,
  useToast,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EntryThumb } from '@/ui/PoseThumbs';
import { TextOutputPanel } from '@/ui/TextOutputPanel';
import {
  AIM,
  AIM_HINT,
  AIM_POSED,
  type AimId,
  BACKDROP,
  keysOf,
  LAYOUT,
  LAYOUT_HINT,
  type LayoutId,
  LIGHT,
  RATIO,
  STYLE,
  type Term,
  TONE,
} from './catalog';
import { ANGLE_CHOICES, type CharaDoc, CROP_CHOICES, type Shot, tool } from './model';
import {
  alongOf,
  cropOf,
  type Lang,
  lookOf,
  negativeOf,
  promptOf,
  sceneOf,
  shortWho,
} from './prompt';
import { patchView, useView } from './session';
import { useStage, useStageFailed } from './stage';
import { ANGLE_LABEL, CROP_LABEL, S } from './strings';

const F = createDocFields(tool);
const of = <K extends keyof Shot>(k: K) => ({
  get: (d: CharaDoc) => d.shot[k],
  set: (d: CharaDoc, v: Shot[K]) => {
    d.shot[k] = v;
  },
});
const terms = <K extends string>(o: Record<K, Term>) =>
  keysOf(o).map((value) => ({ value, label: o[value].zh }));

function Thumb({ entry }: { entry: Entry }) {
  return <EntryThumb stage={useStage()} entry={entry} />;
}
/** 只有一個人的姿勢 */
const TEMPLATES: TemplateItem<Entry>[] = POSES.filter((e) => e.actors.length === 1).map((e) => ({
  id: e.id,
  name: e.name,
  tags: [CATEGORY_LABEL[e.cat]],
  thumbnail: <Thumb entry={e} />,
  data: e,
}));
const TAGS = CATEGORIES.map((c) => CATEGORY_LABEL[c]);
const finds = (t: TemplateItem<Entry>, q: string) => {
  const e = t.data;
  const held = e.actors
    .flatMap((a) => Object.values(a.held ?? {}))
    .map((h) => HELD_LABEL[typeof h === 'string' ? h : h.kind]);
  const things = (e.things ?? []).map((v) => SCENERY_LABEL[v.kind]);
  const all = [e.name, e.en, CATEGORY_LABEL[e.cat], ...held, ...things].join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((v) => all.includes(v));
};
const usePosed = () => AIM_POSED.includes(tool.use((d) => d.shot.aim));

function Poses() {
  const pose = tool.use((d) => d.shot.pose);
  const staged = tool.use((d) => d.shot.staged);
  const angle = tool.use((d) => d.shot.angle);
  const failed = useStageFailed();
  const toast = useToast();
  const send = async () => {
    const { now, shot } = tool.now();
    const scene = sceneOf(shot);
    if (!scene) return;
    const { figures, things } = scene;
    const r = await sendPose(POSE_DOLL_ID, CHARA_PROMPT_ID, {
      staged: { figures, things, ...lookOf(shot), crop: cropOf(shot) },
      who: shortWho(now),
    });
    if (!r.sent) toast({ title: '沒辦法送過去，這個瀏覽器可能關掉了儲存空間。', tone: 'warning' });
    else if (!r.opened)
      toast({
        title: '新分頁被瀏覽器擋住了',
        description: '打開「人物姿勢參考」就會收到。',
        tone: 'warning',
      });
  };
  return (
    <Section title="姿勢" persistKey="chara-prompt:pose">
      {staged ? (
        <Notice
          action={
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.shot.staged = null;
                })
              }
            >
              不用了
            </Button>
          }
        >
          用的是「人物姿勢參考」送來的樣子，挑下面的姿勢就會換掉。提示詞寫的是原本姿勢的名稱；手腳改了很多時，把人偶圖一起貼給
          AI。
        </Notice>
      ) : null}
      {failed && <Notice tone="warning">{S.noWebgl}</Notice>}
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<ExternalLink />}
          onClick={send}
          disabled={!pose && !staged}
          data-testid="chara-to-pose"
        >
          到人物姿勢參考調整
        </Button>
        <Button
          disabled={!pose && !staged}
          onClick={() =>
            tool.edit((d) => {
              d.shot.pose = '';
              d.shot.staged = null;
            })
          }
        >
          不指定姿勢
        </Button>
      </div>
      <p className="m-0 text-sm text-muted">
        那邊可以拖手腳微調，存成人偶圖、深度圖或骨架，調好再送回來。
      </p>
      <FieldRow columns={2}>
        <F.Pick
          label="角度"
          {...of('angle')}
          options={ANGLE_CHOICES.map((value) => ({ value, label: ANGLE_LABEL[value] }))}
        />
        <F.Pick
          label="範圍"
          {...of('crop')}
          options={CROP_CHOICES.map((value) => ({ value, label: CROP_LABEL[value] }))}
        />
      </FieldRow>
      {angle !== 'front' && angle !== 'back' && angle !== 'top' && !staged && (
        <F.Switch label="從另一邊看" {...of('flip')} />
      )}
      <TemplateGallery
        aria-label="姿勢"
        templates={TEMPLATES}
        activeId={staged ? null : pose || null}
        confirm={false}
        defaultTag={CATEGORY_LABEL.stand}
        wrapFilter
        tagOrder={TAGS}
        search={{
          label: '找姿勢',
          placeholder: '找姿勢：劍、跪、偷看、椅子…',
          match: finds,
          empty: '這一類裡找不到。換成「全部」再找一次。',
        }}
        onApply={(t) =>
          tool.edit((d) => {
            d.shot.pose = t.id;
            d.shot.staged = null;
          })
        }
      />
    </Section>
  );
}
export function ShotTab() {
  const posed = usePosed();
  const aim = tool.use((d) => d.shot.aim);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {aim !== 'dress' && (
        <Section title="畫風與背景" persistKey="chara-prompt:style">
          {aim !== 'swap' && <F.Pick label="畫風" {...of('style')} options={terms(STYLE)} />}
          <F.Pick label="背景" {...of('backdrop')} options={terms(BACKDROP)} />
          <FieldRow columns={2}>
            <F.Pick label="光線" {...of('light')} options={terms(LIGHT)} />
            <F.Pick label="氣氛" {...of('tone')} options={terms(TONE)} />
          </FieldRow>
          <F.Pick label="圖的比例" {...of('ratio')} options={terms(RATIO)} />
        </Section>
      )}
      <Section title="其他要求" persistKey="chara-prompt:keep" defaultOpen={false}>
        <F.Text
          label="還有什麼要求"
          hint="照你寫的放進去，不會翻譯。"
          placeholder="例：手上拿著一封燒焦的信"
          rows={2}
          maxLength={300}
          {...of('keep')}
        />
        <F.Switch
          label="寫上不要出現的東西"
          hint="文字、浮水印、多出來的手指這些。"
          {...of('avoid')}
        />
      </Section>
      {posed ? (
        <Poses />
      ) : (
        <Section title="姿勢" fixed>
          <p className="m-0 text-sm text-muted">「{AIM[aim].zh}」用固定的站姿，不用挑姿勢。</p>
        </Section>
      )}
    </div>
  );
}

/** 手機上預覽和設定是上下排的：長的提示詞收在小框裡捲動，不要把設定推得太遠 */
const SHORT = 'max-lg:[&_textarea]:max-h-40 max-lg:[&_textarea]:overflow-y-auto';
const LANG: Record<Lang, string> = { zh: '中文', en: '英文', tags: '標籤' };
/** 預覽下面：要畫什麼、提示詞 */
export function PromptPanel() {
  const d = tool.use((v) => v);
  const { now, shot, sheet } = d;
  const lang = useView((s) => s.data.lang);
  const text = promptOf(now, shot, lang, alongOf(d));
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="chara-prompt-panel">
      <Field label="要畫什麼" hint={AIM_HINT[shot.aim]}>
        <Chips
          aria-label="要畫什麼"
          size="md"
          items={keysOf(AIM).map((value) => ({ value, label: AIM[value].zh }))}
          value={shot.aim}
          onPick={(v) =>
            tool.edit((d) => {
              d.shot.aim = v as AimId;
            })
          }
        />
      </Field>
      {shot.aim === 'card' && (
        <Field label="版型" hint={LAYOUT_HINT[sheet.layout]}>
          <Chips
            aria-label="設定卡的版型"
            size="md"
            items={keysOf(LAYOUT).map((value) => ({ value, label: LAYOUT[value].zh }))}
            value={sheet.layout}
            onPick={(v) => {
              tool.edit((x) => {
                x.sheet.layout = v as LayoutId;
              });
              patchView({ view: 'sheet' });
            }}
          />
        </Field>
      )}
      <TextOutputPanel
        title="提示詞"
        text={text}
        copyLabel="複製提示詞"
        className={SHORT}
        count={null}
        actions={
          <Segmented<Lang>
            aria-label="提示詞的語言"
            value={lang}
            onValueChange={(v) => patchView({ lang: v })}
            options={(['zh', 'en', 'tags'] as const).map((value) => ({
              value,
              label: LANG[value],
            }))}
          />
        }
        hint={
          lang === 'tags'
            ? '給 Stable Diffusion、NovelAI 這類吃標籤的。標籤不會寫參考圖，外觀照左邊挑的寫。'
            : undefined
        }
      />
      {lang === 'tags' && shot.avoid && (
        <TextOutputPanel
          title="負面提示詞"
          text={negativeOf(shot, sheet.layout)}
          copyLabel="複製負面提示詞"
          className={SHORT}
          count=""
        />
      )}
    </div>
  );
}
