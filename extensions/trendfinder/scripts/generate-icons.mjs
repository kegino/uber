import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "..", "public", "icons");
const SIZES = [16, 32, 48, 128];
const SUPERSAMPLE = 4;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([length, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function inRoundedRect(x, y, w, h, r) {
  if (x < 0 || y < 0 || x >= w || y >= h) return false;
  const dx = x < r ? r - x : x >= w - r ? x - (w - r) : 0;
  const dy = y < r ? r - y : y >= h - r ? y - (h - r) : 0;
  return dx * dx + dy * dy <= r * r;
}

function inLetterT(u, v) {
  const topBar = u >= 0.2 && u <= 0.8 && v >= 0.24 && v <= 0.38;
  const stem = u >= 0.43 && u <= 0.57 && v >= 0.24 && v <= 0.76;
  return topBar || stem;
}

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function samplePixel(x, y, size) {
  const u = x / size;
  const v = y / size;
  const radius = size * 0.22;
  if (!inRoundedRect(x, y, size, size, radius)) return [0, 0, 0, 0];
  if (inLetterT(u, v)) return [255, 255, 255, 255];
  // emerald-400 -> emerald-600 vertical gradient
  const r = lerp(0x34, 0x05, v);
  const g = lerp(0xd3, 0x96, v);
  const b = lerp(0x99, 0x69, v);
  return [r, g, b, 255];
}

function renderIcon(size) {
  const hi = size * SUPERSAMPLE;
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const [pr, pg, pb, pa] = samplePixel(
            x * SUPERSAMPLE + sx,
            y * SUPERSAMPLE + sy,
            hi,
          );
          r += pr;
          g += pg;
          b += pb;
          a += pa;
        }
      }
      const n = SUPERSAMPLE * SUPERSAMPLE;
      const idx = (y * size + x) * 4;
      out[idx] = Math.round(r / n);
      out[idx + 1] = Math.round(g / n);
      out[idx + 2] = Math.round(b / n);
      out[idx + 3] = Math.round(a / n);
    }
  }
  return encodePng(size, size, out);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const file = path.join(OUT_DIR, `icon${size}.png`);
  writeFileSync(file, renderIcon(size));
  console.log(`icon ${size}x${size} -> ${file}`);
}
