/** 設定圖與 3D 模型：切開設定圖找矛盾、捏草模、和自己的模型比對。規格：docs/refactor/specs/sheet-model.md */
import { Crosshair, FlipHorizontal2, Search, Send, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { type AssetImageRef, addImageFile } from '@/core/assets';
import {
  Button,
  Chips,
  ExportPanel,
  Field,
  FileDrop,
  type IssueItem,
  IssueList,
  Notice,
  Section,
  StatGrid,
  Toggle,
  useToast,
} from '@/ui';
import { exportClipMovie } from '@/ui/clipMovie';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { ImageDrop } from '@/ui/ImageDrop';
import { PickList, pickedIndex } from '@/ui/PickList';
import { type PictureHandle, PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { useSendOver } from '@/ui/useSendOver';
import { alignModel, applyAligned, findYaw } from './align';
import { engine } from './engine';
import { dollkitZip, draftGlb, outlineCsv } from './exporting';
import {
  assets,
  fileIds,
  guessYaws,
  initialDoc,
  MAX_VIEWS,
  ownSheet,
  SHAPES,
  type SheetDoc,
  type SheetView,
  TURNS,
  tool,
  uid,
  viewsOf,
} from './model';
import { movieOf } from './movie';
import {
  anglesPicture,
  cutPicture,
  linesPicture,
  nameOfView,
  stillPicture,
  turnPicture,
} from './pictures';
import { covered, pierced } from './pierce';
import { cutSheet, measureAgain, type Sheet, sheetOf } from './plates';
import { ACCEPT, toGlb } from './reader';
import { type Found, marksOf, patch, useLive } from './session';
import { gapOf, nameOfYaw, wrap360 } from './space';
import { POSES, S, SOURCE_LABEL, TURN_LABEL } from './strings';
import { skinOf } from './subject';
import { useWork, type Work } from './useWork';
import { plateAt, Viewer } from './Viewer';

const F = createDocFields(tool);
const files = docAssets(tool, assets, fileIds);
/** 範例的視圖要改時，先複製成自己的一份 */
const own = (d: SheetDoc): SheetView[] => {
  if (!d.views.length) d.views = viewsOf(d).map((v) => ({ ...v, rect: { ...v.rect } }));
  return d.views;
};
const nameFor = (w: Work, id: string): string => {
  const p = w.plates.list.find((v) => v.view.id === id);
  return p ? nameOfView(p.view) : '';
};

/* ---------- 設定圖 ---------- */
const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => ({
  value: String(a),
  label: `${nameOfYaw(a)}（${a}°）`,
}));
function SheetDrop() {
  const toast = useToast();
  const mine = tool.use(ownSheet);
  const open = async (list: readonly File[]) => {
    const d = tool.now();
    const got: SheetView[] = [];
    let busy = false;
    const kept: { image: AssetImageRef; sheet: Sheet }[] = [];
    try {
      for (const file of list) {
        const { ref } = await addImageFile(assets, file, { maxSide: 4096 });
        const sheet = await sheetOf(ref.id, d.key, d.tolerance);
        busy ||= sheet.busy;
        kept.push({ image: ref, sheet });
      }
      for (const k of kept) got.push(...cutSheet(k.sheet, k.image, (n) => guessYaws(n)));
      if (!got.length) throw new Error('這張圖是空的。');
      /* 一張圖一個角度的：照全部的張數猜角度 */
      const yaws = guessYaws(got.length);
      const views = got.slice(0, MAX_VIEWS).map((v, i) => {
        const yaw = yaws[i] ?? 0;
        const s = kept.find((k) => k.image.id === v.image?.id)!.sheet;
        return { ...v, yaw, ...measureAgain(s, { ...v, yaw }) };
      });
      tool.edit((doc) => {
        doc.views = views;
        if (doc.source === 'sample') doc.source = 'draft';
      });
      patch({ picked: views[0]!.id, yaw: views[0]!.yaw, pitch: 0, pose: '' });
      toast(
        busy
          ? {
              title: '背景不是單一顏色，去不乾淨',
              description: '請換成白底或去背的圖，剪影才會準。',
              tone: 'warning',
            }
          : { title: `切出 ${views.length} 個角度，請確認每個角度對不對`, tone: 'success' },
      );
    } catch (e) {
      toast({
        title: '這張設定圖沒有放進來',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    }
  };
  return (
    <Section title="放設定圖" persistKey="sheet-model:drop">
      <ImageDrop
        label="拖放或貼上設定圖"
        aria-label="設定圖"
        hint="一張裡有好幾個角度，或一次選好幾張都可以。白底或去背，人和人之間要有空白。"
        multiple
        onFiles={(list) => open(list)}
      />
      {mine ? (
        <Button
          icon={<Undo2 />}
          onClick={() =>
            tool.edit((d) => {
              d.views = [];
            })
          }
        >
          換回範例設定圖
        </Button>
      ) : (
        <p className="m-0 text-sm text-muted">現在是本站做的範例八面圖。</p>
      )}
      <F.Switch label="去掉素色的背景" hint="已經去背的圖不受影響。" {...F.on('key')} />
      {tool.use((d) => d.key) && (
        <F.Slide
          label="去掉多少"
          hint="邊緣還有白邊就調大。白衣服被去掉就調小，或把背景改成淺灰色再放。"
          min={0}
          max={40}
          {...F.on('tolerance')}
        />
      )}
    </Section>
  );
}
function ViewList({ work }: { work: Work }) {
  const views = tool.use(viewsOf);
  const picked = useLive((s) => s.picked);
  const n = pickedIndex(views, picked);
  const v = views[n];
  const change = (fn: (v: SheetView) => void) =>
    tool.edit((d) => {
      const x = own(d)[n];
      if (x) fn(x);
    });
  const again = async () => {
    if (!v) return;
    const d = tool.now();
    const s = await sheetOf(v.image?.id ?? null, d.key, d.tolerance);
    const m = measureAgain(s, v);
    change((x) => Object.assign(x, m));
  };
  const field = (k: 'cx' | 'top' | 'foot') => ({
    get: (d: SheetDoc) => viewsOf(d)[n]?.[k] ?? 0,
    set: (d: SheetDoc, value: number) => {
      const x = own(d)[n];
      if (!x) return;
      if (k === 'top') x.top = Math.min(value, x.foot - 8);
      else if (k === 'foot') x.foot = Math.max(value, x.top + 8);
      else x.cx = value;
    },
  });
  const size = (v?.image ?? { width: 2880, height: 1560 }) as { width: number; height: number };
  return (
    <Section
      title="每個角度"
      description="看到角色左邊的是左側（臉朝畫面左邊）。"
      persistKey="sheet-model:views"
    >
      <PickList
        aria-label="設定圖的角度"
        items={views}
        selectedId={v?.id ?? null}
        onSelect={(id) => {
          const x = views.find((q) => q.id === id);
          patch({ picked: id, ...(x ? { yaw: x.yaw, pitch: 0, pose: '' } : {}) });
        }}
        onItems={(fn) => tool.edit((d) => fn(own(d)))}
        create={() => ({
          ...(v ?? viewsOf(initialDoc())[0]!),
          id: uid(),
          yaw: wrap360((v?.yaw ?? 0) + 45),
        })}
        name={nameOfView}
        meta={(x) => {
          const s = work.scores.get(x.id);
          return s ? `${(s.overlap * 100).toFixed(0)}%` : '';
        }}
        max={MAX_VIEWS}
        min={1}
        addLabel="加一個角度"
        removeLabel="刪掉這個角度"
      />
      <Button
        icon={<FlipHorizontal2 />}
        onClick={() =>
          tool.edit((d) => {
            for (const x of own(d)) x.yaw = wrap360(360 - x.yaw);
          })
        }
      >
        左右側對調
      </Button>
      {v && (
        <>
          <F.Pick
            label="這是哪一面"
            get={(d) => {
              const y = viewsOf(d)[n]?.yaw ?? 0;
              return ANGLES.reduce((a, b) =>
                gapOf(Number(b.value), y) < gapOf(Number(a.value), y) ? b : a,
              ).value;
            }}
            set={(d, a) => {
              const x = own(d)[n];
              if (x) x.yaw = Number(a);
              patch({ yaw: Number(a), pitch: 0 });
            }}
            options={ANGLES}
          />
          <F.Slide
            label="實際的角度"
            hint="側面圖常常把臉往前轉了一點，不是真的 90°。"
            unit="°"
            min={0}
            max={359}
            get={(d) => Math.round(viewsOf(d)[n]?.yaw ?? 0)}
            set={(d, a) => {
              const x = own(d)[n];
              if (x) x.yaw = a;
              patch({ yaw: a, pitch: 0 });
            }}
          />
          <F.Num
            label="身體的中心軸"
            unit="px"
            min={0}
            max={size.width}
            step={1}
            {...field('cx')}
          />
          <F.Num label="頭頂" unit="px" min={0} max={size.height} step={1} {...field('top')} />
          <F.Num label="鞋底" unit="px" min={0} max={size.height} step={1} {...field('foot')} />
          <p className="m-0 text-sm text-muted">也可以在預覽的「切圖」直接拖線和框。</p>
          <Button icon={<Crosshair />} onClick={() => void again()}>
            重新量中心軸和高度
          </Button>
        </>
      )}
    </Section>
  );
}
/** 設定圖自己的矛盾 */
function issuesOf(work: Work): IssueItem[] {
  const out: IssueItem[] = [];
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  for (const p of work.pairs) {
    const names = `${nameFor(work, p.a)}和${nameFor(work, p.b)}`;
    const spot = p.spot
      ? `差最多的是離地 ${pct(Math.max(0, p.spot.low))}～${pct(Math.min(1, p.spot.high))} 身高的地方，${nameFor(work, p.b)}${p.spot.wider > 0 ? '寬' : '窄'}了 ${Math.abs(p.spot.wider * 100).toFixed(1)}% 身高。`
      : '';
    const level = p.match >= 0.965 ? 'info' : p.match >= 0.93 ? 'warning' : 'error';
    out.push({
      id: `pair-${p.a}-${p.b}`,
      level,
      message:
        level === 'info'
          ? `${names}互相對得上（${(p.match * 100).toFixed(1)}%）。`
          : `${names}應該左右相反，但只有 ${(p.match * 100).toFixed(1)}% 一樣，模型最多只能做到平均 ${(p.ceiling * 100).toFixed(1)}%。${spot}`,
    });
  }
  for (const u of work.uneven)
    if (Math.abs(u.value) > 4)
      out.push({
        id: `uneven-${u.id}`,
        level: 'warning',
        message: `${nameFor(work, u.id)}：角色的${u.value > 0 ? '左' : '右'}半邊寬了 ${Math.abs(u.value).toFixed(0)}%。左右對稱的角色請檢查中心軸，單邊有東西的話不用管。`,
      });
  const yaws = work.plates.list.map((p) => p.view.yaw);
  if (!yaws.some((y) => gapOf(y, 0) < 1))
    out.push({ id: 'front', level: 'error', message: '沒有正面的圖。至少要有一張設成「正面」。' });
  if (!yaws.some((y) => gapOf(y, 90) <= 25 || gapOf(y, 270) <= 25))
    out.push({ id: 'side', level: 'warning', message: '沒有側面的圖，前後的厚度只能用猜的。' });
  yaws.forEach((y, i) => {
    if (yaws.findIndex((z) => gapOf(z, y) < 1) !== i)
      out.push({
        id: `same-${i}`,
        level: 'warning',
        message: `有兩張都是${nameOfYaw(y)}，請改其中一張的角度。`,
      });
  });
  if (work.plates.busy)
    out.push({
      id: 'busy',
      level: 'error',
      message: '背景不是單一顏色，剪影不準。請換成白底或去背的圖。',
    });
  return out;
}
function Contradictions({ work }: { work: Work }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [tips, setTips] = useState<{ id: string; yaw: number; gain: number }[] | null>(null);
  const { list } = work.plates;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了圖就不算數
  useEffect(() => setTips(null), [list]);
  const search = async () => {
    setBusy(true);
    try {
      const d = tool.now();
      const out: { id: string; yaw: number; gain: number }[] = [];
      for (const p of list) {
        if (gapOf(p.view.yaw, 0) < 5 || gapOf(p.view.yaw, 180) < 5) continue;
        await new Promise((r) => setTimeout(r, 0));
        const f = findYaw(d, work.plates, p);
        if (f.gain > 0.012 && gapOf(f.yaw, p.view.yaw) >= 3) out.push({ id: p.view.id, ...f });
      }
      setTips(out);
      if (!out.length) toast({ title: '標的角度都很準', tone: 'success' });
    } catch (e) {
      toast({ title: '沒有比完', description: (e as Error).message, tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title="有沒有互相矛盾" persistKey="sheet-model:check">
      <IssueList aria-label="設定圖的檢查" items={issuesOf(work)} />
      <Button icon={<Search />} disabled={busy || !work.subject} onClick={() => void search()}>
        {busy ? '正在比每個角度…' : '找每張圖實際的角度'}
      </Button>
      <p className="m-0 text-sm text-muted">
        拿現在的模型慢慢轉，找出和側面、斜面最像的角度。用自己做好的模型比較準。
      </p>
      {tips?.map((t) => (
        <div key={t.id} className="flex items-center gap-2 text-sm">
          <span className="min-w-0 flex-1">
            {nameFor(work, t.id)}看起來比較像 {Math.round(t.yaw)}°
          </span>
          <Button
            size="sm"
            onClick={() => {
              tool.edit((d) => {
                const x = own(d).find((v) => v.id === t.id);
                if (x) x.yaw = Math.round(t.yaw);
              });
            }}
          >
            改成 {Math.round(t.yaw)}°
          </Button>
        </div>
      ))}
    </Section>
  );
}

/* ---------- 模型 ---------- */
function ModelDrop() {
  const toast = useToast();
  const file = tool.use((d) => d.file);
  const [busy, setBusy] = useState(false);
  const open = async (f: File) => {
    setBusy(true);
    try {
      const bytes = await toGlb(f);
      const saved = await assets.add(
        new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
      );
      tool.edit((d) => {
        d.file = { id: saved.id, name: f.name.replace(/\.[^.]+$/, '') };
        d.source = 'file';
        d.fit = { ...initialDoc().fit, dist: d.fit.dist };
        d.hidden = [];
      });
      wantAlign.now = true;
      if (!saved.persisted)
        toast({ title: '這個模型沒存進瀏覽器，重新整理後要再放一次', tone: 'warning' });
    } catch (e) {
      toast({
        title: '這個模型沒有放進來',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <FileDrop
        label={file ? '換一個模型' : '拖放 3D 模型'}
        aria-label="3D 模型"
        buttonLabel="選擇模型檔"
        hint="GLB、VRM、FBX、OBJ、STL、PLY。Blender 的 .blend 請先匯出成 .glb。"
        accept={`${ACCEPT},.blend`}
        paste="off"
        mine={false}
        compact
        onFiles={([f]) => (f ? open(f) : undefined)}
        onReject={() => toast({ title: '可以放 GLB、VRM、FBX、OBJ、STL、PLY', tone: 'danger' })}
      />
      {busy && <p className="m-0 text-sm text-muted">正在讀模型…</p>}
      {file && <p className="m-0 text-sm text-muted">現在的檔案：{file.name}</p>}
    </>
  );
}
/** 剛放進來的模型：讀好之後自動對齊一次 */
const wantAlign = { now: false };
function runAlign(work: Work): number {
  const d = tool.now();
  const a = alignModel(d, work.plates, work.subject?.poser ? [0] : [0, 90, 180, 270]);
  tool.edit((doc) => applyAligned(doc, a, viewsOf(doc)));
  return a.score;
}
function ModelTab({ work }: { work: Work }) {
  const toast = useToast();
  const source = tool.use((d) => d.source);
  const hidden = tool.use((d) => d.hidden);
  const hasFile = tool.use((d) => !!d.file);
  const { subject } = work;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="用哪個模型" persistKey="sheet-model:source">
        <F.Seg
          label="模型"
          get={(d) => d.source}
          set={(d, v) => {
            d.source = v;
            d.hidden = [];
            if (v !== 'draft') {
              d.fit = { ...initialDoc().fit, dist: d.fit.dist };
              wantAlign.now = true;
            }
          }}
          columns={1}
          options={[
            { value: 'draft', label: '照設定圖捏的草模' },
            ...(hasFile ? [{ value: 'file' as const, label: SOURCE_LABEL.file }] : []),
            { value: 'sample', label: '範例模型（和範例設定圖有幾處不一樣）' },
          ]}
        />
        <ModelDrop />
      </Section>
      {source === 'draft' ? (
        <Section title="草模的樣子" persistKey="sheet-model:draft">
          <p className="m-0 text-sm text-muted">{S.draftNote}</p>
          <F.Seg
            label="多細"
            get={(d) => d.draft.detail}
            set={(d, v) => {
              d.draft.detail = v;
            }}
            options={[
              { value: 'low', label: '粗' },
              { value: 'mid', label: '中' },
              { value: 'high', label: '細' },
            ]}
          />
          <F.Slide
            label="撫平"
            min={0}
            max={100}
            get={(d) => d.draft.smooth}
            set={(d, v) => {
              d.draft.smooth = v;
            }}
          />
          <F.Slide
            label="邊緣多圓"
            hint="小：像箱子；大：像氣球。"
            min={0}
            max={100}
            get={(d) => d.draft.round}
            set={(d, v) => {
              d.draft.round = v;
            }}
          />
          <F.Slide
            label="手臂多厚"
            hint="側面看不到手臂的粗細。沒有側面的圖時，整個人的厚度也照這個。"
            unit="%"
            min={20}
            max={160}
            get={(d) => d.draft.thick}
            set={(d, v) => {
              d.draft.thick = v;
            }}
          />
          <F.Switch
            label="左右做成一樣"
            get={(d) => d.draft.mirror}
            set={(d, v) => {
              d.draft.mirror = v;
            }}
          />
          {!!work.draft?.skipped.length && (
            <Notice tone="warning">
              {work.draft.skipped.map((id) => nameFor(work, id)).join('、')}
              和其他角度差太多，沒有拿來捏。請檢查那張的角度。
            </Notice>
          )}
        </Section>
      ) : (
        <Section title="對齊設定圖" persistKey="sheet-model:fit">
          <Button
            icon={<Crosshair />}
            disabled={!subject || !!work.busy}
            onClick={() => {
              try {
                const score = runAlign(work);
                toast({
                  title: `對齊好了，平均重疊 ${(score * 100).toFixed(1)}%`,
                  tone: 'success',
                });
              } catch (e) {
                toast({ title: '沒有對齊', description: (e as Error).message, tone: 'danger' });
              }
            }}
          >
            自動對齊
          </Button>
          <F.Seg
            label="模型轉幾度"
            get={(d) => String(d.fit.turn)}
            set={(d, v) => {
              d.fit.turn = Number(v);
            }}
            options={['0', '90', '180', '270'].map((value) => ({ value, label: `${value}°` }))}
          />
          <F.Slide
            label="大小"
            unit="%"
            min={50}
            max={160}
            step={0.5}
            get={(d) => d.fit.size}
            set={(d, v) => {
              d.fit.size = v;
            }}
          />
          <F.Slide
            label="往上移"
            unit="%"
            min={-30}
            max={30}
            step={0.1}
            get={(d) => d.fit.lift}
            set={(d, v) => {
              d.fit.lift = v;
            }}
          />
        </Section>
      )}
      <Section title="鏡頭" persistKey="sheet-model:lens" defaultOpen={false}>
        <F.Slide
          label="鏡頭多遠"
          hint="0＝沒有遠近的正投影。設定圖的腳尖比腳跟低、近的手比較大，就是有遠近，試試 3～6 倍身高。"
          unit="倍"
          min={0}
          max={12}
          step={0.5}
          get={(d) => d.fit.dist}
          set={(d, v) => {
            d.fit.dist = v;
          }}
        />
      </Section>
      {subject && source !== 'draft' && (
        <Section
          title="每一件"
          description="關掉不想看的。對照時先藏頭髮、衣服，裡面才看得到。"
          persistKey="sheet-model:parts"
          defaultOpen={false}
        >
          <ul className="m-0 flex max-h-80 list-none flex-col gap-1 overflow-y-auto p-0">
            {subject.parts.map((p) => (
              <li key={p.key}>
                <Field
                  label={p.name}
                  hint={`${p.faces.toLocaleString('zh-TW')} 個面`}
                  layout="inline"
                >
                  <Toggle
                    checked={!hidden.includes(p.key)}
                    onCheckedChange={(on) =>
                      tool.edit((d) => {
                        d.hidden = d.hidden.filter((k) => k !== p.key);
                        if (!on) d.hidden.push(p.key);
                      })
                    }
                  />
                </Field>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {subject && <HealthSection work={work} />}
    </div>
  );
}
function HealthSection({ work }: { work: Work }) {
  const h = work.subject!.health;
  const items: IssueItem[] = [];
  if (h.badWeights)
    items.push({
      level: 'error',
      message: `有 ${h.badWeights.toLocaleString('zh-TW')} 個點的骨頭權重加起來不是 1，動起來會被拉走。`,
    });
  if (h.noNormal)
    items.push({
      level: 'warning',
      message: `有 ${h.noNormal.toLocaleString('zh-TW')} 個點沒有法線，打光會有一塊黑的。`,
    });
  if (h.openEdges)
    items.push({
      level: 'info',
      message: `有 ${h.openEdges.toLocaleString('zh-TW')} 條邊沒有封起來。衣服、頭髮的薄片是正常的，要 3D 列印才需要補。`,
    });
  if (h.missing?.length)
    items.push({
      level: 'warning',
      message: `骨頭的名字認不完（少 ${h.missing.length} 根），不能在這裡擺姿勢。認得 VRM、Mixamo、VRoid 和 Blender 常用的名字。`,
    });
  if (h.faces > 100_000)
    items.push({ level: 'info', message: '面數超過 10 萬，手機和網頁遊戲會比較吃力。' });
  if (!items.length) items.push({ level: 'info', message: '檔案裡沒有找到問題。' });
  const n = (v: number) => v.toLocaleString('zh-TW');
  return (
    <Section title="檔案檢查" persistKey="sheet-model:health">
      <StatGrid
        aria-label="模型的數字"
        testId="model-stats"
        columns={3}
        items={[
          { label: '面', value: n(h.faces) },
          { label: '點', value: n(h.points) },
          { label: '材質', value: n(h.materials) },
          { label: '貼圖', value: n(h.textures) },
          { label: '骨頭', value: n(h.bones) },
          { label: '動作', value: n(h.clips) },
        ]}
      />
      <IssueList aria-label="模型的檢查" items={items} />
    </Section>
  );
}

/* ---------- 比對 ---------- */
function CompareTab({ work }: { work: Work }) {
  const { list } = work.plates;
  const got = list.flatMap((p) => {
    const s = work.scores.get(p.view.id);
    return s ? [{ p, s }] : [];
  });
  const mean = (f: (v: (typeof got)[number]) => number) =>
    got.length ? got.reduce((a, v) => a + f(v), 0) / got.length : 0;
  const best = work.pairs.length
    ? work.pairs.reduce((a, p) => a + p.ceiling, 0) / work.pairs.length
    : null;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="分數" persistKey="sheet-model:scores" fixed>
        <StatGrid
          aria-label="平均的分數"
          testId="score-mean"
          columns={3}
          items={[
            {
              label: '平均重疊',
              value: got.length ? (mean((v) => v.s.overlap) * 100).toFixed(1) : '—',
              unit: '%',
            },
            {
              label: '外框平均差',
              value: got.length ? mean((v) => v.s.mean).toFixed(2) : '—',
              unit: '% 身高',
            },
            { label: '顏色平均差', value: got.length ? mean((v) => v.s.color).toFixed(1) : '—' },
          ]}
        />
        {best !== null && best < 0.985 && (
          <Notice>
            設定圖自己就有矛盾，做得再準，相對的兩張平均也只能到 {(best * 100).toFixed(1)}%。
          </Notice>
        )}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {got.map(({ p, s }) => (
            <li key={p.view.id} className="flex items-start gap-2 text-sm">
              <Button
                size="sm"
                onClick={() => patch({ yaw: p.view.yaw, pitch: 0, picked: p.view.id, pose: '' })}
              >
                {nameOfView(p.view)}
              </Button>
              <span className="min-w-0 flex-1 tabular-nums">
                {(s.overlap * 100).toFixed(1)}%，最差的地方差 {s.worst.toFixed(1)}% 身高
                {s.spot && (
                  <span className="block text-muted">
                    離地 {Math.round(s.spot.y * 100)}%、中心軸往畫面{s.spot.x < 0 ? '左' : '右'}{' '}
                    {Math.abs(s.spot.x * 100).toFixed(0)}% 的地方
                    {s.spot.more ? '多出來' : '少了一塊'}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="疊圖" persistKey="sheet-model:overlay">
        <F.Color label="外框線的顏色" {...F.on('line')} />
        <p className="m-0 text-sm text-muted">
          要怎麼疊、看原本的顏色還是灰模，在 3D
          預覽的下面選。「檢查破洞」把面的背面塗成洋紅色，正常的模型從外面看不到。
        </p>
      </Section>
      <Section title="繞一圈" persistKey="sheet-model:turn">
        <F.Seg
          label="看哪些方向"
          {...F.on('turn')}
          columns={2}
          options={TURNS.map((value) => ({ value, label: TURN_LABEL[value] }))}
        />
        <p className="m-0 text-sm text-muted">
          在預覽的「一圈」看。從下面看可以抓到下巴、裙底的破洞。
        </p>
      </Section>
    </div>
  );
}

/* ---------- 姿勢 ---------- */
function PoseTab({ work }: { work: Work }) {
  const toast = useToast();
  const pose = useLive((s) => s.pose);
  const found = useLive((s) => s.found);
  const hidden = tool.use((d) => d.hidden);
  const [at, setAt] = useState('');
  const { subject } = work;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 藏了別件就要重找
  useEffect(() => patch({ found: null }), [hidden]);
  if (!subject?.poser)
    return (
      <Section title="擺姿勢、找穿模" fixed>
        <Notice>
          要有骨架的模型才能擺。請在「模型」放自己的 VRM 或有骨架的
          GLB、FBX，或選「範例模型」試試看；草模可以先送去裝骨架，存成 VRM 再放回來。
        </Notice>
        {work.draft ? <ToRig work={work} /> : null}
      </Section>
    );
  const check = async () => {
    const e = engine();
    if (!e) return;
    const off = new Set(tool.now().hidden);
    const out: Found[] = [];
    const breathe = () => new Promise((r) => setTimeout(r, 0));
    try {
      setAt('正在記住站好的樣子…');
      await breathe();
      e.pose('');
      const cover = covered(skinOf(subject, off));
      for (const p of POSES) {
        if (!p.id) continue;
        setAt(`正在檢查「${p.label}」…`);
        await breathe();
        e.pose(p.id);
        const skin = skinOf(subject, off);
        const pierce = pierced(skin, cover);
        const marks = new Float32Array(pierce.points.length * 3);
        pierce.points.forEach((i, k) => {
          for (let a = 0; a < 3; a++)
            marks[k * 3 + a] = skin.position[i * 3 + a]! + skin.normal[i * 3 + a]! * 0.002;
        });
        /* 從最嚴重的那一處的外面看過去（points 照 pairs 的順序排） */
        let [nx, nz] = [0, 0];
        for (const i of pierce.points.slice(0, pierce.pairs[0]?.count ?? 0)) {
          nx += skin.normal[i * 3]!;
          nz += skin.normal[i * 3 + 2]!;
        }
        out.push({
          pose: p.id,
          pierce,
          marks,
          yaw: wrap360(Math.round((Math.atan2(nx, nz) * 180) / Math.PI)),
        });
      }
      const worst = [...out].sort((a, b) => b.pierce.points.length - a.pierce.points.length)[0]!;
      patch({
        found: out,
        ...(worst.pierce.points.length ? { pose: worst.pose, yaw: worst.yaw, pitch: 0 } : {}),
      });
    } catch (err) {
      toast({ title: '沒有檢查完', description: (err as Error).message, tone: 'danger' });
    } finally {
      setAt('');
    }
  };
  const now = found?.find((f) => f.pose === pose);
  const count = (id: string) => found?.find((f) => f.pose === id)?.pierce.points.length;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="擺姿勢" fixed>
        <Chips
          aria-label="姿勢"
          size="md"
          items={POSES.map((p) => {
            const n = count(p.id);
            return { value: p.id, label: n ? `${p.label}（${n}）` : p.label };
          })}
          value={pose}
          onPick={(id) => {
            const f = found?.find((v) => v.pose === id);
            patch({ pose: id, ...(f?.pierce.points.length ? { yaw: f.yaw, pitch: 0 } : {}) });
          }}
        />
      </Section>
      <Section
        title="找穿模"
        description="站好的時候被蓋住的地方，動起來跑到外面就標成洋紅色；淡的是在另一面。"
        persistKey="sheet-model:pierce"
      >
        <Button variant="primary" icon={<Search />} disabled={!!at} onClick={() => void check()}>
          {at || '檢查每個姿勢'}
        </Button>
        {found && (
          <div data-testid="pierce-result" className="flex flex-col gap-2 text-sm">
            <p className="m-0">
              {found.every((f) => !f.pierce.points.length)
                ? '每個姿勢都沒有找到穿出來的地方。'
                : `${found.filter((f) => f.pierce.points.length).length} 個姿勢有穿出來的地方，姿勢後面的數字是找到幾個點。`}
            </p>
            {now && !now.pierce.points.length && (
              <p className="m-0 text-muted">這個姿勢沒有穿出來。</p>
            )}
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {now?.pierce.pairs.slice(0, 8).map((p) => (
                <li key={`${p.inner}-${p.outer}`}>
                  「{subject.parts[p.inner]?.name}」穿出「{subject.parts[p.outer]?.name}」：
                  {p.count} 個點
                </li>
              ))}
            </ul>
            <p className="m-0 text-muted">
              最多抽一萬四千個點來看，很細的地方還是要自己轉一圈確認。不會模擬布料和頭髮的搖動。
            </p>
          </div>
        )}
      </Section>
    </div>
  );
}

/* ---------- 動畫 ---------- */
function ClipTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="展示動畫" fixed description="設定圖、灰模、上色、每個角度對照、轉一圈。">
        <F.Text
          label="角色的名字"
          hint="最後一段的標題，也是檔名。"
          maxLength={40}
          {...F.on('title')}
        />
        <F.Seg
          label="畫面"
          {...F.on('shape')}
          options={SHAPES.map((value) => ({ value, label: value }))}
        />
        <F.Slide
          label="多長"
          unit="秒"
          min={6}
          max={30}
          get={(d) => d.clip.seconds}
          set={(d, v) => {
            d.clip.seconds = v;
          }}
        />
        <F.Switch
          label="上面寫字"
          get={(d) => d.clip.words}
          set={(d, v) => {
            d.clip.words = v;
          }}
        />
        <F.Color
          label="背景"
          get={(d) => d.clip.back}
          set={(d, v) => {
            d.clip.back = v;
          }}
        />
        <F.Color
          label="字的顏色"
          get={(d) => d.clip.ink}
          set={(d, v) => {
            d.clip.ink = v;
          }}
        />
      </Section>
    </div>
  );
}

/* ---------- 切開設定圖的把手 ---------- */
function CutHandles({ sheet, views }: { sheet: Sheet; views: readonly SheetView[] }) {
  const picked = useLive((s) => s.picked);
  const v = views.find((x) => x.id === picked) ?? views[0];
  const [w, h] = [sheet.canvas.width / sheet.k, sheet.canvas.height / sheet.k];
  if (!v) return null;
  const { rect: r } = v;
  const t = Math.max(w, h) / 40;
  const items: PictureHandle[] = [
    ...views
      .filter((x) => x.id !== v.id)
      .map((x) => ({
        id: `pick:${x.id}`,
        label: `選${nameOfView(x)}`,
        x: x.rect.x + x.rect.w / 2,
        y: x.rect.y + x.rect.h / 2,
        w: x.rect.w,
        h: x.rect.h,
      })),
    { id: 'left', label: '範圍的左邊', x: r.x, y: r.y + r.h / 2, w: t, h: r.h * 0.5 },
    { id: 'right', label: '範圍的右邊', x: r.x + r.w, y: r.y + r.h / 2, w: t, h: r.h * 0.5 },
    { id: 'up', label: '範圍的上面', x: r.x + r.w / 4, y: r.y, w: r.w * 0.3, h: t },
    { id: 'down', label: '範圍的下面', x: r.x + r.w / 4, y: r.y + r.h, w: r.w * 0.3, h: t },
    { id: 'cx', label: '身體的中心軸', x: v.cx, y: r.y + r.h / 2, w: t, h: r.h * 0.6 },
    { id: 'top', label: '頭頂', x: r.x + r.w * 0.8, y: v.top, w: r.w * 0.3, h: t },
    { id: 'foot', label: '鞋底', x: r.x + r.w * 0.8, y: v.foot, w: r.w * 0.3, h: t },
  ];
  const drag = (id: string, x: number, y: number) => {
    if (id.startsWith('pick:')) return;
    tool.edit((d) => {
      const o = own(d).find((q) => q.id === v.id);
      if (!o) return;
      const b = o.rect;
      const [x1, y1] = [b.x + b.w, b.y + b.h];
      if (id === 'left') {
        b.x = Math.min(x, x1 - 16);
        b.w = x1 - b.x;
      } else if (id === 'right') b.w = Math.max(16, x - b.x);
      else if (id === 'up') {
        b.y = Math.min(y, y1 - 16);
        b.h = y1 - b.y;
      } else if (id === 'down') b.h = Math.max(16, y - b.y);
      else if (id === 'cx') o.cx = x;
      else if (id === 'top') o.top = Math.min(y, o.foot - 8);
      else o.foot = Math.max(y, o.top + 8);
    });
  };
  return (
    <PictureHandles
      label="調整切開的範圍"
      width={w}
      height={h}
      items={items}
      selectedId={null}
      onSelect={(id) => {
        if (id.startsWith('pick:')) patch({ picked: id.slice(5) });
      }}
      onMove={drag}
      gesture={tool.gesture}
    />
  );
}

/** 草模沒有骨架：送到能裝骨架的地方 */
function ToRig({ work }: { work: Work }) {
  const { send, busy } = useSendOver('sheet-model');
  return (
    <Button
      icon={<Send />}
      className="self-start"
      disabled={busy || !work.draft}
      onClick={() =>
        send('figure-viewer', async () => {
          const f = await draftGlb(tool.now(), work);
          return { blob: f.blob, name: f.fileName };
        })
      }
    >
      到「3D 角色檢視器」裝上骨架
    </Button>
  );
}

export function App() {
  const d = tool.use((x) => x);
  useAssetCleanup(tool, assets, fileIds);
  const work = useWork(d);
  const [trouble, setTrouble] = useState('');
  const [view, setView] = useState('live');
  const views = viewsOf(d);
  const picked = useLive((s) => s.picked);
  const pose = useLive((s) => s.pose);
  const yaw = useLive((s) => s.yaw);
  const pitch = useLive((s) => s.pitch);
  const marks = useLive(marksOf);
  const chosen = views.find((v) => v.id === picked) ?? views[0];
  const image = chosen?.image?.id ?? null;
  const { version, subject, busy } = work;
  const { list } = work.plates;

  // biome-ignore lint/correctness/useExhaustiveDependencies: 讀好新的模型時對齊一次
  useEffect(() => {
    if (!wantAlign.now || !subject || busy || !list.length || d.source === 'draft') return;
    wantAlign.now = false;
    setTrouble('');
    try {
      runAlign(work);
    } catch {
      setTrouble('沒有自動對齊，請在「模型」自己調大小和高度。');
    }
  }, [version, busy, list]);

  const [sheet, setSheet] = useState<{ image: string | null; sheet: Sheet } | null>(null);
  useEffect(() => {
    let on = true;
    void sheetOf(image, d.key, d.tolerance)
      .then((s) => on && setSheet({ image, sheet: s }))
      .catch(() => undefined);
    return () => {
      on = false;
    };
  }, [image, d.key, d.tolerance]);

  const name = d.title.trim() || S.name;
  const look = JSON.stringify([d.fit, d.hidden, d.style, d.source]);
  const plate = pose ? null : plateAt(list, yaw, pitch);
  // biome-ignore lint/correctness/useExhaustiveDependencies: look 是 d 裡畫模型用到的部分
  const pictures = useMemo(
    () => [
      {
        value: 'angles',
        label: '全部',
        name: `${name}_全部角度對照`,
        picture: () => anglesPicture(d, work),
      },
      {
        value: 'turn',
        label: '一圈',
        name: `${name}_${TURN_LABEL[d.turn]}`,
        picture: () => turnPicture(d, work, pose, marks),
      },
      {
        value: 'lines',
        label: '高度',
        name: `${name}_設定圖高度對照`,
        picture: () => linesPicture(work),
      },
    ],
    [version, list, look, work.scores, d.turn, d.line, name, pose, marks],
  );
  const cut = useMemo(
    () => ({
      value: 'cut',
      label: '切圖',
      name: `${name}_切開的範圍`,
      picture: () =>
        sheet
          ? cutPicture(sheet.sheet, views, sheet.image)
          : { width: 1200, height: 675, items: [] },
      overlay:
        sheet && sheet.image === image ? (
          <CutHandles
            sheet={sheet.sheet}
            views={views.filter((v) => (v.image?.id ?? null) === image)}
          />
        ) : undefined,
    }),
    [sheet, views, image, name],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const still = useMemo(
    () => ({
      value: 'still',
      label: '單張',
      name: `${name}_${nameOfYaw(yaw)}`,
      picture: () => stillPicture(d, work, { yaw, pitch, pose, marks }, plate),
    }),
    [version, look, list, yaw, pitch, pose, marks, d.overlay, d.mix, d.line, name],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const clip = useMemo(
    () => movieOf(d, work),
    [version, list, look, d.shape, d.clip, d.title, d.line],
  );
  return (
    <PictureToolShell<SheetDoc>
      tool={tool}
      id="sheet"
      name={S.name}
      title={d.title}
      usage={S.usage}
      files={files}
      pictureFonts={false}
      view={view}
      onView={setView}
      tabs={[
        {
          value: 'sheet',
          label: '設定圖',
          content: (
            <div className="flex min-w-0 flex-col gap-4">
              <SheetDrop />
              <Contradictions work={work} />
              <ViewList work={work} />
            </div>
          ),
        },
        { value: 'model', label: '模型', content: <ModelTab work={work} /> },
        { value: 'compare', label: '比對', content: <CompareTab work={work} /> },
        { value: 'pose', label: '姿勢', content: <PoseTab work={work} /> },
        { value: 'clip', label: '動畫', content: <ClipTab /> },
      ]}
      live={{ label: '3D', content: <Viewer work={work} /> }}
      motion={{
        label: '動畫',
        clip,
        fps: 15,
        fpsOptions: [10, 12, 15, 20],
        scaleOptions: [0.5, 0.75, 1],
      }}
      views={[still, ...pictures, cut]}
      bundle={{
        label: '每一張（ZIP）',
        pictures: () => pictures.map((v) => ({ name: v.name, picture: v.picture() })),
      }}
      waiting={!!busy}
      below={
        view === 'cut'
          ? '藍框是範圍，洋紅虛線是身體的中心軸，綠線是頭頂和鞋底。點別的人換一個，拖線或框就能改。'
          : view === 'lines'
            ? '每一張都縮放到一樣高。紅框是相對的兩張對不上的地方。'
            : trouble || null
      }
      output={
        <>
          <Section title="模型與資料" persistKey="sheet-model:files">
            <ExportPanel
              title="存成檔案"
              copyable={false}
              formats={[
                {
                  id: 'glb',
                  label: '草模 GLB',
                  description: '有顏色的立體，放進 Blender 或遊戲引擎當比例參考。',
                  sized: false,
                  disabled: d.source !== 'draft',
                  disabledReason: '在「模型」選「照設定圖捏的草模」才能存草模。',
                },
                {
                  id: 'zip',
                  label: '給 dollkit',
                  description:
                    '對齊好的設定圖、views.json 和輪廓表。dollkit 是在自己電腦上用 Claude Code 和 Blender 做完整模型的工具。',
                  sized: false,
                },
                {
                  id: 'csv',
                  label: '輪廓表 CSV',
                  description: '每個角度、每 1% 身高有多寬，建模時照著對。',
                  sized: false,
                },
              ]}
              defaultSettings={{ format: d.source === 'draft' ? 'glb' : 'zip' }}
              resetKey={version}
              onExport={async (s) => {
                const now = tool.now();
                if (s.format === 'glb') return draftGlb(now, work);
                if (s.format === 'zip') return dollkitZip(now, work);
                return {
                  blob: new Blob([outlineCsv(work.plates)], { type: 'text/csv' }),
                  fileName: `${name}_輪廓表.csv`,
                };
              }}
            />
            {d.source === 'draft' ? <ToRig work={work} /> : null}
          </Section>
          <Section title="展示影片" persistKey="sheet-model:movie" defaultOpen={false}>
            <ExportPanel
              title="存成影片"
              formats={[
                { id: 'mp4', label: 'MP4', description: '剪輯軟體和社群都能用。', animated: true },
              ]}
              defaultSettings={{ format: 'mp4', fps: 30, scale: 1 }}
              fpsOptions={[24, 30, 60]}
              scaleOptions={[1]}
              resetKey={clip}
              onExport={(s, ctx) =>
                exportClipMovie(
                  clip,
                  null,
                  { format: 'mp4', fps: s.fps, name, fallback: S.name },
                  ctx,
                )
              }
            />
          </Section>
        </>
      }
    />
  );
}
