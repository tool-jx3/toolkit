/**
 * 選取的部件的屬性（規格 F50～F59）：名稱、位置與大小、堆疊順序、鎖定、一開始顯示、備忘，與每一種部件自己的設定。
 * 多選時：對齊、等間隔、一起往前往後、翻轉、複本、刪除。
 */
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ImagePlus,
  Scissors,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { formatBytes, pickFiles } from '@/core/files';
import {
  Button,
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
  useToast,
} from '@/ui';
import { MyPicsButton } from '@/ui/MyPicsButton';
import { type AlignMode, alignItems, distributeItems, setRect, setZ, updateItem } from './actions';
import { openCutout } from './CutoutDialog';
import { frameHole, ruleText } from './draw/items';
import { mapSceneFromSlot, replaceItemImage, setSlotImage } from './imageActions';
import { IMAGE_ACCEPT, IMAGE_WARN_BYTES } from './images';
import {
  CARD_STYLES,
  FONT_IDS,
  FRAME_STYLES,
  type Item,
  LIMITS,
  LOCK_MODES,
  type LockMode,
  PAPER_TONES,
  RULE_STYLES,
  SCENE_SCOPES,
  type SceneScope,
  SLOT_STYLES,
} from './model';
import { SelectionActions } from './SelectionBar';
import { gesture, useDoc, useView } from './store';
import { S } from './strings';

/** 文字欄：聚焦到離開算一步 */
function Text({
  value,
  max,
  onChange,
  multiline,
  ...rest
}: {
  value: string;
  max: number;
  onChange: (v: string) => void;
  multiline?: boolean;
  'aria-label'?: string;
}) {
  const props = {
    value,
    maxLength: max,
    onFocus: gesture.begin,
    onBlur: gesture.commit,
    ...rest,
  };
  return multiline ? (
    <TextArea {...props} rows={4} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <TextInput {...props} onChange={(e) => onChange(e.target.value)} />
  );
}

const up = (id: string, recipe: (it: Item) => void) => updateItem(id, recipe);

