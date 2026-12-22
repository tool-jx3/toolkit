/** 「地圖」分頁：作業裡的地圖（加入、切換、改名、排序、刪掉）與目前這張的格子。 */
import { GripVertical, Move, Scan, Trash2 } from 'lucide-react';
import {
  Button,
  Field,
  FieldRow,
  IconButton,
  ImageDrop,
  NumberInput,
  Section,
  Segmented,
  Select,
  Slider,
  SortableList,
  TextInput,
  Toggle,
  useConfirm,
} from '@/ui';
import { IMAGE_ACCEPT, moveMap, openMap, removeMap } from './actions';
import { tidyGrid } from './cells';
import { GRID_KINDS, GRID_MAX, GRID_MIN, type GridKind, type MapDoc, NAME_MAX } from './model';
import { edit, editMap, gesture, patchView, useDoc, useView } from './store';
import { S } from './strings';
import { useAddMaps } from './useAddMaps';

function MapRow({ map, current }: { map: MapDoc; current: boolean }) {
  const confirm = useConfirm();
  const name = map.name || S.maps.namePlaceholder;
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span data-drag-handle className="shrink-0 cursor-grab touch-none text-muted" aria-hidden>
        <GripVertical className="size-4" />
      </span>
      <button
        type="button"
        className="min-w-0 flex-1 truncate rounded-sm text-left text-sm text-fg outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
        onClick={() => openMap(map.id)}
        aria-label={S.maps.open(name)}
        aria-current={current || undefined}
        data-testid="map-open"
      >
        {name}
        <span className="block truncate text-xs text-muted tabular-nums">
          {S.maps.size(map.image.width, map.image.height)}
        </span>
      </button>
      {current ? <span className="shrink-0 text-xs text-accent">{S.maps.current}</span> : null}
      <IconButton
        size="sm"
        variant="ghost"
        label={S.maps.remove(name)}
        icon={<Trash2 />}
        onClick={async () => {
          if (
            await confirm({
              title: S.maps.removeTitle(name),
              description: S.maps.removeDesc,
              confirmLabel: S.maps.removeOk,
              danger: true,
            })
          )
            removeMap(map.id);
        }}
      />
    </div>
  );
}

function MapList({ map }: { map: MapDoc | undefined }) {
  const maps = useDoc((s) => s.data.maps);
  const add = useAddMaps();
  return (
    <Section title={S.maps.title} persistKey="reveal-map:maps">
      {maps.length ? (
        <SortableList
          items={maps}
          getId={(m) => m.id}
          onMove={moveMap}
          mode="drop"
          handleOnly
          selectedId={map?.id ?? null}
          aria-label={S.maps.list}
          renderItem={(m) => <MapRow map={m} current={m.id === map?.id} />}
        />
      ) : null}
      {map ? (
        <Field label={S.maps.name}>
          <TextInput
            value={map.name}
            maxLength={NAME_MAX}
            placeholder={S.maps.namePlaceholder}
            onFocus={gesture.begin}
            onBlur={gesture.commit}
            onChange={(e) => {
              const { value } = e.currentTarget;
              editMap((m) => {
                m.name = value;
              }, map.id);
            }}
            data-testid="map-name"
          />
        </Field>
      ) : null}
      {maps.length ? (
        <ImageDrop multiple compact accept={IMAGE_ACCEPT} label={S.maps.add} onFiles={add} />
      ) : (
        <p className="m-0 text-xs text-muted">{S.maps.none}</p>
      )}
    </Section>
  );
}

