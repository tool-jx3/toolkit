/** LimbusTRPG 角色卡：填好之後複製成 CCFOLIA 棋子。規格：docs/refactor/specs/limbus-sheet.md */
import { ClipboardCopy } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { copyText } from '@/core/files';
import { Button, Field, Section, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { useToast } from '@/ui/Toast';
import { backPicture, frontPicture } from './art';
import {
  ATTACKS,
  assets,
  currentOf,
  EGO_TIERS,
  type Ego,
  GUARDS,
  HURTS,
  imageIds,
  MAX_CHARS,
  MAX_EGOS,
  MAX_PASSIVES,
  MAX_TACTICS,
  newEgo,
  newPassive,
  newSinner,
  newTactic,
  PASSIVE_KINDS,
  type Passive,
  RESISTS,
  type SheetDoc,
  SINS,
  type Sinner,
  type Tactic,
  tool,
} from './model';
import {
  ATTACK_LABEL,
  ccfoliaSinner,
  GUARD_LABEL,
  HURT_LABEL,
  nameOf,
  PASSIVE_LABEL,
  palette,
  RESIST_LABEL,
  S,
  SIN_LABEL,
  tacticTitle,
} from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
/** 現在這個角色的欄位 */
const on = <K extends keyof Sinner>(k: K) => ({
  get: (d: SheetDoc) => currentOf(d)[k],
  set: (d: SheetDoc, v: Sinner[K]) => {
    currentOf(d)[k] = v;
  },
});
const pairs = <T extends string>(list: readonly T[], label: Record<T, string>) =>
  list.map((v) => ({ value: v, label: label[v] }));

function BasicTab() {
  const chars = tool.use((d) => d.chars);
  const c = tool.use(currentOf);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="角色" persistKey="limbus-sheet:chars">
        <PickList
          aria-label="角色"
          items={chars}
          selectedId={c.id}
          onSelect={(id) =>
            tool.edit((d) => {
              d.currentId = id;
            })
          }
          onItems={(fn) => tool.edit((d) => fn(d.chars))}
          create={newSinner}
          name={(x) => nameOf(x)}
          meta={(x) => x.player.trim()}
          max={MAX_CHARS}
          min={1}
          addLabel="加一人"
          removeLabel="拿掉這人"
        />
      </Section>
      <Section title="基本資料" persistKey="limbus-sheet:basic">
        <F.Text label="PC 名字" maxLength={24} {...on('name')} />
        <F.Text label="PL 名字" maxLength={24} {...on('player')} />
        <F.Text label="人格" maxLength={30} {...on('persona')} />
        <F.Num label="HP" min={0} max={9999} {...on('hp')} />
        <F.Num label="SAN" min={-999} max={999} {...on('san')} />
        <F.Text label="速度" hint="寫成骰子，例如 1d4。" maxLength={12} {...on('speed')} />
      </Section>
      <Section title="抗性" persistKey="limbus-sheet:resist">
        {HURTS.map((h) => (
          <F.Seg
            key={h}
            label={HURT_LABEL[h]}
            get={(d) => currentOf(d).resist[h]}
            set={(d, v) => {
              currentOf(d).resist[h] = v;
            }}
            options={pairs(RESISTS, RESIST_LABEL)}
          />
        ))}
        <F.Text label="精神效果" rows={2} maxLength={300} {...on('mindText')} />
      </Section>
      <Section title="立繪與顏色" persistKey="limbus-sheet:look">
        <DocImage
          cutout
          assets={assets}
          value={c.image}
          label="拖放或貼上立繪"
          onChange={(v) =>
            tool.edit((d) => {
              currentOf(d).image = v;
            })
          }
        />
        <Field label="沒有立繪時的紋樣">
          <EmblemPicker
            value={c.emblem}
            onChange={(v) => {
              if (v)
                tool.edit((d) => {
                  currentOf(d).emblem = v;
                });
            }}
          />
        </Field>
        <F.Color label="代表色" {...on('color')} />
        <F.Seg
          label="底"
          {...F.on('look')}
          options={[
            { value: 'dark', label: '深色' },
            { value: 'paper', label: '紙' },
          ]}
        />
      </Section>
    </div>
  );
}
/** 清單裡選到的那一項的欄位（角色換了、項目不見了都不會寫錯地方） */
const within =
  <T extends { id: string }>(list: (c: Sinner) => T[], id: string, blank: T) =>
  <K extends keyof T>(k: K) => ({
    get: (d: SheetDoc) => (list(currentOf(d)).find((x) => x.id === id) ?? blank)[k],
    set: (d: SheetDoc, v: T[K]) => {
      const x = list(currentOf(d)).find((y) => y.id === id);
      if (x) x[k] = v;
    },
  });
