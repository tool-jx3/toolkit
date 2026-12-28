/** 把檔案變成畫面上的人（規格 3.1、3.7）：放檔案、開角色、穿衣服、換材質。React 只負責在該做的時候呼叫 */
import { useEffect } from 'react';
import type { MeshPhysicalMaterial } from 'three';
import { indexZip } from '@/core/files/zipIndex';
import type { Body } from './body';
import { DazBody } from './daz/body';
import { createDazClient } from './daz/client';
import type { Dropped } from './daz/library';
import type { Loaded } from './daz/pack';
import { kindOfFile } from './kinds';
import { assets, setWho, tool, type Who } from './model';
import { bump, live, patchLive, useLive } from './session';
import { dressMaterial, materialFor, surfaceIn } from './shading';
import { PHYSICAL } from './stage';
import { S } from './strings';
import { createTextures, type TextureShelf } from './textures';

/** 手機的記憶體放不下 2K 的貼圖十幾張 */
const textureSize = (): number =>
  window.matchMedia('(pointer: coarse)').matches ||
  (navigator as { deviceMemory?: number }).deviceMemory! <= 4
    ? 1024
    : 2048;

export const whoKey = (w: Who): string =>
  w.kind === 'daz'
    ? `daz:${live().daz?.id ?? 0}:${w.path}`
    : `${w.kind}:${w.id}${w.kind === 'file' && w.bones ? JSON.stringify(w.bones) : ''}`;
