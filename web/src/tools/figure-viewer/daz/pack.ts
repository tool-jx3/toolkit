/**
 * 從素材庫裡找出可以打開的東西，把一個角色、一件衣服需要的檔案全部湊齊（規格 3.2）。
 * 在 Worker 裡跑；回傳的都是可以直接傳回畫面的資料。
 */
import {
  channelValue,
  type DazMesh,
  type DazMorph,
  type DazNode,
  type DazSkin,
  type DazUv,
  type Json,
  list,
  meshOf,
  morphOf,
  nodeOf,
  type Offsets,
  obj,
  objs,
  offsetsOf,
  parseRef,
  propOf,
  readDson,
  skinOf,
  str,
  uvOf,
  type Vec3,
  vec3,
} from './dson';
import { keyOf, type Library, type LibraryFile } from './library';
import {
  type Channels,
  changeOf,
  channelsOf,
  type Picture,
  pictureOf,
  type Surface,
  type SurfaceChange,
  surfaceEdits,
  surfaceOf,
} from './surface';

export const SHELVES = ['figure', 'hair', 'wear', 'prop', 'pose', 'look', 'shape'] as const;
export type Shelf = (typeof SHELVES)[number];
export interface Entry {
  path: string;
  label: string;
  shelf: Shelf;
  /** 縮圖的檔案 */
  thumb: string | null;
}
const SHELF_OF: Record<string, Shelf> = {
  character: 'figure',
  figure: 'figure',
  scene: 'figure',
  scene_subset: 'figure',
  wearable: 'wear',
  prop: 'prop',
  preset_pose: 'pose',
  preset_hierarchical_pose: 'pose',
  preset_material: 'look',
  preset_hierarchical_material: 'look',
  preset_shape: 'shape',
};
const KNOWN_OTHER =
  /^preset_(?:light|render_settings|camera|shader|simulation|dform|layered|puppeteer|uv|properties)/;

export interface Piece {
  /** 這一塊在畫面上的名字 */
  id: string;
  label: string;
  shelf: Shelf;
  /** 跟著身體的骨架走 */
  follows: boolean;
  /** 硬的東西掛在哪根骨頭上 */
  hangs: string | null;
  nodes: DazNode[];
  mesh: DazMesh;
  skin: DazSkin | null;
  uvs: DazUv[];
  /** 每一種材質用第幾組貼圖座標 */
  uvOfMat: number[];
  surfaces: Surface[];
  /** 滑桿一開始的值 */
  dials: [string, number][];
  /** 這個角色檔直接帶著的變形 */
  morphs: DazMorph[];
  /** 變形檔放在哪個資料夾 */
  morphFolder: string;
  /** 整件的位置 */
  place: { move: Vec3; turn: Vec3; scale: Vec3 };
}
export interface Loaded {
  label: string;
  pieces: Piece[];
  /** 找不到的檔案 */
  missing: string[];
  /** 有、但畫不出來的 */
  skipped: string[];
}
export interface DazPose {
  /** 骨頭的角度與位移：節點 → 三個角度、三個位移（沒寫的是 null） */
  nodes: [string, (number | null)[]][];
  dials: [string, number][];
}

/** 分開做的身體零件（Genesis 9 的眼睛、嘴巴都是另一件） */
const BODY_PART = /eyelash|\b(?:eyes?|mouth|tears?|teeth|tongue|eyebrows?)\b/i;

const HAIR_DIR = /(?:^|\/)hair(?:\/|$)/i;

const nameFromPath = (path: string): string =>
  path
    .slice(path.lastIndexOf('/') + 1)
    .replace(/\.(?:duf|dsf|png)$/i, '')
    .replace(/^!+/, '')
    .trim();

export class Pack {
  private readonly docs = new Map<string, Promise<Json | null>>();
  constructor(readonly library: Library) {}