function TacticsTab() {
  const list = tool.use((d) => currentOf(d).tactics);
  const [id, setId] = useState<string | null>(null);
  const t = list[pickedIndex(list, id)];
  const f = within<Tactic>((c) => c.tactics, t?.id ?? '', newTactic());
  return (
    <Section title="戰術" persistKey="limbus-sheet:tactics">
      <PickList
        aria-label="戰術"
        items={list}
        selectedId={t?.id ?? null}
        onSelect={setId}
        onItems={(fn) => tool.edit((d) => fn(currentOf(d).tactics))}
        create={() => newTactic(String(list.length))}
        name={(x) => tacticTitle(x)}
        max={MAX_TACTICS}
        addLabel="加一個"
        removeLabel="拿掉這個"
        empty="還沒有戰術。"
      />
      {t ? (
        <>
          <F.Text label="編號" hint="0～4，追加的自己編。" maxLength={4} {...f('no')} />
          <F.Text label="戰術名稱" maxLength={30} {...f('name')} />
          <F.Pick label="守備屬性" {...f('guard')} options={pairs(GUARDS, GUARD_LABEL)} />
          <F.Pick label="攻擊屬性" {...f('attack')} options={pairs(ATTACKS, ATTACK_LABEL)} />
          <F.Pick label="罪" {...f('sin')} options={pairs(SINS, SIN_LABEL)} />
          <F.Switch label="可以拼點" {...f('clash')} />
          <F.Text
            label="戰術的效果"
            hint="寫在裡面的骰子（2d7、19-1d9…）會變成聊天面板的指令。"
            rows={5}
            maxLength={600}
            testId="sheet-effect"
            {...f('effect')}
          />
        </>
      ) : null}
    </Section>
  );
}
function PassivesTab() {
  const list = tool.use((d) => currentOf(d).passives);
  const [id, setId] = useState<string | null>(null);
  const p = list[pickedIndex(list, id)];
  const f = within<Passive>((c) => c.passives, p?.id ?? '', newPassive());
  return (
    <Section title="被動與固有" persistKey="limbus-sheet:passives">
      <PickList
        aria-label="被動與固有"
        items={list}
        selectedId={p?.id ?? null}
        onSelect={setId}
        onItems={(fn) => tool.edit((d) => fn(currentOf(d).passives))}
        create={newPassive}
        name={(x) => x.name.trim() || '（還沒寫）'}
        meta={(x) => PASSIVE_LABEL[x.kind]}
        max={MAX_PASSIVES}
        addLabel="加一個"
        removeLabel="拿掉這個"
        empty="還沒有被動。"
      />
      {p ? (
        <>
          <F.Seg
            label="種類"
            columns={2}
            {...f('kind')}
            options={pairs(PASSIVE_KINDS, PASSIVE_LABEL)}
          />
          <F.Text label="被動名稱" maxLength={30} {...f('name')} />
          <F.Text label="發動條件" maxLength={100} {...f('when')} />
          <F.Text label="被動的效果" rows={4} maxLength={500} {...f('effect')} />
        </>
      ) : null}
    </Section>
  );
}
function EgoTab() {
  const list = tool.use((d) => currentOf(d).egos);
  const [id, setId] = useState<string | null>(null);
  const e = list[pickedIndex(list, id)];
  const f = within<Ego>((c) => c.egos, e?.id ?? '', newEgo());
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="E.G.O" persistKey="limbus-sheet:ego">
        <PickList
          aria-label="E.G.O"
          items={list}
          selectedId={e?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(currentOf(d).egos))}
          create={newEgo}
          name={(x) => x.name.trim() || '（還沒寫）'}
          meta={(x) => x.tier}
          max={MAX_EGOS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有 E.G.O。"
        />
        {e ? (
          <>
            <F.Pick
              label="等級"
              {...f('tier')}
              options={EGO_TIERS.map((v) => ({ value: v, label: v }))}
            />
            <F.Text label="E.G.O 名稱" maxLength={30} {...f('name')} />
            <F.Text label="E.G.O 的條件" maxLength={100} {...f('when')} />
            <F.Text label="E.G.O 的效果" rows={3} maxLength={500} {...f('effect')} />
            <F.Text label="覺醒技能" rows={3} maxLength={500} {...f('awake')} />
            <F.Text label="侵蝕技能" rows={3} maxLength={500} {...f('corrode')} />
          </>
        ) : null}
      </Section>
      <Section title="持有的東西" persistKey="limbus-sheet:items">
        <F.Text label="物品" hint="一行一個。" rows={4} maxLength={600} {...on('items')} />
        <F.Num label="LP" min={0} max={99999} {...on('lp')} />
        <F.Num label="自我碎片" min={0} max={99999} {...on('shards')} />
        <F.Text
          label="筆記"
          hint="持有的人格、身體強化等，想記什麼都可以。"
          rows={4}
          maxLength={1000}
          {...on('notes')}
        />
      </Section>
    </div>
  );
}

