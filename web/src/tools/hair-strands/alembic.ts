/**
 * Alembic（.abc，Ogawa 格式）的曲線檔：髮絲用。Blender、Maya、Unreal 都能匯入。
 * 檔案是一棵樹：每個「群」先放孩子的位址，「資料」先放長度再放內容；位址最高位是 1 表示那是資料。
 * groom_ 開頭的屬性是 Unreal 的頭髮（Groom）規定的名稱。
 */

export interface CurveSet {
  name: string;
  /** 每一根幾個點 */
  points: number;
  /** x,y,z */
  pos: Float32Array;
  /** 每一點的粗細（直徑） */
  width: Float32Array;
  /** 每一點的顏色 */
  color: Float32Array;
  /** 每一根屬於哪一束 */
  group: Int32Array;
  /** 每一根的根部在頭皮的哪裡（0～1） */
  uv: Float32Array;
  /** 引導線（Unreal 拿來做物理） */
  guide: boolean;
}

const IS_DATA = 0x80000000;
const POD = { bool: 0, u8: 1, i16: 4, i32: 6, f32: 10, f64: 11 } as const;
const CURVE = 'schema=AbcGeom_Curve_v2;schemaBaseType=AbcGeom_GeomBase_v1';
const XFORM = 'schema=AbcGeom_Xform_v3';
const text = (s: string) => new TextEncoder().encode(s);
const raw = (a: ArrayBufferView) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);