  private async read(f: LibraryFile): Promise<Json | null> {
    try {
      return readDson(await f.read());
    } catch {
      return null;
    }
  }
  /** 讀一個 dsf／duf，記著給下次用 */
  private doc(url: string, missing: Set<string>): Promise<Json | null> {
    const f = this.library.find(url);
    if (!f) {
      missing.add(url.replace(/^\//, ''));
      return Promise.resolve(null);
    }
    const key = keyOf(f.path);
    let p = this.docs.get(key);
    if (!p) {
      p = this.read(f);
      this.docs.set(key, p);
    }
    return p;
  }
  /** 記著的檔案放掉（換角色時） */
  forget(): void {
    this.docs.clear();
  }

  /** 使用者可以點的：角色、頭髮、衣服、姿勢… */
  async entries(
    onProgress: (done: number, all: number) => void = () => undefined,
  ): Promise<Entry[]> {
    const files = [...this.library.all()].filter(
      (f) => /\.duf$/i.test(f.path) && !/^data\//i.test(f.path),
    );
    const out: Entry[] = [];
    let done = 0;
    const one = async (f: LibraryFile) => {
      const shelf = await this.shelfOf(f);
      onProgress(++done, files.length);
      if (!shelf) return;
      const thumb =
        this.library.find(`${f.path}.png`) ?? this.library.find(f.path.replace(/\.duf$/i, '.png'));
      out.push({ path: f.path, label: nameFromPath(f.path), shelf, thumb: thumb?.path ?? null });
    };
    for (let i = 0; i < files.length; i += 16) await Promise.all(files.slice(i, i + 16).map(one));
    return out.sort((a, b) => a.path.localeCompare(b.path, 'en', { numeric: true }));
  }
  private async shelfOf(f: LibraryFile): Promise<Shelf | null> {
    const doc = await this.read(f);
    if (!doc) return null;
    const type = str(obj(doc.asset_info).type).toLowerCase();
    if (KNOWN_OTHER.test(type)) return null;
    const scene = obj(doc.scene);
    const hair =
      HAIR_DIR.test(f.path) || /hair/i.test(str(obj(objs(scene.nodes)[0]?.presentation).type));
    const known = SHELF_OF[type];
    if (known === 'wear') return hair ? 'hair' : 'wear';
    if (known === 'prop' && hair) return 'hair';
    /* 場景裡沒有任何形狀（只有燈光、鏡頭）就不列 */
    if (known === 'figure' && !objs(scene.nodes).some((n) => objs(n.geometries).length))
      return null;
    return known ?? null;
  }

  /** 路徑底下的一個檔案（縮圖、貼圖） */
  async bytes(url: string): Promise<Uint8Array<ArrayBuffer> | null> {
    const f = this.library.find(url);
    return f ? f.read() : null;
  }

  async load(path: string): Promise<Loaded> {
    const missing = new Set<string>();
    const skipped: string[] = [];
    const out: Loaded = { label: nameFromPath(path), pieces: [], missing: [], skipped };
    const doc = await this.doc(path, missing);
    if (!doc) return { ...out, missing: [...missing] };
    const scene = obj(doc.scene);
    const instances = objs(scene.nodes);
    const byId = new Map(instances.map((n) => [str(n.id), n]));
    for (const inst of instances) {
      const shapes = objs(inst.geometries);
      if (!shapes.length) continue;
      const piece = await this.piece(doc, inst, shapes[0]!, byId, missing);
      if (!piece) continue;
      if (piece.mesh.strands || !piece.mesh.faces.length) {
        skipped.push(piece.label);
        continue;
      }
      /* 帽子、髮飾：放在素材庫的 Hair 資料夾就算頭髮那一類 */
      if (piece.shelf === 'wear' && HAIR_DIR.test(path)) piece.shelf = 'hair';
      out.pieces.push(piece);
    }
    out.missing = [...missing];
    return out;
  }

  /** 同一個檔裡的，或別的檔裡的某一個 */
  private async item(
    url: string,
    shelf: string,
    home: Json,
    missing: Set<string>,
  ): Promise<{ raw: Json; doc: Json; file: string } | null> {
    const ref = parseRef(url);
    const doc = ref.file ? await this.doc(ref.file, missing) : home;
    if (!doc) return null;
    const all = objs(doc[shelf]);
    const raw = all.find((v) => str(v.id) === ref.id) ?? (all.length === 1 ? all[0] : undefined);
    return raw ? { raw, doc, file: ref.file } : null;
  }

  private async piece(
    doc: Json,
    inst: Json,
    shape: Json,
    byId: ReadonlyMap<string, Json>,
    missing: Set<string>,
  ): Promise<Piece | null> {
    const found = await this.item(str(shape.url), 'geometry_library', doc, missing);
    if (!found) return null;
    const mesh = meshOf(found.raw);
    const own = await this.item(str(inst.url), 'node_library', doc, missing);
    const rootRaw = own?.raw ?? inst;
    const nodes = this.skeleton(own?.doc ?? doc, str(rootRaw.id), rootRaw);
    /* 角色檔裡改過的骨頭位置（存檔時的體型） */
    const binding = objs((own?.doc ?? doc).modifier_library).find((m) => obj(m.skin).joints);
    const table = new Map(nodes.map((n) => [n.id, n]));
    const skin = binding ? skinOf(binding, table) : null;

    const label = str(inst.label) || nodes[0]!.label;
    const conform = str(inst.conform_target);
    const hangs = this.hangingOn(inst, byId);
    const type = str(obj(rootRaw.presentation).type || obj(inst.presentation).type);
    const words = `${type} ${found.file} ${label}`;
    const follows = !!conform || (!!skin && hangs !== null);
    const shelf: Shelf =
      /hair|scalp/i.test(words) && !/genesis\d*(?:fe)?male\.dsf/i.test(found.file)
        ? 'hair'
        : BODY_PART.test(label)
          ? 'figure'
          : follows
            ? 'wear'
            : skin && nodes.length > 8
              ? 'figure'
              : hangs !== null
                ? 'wear'
                : 'prop';

    const looks = await this.channels(doc, [str(shape.id), mesh.id], missing);
    const surfaces = mesh.mats.map((name) => {
      const hit = looks.get(name);
      return surfaceOf(name, hit?.c ?? new Map(), hit?.imageOf ?? (() => null), hit?.uv);
    });
    const { uvs, uvOfMat } = await this.uvs(mesh, surfaces, found, missing);
    const { dials, morphs } = await this.dials(doc, str(inst.id), str(shape.id), missing);
    const file = parseRef(str(inst.url)).file || found.file;
    return {
      id: str(inst.id),
      label,
      shelf,
      follows,
      hangs: follows ? null : hangs,
      nodes,
      mesh,
      skin,
      uvs,
      uvOfMat,
      surfaces,
      dials,
      morphs,
      morphFolder: file ? `${file.slice(0, file.lastIndexOf('/'))}/Morphs` : '',
      place: {
        move: vec3(inst.translation, [0, 0, 0]),
        turn: vec3(inst.rotation, [0, 0, 0]),
        scale: vec3(inst.scale, [1, 1, 1]).map(
          (v) => v * channelValue(inst.general_scale, 1),
        ) as Vec3,
      },
    };
  }
  /** 掛在身體的哪裡：null＝沒有掛，''＝掛在整個身體上 */
  private hangingOn(inst: Json, byId: ReadonlyMap<string, Json>): string | null {
    const raw = str(inst.parent) || str(inst.parent_in_place);
    if (!raw) return null;
    if (raw.includes('@selection')) {
      const node = parseRef(raw).node;
      return node === '@selection' ? '' : node;
    }
    const id = parseRef(raw).id;
    const up = byId.get(id);
    if (!up) return null;
    /* 上面是骨頭就是那根骨頭；是人就掛在整個身體；是空的群組就再往上找 */
    if (str(up.url).includes('#') && !objs(up.geometries).length) {
      const upper = str(up.parent);
      return upper ? id : this.hangingOn(up, byId);
    }
    return objs(up.geometries).length ? '' : this.hangingOn(up, byId);
  }
  private skeleton(doc: Json, rootId: string, rootRaw: Json): DazNode[] {
    const root: DazNode = { ...nodeOf(rootRaw), id: rootId, parent: null };
    const out: DazNode[] = [root];
    const known = new Set([rootId]);
    /* 父節點不一定寫在前面 */
    let rest = objs(doc.node_library)
      .map(nodeOf)
      .filter((n) => n.id !== rootId);
    for (;;) {
      const next = rest.filter((n) => n.parent && known.has(n.parent));
      if (!next.length) break;
      for (const n of next) {
        known.add(n.id);
        out.push(n);
      }
      rest = rest.filter((n) => !known.has(n.id));
    }
    return out;
  }
  /** 每一種材質的欄位；shapeId 沒給就不管是給誰的 */
  private async channels(
    doc: Json,
    shapeIds: readonly string[] | null,
    missing: Set<string>,
  ): Promise<Map<string, { c: Channels; uv: string; imageOf: (ref: string) => Picture | null }>> {
    const out: Awaited<ReturnType<Pack['channels']>> = new Map();
    const edits = surfaceEdits(objs(obj(doc.scene).animations));
    for (const m of objs(obj(doc.scene).materials)) {
      const where = parseRef(str(m.geometry)).id;
      if (shapeIds && where && !shapeIds.includes(where)) continue;
      const base = str(m.url)
        ? await this.item(str(m.url), 'material_library', doc, missing)
        : null;
      const groups = list(m.groups).map((g) => str(g));
      const uv = str(m.uv_set) || str(base?.raw.uv_set);
      for (const g of groups.length ? groups : [str(m.id)]) {
        const c = channelsOf(base?.raw ?? {}, m, edits.get(g) ?? {});
        edits.delete(g);
        out.set(g, { c, uv, imageOf: this.images(doc, base?.doc) });
      }
    }
    for (const [g, raw] of edits)
      out.set(g, { c: channelsOf(raw), uv: '', imageOf: this.images(doc) });
    return out;
  }
  private images(...docs: (Json | undefined)[]): (ref: string) => Picture | null {
    return (ref) => {
      const id = parseRef(ref).id || ref;
      for (const d of docs) {
        const raw = objs(d?.image_library).find((v) => str(v.id) === id);
        if (raw) return pictureOf(raw);
      }
      return null;
    };
  }
  private async uvs(
    mesh: DazMesh,
    surfaces: readonly Surface[],
    found: { doc: Json },
    missing: Set<string>,
  ): Promise<{ uvs: DazUv[]; uvOfMat: number[] }> {
    const uvs: DazUv[] = [];
    const seen = new Map<string, number>();
    const get = async (url: string): Promise<number> => {
      const hit = seen.get(url);
      if (hit !== undefined) return hit;
      const v = await this.item(url, 'uv_set_library', found.doc, missing);
      const at = v ? uvs.push(uvOf(v.raw)) - 1 : -1;
      seen.set(url, at);
      return at;
    };
    const base = mesh.uv ? await get(mesh.uv) : -1;
    const uvOfMat: number[] = [];
    for (const s of surfaces) {
      const at = s.uv ? await get(s.uv) : base;
      uvOfMat.push(at >= 0 ? at : base);
    }
    return { uvs, uvOfMat };
  }
  /** 場景裡這個人身上的滑桿 */
  private async dials(
    doc: Json,
    nodeId: string,
    shapeId: string,
    missing: Set<string>,
  ): Promise<Pick<Piece, 'dials' | 'morphs'>> {
    const dials: [string, number][] = [];
    const morphs: DazMorph[] = [];
    for (const m of objs(obj(doc.scene).modifiers)) {
      const up = parseRef(str(m.parent)).id;
      if ((up && up !== nodeId && up !== shapeId) || !('channel' in m)) continue;
      const url = str(m.url);
      const ref = parseRef(url);
      const id = ref.id || str(m.id);
      if (!id || !url) continue;
      dials.push([id, channelValue(m.channel, 0)]);
      const found = await this.item(url, 'modifier_library', doc, missing);
      if (found && !obj(found.raw.skin).joints) morphs.push(morphOf(found.raw, ref.file));
    }
    return { dials, morphs };
  }

  /** 變形的檔案清單：角色檔有用到的不重複 */
  morphFiles(folder: string): string[] {
    if (!folder) return [];
    const rank = (p: string) => (/jcm|cbs|_?corr|mcm|flex/i.test(p) ? 0 : 1);
    return this.library
      .under(folder)
      .map((f) => f.path)
      .filter((p) => /\.dsf$/i.test(p))
      .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'en'));
  }
  /** 一次讀幾個變形檔的說明（形狀等用到再讀） */
  async morphs(paths: readonly string[]): Promise<DazMorph[]> {
    const out: DazMorph[] = [];
    for (const p of paths) {
      const f = this.library.find(p);
      const doc = f && (await this.read(f));
      if (doc) for (const m of objs(doc.modifier_library)) if (!m.skin) out.push(morphOf(m, p));
    }
    return out;
  }
  async offsets(file: string, id: string): Promise<Offsets | null> {
    const f = this.library.find(file);
    const doc = f && (await this.read(f));
    const all = objs(doc?.modifier_library);
    const raw = all.find((m) => str(m.id) === id) ?? all[0];
    return raw ? offsetsOf(raw) : null;
  }

