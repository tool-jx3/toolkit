/** 魔法少女設定：抽一位或一整隊。規格：docs/refactor/specs/magical-girl.md */

import { ClipboardCopy, Dices, Lock, LockOpen, RefreshCw, UserPlus, Users, X } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { copyText } from '@/core/files';
import { createRandom } from '@/core/timeline/random';
import { charmOptions } from '@/core/vector/charms';
import { DRESS_OPTIONS, HAIR_LABEL, HAIRS, WEAPON_LABEL, WEAPONS } from '@/core/vector/heroine';
import { Button, Field, IconButton, Section, Select, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { useToast } from '@/ui/Toast';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { cardPicture, ROUND_FONT, teamPicture } from './art';
import {
  FIELDS,
  type FieldId,
  fitBonds,
  type Girl,
  type GirlDoc,
  type LockId,
  MAX_TEAM,
  nextSeed,
  rollBonds,
  rollField,
  rollGirl,
  rollTeam,
  TONES,
  type Tone,
  tool,
} from './model';
import { bondPair, ccfoliaGirl, FIELD_LABEL, girlText, S, TONE_LABEL, teamText } from './strings';

const F = createDocFields(tool);
const current = (d: GirlDoc): Girl => d.team[d.pick]!;
const rollOne = (d: GirlDoc) => {
  d.team[d.pick] = rollGirl(
    d.tone,
    nextSeed(d),
    d.team.filter((_, i) => i !== d.pick),
    { girl: { ...current(d) }, locks: d.locks },
  );
};
const rollAll = (d: GirlDoc) => {
  Object.assign(d, rollTeam(d.tone, d.size, nextSeed(d)));
  d.pick = 0;
  d.locks = [];
};
function LockButton({ id, label }: { id: LockId; label: string }) {
  const locked = tool.use((d) => d.locks.includes(id));
  return (
    <IconButton
      label={`${locked ? '放開' : '留著'}${label}`}
      icon={locked ? <Lock /> : <LockOpen />}
      aria-pressed={locked}
      onClick={() =>
        tool.edit((d) => {
          d.locks = locked ? d.locks.filter((x) => x !== id) : [...d.locks, id];
        })
      }
    />
  );
}
function Row({ f }: { f: FieldId }) {
  const locked = tool.use((d) => d.locks.includes(f));
  const label = FIELD_LABEL[f];
  return (
    <div className="flex min-w-0 items-end gap-1.5">
      <div className="min-w-0 flex-1">
        <F.Text
          label={label}
          maxLength={60}
          get={(d) => current(d)[f]}
          set={(d, v) => {
            current(d)[f] = v;
          }}
          testId={`girl-${f}`}
        />
      </div>
      <IconButton
        label={`重抽${label}`}
        icon={<RefreshCw />}
        disabled={locked}
        onClick={() =>
          tool.edit((d) => {
            current(d)[f] = rollField(f, current(d), d.tone, createRandom(nextSeed(d)));
          })
        }
      />
      <LockButton id={f} label={label} />
    </div>
  );
}
const look = <K extends 'hair' | 'hairColor' | 'dress' | 'main' | 'sub' | 'charm' | 'weapon'>(
  k: K,
) => ({
  get: (d: GirlDoc): Girl[K] => current(d)[k],
  set: (d: GirlDoc, v: Girl[K]) => {
    current(d)[k] = v;
  },
});
function PersonTab() {
  const { team, pick, secrets } = usePictureDoc(tool);
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這一位" persistKey="magical-girl:one">
        {team.length > 1 && (
          <Field label="看哪一位">
            <Select
              value={String(pick)}
              onValueChange={(v) =>
                tool.edit((d) => {
                  d.pick = Number(v);
                  d.locks = [];
                })
              }
              options={team.map((g, i) => ({ value: String(i), label: `${i + 1}. ${g.title}` }))}
              data-testid="girl-pick"
            />
          </Field>
        )}
        <Button
          variant="primary"
          icon={<Dices />}
          data-testid="girl-roll"
          onClick={() => tool.edit(rollOne)}
        >
          重抽這一位
        </Button>
        <Button
          icon={<ClipboardCopy />}
          data-testid="girl-ccfolia"
          onClick={async () => {
            const ok = await copyText(ccfoliaGirl(current(tool.now()), secrets)).then(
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
        {FIELDS.map((f) => (
          <Row key={f} f={f} />
        ))}
      </Section>
      <Section title="外觀" persistKey="magical-girl:look">
        <div className="flex items-center justify-between gap-2 text-sm text-muted">
          重抽時留著外觀
          <LockButton id="look" label="外觀" />
        </div>
        <F.Pick label="象徵" {...look('charm')} options={charmOptions()} />
        <F.Pick
          label="武器"
          {...look('weapon')}
          options={WEAPONS.map((v) => ({ value: v, label: WEAPON_LABEL[v] }))}
        />
        <F.Color label="代表色" {...look('main')} />
        <F.Color label="配色" {...look('sub')} />
        <F.Pick
          label="髮型"
          {...look('hair')}
          options={HAIRS.map((v) => ({ value: v, label: HAIR_LABEL[v] }))}
        />
        <F.Color label="髮色" {...look('hairColor')} />
        <F.Pick label="服裝" {...look('dress')} options={DRESS_OPTIONS} />
      </Section>
    </div>
  );
}
function TeamTab() {
  const { team, bonds } = usePictureDoc(tool);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="抽一整隊" persistKey="magical-girl:team">
        <F.Seg<Tone>
          label="調性"
          hint="決定願望、代價和台詞的樣子。"
          {...F.on('tone')}
          options={TONES.map((v) => ({ value: v, label: TONE_LABEL[v] }))}
        />
        <F.Slide label="人數" min={1} max={MAX_TEAM} unit="人" {...F.on('size')} />
        <Button
          variant="primary"
          icon={<Users />}
          data-testid="girl-team"
          onClick={() => tool.edit(rollAll)}
        >
          抽一整隊
        </Button>
      </Section>
      <Section title={`隊員（${team.length}）`} persistKey="magical-girl:members">
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="girl-members">
          {team.map((g, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 隊員用位置分
            <li key={i} className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className="size-4 shrink-0 rounded-full border border-border-strong"
                style={{ background: g.main }}
              />
              <span className="min-w-0 flex-1 truncate text-sm">
                <b>{g.title}</b>　{g.name}
              </span>
              <IconButton
                label={`拿掉${g.title}`}
                icon={<X />}
                disabled={team.length < 2}
                onClick={() =>
                  tool.edit((d) => {
                    d.team.splice(i, 1);
                    /* 看著的人往前移一格，留著的欄位只對原本那一位有意義 */
                    if (d.pick >= i) {
                      if (d.pick === i) d.locks = [];
                      if (d.pick > i) d.pick -= 1;
                    }
                    if (d.bonds.length > 1) d.bonds.splice(i, 1);
                    fitBonds(d, nextSeed(d));
                  })
                }
              />
            </li>
          ))}
        </ul>
        <Button
          icon={<UserPlus />}
          disabled={team.length >= MAX_TEAM}
          onClick={() =>
            tool.edit((d) => {
              d.team.push(rollGirl(d.tone, nextSeed(d), d.team));
              fitBonds(d, nextSeed(d));
            })
          }
        >
          多抽一位
        </Button>
      </Section>
      {bonds.length > 0 && (
        <Section title="彼此的關係" persistKey="magical-girl:bonds">
          {bonds.map((_, i) => {
            const [p, q] = bondPair({ team }, i);
            return (
              <F.Text
                // biome-ignore lint/suspicious/noArrayIndexKey: 關係用位置分
                key={i}
                label={`${p.name} → ${q.name}`}
                maxLength={60}
                get={(d) => d.bonds[i] ?? ''}
                set={(d, v) => {
                  d.bonds[i] = v;
                }}
              />
            );
          })}
          <Button
            icon={<RefreshCw />}
            onClick={() =>
              tool.edit((d) => {
                d.bonds = rollBonds(d.team.length, nextSeed(d));
              })
            }
          >
            重抽關係
          </Button>
        </Section>
      )}
    </div>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const girl = d.team[d.pick]!;
  const dark = d.tone === 'dark';
  const fonts = usePictureFonts(
    [[ROUND_FONT, 400]],
    `象徵武器・「」→${Object.values(FIELD_LABEL).join('')}${JSON.stringify(d.team)}`,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const views = useMemo(
    () => [
      {
        value: 'team',
        label: '隊伍圖',
        picture: () => teamPicture(d),
      },
      {
        value: 'card',
        label: '角色卡',
        picture: () => cardPicture(girl, dark, d.secrets),
        name: girl.title.trim() || S.name,
      },
    ],
    [d, girl, dark, fonts],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="girl"
      name={S.name}
      title="魔法少女"
      usage={S.usage}
      tabs={[
        { value: 'team', label: '隊伍', content: <TeamTab /> },
        { value: 'person', label: '這一位', content: <PersonTab /> },
      ]}
      views={views}
      bundle={{
        label: `隊伍圖和 ${d.team.length} 張角色卡（ZIP）`,
        pictures: () => [
          { name: '隊伍圖', picture: teamPicture(d) },
          ...d.team.map((g, i) => ({
            name: `${i + 1}-${g.title}`,
            picture: cardPicture(g, dark, d.secrets),
          })),
        ],
      }}
      options={<F.Switch label="寫出願望和代價" hint="給玩家看的關掉。" {...F.on('secrets')} />}
      output={
        <div className="flex min-w-0 flex-col gap-4">
          <TextOutputPanel title="這一位的文字" text={girlText(girl, d.secrets)} />
          <TextOutputPanel title="整隊的文字" text={teamText(d)} />
        </div>
      }
    />
  );
}