function Common({ it }: { it: Item }) {
  const keepRatio = useView((s) => s.data.keepRatio);
  const patch = useView((s) => s.patch);
  const band = S.zBands.find((b) => b.z === it.z);
  const rect = (r: Partial<{ x: number; y: number; width: number; height: number }>) => {
    const cur = { x: it.x, y: it.y, width: it.width, height: it.height, ...r };
    if (keepRatio && (r.width !== undefined || r.height !== undefined) && it.width && it.height) {
      if (r.width !== undefined)
        cur.height = Math.max(1, Math.round((r.width * it.height) / it.width));
      else if (r.height !== undefined)
        cur.width = Math.max(1, Math.round((r.height * it.width) / it.height));
    }
    setRect(it.id, cur);
  };
  const live = gesture.live;
  return (
    <>
      <Field label={S.insp.name}>
        <Text
          value={it.name}
          max={LIMITS.name}
          onChange={(v) =>
            up(it.id, (x) => {
              x.name = v;
            })
          }
        />
      </Field>
      <Field label={S.insp.pos} hint={S.insp.px(it.width, it.height)}>
        <FieldRow columns={4}>
          <Field label={S.insp.x}>
            <NumberInput
              size="sm"
              value={it.x}
              step={1}
              min={-400}
              max={400}
              onChange={live((v) => rect({ x: v }))}
              onCommit={gesture.commit}
            />
          </Field>
          <Field label={S.insp.y}>
            <NumberInput
              size="sm"
              value={it.y}
              step={1}
              min={-400}
              max={400}
              onChange={live((v) => rect({ y: v }))}
              onCommit={gesture.commit}
            />
          </Field>
          <Field label={S.insp.w}>
            <NumberInput
              size="sm"
              value={it.width}
              step={1}
              min={1}
              max={400}
              onChange={live((v) => rect({ width: v }))}
              onCommit={gesture.commit}
            />
          </Field>
          <Field label={S.insp.h}>
            <NumberInput
              size="sm"
              value={it.height}
              step={1}
              min={1}
              max={400}
              onChange={live((v) => rect({ height: v }))}
              onCommit={gesture.commit}
            />
          </Field>
        </FieldRow>
      </Field>
      <Field label={S.insp.keepRatio} layout="inline">
        <Toggle checked={keepRatio} onCheckedChange={(v) => patch({ keepRatio: v })} />
      </Field>
      <FieldRow columns={2}>
        <Field label={S.insp.zBand}>
          <Select
            size="sm"
            value={band ? String(band.z) : 'custom'}
            onValueChange={(v) => {
              if (v !== 'custom') setZ([it.id], Number(v));
            }}
            options={[
              ...S.zBands.map((b) => ({ value: String(b.z), label: b.label })),
              ...(band ? [] : [{ value: 'custom', label: S.zCustom(it.z) }]),
            ]}
          />
        </Field>
        <Field label={S.insp.zNum} hint={S.insp.zHint}>
          <NumberInput
            size="sm"
            value={it.z}
            min={0}
            max={200}
            step={1}
            onChange={live((v) => setZ([it.id], v))}
            onCommit={gesture.commit}
          />
        </Field>
      </FieldRow>
      <Field label={S.insp.lock} hint={S.insp.lockHint}>
        <Select<LockMode>
          size="sm"
          value={it.lock}
          onValueChange={(v) =>
            up(it.id, (x) => {
              x.lock = v;
            })
          }
          options={LOCK_MODES.map((m) => ({ value: m, label: S.locks[m] }))}
        />
      </Field>
      <Field label={S.insp.scope} hint={S.insp.scopeHint}>
        <Select<SceneScope>
          size="sm"
          value={it.sceneScope}
          onValueChange={(v) =>
            up(it.id, (x) => {
              x.sceneScope = v;
            })
          }
          options={SCENE_SCOPES.map((m) => ({ value: m, label: S.scopes[m] }))}
        />
      </Field>
      <Field label={S.insp.active} layout="inline" hint={S.insp.activeHint}>
        <Toggle
          checked={it.active}
          onCheckedChange={(v) =>
            up(it.id, (x) => {
              x.active = v;
            })
          }
        />
      </Field>
    </>
  );
}

function Memo({ it }: { it: Item }) {
  if (it.kind === 'rules') return null;
  return (
    <Field label={S.insp.memo} hint={S.insp.memoHint}>
      <Text
        multiline
        value={it.memo}
        max={LIMITS.memo}
        onChange={(v) =>
          up(it.id, (x) => {
            x.memo = v;
          })
        }
      />
    </Field>
  );
}

function ImagePickButton({
  label,
  onFile,
  icon,
}: {
  label: string;
  onFile: (f: File) => Promise<unknown>;
  icon?: ReactNode;
}) {
  const toast = useToast();
  const use = async (f: File | undefined) => {
    if (!f) return;
    try {
      await onFile(f);
    } catch {
      toast({ title: S.toast.imagesFailed(f.name), tone: 'danger' });
    }
  };
  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        icon={icon ?? <ImagePlus />}
        onClick={async () => use((await pickFiles({ accept: IMAGE_ACCEPT }))[0])}
      >
        {label}
      </Button>
      <MyPicsButton accept={IMAGE_ACCEPT} onFile={(f) => void use(f)} />
    </>
  );
}

