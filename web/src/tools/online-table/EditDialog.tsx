/** 新增或編輯一筆：棋子、範圍、遮罩、牌子、切入、自訂表。按「存」才送出；改舊的只送有改到的欄位 */

import { Plus, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { toBcdice } from '@/core/rolltable';
import {
  Button,
  Checkbox,
  ColorField,
  Dialog,
  Field,
  FieldRow,
  IconButton,
  NumberInput,
  Section,
  Segmented,
  Select,
  Slider,
  TextArea,
  TextInput,
  Toggle,
  useConfirm,
} from '@/ui';
import { MyTablesButton } from '@/ui/MyTablesButton';
import { OptionalNumberInput } from '@/ui/OptionalNumberInput';
import { uid } from './chance';
import {
  AREA_SHAPES,
  type Area,
  blank,
  type Cover,
  CUTIN_SPOTS,
  type Cutin,
  type DiceTable,
  type EditableName,
  type Note,
  type Piece,
  type Tables,
} from './model';
import { PictureField, SoundField } from './picture';
import { act, request, useMe, useSession } from './session';
import { S } from './strings';
import { type DialogState, openDialog, useBoard } from './ui';

type Kind = 'pieces' | 'areas' | 'covers' | 'notes' | 'cutins' | 'dice';
type Edit = Extract<DialogState, { kind: 'edit' }>;
const TITLE: Record<Kind, string> = {
  pieces: '棋子',
  areas: '範圍',
  covers: '遮罩與箱子',
  notes: '牌子',
  cutins: '切入',
  dice: '自訂表',
};
const PIECE_COLORS = [
  '#3b82c4',
  '#c4473b',
  '#3b9c5a',
  '#b8862d',
  '#7a55c4',
  '#c4559b',
  '#3a9aa8',
  '#5d6673',
];

function starting(e: Edit, t: Tables, me: string, gm: boolean): Record<string, unknown> {
  const old = e.id ? t[e.table][e.id] : null;
  if (old) return { ...old };
  const base = { ...blank(e.table), ...(e.at ?? {}) } as Record<string, unknown>;
  if (e.table === 'pieces') {
    base.color = PIECE_COLORS[Object.keys(t.pieces).length % PIECE_COLORS.length];
    base.name = '';
    base.owner = gm ? '' : me;
    if (!e.at) {
      const { camera } = useBoard.getState();
      Object.assign(base, { x: Math.round(camera.cx), y: Math.round(camera.cy) });
    }
  } else if (!e.at && 'x' in base) {
    const { camera } = useBoard.getState();
    Object.assign(base, { x: Math.round(camera.cx), y: Math.round(camera.cy) });
  }
  if (e.table === 'dice')
    Object.assign(base, {
      name: '',
      text: '遭遇表\n1D6\n1:什麼都沒有\n2:一隻貓\n3:陷阱\n4:商人\n5:敵人\n6:寶箱',
    });
  if (e.table === 'cutins') base.name = '';
  return base;
}

export function EditDialog({ edit }: { edit: Edit }) {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const gm = me.role === 'gm';
  const table = edit.table as Kind;
  const [first] = useState(() => starting(edit, t, me.id, gm));
  const [v, setV] = useState(first);
  const confirm = useConfirm();
  const set = (patch: Record<string, unknown>) => setV((o) => ({ ...o, ...patch }));
  const changed = Object.keys(v).filter((k) => v[k] !== first[k]);
  const close = () => openDialog(null);
  const save = () => {
    const out = edit.id ? Object.fromEntries(changed.map((k) => [k, v[k]])) : { ...v };
    delete out.id;
    if (
      'name' in out &&
      !String(out.name).trim() &&
      (table === 'pieces' || table === 'cutins' || table === 'dice')
    )
      out.name = TITLE[table];
    if (Object.keys(out).length)
      act({ k: 'put', table: edit.table as EditableName, id: edit.id ?? uid(), v: out });
    close();
  };
  return (
    <Dialog
      open
      size="md"
      title={`${edit.id ? '編輯' : '新增'}${TITLE[table]}`}
      onOpenChange={async (open) => {
        if (open) return;
        if (
          changed.length &&
          edit.id &&
          !(await confirm({
            title: '不存就離開？',
            description: '剛才改的內容會不見。',
            confirmLabel: '不存',
            danger: true,
          }))
        )
          return;
        close();
      }}
      footer={
        <>
          {edit.id ? (
            <Button
              variant="danger"
              icon={<Trash2 />}
              className="mr-auto"
              onClick={() => {
                act({ k: 'del', table: edit.table, id: edit.id! });
                useBoard.setState({ picked: null });
                close();
              }}
            >
              刪除
            </Button>
          ) : null}
          <Button onClick={close}>取消</Button>
          <Button variant="primary" onClick={save} data-testid="save-row">
            {edit.id ? '存' : '新增'}
          </Button>
        </>
      }
    >
      {/* 按 Enter 就存（多行的欄位除外） */}
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <button type="submit" hidden aria-hidden tabIndex={-1} />
        {table === 'pieces' ? (
          <PieceForm v={v as unknown as Piece} set={set} gm={gm} isNew={!edit.id} />
        ) : null}
        {table === 'areas' ? <AreaForm v={v as unknown as Area} set={set} /> : null}
        {table === 'covers' ? <CoverForm v={v as unknown as Cover} set={set} /> : null}
        {table === 'notes' ? <NoteForm v={v as unknown as Note} set={set} gm={gm} /> : null}
        {table === 'cutins' ? (
          <CutinForm
            v={v as unknown as Cutin}
            set={set}
            saved={edit.id !== null && changed.length === 0}
          />
        ) : null}
        {table === 'dice' ? <TableForm v={v as unknown as DiceTable} set={set} /> : null}
      </form>
    </Dialog>
  );
}
type Set = (patch: Record<string, unknown>) => void;

function Rows<T>({
  list,
  add,
  onChange,
  label,
  children,
  max,
}: {
  list: readonly T[];
  add: T;
  onChange: (next: T[]) => void;
  label: string;
  children: (row: T, set: (v: Partial<T>) => void, i: number) => ReactNode;
  max: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {list.map((row, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 每列都是受控的輸入欄，順序就是身分
        <div key={i} className="flex items-center gap-1.5">
          {children(row, (v) => onChange(list.map((o, j) => (j === i ? { ...o, ...v } : o))), i)}
          <IconButton
            label={`刪掉第 ${i + 1} 個${label}`}
            icon={<Trash2 />}
            size="sm"
            variant="ghost"
            onClick={() => onChange(list.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      <Button
        size="sm"
        icon={<Plus />}
        className="self-start"
        disabled={list.length >= max}
        onClick={() => onChange([...list, add])}
      >
        加{label}
      </Button>
    </div>
  );
}

function PieceForm({ v, set, gm, isNew }: { v: Piece; set: Set; gm: boolean; isNew: boolean }) {
  const members = useSession((s) => s.tables.members);
  const me = useMe();
  return (
    <>
      <FieldRow columns={2}>
        <Field label="名字">
          <TextInput
            value={v.name}
            maxLength={40}
            placeholder="棋子"
            onChange={(e) => set({ name: e.target.value })}
            data-testid="piece-name"
          />
        </Field>
        <Field label="大小" hint="佔幾格">
          <NumberInput
            value={v.size}
            min={0.25}
            max={12}
            step={0.5}
            precision={2}
            unit="格"
            onChange={(size) => set({ size })}
          />
        </Field>
      </FieldRow>
      <Field label="棋子的圖">
        <PictureField
          label="棋子的圖"
          value={v.image}
          maxSide={900}
          onChange={(image) => set({ image })}
        />
      </Field>
      <FieldRow columns={2}>
        <Field label="代表色">
          <ColorField
            value={v.color}
            swatches={PIECE_COLORS}
            onChange={(color) => set({ color })}
          />
        </Field>
        <Field label="先攻" hint="空白＝不列入先攻表">
          <OptionalNumberInput value={v.init} onChange={(init) => set({ init })} />
        </Field>
      </FieldRow>
      <Section title="數值（HP、MP…）" defaultOpen persistKey="online-table:stats">
        <Rows
          list={v.stats}
          add={{ name: v.stats.length ? '' : 'HP', now: 10, max: 10 }}
          label="數值"
          max={20}
          onChange={(stats) => set({ stats })}
        >
          {(s, put) => (
            <>
              <TextInput
                className="min-w-0 flex-1"
                aria-label="數值的名稱"
                value={s.name}
                maxLength={20}
                onChange={(e) => put({ name: e.target.value })}
              />
              <NumberInput
                className="w-24"
                aria-label={`${s.name}現在`}
                value={s.now}
                onChange={(now) => put({ now })}
              />
              <span aria-hidden>／</span>
              <OptionalNumberInput
                className="w-24"
                aria-label={`${s.name}上限`}
                placeholder="沒有"
                value={s.max}
                onChange={(max) => put({ max })}
              />
            </>
          )}
        </Rows>
        <Toggle
          checked={v.shy}
          onCheckedChange={(shy) => set({ shy })}
          label="數值只給 GM 和擁有的人看"
        />
      </Section>
      <Section
        title="立繪與差分"
        defaultOpen={false}
        persistKey="online-table:stand"
        summary={v.stand || v.faces.length ? '有' : '沒有'}
      >
        <Field label="說話時的立繪" hint="沒有放就用棋子的圖">
          <PictureField label="立繪" value={v.stand} onChange={(stand) => set({ stand })} />
        </Field>
        <Field label="站的位置" hint="0＝不顯示，1 最左，12 最右">
          <Slider value={v.spot} min={0} max={12} step={1} onChange={(spot) => set({ spot })} />
        </Field>
        <Rows
          list={v.faces}
          add={{ label: '', image: '' }}
          label="差分"
          max={30}
          onChange={(faces) => set({ faces })}
        >
          {(f, put) => (
            <>
              <TextInput
                className="w-24"
                aria-label="差分的名稱"
                placeholder="笑"
                value={f.label}
                maxLength={20}
                onChange={(e) => put({ label: e.target.value.replace(/[\s@＠]/g, '') })}
              />
              <div className="min-w-0 flex-1">
                <PictureField
                  label={`差分「${f.label}」`}
                  value={f.image}
                  onChange={(image) => put({ image })}
                />
              </div>
            </>
          )}
        </Rows>
        <p className="m-0 text-sm text-muted">說話時句尾打 @笑，就會換成這個差分。</p>
      </Section>
      <Section
        title="參數與聊天面板"
        defaultOpen={false}
        persistKey="online-table:palette"
        summary={v.palette ? '有' : '沒有'}
      >
        <Rows
          list={v.params}
          add={{ name: '', value: '' }}
          label="參數"
          max={200}
          onChange={(params) => set({ params })}
        >
          {(p, put) => (
            <>
              <TextInput
                className="min-w-0 flex-1"
                aria-label="參數的名稱"
                placeholder="敏捷"
                value={p.name}
                maxLength={40}
                onChange={(e) => put({ name: e.target.value })}
              />
              <TextInput
                className="min-w-0 flex-1"
                aria-label={`${p.name}的值`}
                value={p.value}
                maxLength={400}
                onChange={(e) => put({ value: e.target.value })}
              />
            </>
          )}
        </Rows>
        <Field label="聊天面板" hint="一行一個指令。{敏捷} 會換成上面的參數或數值">
          <TextArea
            rows={6}
            className="font-mono"
            value={v.palette}
            maxLength={20000}
            placeholder={'CCB<={敏捷} 敏捷\n1D6+{傷害加值} 揮拳'}
            onChange={(e) => set({ palette: e.target.value })}
          />
        </Field>
      </Section>
      <Section title="其他" defaultOpen={false} persistKey="online-table:other">
        <FieldRow columns={2}>
          <Field label="誰的棋子">
            <Select
              value={v.owner || 'all'}
              onValueChange={(o) => set({ owner: o === 'all' ? '' : o })}
              options={[
                { value: 'all', label: '大家的' },
                ...Object.values(members)
                  .filter((m) => m.role !== 'watch' && (gm || m.id === me.id || m.id === v.owner))
                  .map((m) => ({
                    value: m.id,
                    label: m.id === me.id ? `${m.name}（我）` : m.name,
                  })),
              ]}
            />
          </Field>
          <Field label="先攻修正" hint="幫大家擲先攻時加上去">
            <NumberInput value={v.mod} onChange={(mod) => set({ mod })} />
          </Field>
        </FieldRow>
        <Field label="異常狀態" hint="用逗號分開，會顯示在棋子下面">
          <MarksInput value={v.marks} onChange={(marks) => set({ marks })} />
        </Field>
        <Field label="備註">
          <TextArea
            rows={3}
            value={v.note}
            maxLength={4000}
            onChange={(e) => set({ note: e.target.value })}
          />
        </Field>
        {gm ? (
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Checkbox
              checked={v.hidden}
              onCheckedChange={(hidden) => set({ hidden })}
              label="藏起來（只有 GM 看得到）"
            />
            <Checkbox
              checked={v.locked}
              onCheckedChange={(locked) => set({ locked })}
              label="鎖住不讓人動"
            />
          </div>
        ) : null}
        {isNew ? null : (
          <Field label="放在哪裡">
            <Segmented
              value={v.place}
              onValueChange={(place) => set({ place })}
              options={[
                { value: 'board', label: '桌面上' },
                { value: 'wait', label: '待機區' },
                { value: 'grave', label: '退場' },
              ]}
            />
          </Field>
        )}
      </Section>
    </>
  );
}
function MarksInput({
  value,
  onChange,
}: {
  value: readonly string[];
  onChange: (v: string[]) => void;
}) {
  const [text, setText] = useState(value.join('、'));
  return (
    <TextInput
      value={text}
      placeholder="中毒、倒地"
      onChange={(e) => {
        setText(e.target.value);
        onChange(
          e.target.value
            .split(/[、,，]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12),
        );
      }}
    />
  );
}

function AreaForm({ v, set }: { v: Area; set: Set }) {
  return (
    <>
      <Field label="形狀">
        <Select
          value={v.shape}
          onValueChange={(shape) => set({ shape })}
          options={AREA_SHAPES.map((s) => ({ value: s, label: S.areas[s] }))}
        />
      </Field>
      <FieldRow columns={2}>
        <Field
          label={
            v.shape === 'circle' || v.shape === 'diamond'
              ? '半徑'
              : v.shape === 'square'
                ? '中心到邊'
                : '長度'
          }
        >
          <NumberInput
            value={v.size}
            min={0.5}
            max={40}
            step={0.5}
            precision={1}
            unit="格"
            onChange={(size) => set({ size })}
          />
        </Field>
        {v.shape === 'line' ? (
          <Field label="寬">
            <NumberInput
              value={v.wide}
              min={0.25}
              max={20}
              step={0.5}
              precision={2}
              unit="格"
              onChange={(wide) => set({ wide })}
            />
          </Field>
        ) : (
          <Field label="剩幾輪" hint="0＝一直都在">
            <NumberInput
              value={v.rounds}
              min={0}
              max={999}
              onChange={(rounds) => set({ rounds })}
            />
          </Field>
        )}
      </FieldRow>
      {v.shape === 'circle' || v.shape === 'diamond' ? null : (
        <Field label="方向">
          <Slider
            value={v.rot}
            min={-180}
            max={180}
            step={5}
            unit="°"
            onChange={(rot) => set({ rot })}
          />
        </Field>
      )}
      <FieldRow columns={2}>
        <Field label="名字">
          <TextInput
            value={v.name}
            maxLength={40}
            placeholder="火球術"
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>
        <Field label="顏色">
          <ColorField value={v.color} onChange={(color) => set({ color })} />
        </Field>
      </FieldRow>
    </>
  );
}
function CoverForm({ v, set }: { v: Cover; set: Set }) {
  return (
    <>
      <Field label="種類">
        <Segmented
          value={v.mask ? 'mask' : 'block'}
          onValueChange={(k) =>
            set({ mask: k === 'mask', tall: k === 'block' && v.tall === 0 ? 1 : v.tall })
          }
          options={[
            { value: 'mask', label: '遮罩（蓋住底下）' },
            { value: 'block', label: '箱子、牆' },
          ]}
        />
      </Field>
      <FieldRow columns={3}>
        <Field label="寬">
          <NumberInput
            value={v.w}
            min={0.25}
            max={60}
            step={1}
            precision={2}
            unit="格"
            onChange={(w) => set({ w })}
          />
        </Field>
        <Field label="長">
          <NumberInput
            value={v.h}
            min={0.25}
            max={60}
            step={1}
            precision={2}
            unit="格"
            onChange={(h) => set({ h })}
          />
        </Field>
        <Field label="高" hint="立體時">
          <NumberInput
            value={v.tall}
            min={0}
            max={12}
            step={0.5}
            precision={2}
            unit="格"
            onChange={(tall) => set({ tall })}
          />
        </Field>
      </FieldRow>
      <FieldRow columns={2}>
        <Field label="名字" hint={v.mask ? '玩家看不到名字' : undefined}>
          <TextInput
            value={v.name}
            maxLength={40}
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>
        <Field label="顏色">
          <ColorField value={v.color} onChange={(color) => set({ color })} />
        </Field>
      </FieldRow>
      {v.mask ? (
        <Toggle
          checked={v.open}
          onCheckedChange={(open) => set({ open })}
          label="打開（玩家看得到底下）"
        />
      ) : null}
    </>
  );
}
function NoteForm({ v, set, gm }: { v: Note; set: Set; gm: boolean }) {
  return (
    <>
      <Field label="寫在牌子上的字">
        <TextArea
          rows={3}
          value={v.text}
          maxLength={1000}
          onChange={(e) => set({ text: e.target.value })}
          data-testid="note-text"
        />
      </Field>
      <Field label="圖">
        <PictureField label="牌子的圖" value={v.image} onChange={(image) => set({ image })} />
      </Field>
      <FieldRow columns={3}>
        <Field label="寬">
          <NumberInput
            value={v.w}
            min={0.5}
            max={30}
            step={0.5}
            precision={1}
            unit="格"
            onChange={(w) => set({ w })}
          />
        </Field>
        <Field label="長">
          <NumberInput
            value={v.h}
            min={0.5}
            max={30}
            step={0.5}
            precision={1}
            unit="格"
            onChange={(h) => set({ h })}
          />
        </Field>
        <Field label="顏色">
          <ColorField value={v.color} onChange={(color) => set({ color })} />
        </Field>
      </FieldRow>
      <Toggle
        checked={v.open}
        onCheckedChange={(open) => set({ open })}
        label="翻開（關掉時玩家只看得到背面）"
      />
      {v.open ? null : (
        <Field label="背面寫的字">
          <TextInput
            value={v.back}
            maxLength={1000}
            placeholder={S.board.closed}
            onChange={(e) => set({ back: e.target.value })}
          />
        </Field>
      )}
      {gm ? (
        <Checkbox
          checked={v.hidden}
          onCheckedChange={(hidden) => set({ hidden })}
          label="藏起來（只有 GM 看得到）"
        />
      ) : null}
    </>
  );
}
function CutinForm({ v, set, saved }: { v: Cutin; set: Set; saved: boolean }) {
  return (
    <>
      <Field label="圖">
        <PictureField label="切入的圖" value={v.image} onChange={(image) => set({ image })} />
      </Field>
      <Field label="大字">
        <TextInput
          value={v.text}
          maxLength={200}
          placeholder="大成功！"
          onChange={(e) => set({ text: e.target.value })}
        />
      </Field>
      <FieldRow columns={2}>
        <Field label="位置">
          <Select
            value={v.spot}
            onValueChange={(spot) => set({ spot })}
            options={CUTIN_SPOTS.map((s) => ({ value: s, label: S.spots[s] }))}
          />
        </Field>
        <Field label="播幾秒">
          <NumberInput
            value={v.seconds}
            min={0.5}
            max={60}
            step={0.5}
            precision={1}
            unit="秒"
            onChange={(seconds) => set({ seconds })}
          />
        </Field>
      </FieldRow>
      <Field label="音效">
        <SoundField label="切入的音效" value={v.sound} onChange={(sound) => set({ sound })} />
      </Field>
      {v.sound ? (
        <Field label="音量">
          <Slider
            value={v.volume}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={(volume) => set({ volume })}
          />
        </Field>
      ) : null}
      <FieldRow columns={2}>
        <Field label="名字">
          <TextInput
            value={v.name}
            maxLength={40}
            placeholder="切入"
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>
        <Field label="說話時自動播" hint="有人說的話以這幾個字結尾就播">
          <TextInput
            value={v.cue}
            maxLength={60}
            placeholder="看招！"
            onChange={(e) => set({ cue: e.target.value })}
          />
        </Field>
      </FieldRow>
      {saved ? <Button onClick={() => request({ t: 'cutin', id: v.id })}>播給大家看</Button> : null}
    </>
  );
}
function TableForm({ v, set }: { v: DiceTable; set: Set }) {
  return (
    <>
      <MyTablesButton
        tool="online-table"
        does="名字、指令與內容會換成那張表。"
        onPick={(t) =>
          set({
            name: t.name.slice(0, 40),
            cmd: t.name.replace(/\s/g, '').slice(0, 20),
            text: toBcdice(t).slice(0, 20000),
          })
        }
      />
      <FieldRow columns={2}>
        <Field label="名字">
          <TextInput
            value={v.name}
            maxLength={40}
            placeholder="遭遇表"
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>
        <Field label="指令" hint="在聊天欄打這幾個字就會擲">
          <TextInput
            value={v.cmd}
            maxLength={20}
            placeholder="遭遇"
            onChange={(e) => set({ cmd: e.target.value.trim() })}
          />
        </Field>
      </FieldRow>
      <Field label="內容" hint="第一行是名稱，第二行是骰子，接著一行一個結果">
        <TextArea
          rows={9}
          className="font-mono"
          value={v.text}
          maxLength={20000}
          onChange={(e) => set({ text: e.target.value })}
        />
      </Field>
    </>
  );
}