const pathOf = (f: File): string =>
  (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
const isDaz = (name: string): boolean => /\.(?:duf|dsf|dhdm)$/i.test(name);

let library = 0;
/** 放 DAZ 的素材；回傳有沒有東西可以打開 */
async function openDaz(files: Dropped[], add: boolean): Promise<boolean> {
  const old = live().daz;
  /* 接著放衣服、頭髮的 ZIP：加進同一個素材庫 */
  const client = add && old ? old.client : createDazClient();
  patchLive({ busy: '正在看素材裡有什麼…', error: '' });
  const r = await client.open(files, (done, all) => {
    patchLive({ busy: `正在看素材裡有什麼…（${done}／${all}）` });
  });
  if (!r.entries.length && !old) {
    client.dispose();
    patchLive({ busy: '', error: S.noDuf });
    return false;
  }
  patchLive({
    busy: '',
    daz: { client, entries: r.entries, files: r.files, id: add && old ? old.id : ++library },
    notes: r.broken.map((n) => `打不開 ${n}`),
  });
  if (old && old.client !== client) old.client.dispose();
  return true;
}

/** 使用者放進來的檔案：分成 DAZ 的素材和單一的模型 */
export async function takeFiles(files: readonly File[]): Promise<void> {
  if (!files.length) return;
  patchLive({ error: '', busy: '正在看檔案…' });
  try {
    const models = files.filter(
      (f) => kindOfFile(f.name) && !/^(?:bvh|vrma)$/.test(kindOfFile(f.name)!),
    );
    const rest = files.filter((f) => !models.includes(f));
    const daz = rest.filter((f) => /\.zip$/i.test(f.name) || isDaz(f.name) || rest.length > 3);
    let single = models[0];
    if (!single && daz.length === 1 && /\.zip$/i.test(daz[0]!.name)) {
      /* BOOTH 的 ZIP 常常是 VRM、FBX */
      const items = await indexZip(daz[0]!).catch(() => []);
      if (!items.some((i) => isDaz(i.path))) {
        const best = ['vrm', 'glb', 'fbx', 'obj', 'stl', 'ply']
          .map((k) => items.find((i) => kindOfFile(i.path) === k))
          .find(Boolean);
        if (best) single = new File([await best.read()], best.path.replace(/^.*\//, ''));
      }
    }
    if (single && !rest.some((f) => isDaz(f.name))) {
      const { readModel } = await import('./open');
      patchLive({ busy: '正在讀角色…' });
      const body = await readModel(await single.arrayBuffer(), single.name);
      const saved = await assets.add(single);
      const who: Who = { kind: 'file', id: saved.id, name: single.name };
      showBody(body, whoKey(who));
      tool.edit((d) => setWho(d, who));
      return;
    }
    if (!daz.length) throw new Error('nothing');
    const wanted = tool.now().who;
    const had = live().daz;
    const ok = await openDaz(
      daz.map((file) => ({ file, path: pathOf(file) })),
      !!had,
    );
    if (!ok) return;
    const { entries } = live().daz!;
    const same = wanted.kind === 'daz' && entries.some((e) => e.path === wanted.path);
    if (same) return;
    const first = entries.find((e) => e.shelf === 'figure');
    if (first) tool.edit((d) => setWho(d, { kind: 'daz', path: first.path }));
  } catch {
    patchLive({ error: S.badFile });
  } finally {
    patchLive({ busy: '' });
  }
}

export function showBody(body: Body | null, key: string): void {
  const old = live().body;
  patchLive({ body, bodyOf: key, error: '', placing: null });
  bump();
  /* 畫面換過去之後再放掉 */
  if (old && old !== body) setTimeout(() => old.dispose(), 300);
}

/* ---------- DAZ ---------- */

const shelves = new WeakMap<Body, TextureShelf>();
const missingNotes = (l: Loaded, extra: readonly string[] = []): string[] => [
  ...l.missing.slice(0, 8).map((m) => `缺 ${m}`),
  ...(l.missing.length > 8 ? [`還缺 ${l.missing.length - 8} 個檔案`] : []),
  ...l.skipped.map((s) => `「${s}」是髮絲，沒有面，畫不出來`),
  ...extra,
];
async function dazBody(path: string): Promise<Body> {
  const { client } = live().daz!;
  const loaded = await client.load(path);
  const first = loaded.pieces[0];
  if (!first) {
    patchLive({ notes: missingNotes(loaded) });
    throw new Error(S.noShape);
  }
  if (!loaded.pieces.some((p) => !p.follows)) throw new Error(S.onlyWear);
  const textures = createTextures(client.bytes, textureSize(), () => live().stage?.render());
  const dress = (m: MeshPhysicalMaterial, s: Parameters<typeof dressMaterial>[1]) => {
    void dressMaterial(m, s, textures.get).then(() => live().stage?.render());
  };
  const body = new DazBody(
    client,
    {
      make: (s, dual) => materialFor(s, dual, PHYSICAL),
      dress,
      change: (m, c) => dress(m, { ...surfaceIn(m)!, ...c }),
    },
    loaded,
  );
  shelves.set(body, textures);
  const { dispose } = body;
  body.dispose = () => {
    dispose.call(body);
    textures.dispose();
  };
  for (const [id, v] of Object.entries(tool.now().dials)) body.setDial(id, v);
  await body.reshape();
  body.ground();
  patchLive({
    notes: missingNotes(
      loaded,
      body.left.map((l) => `一次只看一個人，「${l}」沒有放上來`),
    ),
  });
  return body;
}
/** 全部的變形檔在背景慢慢讀：讀完滑桿就出來，手肘膝蓋的形狀也會修正 */
async function learn(body: DazBody): Promise<void> {
  await body.scan((done, all) => {
    if (live().body === body) patchLive({ busy: `正在讀體型滑桿…（${done}／${all}）` });
  });
  if (live().body !== body) return;
  patchLive({ busy: '' });
  bump();
}

const lines = new WeakMap<Body, Promise<void>>();
/** 同一個人的衣服、材質一件一件來，不要同時改 */
function queue(body: Body, run: () => Promise<void>): void {
  const now = (lines.get(body) ?? Promise.resolve()).then(run).catch(() => undefined);
  lines.set(body, now);
}
const worn = new WeakMap<Body, Map<string, string[]>>();
async function dressUp(body: DazBody, wants: readonly string[]): Promise<void> {
  const daz = live().daz;
  if (!daz) return;
  const have = worn.get(body) ?? new Map<string, string[]>();
  worn.set(body, have);
  let changed = false;
  for (const [path, ids] of [...have])
    if (!wants.includes(path)) {
      for (const id of ids) body.remove(id);
      have.delete(path);
      changed = true;
    }
  for (const path of wants) {
    if (have.has(path)) continue;
    patchLive({ busy: '正在穿上…' });
    const l = await daz.client.load(path);
    have.set(
      path,
      body.add(l).map((p) => p.id),
    );
    patchLive({ notes: missingNotes(l) });
    changed = true;
  }
  patchLive({ busy: '' });
  if (!changed) return;
  await body.reshape();
  bump();
  await learn(body);
}

/* ---------- React ---------- */

const build = async (who: Who): Promise<Body> => {
  if (who.kind === 'demo') return (await import('./demo')).demoBody(who.id);
  if (who.kind === 'daz') return dazBody(who.path);
  const blob = await assets.get(who.id);
  if (!blob) throw new Error(S.noFile);
  const { readModel } = await import('./open');
  const body = await readModel(await blob.arrayBuffer(), who.name || 'model.glb').catch(() => {
    throw new Error(S.badFile);
  });
  if (!who.bones) return body;
  patchLive({ busy: '正在把骨架接上去…' });
  return (await import('./fit/wear')).wear(body, who.bones);
};
/** 照文件開角色、穿衣服、調滑桿 */
export function useCast(): void {
  const who = tool.use((d) => d.who);
  const dazId = useLive((s) => s.daz?.id ?? 0);
  const body = useLive((s) => s.body);
  const key = whoKey(who);
  const again = useLive((s) => s.again);
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 就是 who 加上素材庫的編號，again 是同一個人再開一次
  useEffect(() => {
    if (live().bodyOf === key && live().body) return;
    if (who.kind === 'daz' && !dazId) {
      showBody(null, key);
      patchLive({ error: S.dazAgain });
      return;
    }
    let on = true;
    patchLive({
      busy: who.kind === 'demo' ? '正在做示範的角色…' : '正在打開角色…',
      error: '',
      notes: [],
    });
    build(who)
      .then((b) => {
        if (!on) return b.dispose();
        patchLive({ busy: '' });
        showBody(b, key);
        if (b instanceof DazBody) void learn(b);
      })
      .catch((e) => {
        if (!on) return;
        showBody(null, key);
        patchLive({ busy: '', error: e instanceof Error ? e.message : S.badFile });
      });
    return () => {
      on = false;
    };
  }, [key, again]);

  const wears = tool.use((d) => d.wears);
  const looks = tool.use((d) => d.looks);
  useEffect(() => {
    if (body instanceof DazBody) queue(body, () => dressUp(body, wears));
  }, [body, wears]);
  useEffect(() => {
    if (!(body instanceof DazBody)) return;
    queue(body, async () => {
      for (const path of looks) {
        const r = await live().daz?.client.look(path);
        if (r) body.applyLook(r.changes);
      }
      live().stage?.render();
    });
  }, [body, looks]);
  const puff = tool.use((d) => d.puff);
  useEffect(() => {
    if (!(body instanceof DazBody) || body.loose === puff / 10) return;
    body.loose = puff / 10;
    const t = setTimeout(() => queue(body, () => body.reshape()), 120);
    return () => clearTimeout(t);
  }, [body, puff]);
  const dials = tool.use((d) => d.dials);
  const turn = useLive((s) => s.turn);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了衣服、讀完滑桿要再套一次
  useEffect(() => {
    if (!body) return;
    for (const { id } of body.dials) body.setDial(id, dials[id] ?? body.first(id));
    live().stage?.render();
  }, [body, dials, turn]);
  const hidden = tool.use((d) => d.hidden);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了衣服要再套一次
  useEffect(() => {
    for (const p of body?.parts ?? []) {
      const on = !hidden.includes(p.id);
      for (const m of p.meshes) m.visible = on;
    }
    live().stage?.render();
  }, [body, hidden, turn]);
}
/** 動作檔讀好放著 */
export function useMotionFile(): void {
  const move = tool.use((d) => d.move);
  const id = move.kind === 'file' ? move.id : null;
  const name = move.kind === 'file' ? move.name : '';
  useEffect(() => {
    if (!id) {
      patchLive({ motionError: '' });
      return;
    }
    if (live().motion?.id === id) return;
    let on = true;
    (async () => {
      const blob = await assets.get(id);
      if (!blob) throw new Error(S.noFile);
      const { readMotion } = await import('./open');
      const body = await readMotion(await blob.arrayBuffer(), name);
      if (!on) return body.dispose();
      const old = live().motion;
      patchLive({ motion: { id, body }, motionError: '' });
      old?.body.dispose();
    })().catch((e) => {
      if (on)
        patchLive({
          motionError: e instanceof Error && e.message === S.noFile ? S.noFile : S.noMotion,
        });
    });
    return () => {
      on = false;
    };
  }, [id, name]);
}
export async function takeMotion(file: File): Promise<void> {
  patchLive({ motionError: '' });
  try {
    const { readMotion } = await import('./open');
    const body = await readMotion(await file.arrayBuffer(), file.name);
    const saved = await assets.add(file);
    const old = live().motion;
    patchLive({ motion: { id: saved.id, body } });
    old?.body.dispose();
    tool.edit((d) => {
      d.move = { kind: 'file', id: saved.id, name: file.name, clip: body.clips[0]!.name };
    });
  } catch {
    patchLive({ motionError: S.noMotion });
  }
}
