/** 編輯一頁：標題、分類、內文，旁邊是資料表與封面 */
import { ArrowDown, ArrowUp, EllipsisVertical, Link2, Plus, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { AssetImageRef } from '@/core/assets';
import { faceRect } from '@/core/image/face';
import {
  Button,
  cn,
  Field,
  MenuButton,
  Section,
  Slider,
  SortableList,
  TextInput,
  useToast,
} from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EditorPop } from '@/ui/EditorBits';
import { FaceButton } from '@/ui/FaceButton';
import { BodyEditor } from './BodyEditor';
import { assets, useImageUrl } from './images';
import {
  cleanTitle,
  findTitle,
  type InfoRow,
  KIND_NAMES,
  KINDS,
  MAX,
  type Page,
  RATIOS,
  type Ratio,
  row,
  uid,
  type WikiDoc,
} from './model';
import { editPage, renamePage, tool } from './store';

const F = createDocFields(tool);
const pageOf = (d: WikiDoc, id: string) => d.pages.find((x) => x.id === id);
/** 綁到這一頁的欄位 */
const at = <V,>(id: string, get: (p: Page) => V, set: (p: Page, v: V) => void, none: V) => ({
  get: (d: WikiDoc): V => {
    const p = pageOf(d, id);
    return p ? get(p) : none;
  },
  set: (d: WikiDoc, v: V) => {
    const p = pageOf(d, id);
    if (!p) return;
    set(p, v);
    p.updated = Date.now();
  },
});

const RATIO_NAMES: Record<Ratio, string> = {
  auto: '原本的',
  '1': '正方',
  '3/4': '直 3:4',
  '4/3': '橫 4:3',
  '16/9': '橫 16:9',
};

export function PageEditor({ page }: { page: Page }) {
  return (
    <div className="grid min-w-0 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="flex min-w-0 flex-col gap-3">
        <Head page={page} />
        <BodyEditor key={page.id} page={page} />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <InfoPanel page={page} />
        <CoverPanel page={page} />
      </div>
    </div>
  );
}

function Head({ page }: { page: Page }) {
  const toast = useToast();
  const twin = tool.use((d) => {
    const other = findTitle(
      d.pages.filter((x) => x.id !== page.id),
      page.title,
    );
    return !!other;
  });
  const [title, setTitle] = useState(page.title);
  useEffect(() => setTitle(page.title), [page.title]);
  const done = () => {
    const n = renamePage(page.id, title);
    if (!cleanTitle(title).trim()) setTitle(page.title);
    if (n) toast({ title: `標題改好了，${n} 個連到這一頁的連結也一起改了`, tone: 'success' });
  };
  return (
    <section
      aria-label="標題與分類"
      className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-3"
    >
      <input
        aria-label="這一頁的標題"
        placeholder="這一頁的標題"
        value={title}
        maxLength={MAX.title}
        onChange={(e) => setTitle(cleanTitle(e.target.value))}
        onBlur={done}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur();
        }}
        className="h-10 w-full min-w-0 rounded-sm border border-transparent bg-transparent px-1.5 font-bold text-xl placeholder:text-muted hover:border-border-strong focus:border-border-strong focus:outline-none"
      />
      {twin ? (
        <p className="m-0 text-xs text-warning">
          還有另一頁也叫這個名字。[[{page.title}]] 會連到清單裡比較前面的那一頁。
        </p>
      ) : null}
      <div className="flex flex-wrap items-start gap-3">
        <div className="w-32">
          <F.Pick
            label="分類"
            {...at(
              page.id,
              (p) => p.kind,
              (p, v) => {
                p.kind = v;
              },
              'other',
            )}
            options={KINDS.map((k) => ({ value: k, label: KIND_NAMES[k] }))}
          />
        </div>
        <div className="min-w-48 flex-1">
          <TagField page={page} />
        </div>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        <F.Switch
          label="不公開"
          hint="匯出的網頁不會有這一頁"
          {...at(
            page.id,
            (p) => p.secret,
            (p, v) => {
              p.secret = v;
            },
            false,
          )}
        />
        <F.Switch
          label="自動目錄"
          hint="有兩個以上的標題時出現"
          {...at(
            page.id,
            (p) => p.toc,
            (p, v) => {
              p.toc = v;
            },
            true,
          )}
        />
      </div>
    </section>
  );
}