  async pose(path: string): Promise<DazPose | null> {
    const doc = await this.doc(path, new Set());
    if (!doc) return null;
    const nodes = new Map<string, (number | null)[]>();
    const dials = new Map<string, number>();
    const put = (node: string, id: string, rawProp: string, value: unknown) => {
      if (typeof value !== 'number') return;
      const prop = propOf(rawProp);
      const m = /^(rotation|translation)\/([xyz])$/.exec(prop);
      if (m && !id) {
        const row = nodes.get(node) ?? [null, null, null, null, null, null];
        row[(m[1] === 'rotation' ? 0 : 3) + 'xyz'.indexOf(m[2]!)] = value;
        nodes.set(node, row);
      } else if (prop === 'value' && id && !id.includes('/')) dials.set(id, value);
    };
    for (const a of objs(obj(doc.scene).animations)) {
      const r = parseRef(str(a.url));
      put(r.node, r.id, r.prop, list(list(a.keys)[0])[1]);
    }
    return { nodes: [...nodes], dials: [...dials] };
  }
  /** 材質檔：哪一塊材質換成什麼 */
  async look(path: string): Promise<{ changes: SurfaceChange[]; missing: string[] }> {
    const missing = new Set<string>();
    const doc = await this.doc(path, missing);
    const found = doc ? await this.channels(doc, null, missing) : new Map();
    return {
      changes: [...found].map(([name, { c, imageOf }]) => changeOf(name, c, imageOf)),
      missing: [...missing],
    };
  }
}
