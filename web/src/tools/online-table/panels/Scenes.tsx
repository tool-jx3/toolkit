/** 地圖與場景（只有 GM） */
import { Eraser, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Button,
  Checkbox,
  ColorField,
  cn,
  Field,
  FieldRow,
  IconButton,
  NumberInput,
  Section,
  TextInput,
  useConfirm,
} from '@/ui';
import { uid } from '../chance';
import { useFileUrl } from '../files';
import { GROUNDS } from '../maps';
import { MAX_COLS, MAX_ROWS } from '../model';
import { PictureField } from '../picture';
import { act, useSession } from '../session';
import { Empty, Panel } from './common';

export function ScenesPanel() {
  const { map } = useSession((s) => s.tables.meta);
  const scenes = useSession((s) => s.tables.scenes);
  const [name, setName] = useState('');
  const [withPieces, setWithPieces] = useState(false);
  const confirm = useConfirm();
  const set = (v: Record<string, unknown>) => act({ k: 'meta', id: 'map', v });
  const list = Object.values(scenes).sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
  return (
    <Panel>
      <Section title="地圖" defaultOpen persistKey="online-table:map">
        <fieldset className="m-0 grid grid-cols-4 gap-1.5 border-0 p-0" aria-label="內建的地圖">
          {Object.entries(GROUNDS).map(([id, g]) => (
            <GroundButton
              key={id}
              id={`map:${id}`}
              label={g.label}
              on={map.image === `map:${id}`}
              onPick={() => set({ image: `map:${id}` })}
            />
          ))}
        </fieldset>
        <Field label="用自己的地圖">
          <PictureField
            label="地圖"
            value={map.image.startsWith('a:') ? map.image : ''}
            maxSide={2600}
            onChange={(image) => set({ image })}
          />
        </Field>
        <FieldRow columns={2}>
          <Field label="橫的格數">
            <NumberInput
              value={map.cols}
              min={3}
              max={MAX_COLS}
              onChange={() => {}}
              onCommit={(cols) => set({ cols })}
            />
          </Field>
          <Field label="直的格數">
            <NumberInput
              value={map.rows}
              min={3}
              max={MAX_ROWS}
              onChange={() => {}}
              onCommit={(rows) => set({ rows })}
            />
          </Field>
        </FieldRow>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Checkbox checked={map.grid} onCheckedChange={(grid) => set({ grid })} label="格線" />
          <Checkbox
            checked={map.coords}
            onCheckedChange={(coords) => set({ coords })}
            label="座標"
          />
        </div>
        <FieldRow columns={2}>
          <Field label="格線與座標的顏色">
            <ColorField value={map.gridColor} onChange={(gridColor) => set({ gridColor })} />
          </Field>
          <Field label="桌子的顏色">
            <ColorField value={map.back} onChange={(back) => set({ back })} />
          </Field>
        </FieldRow>
      </Section>
      <Section
        title="場景"
        defaultOpen
        persistKey="online-table:scenes"
        summary={`${list.length} 個`}
      >
        <p className="m-0 text-text-muted">
          把現在的地圖、遮罩、範圍、牌子、畫的線存成一個場景，之後一按就換過去。
        </p>
        <div className="flex gap-1.5">
          <TextInput
            className="min-w-0 flex-1"
            aria-label="場景的名字"
            placeholder="酒館一樓"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
          />
          <Button
            icon={<Save />}
            onClick={() => {
              act({
                k: 'scene',
                do: 'save',
                id: uid(),
                name: name.trim() || `場景 ${list.length + 1}`,
                pieces: withPieces,
              });
              setName('');
            }}
            data-testid="save-scene"
          >
            存成場景
          </Button>
        </div>
        <Checkbox checked={withPieces} onCheckedChange={setWithPieces} label="連棋子的位置一起存" />
        {list.length === 0 ? <Empty>還沒有場景。</Empty> : null}
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {list.map((s) => (
            <li
              key={s.id}
              className="flex items-center gap-1.5 rounded-sm border border-border bg-surface-2 p-1.5 pl-3"
            >
              <span className="min-w-0 flex-1 truncate">
                {s.name}
                {s.pieces ? <span className="text-xs text-text-muted">（含棋子）</span> : null}
              </span>
              <Button size="sm" onClick={() => act({ k: 'scene', do: 'load', id: s.id })}>
                換到這裡
              </Button>
              <IconButton
                label={`用現在的桌面更新「${s.name}」`}
                icon={<Save />}
                size="sm"
                variant="ghost"
                onClick={() =>
                  act({ k: 'scene', do: 'save', id: s.id, name: s.name, pieces: s.pieces })
                }
              />
              <IconButton
                label={`刪掉「${s.name}」`}
                icon={<Trash2 />}
                size="sm"
                variant="ghost"
                onClick={async () => {
                  if (
                    await confirm({
                      title: `刪掉場景「${s.name}」？`,
                      confirmLabel: '刪掉',
                      danger: true,
                    })
                  )
                    act({ k: 'scene', do: 'del', id: s.id });
                }}
              />
            </li>
          ))}
        </ul>
      </Section>
      <Section title="清掉" defaultOpen={false} persistKey="online-table:clear">
        <div className="flex flex-wrap gap-2">
          <Button icon={<Eraser />} onClick={() => act({ k: 'erase', what: 'lines' })}>
            所有畫的線
          </Button>
          <Button icon={<Eraser />} onClick={() => act({ k: 'erase', what: 'areas' })}>
            所有範圍
          </Button>
        </div>
      </Section>
    </Panel>
  );
}
function GroundButton({
  id,
  label,
  on,
  onPick,
}: {
  id: string;
  label: string;
  on: boolean;
  onPick: () => void;
}) {
  const url = useFileUrl(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        'flex flex-col overflow-hidden rounded-sm border-2 text-xs',
        on ? 'border-accent' : 'border-border hover:border-border-strong',
      )}
      onClick={onPick}
    >
      <span
        className="block h-10 w-full bg-surface-2 bg-cover bg-center"
        style={{ backgroundImage: url ? `url(${url})` : undefined }}
      />
      <span className="w-full truncate py-0.5">{label}</span>
    </button>
  );
}
