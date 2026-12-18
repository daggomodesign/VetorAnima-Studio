// Escritor ZIP (método "store"), sem dependências. Os ficheiros são mantidos como Blobs (o navegador pode paginá-los para disco).
const TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
export function crc32(data: Uint8Array, crc = 0): number {
  let c = ~crc >>> 0;
  for (let i = 0; i < data.length; i++) c = TABLE[(c ^ data[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
export class ZipWriter {
  private parts: BlobPart[] = [];
  private central: Uint8Array[] = [];
  private offset = 0;
  count = 0;
  private dosTime: number; private dosDate: number;
  constructor() {
    const d = new Date();
    this.dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    this.dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  }
  add(name: string, data: Uint8Array | string) {
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    const nb = new TextEncoder().encode(name), crc = crc32(bytes);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, this.dosTime, true); lh.setUint16(12, this.dosDate, true); lh.setUint32(14, crc, true);
    lh.setUint32(18, bytes.length, true); lh.setUint32(22, bytes.length, true); lh.setUint16(26, nb.length, true); lh.setUint16(28, 0, true);
    this.parts.push(lh.buffer, nb as BlobPart, bytes as BlobPart);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
    ch.setUint16(12, this.dosTime, true); ch.setUint16(14, this.dosDate, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, bytes.length, true); ch.setUint32(24, bytes.length, true); ch.setUint16(28, nb.length, true);
    ch.setUint32(42, this.offset, true);
    const c = new Uint8Array(46 + nb.length); c.set(new Uint8Array(ch.buffer), 0); c.set(nb, 46);
    this.central.push(c);
    this.offset += 30 + nb.length + bytes.length;
    this.count++;
  }
  finish(): Blob {
    let size = 0;
    for (const c of this.central) { this.parts.push(c as BlobPart); size += c.length; }
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, this.central.length, true); e.setUint16(10, this.central.length, true);
    e.setUint32(12, size, true); e.setUint32(16, this.offset, true);
    this.parts.push(e.buffer);
    return new Blob(this.parts, { type: 'application/zip' });
  }
}