function CopyPiece() {
  const toast = useToast();
  const copy = async () => {
    const now = tool.now();
    const ok = await copyText(ccfoliaSinner(currentOf(now), now)).then(
      () => true,
      () => false,
    );
    toast(
      ok
        ? { title: '已複製，到 CCFOLIA 房間按 Ctrl＋V', tone: 'success' }
        : { title: '瀏覽器不讓複製', tone: 'danger' },
    );
  };
  return (
    <Button variant="primary" icon={<ClipboardCopy />} data-testid="sheet-copy" onClick={copy}>
      複製成 CCFOLIA 棋子
    </Button>
  );
}

export function App() {
  const d: SheetDoc = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const c = currentOf(d);
  const views = useMemo(
    () => [
      { value: 'front', label: '正面', picture: () => frontPicture(d, c, bitmaps) },
      { value: 'back', label: '背面', picture: () => backPicture(d, c) },
    ],
    [d, c, bitmaps],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="sheet"
      name={S.name}
      title={nameOf(c)}
      usage={S.usage}
      tabs={[
        { value: 'basic', label: '基本', content: <BasicTab /> },
        { value: 'tactics', label: '戰術', content: <TacticsTab key={c.id} /> },
        { value: 'passives', label: '被動', content: <PassivesTab key={c.id} /> },
        { value: 'ego', label: 'E.G.O 與物品', content: <EgoTab key={c.id} /> },
      ]}
      views={views}
      files={files}
      bundle={{
        label: `${d.chars.length} 人的正面與背面（ZIP）`,
        pictures: () =>
          d.chars.flatMap((x, i) => {
            const n = `${i + 1}-${nameOf(x)}`;
            return [
              { name: `${n}-正面`, picture: frontPicture(d, x, bitmaps) },
              { name: `${n}-背面`, picture: backPicture(d, x) },
            ];
          }),
      }}
      below={<CopyPiece />}
      output={
        <Section title="CCFOLIA" persistKey="limbus-sheet:ccfolia">
          <F.Switch
            label="聊天面板也放效果的文字"
            hint="關掉的話只有骰子。"
            {...F.on('withText')}
          />
          <TextOutputPanel title="聊天面板" text={palette(c, d.withText)} />
        </Section>
      }
    />
  );
}
