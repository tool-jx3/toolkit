/** SWF 的位元讀寫（純函式）：數字是小端序，RECT、MATRIX、SHAPE 這類欄位以位元為單位、從高位開始。 */

export class ByteReader {
  pos: number;
  private bit = 0;
  readonly data: Uint8Array;
  readonly end: number;
  constructor(data: Uint8Array, pos = 0, end = data.length) {
    this.data = data;
    this.pos = pos;
    this.end = Math.min(end, data.length);
  }
  get left(): number {
    return Math.max(0, this.end - this.pos);
  }
  align(): void {
    if (this.bit) {
      this.bit = 0;
      this.pos++;
    }
  }
  bits(n: number): number {
    let v = 0;
    for (let i = 0; i < n; i++) {
      if (this.pos >= this.end) throw new RangeError('SWF 資料不完整');
      v = v * 2 + (((this.data[this.pos] as number) >> (7 - this.bit)) & 1);
      if (++this.bit === 8) {
        this.bit = 0;
        this.pos++;
      }
    }
    return v;
  }
  sbits(n: number): number {
    const v = this.bits(n);
    return n && v >= 2 ** (n - 1) ? v - 2 ** n : v;
  }
  u8(): number {
    this.align();
    if (this.pos >= this.end) throw new RangeError('SWF 資料不完整');
    return this.data[this.pos++] as number;
  }
  u16(): number {
    const a = this.u8();
    return a | (this.u8() << 8);
  }
  s16(): number {
    const v = this.u16();
    return v > 32767 ? v - 65536 : v;
  }
  u32(): number {
    const a = this.u16();
    return a + this.u16() * 65536;
  }
  bytes(n: number): Uint8Array {
    this.align();
    const stop = Math.min(this.end, this.pos + n);
    const out = this.data.subarray(this.pos, stop);
    this.pos = stop;
    return out;
  }
  /** 以 0 結尾的字串 */
  string(): string {
    this.align();
    const from = this.pos;
    while (this.pos < this.end && this.data[this.pos]) this.pos++;
    const s = new TextDecoder().decode(this.data.subarray(from, this.pos));
    this.pos++;
    return s;
  }
}

/** 裝得下這些有號整數要幾個位元 */
export const signedBits = (values: readonly number[]): number =>
  Math.max(1, ...values.map((v) => 33 - Math.clz32(v < 0 ? ~v : v)));

export class ByteWriter {
  private out: number[] = [];
  private cur = 0;
  private bit = 0;
  align(): void {
    while (this.bit) this.bits(0, 1);
  }
  bits(v: number, n: number): void {
    for (let i = n - 1; i >= 0; i--) {
      this.cur = (this.cur << 1) | ((v >> i) & 1);
      if (++this.bit === 8) {
        this.out.push(this.cur & 255);
        this.cur = 0;
        this.bit = 0;
      }
    }
  }
  u8(v: number): void {
    this.align();
    this.out.push(v & 255);
  }
  u16(v: number): void {
    this.u8(v);
    this.u8(v >> 8);
  }
  u32(v: number): void {
    this.u16(v & 0xffff);
    this.u16(v >>> 16);
  }
  bytes(list: ArrayLike<number>): void {
    this.align();
    for (let i = 0; i < list.length; i++) this.out.push((list[i] as number) & 255);
  }
  string(s: string): void {
    this.bytes(new TextEncoder().encode(s));
    this.u8(0);
  }
  done(): Uint8Array<ArrayBuffer> {
    this.align();
    return Uint8Array.from(this.out);
  }
}