function GridSection({ map }: { map: MapDoc }) {
  const play = useDoc((s) => s.data.play);
  const tool = useView((s) => s.data.tool);
  const gmGrid = useView((s) => s.data.gmGrid);
  const boxCells = useView((s) => s.data.boxCells);
  const g = map.grid;
  const long = Math.max(map.image.width, map.image.height);
  const setSize = (v: number) =>
    editMap((m) => {
      m.grid.size = v;
    });
  return (
    <Section
      title={S.grid.title}
      persistKey="reveal-map:grid"
      summary={S.grid.summary(S.grid.kindShort[g.kind], Math.round(g.size * 100) / 100)}
    >
      <Field label={S.grid.kind}>
        <Segmented<GridKind>
          size="sm"
          fullWidth
          value={g.kind}
          onValueChange={(v) =>
            editMap((m) => {
              m.grid = tidyGrid({ ...m.grid, kind: v });
            })
          }
          options={GRID_KINDS.map((k) => ({
            value: k,
            label: S.grid.kindShort[k],
            ariaLabel: S.grid.kinds[k],
          }))}
        />
      </Field>
      <Field label={S.grid.size} hint={g.kind === 'square' ? undefined : S.grid.sizeHint}>
        <Slider
          value={g.size}
          onChange={gesture.live(setSize)}
          onCommit={gesture.commit}
          min={GRID_MIN}
          max={Math.min(GRID_MAX, Math.max(100, Math.round(long / 6)))}
          inputMin={GRID_MIN}
          inputMax={GRID_MAX}
          step={0.5}
          precision={2}
          unit="px"
        />
      </Field>
      <FieldRow columns={3}>
        <Field label={S.grid.across}>
          <NumberInput
            value={Math.round((map.image.width / g.size) * 100) / 100}
            min={1}
            max={Math.floor(map.image.width / GRID_MIN)}
            step={1}
            precision={2}
            onChange={gesture.live((n: number) =>
              setSize(
                Math.min(
                  GRID_MAX,
                  Math.max(GRID_MIN, Math.round((map.image.width / n) * 100) / 100),
                ),
              ),
            )}
            onCommit={gesture.commit}
            data-testid="grid-across"
          />
        </Field>
        {(['x', 'y'] as const).map((axis) => (
          <Field key={axis} label={S.grid[axis]}>
            <NumberInput
              value={g[axis]}
              min={-GRID_MAX}
              max={GRID_MAX}
              step={1}
              precision={2}
              unit="px"
              onChange={gesture.live((n: number) =>
                editMap((m) => {
                  m.grid[axis] = n;
                }),
              )}
              onCommit={gesture.commit}
            />
          </Field>
        ))}
      </FieldRow>
      <div className="flex flex-wrap items-end gap-2">
        <Button
          size="sm"
          icon={<Move />}
          pressed={tool === 'align'}
          onClick={() => patchView({ tool: tool === 'align' ? 'cells' : 'align' })}
          data-testid="tool-align"
        >
          {S.grid.drag}
        </Button>
        {g.kind === 'square' ? (
          <>
            <Button
              size="sm"
              icon={<Scan />}
              pressed={tool === 'box'}
              onClick={() => patchView({ tool: tool === 'box' ? 'cells' : 'box' })}
              title={S.grid.boxHint}
              data-testid="tool-box"
            >
              {S.grid.box}
            </Button>
            {tool === 'box' ? (
              <div className="w-28">
                <NumberInput
                  aria-label={S.grid.boxCells}
                  value={boxCells}
                  min={1}
                  max={20}
                  step={1}
                  unit="格"
                  onChange={(n) => patchView({ boxCells: n })}
                />
              </div>
            ) : null}
          </>
        ) : null}
      </div>
      <Field label={S.grid.show} layout="inline">
        <Toggle checked={gmGrid} onCheckedChange={(v) => patchView({ gmGrid: v })} />
      </Field>
      <FieldRow columns={2}>
        <Field label={S.grid.unit}>
          <NumberInput
            value={play.unit}
            min={0.01}
            max={10_000}
            step={1}
            precision={2}
            onChange={gesture.live((n: number) =>
              edit((d) => {
                d.play.unit = n;
              }),
            )}
            onCommit={gesture.commit}
          />
        </Field>
        <Field label={S.grid.unitName}>
          <TextInput
            value={play.unitName}
            maxLength={12}
            onFocus={gesture.begin}
            onBlur={gesture.commit}
            onChange={(e) => {
              const { value } = e.currentTarget;
              edit((d) => {
                d.play.unitName = value;
              });
            }}
          />
        </Field>
      </FieldRow>
      {g.kind === 'square' ? (
        <Field label={S.grid.distance}>
          <Select
            value={play.distance}
            onValueChange={(v) =>
              edit((d) => {
                d.play.distance = v;
              })
            }
            options={(['chebyshev', 'round', 'manhattan', 'ceil', 'floor'] as const).map((v) => ({
              value: v,
              label: S.grid.distances[v],
            }))}
          />
        </Field>
      ) : null}
    </Section>
  );
}

export function MapsTab({ map }: { map: MapDoc | undefined }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <MapList map={map} />
      {map ? <GridSection map={map} /> : null}
    </div>
  );
}
