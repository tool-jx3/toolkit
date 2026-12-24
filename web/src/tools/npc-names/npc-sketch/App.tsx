/** NPC 速寫：按一下就有一個可以演的人。規格：docs/refactor/specs/npc-sketch.md */
import { BookmarkPlus, ClipboardCopy, Dices, Lock, LockOpen, RefreshCw, X } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo } from 'react';
import { copyText } from '@/core/files';
import { createRandom } from '@/core/timeline/random';
import { Button, IconButton, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { useToast } from '@/ui/Toast';
import { cardPicture } from './art';
import {
  ERAS,
  type Era,
  FIELDS,
  type FieldId,
  MAX_KEPT,
  nextSeed,
  rollField,
  rollNpc,
  type SketchDoc,
  tool,
} from './model';
import { ERA_NAMES, loadNames, type NameSet, nameSetLabel, nameSetOf } from './names';
import { ccfoliaNpc, ERA_LABEL, FIELD_LABEL, npcText, S } from './strings';

const F = createDocFields(tool);
const roll = (d: SketchDoc) => {
  d.now = rollNpc(
    d.era,
    d.gender,
    nextSeed(d),
    { npc: d.now, locks: d.locks },
    nameSetOf(d.names, d.era),
  );
};
function Row({ f }: { f: FieldId }) {
  const locked = tool.use((d) => d.locks.includes(f));
  const label = FIELD_LABEL[f];
  return (
    <div className="flex min-w-0 items-end gap-1.5">
      <div className="min-w-0 flex-1">
        <F.Text
          label={label}
          maxLength={80}
          get={(d) => d.now[f]}
          set={(d, v) => {
            d.now[f] = v;
          }}
          testId={`npc-${f}`}
        />
      </div>
      <IconButton
        label={`重抽${label}`}
        icon={<RefreshCw />}
        disabled={locked}
        onClick={() =>
          tool.edit((d) => {
            d.now[f] = rollField(
              f,
              d.era,
              d.now.gender,
              createRandom(nextSeed(d)),
              nameSetOf(d.names, d.era),
            );
          })
        }
      />
      <IconButton
        label={`${locked ? '放開' : '留著'}${label}`}
        icon={locked ? <Lock /> : <LockOpen />}
        aria-pressed={locked}
        onClick={() =>
          tool.edit((d) => {
            d.locks = locked ? d.locks.filter((x) => x !== f) : [...d.locks, f];
          })
        }
      />
    </div>
  );
}
function PersonTab() {
  const { now, secrets, era, names } = tool.use((d) => d);
  /* 完整的名字資料用到才下載 */
  useEffect(() => void loadNames(nameSetOf(names, era)), [names, era]);
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="抽一個人" persistKey="npc-sketch:roll">
        <F.Seg<Era>
          label="年代"
          columns={2}
          get={(d) => d.era}
          set={(d, v) => {
            d.era = v;
            d.locks = [];
            roll(d);
          }}
          options={ERAS.map((v) => ({ value: v, label: ERA_LABEL[v] }))}
        />
        <F.Seg
          label="性別"
          get={(d) => d.gender}
          set={(d, v) => {
            d.gender = v;
            /* 現在這個人不合就換一個；名字、年紀跟著性別走，不留 */
            if (v !== 'any' && d.now.gender !== v) {
              d.locks = d.locks.filter((f) => f !== 'name' && f !== 'age');
              roll(d);
            }
          }}
          options={[
            { value: 'any', label: '都可以' },
            { value: 'male', label: '男' },
            { value: 'female', label: '女' },
          ]}
        />
        <F.Pick<NameSet>
          label="名字"
          testId="npc-name-set"
          get={(d) => nameSetOf(d.names, d.era)}
          set={(d, v) => {
            d.names = v;
          }}
          options={ERA_NAMES[era].map((v) => ({ value: v, label: nameSetLabel(v, era) }))}
        />
        <Button
          variant="primary"
          icon={<Dices />}
          data-testid="npc-roll"
          onClick={() => tool.edit(roll)}
        >
          再抽一個
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button
            icon={<BookmarkPlus />}
            data-testid="npc-keep"
            onClick={() => {
              if (tool.now().kept.length >= MAX_KEPT) {
                toast({ title: `最多留 ${MAX_KEPT} 個`, tone: 'warning' });
                return;
              }
              tool.edit((d) => {
                d.kept.push({ ...d.now });
              });
              toast({ title: `留下「${now.name}」`, tone: 'success' });
            }}
          >
            留下來
          </Button>
          <Button
            icon={<ClipboardCopy />}
            data-testid="npc-ccfolia"
            onClick={async () => {
              const ok = await copyText(ccfoliaNpc(now, secrets)).then(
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
        </div>
      </Section>
      <Section title="這個人" persistKey="npc-sketch:fields">
        {FIELDS.map((f) => (
          <Row key={f} f={f} />
        ))}
      </Section>
    </div>
  );
}
function KeptTab() {
  const { kept, secrets } = tool.use((d) => d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`留下來的（${kept.length}）`} persistKey="npc-sketch:kept">
        {kept.length ? (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="npc-kept">
            {kept.map((n, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 同一個人可以留兩次，只有位置分得出來
              <li key={i} className="flex min-w-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    tool.edit((d) => {
                      d.now = { ...n };
                      d.era = n.era;
                    })
                  }
                  className="min-w-0 flex-1 cursor-pointer truncate rounded-md border border-border bg-surface px-3 py-2 text-left text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <b>{n.name}</b>　{n.job}
                </button>
                <IconButton
                  label={`拿掉${n.name}`}
                  icon={<X />}
                  onClick={() =>
                    tool.edit((d) => {
                      d.kept.splice(i, 1);
                    })
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-sm text-muted">還沒有。抽到喜歡的按「留下來」。</p>
        )}
      </Section>
      {kept.length > 0 && (
        <TextOutputPanel
          title="整份清單"
          text={kept.map((n) => npcText(n, secrets)).join('\n\n')}
        />
      )}
    </div>
  );
}
export function App() {
  const { now, secrets, kept } = useDeferredValue(usePictureDoc(tool));
  const views = useMemo(
    () => [{ value: 'card', label: '卡片', picture: () => cardPicture(now, secrets) }],
    [now, secrets],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="npc"
      name={S.name}
      title={now.name}
      usage={S.usage}
      tabs={[
        { value: 'person', label: '人物', content: <PersonTab /> },
        { value: 'kept', label: '留下來的', content: <KeptTab /> },
      ]}
      views={views}
      bundle={
        kept.length
          ? {
              label: `留下來的 ${kept.length} 張（ZIP）`,
              pictures: () =>
                kept.map((n, i) => ({
                  name: `${i + 1}-${n.name}`,
                  picture: cardPicture(n, secrets),
                })),
            }
          : null
      }
      options={
        <F.Switch label="寫出「想要」和「瞞著」" hint="給玩家看的關掉。" {...F.on('secrets')} />
      }
      output={<TextOutputPanel title="文字" text={npcText(now, secrets)} />}
    />
  );
}
