/** 牌組、手牌 */
import { Eye, Hand, Layers, Plus, Shuffle, Table2, Trash2, Undo2, Users } from 'lucide-react';
import { useState } from 'react';
import {
  Button,
  Checkbox,
  ColorField,
  Dialog,
  Field,
  FieldRow,
  MenuButton,
  NumberInput,
  Select,
  TextArea,
  TextInput,
  useConfirm,
} from '@/ui';
import { CardFace } from '../board/Things';
import { uid } from '../chance';
import { act, useIsGm, useMe, useSession } from '../session';
import { openDialog, useBoard } from '../ui';
import { Empty, Heading, Panel } from './common';

export function CardsPanel() {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const gm = useIsGm();
  const confirm = useConfirm();
  const [count, setCount] = useState(1);
  const decks = Object.values(t.decks);
  const hand = Object.values(t.cards).filter((c) => c.hand === me.id);
  const others = Object.values(t.members).filter((m) => m.id !== me.id && m.role !== 'watch');
  const held = (id: string) => Object.values(t.cards).filter((c) => c.hand === id).length;
  /* 出牌放在畫面正中央，一次出好幾張時錯開 */
  const spot = () => {
    const { camera } = useBoard.getState();
    const n = Object.values(t.cards).filter((c) => c.hand === '').length % 6;
    return { x: camera.cx - 0.75 + n * 0.4, y: camera.cy - 1 + n * 0.2 };
  };
  return (
    <Panel>
      {gm ? (
        <Button
          variant="primary"
          icon={<Plus />}
          className="self-start"
          onClick={() => openDialog({ kind: 'deck' })}
          data-testid="add-deck"
        >
          放一副牌
        </Button>
      ) : null}
      <section className="flex flex-col gap-1.5">
        <Heading count={hand.length}>我的手牌</Heading>
        {hand.length === 0 ? <Empty>手上沒有牌。別人只看得到你有幾張。</Empty> : null}
        <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
          {hand.map((c) => (
            <li key={c.id} className="flex flex-col gap-1" data-testid="hand-card">
              <div className="relative flex aspect-[5/7] items-center justify-center overflow-hidden rounded-md border border-border-strong bg-white p-1 text-center text-[#1b1d22]">
                <CardFace card={{ open: true, color: c.color }} text={c.text} />
              </div>
              <MenuButton
                label="出牌"
                size="sm"
                className="w-full"
                items={[
                  {
                    label: '翻開放到桌上',
                    icon: <Eye />,
                    onSelect: () => {
                      act({ k: 'card', id: c.id, do: 'open' });
                      act({ k: 'card', id: c.id, do: 'table', ...spot() });
                    },
                  },
                  {
                    label: '蓋著放到桌上',
                    icon: <Table2 />,
                    onSelect: () => act({ k: 'card', id: c.id, do: 'table', ...spot() }),
                  },
                  {
                    label: '放進用過的牌',
                    icon: <Trash2 />,
                    onSelect: () => act({ k: 'card', id: c.id, do: 'used' }),
                  },
                  ...others.map((m) => ({
                    label: `給 ${m.name}`,
                    icon: <Users />,
                    onSelect: () => act({ k: 'card', id: c.id, do: 'give', who: m.id }),
                  })),
                ]}
              />
            </li>
          ))}
        </ul>
        {others.some((m) => held(m.id)) ? (
          <p className="m-0 text-sm text-text-muted">
            {others
              .filter((m) => held(m.id))
              .map((m) => `${m.name} ${held(m.id)} 張`)
              .join('、')}
          </p>
        ) : null}
      </section>
      <section className="flex flex-col gap-1.5">
        <Heading count={decks.length}>牌組</Heading>
        {decks.length === 0 ? (
          <Empty>{gm ? '還沒有牌組。撲克牌、塔羅牌、自己寫的牌都可以。' : 'GM 還沒放牌組。'}</Empty>
        ) : null}
        {decks.length ? (
          <Field label="一次抽幾張" layout="inline">
            <NumberInput className="w-20" value={count} min={1} max={20} onChange={setCount} />
          </Field>
        ) : null}
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {decks.map((d) => (
            <li
              key={d.id}
              className="flex flex-wrap items-center gap-1.5 rounded-sm border border-border bg-surface-2 p-2"
            >
              <span className="size-4 rounded-sm" style={{ background: d.color }} aria-hidden />
              <span className="min-w-0 flex-1 truncate font-bold">{d.name}</span>
              <span className="text-sm text-text-muted">剩 {d.left} 張</span>
              <span className="flex w-full flex-wrap gap-1.5">
                <Button
                  size="sm"
                  icon={<Hand />}
                  disabled={me.role === 'watch' || d.left < count}
                  onClick={() => act({ k: 'deck', do: 'draw', id: d.id, count, to: 'hand' })}
                  data-testid="draw"
                >
                  抽到手上
                </Button>
                <Button
                  size="sm"
                  icon={<Eye />}
                  disabled={me.role === 'watch' || d.left < count}
                  onClick={() => act({ k: 'deck', do: 'draw', id: d.id, count, to: 'table' })}
                >
                  翻到桌上
                </Button>
                {gm ? (
                  <MenuButton
                    label="整理"
                    size="sm"
                    items={[
                      {
                        label: `每個玩家發 ${count} 張`,
                        icon: <Users />,
                        onSelect: () => act({ k: 'deck', do: 'deal', id: d.id, count }),
                      },
                      {
                        label: '洗剩下的牌',
                        icon: <Shuffle />,
                        onSelect: () => act({ k: 'deck', do: 'mix', id: d.id }),
                      },
                      {
                        label: '全部收回來重洗',
                        icon: <Undo2 />,
                        onSelect: () => act({ k: 'deck', do: 'back', id: d.id }),
                      },
                      {
                        label: '拿掉這副牌',
                        icon: <Trash2 />,
                        onSelect: async () => {
                          if (
                            await confirm({
                              title: `拿掉「${d.name}」？`,
                              description: '大家手上和桌上的這副牌也會一起收走。',
                              confirmLabel: '拿掉',
                              danger: true,
                            })
                          )
                            act({ k: 'deck', do: 'del', id: d.id });
                        },
                      },
                    ]}
                  />
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Panel>
  );
}

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const POKER = ['♠', '♥', '♦', '♣'].flatMap((s) => RANKS.map((r) => s + r));
const MAJOR =
  '愚者 魔術師 女祭司 皇后 皇帝 教皇 戀人 戰車 力量 隱者 命運之輪 正義 吊人 死神 節制 惡魔 高塔 星星 月亮 太陽 審判 世界'.split(
    ' ',
  );
export const TAROT = MAJOR.map((n, i) => `${i} ${n}`);
type Preset = 'poker' | 'joker' | 'tarot' | 'own';
const PRESETS: Record<Preset, { label: string; name: string; cards: () => string[] }> = {
  poker: { label: '撲克牌 52 張', name: '撲克牌', cards: () => POKER },
  joker: {
    label: '撲克牌加 2 張鬼牌',
    name: '撲克牌',
    cards: () => [...POKER, '小鬼牌', '大鬼牌'],
  },
  tarot: { label: '塔羅牌大阿爾克那 22 張', name: '塔羅牌', cards: () => TAROT },
  own: { label: '自己寫', name: '牌組', cards: () => [] },
};
/** 一行一張；結尾寫 x3 就是同樣的三張 */
export function readCards(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .flatMap((l) => {
      const m = /^(.*\S)\s*[x×＊*]\s*(\d{1,3})$/i.exec(l);
      return m ? Array.from({ length: Math.min(200, Number(m[2])) }, () => m[1]!) : [l];
    })
    .slice(0, 600);
}

export function DeckDialog() {
  const [kind, setKind] = useState<Preset>('poker');
  const [name, setName] = useState('');
  const [color, setColor] = useState('#2f5d8a');
  const [text, setText] = useState('');
  const [mix, setMix] = useState(true);
  const cards = kind === 'own' ? readCards(text) : PRESETS[kind].cards();
  return (
    <Dialog
      open
      size="sm"
      title="放一副牌"
      onOpenChange={(open) => !open && openDialog(null)}
      footer={
        <Button
          variant="primary"
          icon={<Layers />}
          disabled={cards.length === 0}
          onClick={() => {
            act({
              k: 'deck',
              do: 'new',
              id: uid(),
              name: name.trim() || PRESETS[kind].name,
              color,
              cards,
              mix,
            });
            openDialog(null);
          }}
          data-testid="put-deck"
        >
          放進房間（{cards.length} 張）
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="種類">
          <Select
            value={kind}
            onValueChange={setKind}
            options={(Object.keys(PRESETS) as Preset[]).map((k) => ({
              value: k,
              label: PRESETS[k].label,
            }))}
          />
        </Field>
        {kind === 'own' ? (
          <Field label="一行一張" hint="同樣的牌寫成「攻擊 x3」">
            <TextArea
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={'攻擊 x3\n閃避 x2\n特殊事件：下雨了'}
            />
          </Field>
        ) : null}
        <FieldRow columns={2}>
          <Field label="名字">
            <TextInput
              value={name}
              placeholder={PRESETS[kind].name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="牌背的顏色">
            <ColorField value={color} onChange={setColor} />
          </Field>
        </FieldRow>
        <Checkbox checked={mix} onCheckedChange={setMix} label="先洗牌（關掉時第一行在最上面）" />
      </div>
    </Dialog>
  );
}