function KindFields({ it }: { it: Item }) {
  const room = useDoc((s) => s.data.room);
  const confirm = useConfirm();
  const toast = useToast();
  const live = gesture.live;
  switch (it.kind) {
    case 'frame': {
      const h = frameHole(it, room, 24);
      return (
        <Section title={S.insp.frame.title} persistKey="room-layout:insp-frame">
          <Field label={S.insp.frame.style}>
            <Select
              size="sm"
              value={it.style}
              onValueChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'frame') x.style = v;
                })
              }
              options={FRAME_STYLES.map((s) => ({ value: s, label: S.frameStyles[s] }))}
            />
          </Field>
          <Field
            label={`${S.insp.frame.hole}（${room.fieldWidth}×${room.fieldHeight}）`}
            layout="inline"
          >
            <Toggle
              checked={it.hole}
              onCheckedChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'frame') x.hole = v;
                })
              }
            />
          </Field>
          {it.hole ? (
            <p className="font-mono text-xs text-muted" data-testid="frame-hole">
              {S.insp.frame.holeInfo(h.x, h.y, h.width, h.height)}
            </p>
          ) : null}
          <Field label={S.insp.frame.folio} layout="inline">
            <Toggle
              checked={it.folio}
              onCheckedChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'frame') x.folio = v;
                })
              }
            />
          </Field>
          <Field label={S.insp.frame.folioTop} hidden={!it.folio}>
            <Text
              value={it.folioTop}
              max={LIMITS.folio}
              onChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'frame') x.folioTop = v;
                })
              }
            />
          </Field>
          <Field label={S.insp.frame.folioBottom} hidden={!it.folio}>
            <Text
              value={it.folioBottom}
              max={LIMITS.folio}
              onChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'frame') x.folioBottom = v;
                })
              }
            />
          </Field>
        </Section>
      );
    }
    case 'title':
      return (
        <Section title={S.insp.titleSec.title} persistKey="room-layout:insp-title">
          <Field label={S.insp.titleSec.text}>
            <Text
              value={it.text}
              max={LIMITS.text}
              onChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'title') x.text = v;
                })
              }
            />
          </Field>
          <Field label={S.insp.titleSec.sub}>
            <Text
              value={it.sub}
              max={LIMITS.sub}
              onChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'title') x.sub = v;
                })
              }
            />
          </Field>
          <Field label={S.insp.titleSec.font}>
            <Select
              size="sm"
              value={it.font}
              onValueChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'title') x.font = v;
                })
              }
              options={FONT_IDS.map((f) => ({ value: f, label: S.fonts[f] }))}
            />
          </Field>
          <Field label={S.insp.titleSec.align}>
            <Segmented
              size="sm"
              value={it.align}
              onValueChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'title') x.align = v;
                })
              }
              options={(['left', 'center', 'right'] as const).map((a) => ({
                value: a,
                label: S.insp.titleSec.aligns[a],
              }))}
            />
          </Field>
          <Field label={S.insp.titleSec.tracking}>
            <Slider
              value={it.tracking}
              min={0}
              max={20}
              step={1}
              unit="px"
              onChange={live((v) =>
                up(it.id, (x) => {
                  if (x.kind === 'title') x.tracking = v;
                }),
              )}
              onCommit={gesture.commit}
            />
          </Field>
          <Field label={S.insp.titleSec.vertical} layout="inline">
            <Toggle
              checked={it.vertical}
              onCheckedChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'title') x.vertical = v;
                })
              }
            />
          </Field>
          <Field label={S.insp.titleSec.shadow} layout="inline">
            <Toggle
              checked={it.shadow}
              onCheckedChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'title') x.shadow = v;
                })
              }
            />
          </Field>
          <Field label={S.insp.titleSec.stroke} layout="inline">
            <Toggle
              checked={it.stroke}
              onCheckedChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'title') x.stroke = v;
                })
              }
            />
          </Field>
        </Section>
      );
    case 'rules':
      return (
        <Section title={S.insp.rules.title} persistKey="room-layout:insp-rules">
          <FieldRow columns={2}>
            <Field label={S.insp.rules.lang}>
              <Segmented
                size="sm"
                value={it.lang}
                onValueChange={(v) =>
                  up(it.id, (x) => {
                    if (x.kind === 'rules') x.lang = v;
                  })
                }
                options={[
                  { value: 'en', label: S.rules.lang.en },
                  { value: 'zh', label: S.rules.lang.zh },
                ]}
              />
            </Field>
            <Field label={S.insp.rules.style}>
              <Select
                size="sm"
                value={it.style}
                onValueChange={(v) =>
                  up(it.id, (x) => {
                    if (x.kind === 'rules') x.style = v;
                  })
                }
                options={RULE_STYLES.map((s) => ({ value: s, label: S.rules.styles[s] }))}
              />
            </Field>
          </FieldRow>
          <Field label={S.insp.rules.vertical} layout="inline">
            <Toggle
              checked={it.vertical}
              onCheckedChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'rules') x.vertical = v;
                })
              }
            />
          </Field>
          <ul className="flex flex-col gap-3" data-testid="rule-list">
            {it.rules.map((r, i) => {
              const label = ruleText(it, r.key, r.label);
              return (
                <li key={r.key} className="flex flex-col gap-1 rounded-md border border-border p-2">
                  <Field label={S.insp.rules.enabled(label)} layout="inline">
                    <Toggle
                      checked={r.enabled}
                      onCheckedChange={(v) =>
                        up(it.id, (x) => {
                          if (x.kind === 'rules') x.rules[i].enabled = v;
                        })
                      }
                    />
                  </Field>
                  <Field label={S.insp.rules.label}>
                    <Text
                      value={r.label}
                      max={LIMITS.label}
                      aria-label={`${label}：${S.insp.rules.label}`}
                      onChange={(v) =>
                        up(it.id, (x) => {
                          if (x.kind === 'rules') x.rules[i].label = v;
                        })
                      }
                    />
                  </Field>
                  <Field label={S.insp.rules.memo}>
                    <Text
                      multiline
                      value={r.memo}
                      max={LIMITS.memo}
                      aria-label={`${label}：${S.insp.rules.memo}`}
                      onChange={(v) =>
                        up(it.id, (x) => {
                          if (x.kind === 'rules') x.rules[i].memo = v;
                        })
                      }
                    />
                  </Field>
                </li>
              );
            })}
          </ul>
        </Section>
      );
    case 'memo':
      return (
        <Section title={S.insp.memoSec.title} persistKey="room-layout:insp-memo">
          <Field label={S.insp.memoSec.guide}>
            <Text
              value={it.guide}
              max={LIMITS.label}
              onChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'memo') x.guide = v;
                })
              }
            />
          </Field>
        </Section>
      );
    case 'card':
      return (
        <Section title={S.insp.card.title} persistKey="room-layout:insp-card">
          <Field label={S.insp.card.style}>
            <Select
              size="sm"
              value={it.style}
              onValueChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'card') x.style = v;
                })
              }
              options={CARD_STYLES.map((s) => ({ value: s, label: S.cardStyles[s] }))}
            />
          </Field>
          <Field label={S.insp.card.label}>
            <Text
              value={it.label}
              max={LIMITS.label}
              onChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'card') x.label = v;
                })
              }
            />
          </Field>
          <Field label={S.insp.card.sub}>
            <Text
              multiline
              value={it.sub}
              max={LIMITS.sub}
              onChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'card') x.sub = v;
                })
              }
            />
          </Field>
          <Field label={S.insp.card.opacity}>
            <Slider
              value={Math.round(it.opacity * 100)}
              min={15}
              max={100}
              unit="%"
              onChange={live((v) =>
                up(it.id, (x) => {
                  if (x.kind === 'card') x.opacity = v / 100;
                }),
              )}
              onCommit={gesture.commit}
            />
          </Field>
          <Field label={S.insp.card.radius}>
            <Slider
              value={it.radius}
              min={0}
              max={24}
              unit="px"
              onChange={live((v) =>
                up(it.id, (x) => {
                  if (x.kind === 'card') x.radius = v;
                }),
              )}
              onCommit={gesture.commit}
            />
          </Field>
        </Section>
      );
    case 'standee':
      return (
        <Section title={S.insp.standee.title} persistKey="room-layout:insp-standee">
          <FieldRow columns={2}>
            <Field label={S.insp.standee.tag}>
              <Text
                value={it.tag}
                max={LIMITS.label}
                onChange={(v) =>
                  up(it.id, (x) => {
                    if (x.kind === 'standee') x.tag = v;
                  })
                }
              />
            </Field>
            <Field label={S.insp.standee.sub}>
              <Text
                value={it.sub}
                max={LIMITS.label}
                onChange={(v) =>
                  up(it.id, (x) => {
                    if (x.kind === 'standee') x.sub = v;
                  })
                }
              />
            </Field>
          </FieldRow>
          <Field label={S.insp.standee.style}>
            <Segmented
              size="sm"
              value={it.style}
              onValueChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'standee') x.style = v;
                })
              }
              options={SLOT_STYLES.map((s) => ({ value: s, label: S.slotStyles[s] }))}
            />
          </Field>
        </Section>
      );
    case 'mapSlot':
      return (
        <Section title={S.insp.map.title} persistKey="room-layout:insp-map">
          <Field label={S.insp.map.label}>
            <Text
              value={it.label}
              max={LIMITS.label}
              onChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'mapSlot') x.label = v;
                })
              }
            />
          </Field>
          <Field label={S.insp.map.image}>
            <div className="flex flex-wrap items-center gap-2">
              <ImagePickButton label={S.insp.map.choose} onFile={(f) => setSlotImage(it.id, f)} />
              {it.image ? (
                <>
                  <span className="min-w-0 truncate text-xs text-muted">{it.image.name}</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (mapSceneFromSlot(it.id))
                        toast({ title: S.insp.map.toSceneDone, tone: 'success' });
                    }}
                  >
                    {S.insp.map.toScene}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 />}
                    onClick={() =>
                      up(it.id, (x) => {
                        if (x.kind === 'mapSlot') x.image = null;
                      })
                    }
                  >
                    {S.insp.map.clear}
                  </Button>
                </>
              ) : null}
            </div>
          </Field>
        </Section>
      );
    case 'polaroid':
      return (
        <Section title={S.insp.polaroid.title} persistKey="room-layout:insp-polaroid">
          <Field label={S.insp.polaroid.tone}>
            <Segmented
              size="sm"
              value={it.tone}
              onValueChange={(v) =>
                up(it.id, (x) => {
                  if (x.kind === 'polaroid') x.tone = v;
                })
              }
              options={PAPER_TONES.map((t) => ({ value: t, label: S.tones[t] }))}
            />
          </Field>
          <FieldRow columns={2}>
            <Field label={S.insp.polaroid.caption}>
              <Text
                value={it.caption}
                max={LIMITS.label}
                onChange={(v) =>
                  up(it.id, (x) => {
                    if (x.kind === 'polaroid') x.caption = v;
                  })
                }
              />
            </Field>
            <Field label={S.insp.polaroid.date}>
              <Text
                value={it.date}
                max={LIMITS.label}
                onChange={(v) =>
                  up(it.id, (x) => {
                    if (x.kind === 'polaroid') x.date = v;
                  })
                }
              />
            </Field>
          </FieldRow>
          <Field label={S.insp.polaroid.tilt}>
            <Slider
              value={it.tilt}
              min={-6}
              max={6}
              unit="°"
              onChange={live((v) =>
                up(it.id, (x) => {
                  if (x.kind === 'polaroid') x.tilt = v;
                }),
              )}
              onCommit={gesture.commit}
            />
          </Field>
          <Field label={S.insp.polaroid.image}>
            <div className="flex flex-wrap items-center gap-2">
              <ImagePickButton
                label={S.insp.polaroid.choose}
                onFile={(f) => setSlotImage(it.id, f)}
              />
              {it.image ? (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Trash2 />}
                  onClick={() =>
                    up(it.id, (x) => {
                      if (x.kind === 'polaroid') x.image = null;
                    })
                  }
                >
                  {S.insp.polaroid.clear}
                </Button>
              ) : null}
            </div>
          </Field>
        </Section>
      );
    case 'image': {
      const ref = it.edited ?? it.image;
      return (
        <Section title={S.insp.image.title} persistKey="room-layout:insp-image">
          <p className="flex flex-wrap gap-2 text-xs text-muted" data-testid="image-info">
            <span>{S.insp.image.info(ref.width, ref.height, formatBytes(ref.bytes))}</span>
            {it.image.apng && !it.edited ? (
              <span className="text-success">{S.insp.image.apng}</span>
            ) : null}
            {it.edited ? <span className="text-accent">{S.insp.image.cut}</span> : null}
            {ref.bytes >= IMAGE_WARN_BYTES ? (
              <span className="text-warning">{S.insp.image.big}</span>
            ) : null}
          </p>
          <Field label={S.insp.image.opacity}>
            <Slider
              value={Math.round(it.opacity * 100)}
              min={0}
              max={100}
              unit="%"
              onChange={live((v) =>
                up(it.id, (x) => {
                  if (x.kind === 'image') x.opacity = v / 100;
                }),
              )}
              onCommit={gesture.commit}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              icon={<Scissors />}
              data-testid="open-cutout"
              onClick={async () => {
                if (it.image.apng && !it.edited) {
                  const ok = await confirm({
                    title: S.cutout.apngConfirmTitle,
                    description: S.cutout.apngConfirmDesc,
                    confirmLabel: S.cutout.apngConfirm,
                  });
                  if (!ok) return;
                }
                openCutout(it.id);
              }}
            >
              {S.insp.image.cutout}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<Undo2 />}
              disabled={!it.edited}
              onClick={() =>
                up(it.id, (x) => {
                  if (x.kind === 'image') x.edited = null;
                })
              }
            >
              {S.insp.image.resetCut}
            </Button>
            <ImagePickButton
              label={S.insp.image.replace}
              onFile={(f) => replaceItemImage(it.id, f)}
            />
          </div>
        </Section>
      );
    }
  }
}