function TagField({ page }: { page: Page }) {
  const all = tool.use((d) => d.pages);
  const [text, setText] = useState('');
  const used = [...new Set(all.flatMap((x) => x.tags))].filter((t) => !page.tags.includes(t));
  const add = (raw: string) => {
    const list = raw
      .split(/[,，、\s#]+/)
      .map((t) => cleanTitle(t).slice(0, 30))
      .filter((t) => t && !page.tags.includes(t));
    if (list.length)
      editPage(page.id, (p) => {
        p.tags = [...new Set([...p.tags, ...list])].slice(0, MAX.tags);
      });
    setText('');
  };
  return (
    <Field label="標籤" hint={`按 Enter 加一個，最多 ${MAX.tags} 個`}>
      <div className="flex min-h-8 flex-wrap items-center gap-1.5 rounded-sm border border-border-strong bg-input px-1.5 py-1">
        {page.tags.map((t) => (
          <span
            key={t}
            className="flex items-center gap-0.5 rounded-sm bg-surface-3 py-0.5 pr-0.5 pl-2 text-sm"
          >
            {t}
            <button
              type="button"
              aria-label={`拿掉「${t}」`}
              className="rounded-sm p-0.5 text-muted hover:text-fg focus-visible:focus-ring [&_svg]:size-3.5"
              onClick={() =>
                editPage(page.id, (p) => {
                  p.tags = p.tags.filter((x) => x !== t);
                })
              }
            >
              <X />
            </button>
          </span>
        ))}
        <input
          aria-label="加標籤"
          list={`tags-${page.id}`}
          value={text}
          placeholder={page.tags.length ? '' : '主角、第一章…'}
          maxLength={100}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              add(text);
            }
            if (e.key === 'Backspace' && !text && page.tags.length)
              editPage(page.id, (p) => {
                p.tags.pop();
              });
          }}
          onBlur={() => add(text)}
          className="h-6 min-w-24 flex-1 bg-transparent text-sm focus:outline-none"
        />
        <datalist id={`tags-${page.id}`}>
          {used.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </div>
    </Field>
  );
}

/* ---------- 資料表 ---------- */

