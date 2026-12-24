/** 設定圖 → 草模或自己的模型 → 分數（規格 1）。React 只拿做好的結果。 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Canvas, canvasOf, penFor } from '@/tools/spin-viewer/pictures';
import { scoreView, type ViewScore } from './align';
import { lopsided, opposites, type Pair } from './check';
import { makeDraft } from './client';
import { engine } from './engine';
import { type Draft, tilesOf } from './hull';
import { assets, DETAILS, type SheetDoc } from './model';
import { type Plate, type PlateSet, usePlates } from './plates';
import { openGlb } from './reader';
import sampleModel from './samples/model.glb?url';
import { live, patch } from './session';
import { draftSubject, type Subject, subjectOf } from './subject';

export interface Work {
  plates: PlateSet;
  pairs: Pair[];
  /** 正面、背面左半比右半寬多少（%） */
  uneven: { id: string; value: number }[];
  subject: Subject | null;
  /** 每換一次模型加一，畫面才知道要重畫 */
  version: number;
  draft: Draft | null;
  busy: string;
  error: string;
  scores: ReadonlyMap<string, ViewScore>;
}

/** 每個視圖一格，顏色往外擴，接縫才不會露出背景 */
export function atlasOf(plates: readonly Plate[], ids: readonly string[], max = 4096): Canvas {
  const { cols, rows } = tilesOf(ids.length);
  const { width: w, height: h } = plates[0]!.canvas;
  const k = Math.min(1, max / (cols * w), max / (rows * h));
  const out = canvasOf(cols * w * k, rows * h * k);
  const g = penFor(out);
  ids.forEach((id, i) => {
    const p = plates.find((v) => v.view.id === id);
    if (!p) return;
    const [x, y] = [(i % cols) * w * k, Math.floor(i / cols) * h * k];
    g.save();
    g.beginPath();
    g.rect(x, y, w * k, h * k);
    g.clip();
    g.drawImage(p.canvas, x, y, w * k, h * k);
    g.globalCompositeOperation = 'destination-over';
    for (const r of [1.5, 3, 6, 12, 24])
      for (let a = 0; a < 8; a++)
        g.drawImage(
          p.canvas,
          x + Math.cos((a * Math.PI) / 4) * r * k,
          y + Math.sin((a * Math.PI) / 4) * r * k,
          w * k,
          h * k,
        );
    g.restore();
  });
  /* 沒有顏色的地方：灰的 */
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = '#b8b2aa';
  g.fillRect(0, 0, out.width, out.height);
  return out;
}

export function useWork(d: SheetDoc): Work {
  const plates = usePlates(d);
  const [made, setMade] = useState<{
    subject: Subject | null;
    draft: Draft | null;
    version: number;
  }>({
    subject: null,
    draft: null,
    version: 0,
  });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const { source, file, draft: o } = d;
  const list = plates.list;
  const poses = useMemo(
    () => list.map((p) => ({ id: p.view.id, yaw: p.view.yaw, mask: p.mask })),
    [list],
  );
  const pairs = useMemo(() => opposites(poses), [poses]);
  const uneven = useMemo(
    () =>
      poses.flatMap((p) => {
        const value = lopsided(p);
        return value === null ? [] : [{ id: p.id, value }];
      }),
    [poses],
  );

  const old = useRef<Subject | null>(null);
  const put = (subject: Subject | null, draft: Draft | null) => {
    const last = old.current;
    old.current = subject;
    engine()?.setSubject(subject);
    if (last && last !== subject) last.dispose();
    patch({ found: null, pose: subject?.poser ? live().pose : '' });
    setMade((m) => ({ subject, draft, version: m.version + 1 }));
  };
  const showing =
    source === 'draft' ? 'draft' : source === 'sample' ? 'sample' : `file:${file?.id}`;
  const views = source === 'draft' ? poses : null;
  const wanted = JSON.stringify(source === 'draft' ? o : null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 草模跟著視圖與設定，其他只跟著檔案
  useEffect(() => {
    let on = true;
    setError('');
    if (source === 'draft') {
      if (!plates.ready || !poses.length) return;
      setBusy('正在捏草模…');
      const t = setTimeout(async () => {
        try {
          const draft = await makeDraft(poses, { ...o, cells: DETAILS[o.detail] });
          if (on) put(draftSubject(draft, atlasOf(list, draft.views)), draft);
        } catch (e) {
          if (!on) return;
          put(null, null);
          setError(e instanceof Error ? e.message : '草模做不出來。');
        } finally {
          if (on) setBusy('');
        }
      }, 120);
      return () => {
        on = false;
        clearTimeout(t);
      };
    }
    setBusy('正在讀模型…');
    void (async () => {
      try {
        const bytes =
          source === 'sample'
            ? new Uint8Array(await (await fetch(sampleModel)).arrayBuffer())
            : new Uint8Array(await ((await assets.get(file!.id)) ?? raise()).arrayBuffer());
        const s = subjectOf(await openGlb(bytes));
        if (on) put(s, null);
        else s.dispose();
      } catch (e) {
        if (!on) return;
        put(null, null);
        setError(e instanceof Error ? e.message : '讀不了這個模型。');
      } finally {
        if (on) setBusy('');
      }
    })();
    return () => {
      on = false;
    };
  }, [showing, views, wanted, plates.ready]);

  /* 分數：停下來才算 */
  const [scores, setScores] = useState<ReadonlyMap<string, ViewScore>>(new Map());
  const { subject, version } = made;
  const fit = JSON.stringify([d.fit, d.hidden]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: fit 就是 d 裡用到的部分
  useEffect(() => {
    if (!subject || !list.length || busy) return;
    let on = true;
    void (async () => {
      await new Promise((r) => setTimeout(r, 160));
      const out = new Map<string, ViewScore>();
      for (const p of list) {
        if (!on) return;
        out.set(p.view.id, scoreView(d, plates, p));
        await new Promise((r) => setTimeout(r, 0));
      }
      if (on) setScores(out);
    })();
    return () => {
      on = false;
    };
  }, [version, list, fit, busy]);

  return {
    plates,
    pairs,
    uneven,
    subject,
    version,
    draft: made.draft,
    busy: plates.ready ? busy : '正在切開設定圖…',
    error: plates.error || error,
    scores,
  };
}
const raise = (): never => {
  throw new Error('找不到這個模型檔，請再放一次。');
};