const ALIGN_ICONS: Record<AlignMode, ReactNode> = {
  left: <AlignStartVertical />,
  centerX: <AlignCenterVertical />,
  right: <AlignEndVertical />,
  top: <AlignStartHorizontal />,
  centerY: <AlignCenterHorizontal />,
  bottom: <AlignEndHorizontal />,
};

function Multi({ ids }: { ids: string[] }) {
  return (
    <Section title={S.sel.many(ids.length)} persistKey="room-layout:insp-multi">
      <Field label={S.sel.align} hint={S.sel.distributeHint}>
        <div className="flex flex-wrap gap-1">
          {(Object.keys(ALIGN_ICONS) as AlignMode[]).map((m) => (
            <IconButton
              key={m}
              size="sm"
              variant="secondary"
              label={S.sel.aligns[m]}
              icon={ALIGN_ICONS[m]}
              onClick={() => alignItems(ids, m)}
            />
          ))}
          <Button
            size="sm"
            variant="secondary"
            disabled={ids.length < 3}
            onClick={() => distributeItems(ids, 'h')}
          >
            {S.sel.distributeH}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={ids.length < 3}
            onClick={() => distributeItems(ids, 'v')}
          >
            {S.sel.distributeV}
          </Button>
        </div>
      </Field>
    </Section>
  );
}

export function Inspector() {
  const selected = useView((s) => s.data.selected);
  const items = useDoc((s) => s.data.items);
  const sel = items.filter((it) => selected.includes(it.id));
  if (!sel.length) return <p className="px-1 text-sm text-muted">{S.sel.none}</p>;
  if (sel.length > 1)
    return (
      <>
        <Multi ids={sel.map((it) => it.id)} />
        <SelectionActions />
      </>
    );
  const it = sel[0];
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="inspector" data-kind={it.kind}>
      <Section title={S.insp.title} persistKey="room-layout:insp-common">
        <Common it={it} />
        <Memo it={it} />
      </Section>
      <KindFields it={it} />
      <SelectionActions />
    </div>
  );
}