/** 資料表的內容裡插一個連結 */
function LinkButton({ onPick, self }: { onPick: (title: string) => void; self: string }) {
  const pages = tool.use((d) => d.pages);
  const [query, setQuery] = useState('');
  const found = pages.filter((x) => x.id !== self && x.title.includes(query.trim()));
  return (
    <EditorPop label="連到別的頁面" icon={<Link2 />}>
      {(close) => (
        <div className="flex flex-col gap-2">
          <TextInput
            autoFocus
            aria-label="找一頁"
            placeholder="找一頁"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <ul className="max-h-60 overflow-y-auto">
            {found.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  className="w-full truncate rounded-sm px-2 py-1.5 text-left hover:bg-surface-3 focus-visible:focus-ring"
                  onClick={() => {
                    onPick(x.title);
                    setQuery('');
                    close();
                  }}
                >
                  {x.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </EditorPop>
  );
}

const cellInput =
  'min-w-0 rounded-sm border border-transparent bg-transparent px-1.5 text-sm hover:border-border-strong focus:border-border-strong focus:bg-input focus:outline-none placeholder:text-muted';

function InfoPanel({ page }: { page: Page }) {
  const { info, id } = page;
  const setRows = (on: (rows: InfoRow[]) => void) => editPage(id, (p) => on(p.info.rows));
  const add = (r: InfoRow) => {
    editPage(id, (p) => {
      p.info.rows.push(r);
      p.info.on = true;
    });
  };
  const full = info.rows.length >= MAX.rows;
  const put = (rid: string, part: Partial<InfoRow>) =>
    setRows((rows) => {
      const r = rows.find((x) => x.id === rid);
      if (r) Object.assign(r, part);
    });
  const move = (from: number, to: number) =>
    setRows((rows) => {
      const [r] = rows.splice(from, 1);
      if (r) rows.splice(to, 0, r);
    });
  return (
    <Section
      title="資料表"
      persistKey="lore-wiki:info"
      summary={info.on ? `${info.rows.length} 列` : '不放'}
    >
      <div className="flex flex-col gap-3">
        <F.Switch
          label="放資料表"
          {...at(
            id,
            (p) => p.info.on,
            (p, v) => {
              p.info.on = v;
            },
            false,
          )}
        />
        {info.on ? (
          <>
            <DocImage
              assets={assets}
              value={info.image}
              library="item"
              onChange={(v) =>
                editPage(id, (p) => {
                  p.info.image = v;
                })
              }
            />
            {info.image ? <Face page={page} image={info.image} /> : null}
            <div className="flex flex-col gap-1">
              <SortableList
                aria-label="資料表的列"
                items={info.rows}
                getId={(r) => r.id}
                handleOnly
                onMove={move}
                onMoveStart={tool.gesture.begin}
                onMoveEnd={tool.gesture.commit}
                empty={<p className="m-0 text-sm text-muted">還沒有資料。</p>}
                renderItem={(r, { index: i }) => (
                  <div className="flex min-w-0 items-start gap-1 py-1">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <input
                        aria-label={`第 ${i + 1} 列的名稱`}
                        placeholder={r.kind === 'head' ? '小標題' : '名稱'}
                        value={r.label}
                        maxLength={100}
                        onFocus={tool.gesture.begin}
                        onBlur={tool.gesture.commit}
                        onChange={(e) => put(r.id, { label: e.target.value })}
                        className={cn(
                          cellInput,
                          'h-7 font-bold',
                          r.kind === 'head' ? 'bg-surface-3 text-center' : 'text-muted',
                        )}
                      />
                      {r.kind === 'head' ? null : (
                        <textarea
                          aria-label={`${r.label || `第 ${i + 1} 列`}的內容`}
                          placeholder="內容"
                          value={r.value}
                          rows={Math.min(
                            8,
                            r.value
                              .split('\n')
                              .reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 20)), 0),
                          )}
                          maxLength={MAX.text}
                          onFocus={tool.gesture.begin}
                          onBlur={tool.gesture.commit}
                          onChange={(e) => put(r.id, { value: e.target.value })}
                          className={cn(cellInput, 'resize-none border-border py-1 leading-normal')}
                        />
                      )}
                    </div>
                    <span className="flex shrink-0 items-center">
                      {r.kind === 'head' ? null : (
                        <LinkButton
                          self={id}
                          onPick={(t) =>
                            put(r.id, { value: `${r.value}${r.value ? '、' : ''}[[${t}]]` })
                          }
                        />
                      )}
                      <MenuButton
                        variant="ghost"
                        label=""
                        icon={<EllipsisVertical />}
                        title="這一列"
                        menuLabel={`第 ${i + 1} 列`}
                        align="end"
                        items={[
                          {
                            label: '往上',
                            icon: <ArrowUp />,
                            disabled: i === 0,
                            onSelect: () => move(i, i - 1),
                          },
                          {
                            label: '往下',
                            icon: <ArrowDown />,
                            disabled: i === info.rows.length - 1,
                            onSelect: () => move(i, i + 1),
                          },
                          {
                            label: '一般（名稱＋內容）',
                            disabled: r.kind === 'row',
                            onSelect: () => put(r.id, { kind: 'row' }),
                          },
                          {
                            label: '內容佔整列',
                            disabled: r.kind === 'wide',
                            onSelect: () => put(r.id, { kind: 'wide' }),
                          },
                          {
                            label: '小標題',
                            disabled: r.kind === 'head',
                            onSelect: () => put(r.id, { kind: 'head' }),
                          },
                          {
                            label: '刪掉這一列',
                            icon: <X />,
                            onSelect: () =>
                              setRows((rows) => {
                                rows.splice(i, 1);
                              }),
                          },
                        ]}
                      />
                    </span>
                  </div>
                )}
              />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" icon={<Plus />} disabled={full} onClick={() => add(row(''))}>
                  加一列
                </Button>
                <Button
                  size="sm"
                  disabled={full}
                  onClick={() => add({ id: uid('r'), kind: 'head', label: '', value: '' })}
                >
                  加小標題
                </Button>
              </div>
              <p className="m-0 text-xs text-muted">
                沒寫內容的列不會出現。內容可以用 [[頁面]] 連結、||遮字||。
              </p>
            </div>
            <Section title="資料表的樣子" defaultOpen={false} persistKey="lore-wiki:info-look">
              <div className="flex flex-col gap-3">
                <F.Text
                  label="標題列"
                  placeholder={page.title}
                  maxLength={100}
                  {...at(
                    id,
                    (p) => p.info.title,
                    (p, v) => {
                      p.info.title = v;
                    },
                    '',
                  )}
                />
                <F.Text
                  label="標題列的小字"
                  placeholder="讀音、外文名"
                  maxLength={100}
                  {...at(
                    id,
                    (p) => p.info.sub,
                    (p, v) => {
                      p.info.sub = v;
                    },
                    '',
                  )}
                />
                <F.Text
                  label="圖片的說明"
                  maxLength={200}
                  {...at(
                    id,
                    (p) => p.info.caption,
                    (p, v) => {
                      p.info.caption = v;
                    },
                    '',
                  )}
                />
                <Field label="標題列的顏色" layout="inline">
                  <Button
                    size="sm"
                    pressed={!info.head}
                    onClick={() =>
                      editPage(id, (p) => {
                        p.info.head = p.info.head ? '' : '#5b6472';
                      })
                    }
                  >
                    跟著樣式
                  </Button>
                </Field>
                {info.head ? (
                  <F.Color
                    label="自訂顏色"
                    {...at(
                      id,
                      (p) => p.info.head,
                      (p, v) => {
                        p.info.head = v;
                      },
                      '#5b6472',
                    )}
                  />
                ) : null}
                <F.Seg
                  label="放在哪裡"
                  {...at(
                    id,
                    (p) => p.info.side,
                    (p, v) => {
                      p.info.side = v;
                    },
                    'right' as Page['info']['side'],
                  )}
                  options={[
                    { value: 'right', label: '右邊' },
                    { value: 'left', label: '左邊' },
                    { value: 'top', label: '最上面' },
                  ]}
                />
                <F.Pick
                  label="圖片的比例"
                  {...at(
                    id,
                    (p) => p.info.ratio,
                    (p, v) => {
                      p.info.ratio = v;
                    },
                    'auto' as Ratio,
                  )}
                  options={RATIOS.map((r) => ({ value: r, label: RATIO_NAMES[r] }))}
                />
                <F.Slide
                  label="名稱欄的寬度"
                  min={20}
                  max={60}
                  unit="%"
                  {...at(
                    id,
                    (p) => p.info.labelWidth,
                    (p, v) => {
                      p.info.labelWidth = v;
                    },
                    34,
                  )}
                />
              </div>
            </Section>
          </>
        ) : null}
      </div>
    </Section>
  );
}

/** 大頭照的取景：在小圖上點臉的位置 */
function Face({ page, image }: { page: Page; image: AssetImageRef }) {
  const url = useImageUrl(image.id);
  const drag = useRef(false);
  const { faceX, faceY, faceZoom } = page.info;
  const set = (on: (p: Page) => void) => editPage(page.id, on);
  const spot = `${faceX}% ${faceY}%`;
  if (!url) return null;
  const move = (e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    /* 按的地方放到正中間：取景框的大小跟著放大倍率 */
    const side = Math.min(b.width, b.height) / faceZoom;
    const on = (v: number, size: number) =>
      size - side < 1
        ? 50
        : Math.round(Math.min(1, Math.max(0, (v - side / 2) / (size - side))) * 100);
    set((p) => {
      p.info.faceX = on(e.clientX - b.left, b.width);
      p.info.faceY = on(e.clientY - b.top, b.height);
    });
  };
  return (
    <div className="flex items-center gap-3">
      <div
        aria-hidden
        className="relative w-24 shrink-0 cursor-crosshair touch-none overflow-hidden rounded-sm border border-border bg-surface-2"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = true;
          tool.gesture.begin();
          move(e);
        }}
        onPointerMove={(e) => {
          if (drag.current) move(e);
        }}
        onPointerUp={() => {
          drag.current = false;
          tool.gesture.commit();
        }}
        onPointerCancel={() => {
          drag.current = false;
          tool.gesture.commit();
        }}
      >
        <img src={url} alt="" draggable={false} className="block w-full" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="flex items-center gap-2 text-sm">
          <span className="size-12 shrink-0 overflow-hidden rounded-full border border-border bg-surface-2">
            <img
              src={url}
              alt="大頭照"
              className="size-full object-cover"
              style={{
                objectPosition: spot,
                transform: `scale(${faceZoom})`,
                transformOrigin: spot,
              }}
            />
          </span>
          在左邊的圖上按臉的位置，清單與關係圖會用這個大頭照。
        </span>
        <FaceButton
          assets={assets}
          id={image.id}
          onFace={(face, size) =>
            set((p) => {
              /* 取景框是短邊 ÷ 倍率的正方形；位置是「還能移多少」的百分比 */
              const r = faceRect(face, size, 1);
              const at = (v: number, room: number) =>
                room < 1 ? 50 : Math.round((v / room) * 100);
              const zoom = Math.min(size.width, size.height) / r.width;
              p.info.faceZoom = Math.round(Math.min(5, Math.max(1, zoom)) * 10) / 10;
              p.info.faceX = at(r.x, size.width - r.width);
              p.info.faceY = at(r.y, size.height - r.height);
            })
          }
        />
        <Slider
          aria-label="大頭照放大"
          value={faceZoom}
          min={1}
          max={5}
          step={0.1}
          unit="倍"
          onChange={tool.gesture.live((v: number) =>
            set((p) => {
              p.info.faceZoom = v;
            }),
          )}
          onCommit={tool.gesture.commit}
        />
      </div>
    </div>
  );
}