function join(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
/** 內容的指紋（讀檔的軟體用來判斷兩份資料是不是一樣）：四個 FNV-1a，每一個跳著看 */
function print(parts: readonly Uint8Array[]): Uint8Array {
  const h = Uint32Array.of(0x811c9dc5, 0x01000193, 0xdeadbeef, 0x9e3779b9);
  let n = 0;
  for (const p of parts) {
    const step = p.length > 65536 ? 5 : 1;
    for (let i = 0; i < p.length; i += step) {
      const k = n++ & 3;
      h[k] = Math.imul(h[k]! ^ p[i]! ^ (i & 0xff00), 0x01000193);
    }
    h[0] = Math.imul(h[0]! ^ p.length, 0x01000193);
    h[1]! ^= Math.imul(h[0]!, 0x85ebca6b);
  }
  return raw(h);
}

/** 位址：低 32 位＋是不是資料（檔案不會超過 4 GB） */
interface At {
  low: number;
  data: boolean;
}
interface Prop {
  name: string;
  meta: string;
  /** 0＝裡面還有東西 */
  flags: number;
  at: At;
  key: Uint8Array;
}
interface Node {
  head: Uint8Array;
  at: At;
  key: Uint8Array;
}
const EMPTY_DATA: At = { low: 0, data: true };

class Ogawa {
  private readonly parts: Uint8Array<ArrayBuffer>[] = [];
  private size = 0;
  private readonly start = new Uint8Array(16);
  constructor() {
    this.start.set(text('Ogawa'));
    this.start.set([0xff, 0, 1], 5);
    this.push(this.start);
  }
  private push(b: Uint8Array): number {
    const at = this.size;
    this.parts.push(b as Uint8Array<ArrayBuffer>);
    this.size += b.length;
    return at;
  }
  data(...blocks: Uint8Array[]): At {
    const n = blocks.reduce((s, b) => s + b.length, 0);
    if (!n) return EMPTY_DATA;
    const low = this.push(raw(Uint32Array.of(n, 0)));
    for (const b of blocks) this.push(b);
    return { low, data: true };
  }
  group(kids: readonly At[]): At {
    if (!kids.length) return { low: 0, data: false };
    const v = new Uint32Array((kids.length + 1) * 2);
    v[0] = kids.length;
    kids.forEach((k, i) => {
      v[i * 2 + 2] = k.low;
      v[i * 2 + 3] = k.data ? IS_DATA : 0;
    });
    return { low: this.push(raw(v)), data: false };
  }
  /** 一個值（array＝一整串） */
  value(
    name: string,
    pod: number,
    size: number,
    v: ArrayBufferView,
    meta = '',
    array = false,
  ): Prop {
    const bytes = raw(v);
    const key = print([bytes]);
    const sample = this.data(key, bytes);
    return {
      name,
      meta,
      /* 種類（1 單值、2 整串）、一個值幾個數、型別、「只有一格、不會變」 */
      flags: (array ? 2 : 1) | (pod << 4) | 0xc00 | (size << 12),
      at: this.group(array ? [sample, EMPTY_DATA] : [sample]),
      key,
    };
  }
  /** 一包屬性 */
  pack(name: string, kids: readonly Prop[], meta = ''): Prop {
    const heads = join(
      kids.map((k) => {
        const [n, m] = [text(k.name), text(k.meta)];
        return join([
          /* 說明不在常用表裡（0xff），長度與名稱都用一個位元組記 */
          raw(Uint32Array.of(k.flags | (m.length ? 0xff << 20 : 0))),
          k.flags ? Uint8Array.of(1) : new Uint8Array(),
          Uint8Array.of(n.length),
          n,
          m.length ? join([Uint8Array.of(m.length), m]) : new Uint8Array(),
        ]);
      }),
    );
    const at = this.group(kids.length ? [...kids.map((k) => k.at), this.data(heads)] : []);
    return { name, meta, flags: 0, at, key: print([heads, ...kids.map((k) => k.key)]) };
  }
  object(name: string, meta: string, props: Prop, kids: readonly Node[] = []): Node {
    const heads = join(kids.map((k) => k.head));
    const inner = print([heads, ...kids.map((k) => k.key)]);
    const at = this.group([props.at, ...kids.map((k) => k.at), this.data(heads, props.key, inner)]);
    const [n, m] = [text(name), text(meta)];
    return {
      head: join([
        raw(Uint32Array.of(n.length)),
        n,
        m.length ? join([Uint8Array.of(0xff), raw(Uint32Array.of(m.length)), m]) : Uint8Array.of(0),
      ]),
      at,
      key: print([props.key, inner]),
    };
  }
  finish(top: Node, info: string): Blob {
    const time = new Uint8Array(24);
    const v = new DataView(time.buffer);
    v.setUint32(0, 1, true);
    v.setFloat64(4, 1, true);
    v.setUint32(12, 1, true);
    const root = this.group([
      this.data(raw(Int32Array.of(0))),
      this.data(raw(Int32Array.of(10809))),
      top.at,
      this.data(text(info)),
      this.data(time),
      EMPTY_DATA,
    ]);
    new DataView(this.start.buffer).setUint32(8, root.low, true);
    return new Blob(this.parts, { type: 'application/octet-stream' });
  }
}

function curves(w: Ogawa, c: CurveSet, firstId: number): Node {
  const n = c.pos.length / 3 / c.points;
  const geo = (
    name: string,
    v: Float32Array | Int32Array,
    scope: 'uni' | 'vtx',
    size = 1,
  ): Prop => {
    const whole = v instanceof Int32Array;
    return w.value(
      name,
      whole ? POD.i32 : POD.f32,
      size,
      v,
      `arrayExtent=1;geoScope=${scope};${size > 1 ? 'interpretation=vector;' : ''}isGeomParam=true;podExtent=${size};podName=${whole ? 'int32_t' : 'float32_t'}`,
      true,
    );
  };
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  c.pos.forEach((v, i) => {
    lo[i % 3] = Math.min(lo[i % 3]!, v);
    hi[i % 3] = Math.max(hi[i % 3]!, v);
  });
  const width = geo('groom_width', c.width, 'vtx');
  const extra = w.pack('.arbGeomParams', [
    geo('groom_guide', new Int32Array(n).fill(c.guide ? 1 : 0), 'uni'),
    geo('groom_group_id', c.group, 'uni'),
    geo(
      'groom_id',
      Int32Array.from({ length: n }, (_, i) => firstId + i),
      'uni',
    ),
    geo('groom_root_uv', c.uv, 'uni', 2),
    width,
    geo('groom_color', c.color, 'vtx', 3),
  ]);
  const geom = w.pack(
    '.geom',
    [
      w.value('.selfBnds', POD.f64, 6, Float64Array.of(...lo, ...hi), 'interpretation=box'),
      w.value('P', POD.f32, 3, c.pos, 'geoScope=vtx;interpretation=point', true),
      w.value('nVertices', POD.i32, 1, new Int32Array(n).fill(c.points), '', true),
      /* 直線段、不封閉 */
      w.value('curveBasisAndType', POD.u8, 4, Uint8Array.of(1, 0, 0, 0)),
      { ...width, name: 'width' },
      extra,
    ],
    CURVE,
  );
  return w.object(c.name, `${CURVE};schemaObjTitle=AbcGeom_Curve_v2:.geom`, w.pack('', [geom]));
}

export function writeAlembic(sets: readonly CurveSet[]): Blob {
  const w = new Ogawa();
  let id = 0;
  const kids = sets.map((c) => {
    const node = curves(w, c, id);
    id += c.pos.length / 3 / c.points;
    return node;
  });
  const flat = new Float64Array(16);
  for (const i of [0, 5, 10, 15]) flat[i] = 1;
  const xform = w.pack(
    '.xform',
    [
      w.value('.inherits', POD.bool, 1, Uint8Array.of(1)),
      w.value('.ops', POD.u8, 1, Uint8Array.of(0x30)),
      w.value('.vals', POD.f64, 16, flat),
      w.pack('.userProperties', [
        w.value('groom_version_major', POD.i16, 1, Int16Array.of(1)),
        w.value('groom_version_minor', POD.i16, 1, Int16Array.of(5)),
      ]),
    ],
    XFORM,
  );
  const groom = w.object(
    'Groom',
    `${XFORM};schemaObjTitle=AbcGeom_Xform_v3:.xform`,
    w.pack('', [xform]),
    kids,
  );
  return w.finish(w.object('', '', w.pack('', []), [groom]), '_ai_Application=TRPG Toolkit');
}