/* ---------- 封面 ---------- */
function CoverPanel({ page }: { page: Page }) {
  const { id, cover } = page;
  const text = (
    label: string,
    key: 'small' | 'title' | 'sub',
    placeholder: string,
    max = 100,
  ): ReactNode => (
    <F.Text
      label={label}
      placeholder={placeholder}
      maxLength={max}
      {...at(
        id,
        (p) => p.cover[key],
        (p, v) => {
          p.cover[key] = v;
        },
        '',
      )}
    />
  );
  const slide = (
    label: string,
    key: 'dim' | 'height' | 'focus',
    min: number,
    max: number,
    unit: string,
  ) => (
    <F.Slide
      label={label}
      min={min}
      max={max}
      unit={unit}
      {...at(
        id,
        (p) => p.cover[key],
        (p, v) => {
          p.cover[key] = v;
        },
        min,
      )}
    />
  );
  return (
    <Section
      title="封面橫幅"
      persistKey="lore-wiki:cover"
      defaultOpen={false}
      summary={cover.on ? '有' : '不放'}
    >
      <div className="flex flex-col gap-3">
        <F.Switch
          label="放封面"
          {...at(
            id,
            (p) => p.cover.on,
            (p, v) => {
              p.cover.on = v;
            },
            false,
          )}
        />
        {cover.on ? (
          <>
            <DocImage
              assets={assets}
              value={cover.image}
              library="photo"
              onChange={(v) =>
                editPage(id, (p) => {
                  p.cover.image = v;
                })
              }
            />
            {text('上面的小字', 'small', '一句引言')}
            {text('大字', 'title', page.title)}
            {text('副標題', 'sub', '頭銜、出處', 200)}
            {slide('高度', 'height', 120, 480, 'px')}
            {cover.image ? (
              <>
                {slide('看圖的上下哪裡', 'focus', 0, 100, '%')}
                {slide('壓暗', 'dim', 0, 90, '%')}
              </>
            ) : null}
          </>
        ) : null}
      </div>
    </Section>
  );
}
