const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { withDangerousMod } = require("expo/config-plugins");

const ANDROID_DENSITIES = [
  { folder: "drawable-mdpi", scale: 1 },
  { folder: "drawable-hdpi", scale: 1.5 },
  { folder: "drawable-xhdpi", scale: 2 },
  { folder: "drawable-xxhdpi", scale: 3 },
  { folder: "drawable-xxxhdpi", scale: 4 },
];

const BASE_CANVAS_DP = 288;
const BASE_ICON_DP = 200;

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

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodeRgbaPng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
    throw new Error(`Invalid PNG signature: ${filePath}`);
  }
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];
  let offset = 8;

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    const data = buf.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "IDAT") {
      idatChunks.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }

  if (bitDepth !== 8 || colorType !== 6) {
    throw new Error(`Expected 8-bit RGBA PNG at ${filePath}, got bitDepth=${bitDepth} colorType=${colorType}`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const stride = width * bpp;
  const pixels = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    const filter = raw[rowStart];
    const outRow = y * stride;
    const prevRow = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const val = raw[rowStart + 1 + x];
      const a = x >= bpp ? pixels[outRow + x - bpp] : 0;
      const b = y > 0 ? pixels[prevRow + x] : 0;
      const c = y > 0 && x >= bpp ? pixels[prevRow + x - bpp] : 0;

      let decoded = val;
      if (filter === 1) decoded = (val + a) & 0xff;
      else if (filter === 2) decoded = (val + b) & 0xff;
      else if (filter === 3) decoded = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) decoded = (val + paethPredictor(a, b, c)) & 0xff;
      pixels[outRow + x] = decoded;
    }
  }

  return { width, height, pixels };
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodeRgbaPng(width, height, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const outStart = y * (stride + 1);
    raw[outStart] = 0; // filter None
    pixels.copy(raw, outStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * Downsamples source RGBA pixels with premultiplied alpha box/bilinear filtering
 * centered onto a transparent RGBA canvas.
 */
function renderCenteredSplashBuffer(src, canvasSize, iconSize) {
  const out = Buffer.alloc(canvasSize * canvasSize * 4); // already zeroed = transparent
  const offset = Math.floor((canvasSize - iconSize) / 2);
  const scaleX = src.width / iconSize;
  const scaleY = src.height / iconSize;

  for (let dy = 0; dy < iconSize; dy++) {
    const sy0 = dy * scaleY;
    const sy1 = Math.min(src.height, (dy + 1) * scaleY);
    const yMin = Math.floor(sy0);
    const yMax = Math.min(src.height - 1, Math.floor(sy1 - 1e-6));

    for (let dx = 0; dx < iconSize; dx++) {
      const sx0 = dx * scaleX;
      const sx1 = Math.min(src.width, (dx + 1) * scaleX);
      const xMin = Math.floor(sx0);
      const xMax = Math.min(src.width - 1, Math.floor(sx1 - 1e-6));

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;
      let totalWeight = 0;

      for (let sy = yMin; sy <= yMax; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        for (let sx = xMin; sx <= xMax; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          const w = wx * wy;
          const idx = (sy * src.width + sx) * 4;
          const a = src.pixels[idx + 3] / 255;
          sumR += src.pixels[idx] * a * w;
          sumG += src.pixels[idx + 1] * a * w;
          sumB += src.pixels[idx + 2] * a * w;
          sumA += a * w;
          totalWeight += w;
        }
      }

      if (totalWeight > 0 && sumA > 0) {
        const outIdx = ((offset + dy) * canvasSize + (offset + dx)) * 4;
        const alphaNorm = sumA / totalWeight;
        out[outIdx] = Math.min(255, Math.round(sumR / sumA));
        out[outIdx + 1] = Math.min(255, Math.round(sumG / sumA));
        out[outIdx + 2] = Math.min(255, Math.round(sumB / sumA));
        out[outIdx + 3] = Math.min(255, Math.round(alphaNorm * 255));
      }
    }
  }

  return encodeRgbaPng(canvasSize, canvasSize, out);
}

function regenerateTransparentAndroidSplashLogos(projectRoot) {
  const sourcePath = path.join(projectRoot, "assets/images/splash-icon.png");
  const resDir = path.join(projectRoot, "android/app/src/main/res");
  if (!fs.existsSync(sourcePath) || !fs.existsSync(resDir)) return;

  const src = decodeRgbaPng(sourcePath);
  for (const { folder, scale } of ANDROID_DENSITIES) {
    const targetDir = path.join(resDir, folder);
    if (!fs.existsSync(targetDir)) continue;
    const canvasSize = Math.round(BASE_CANVAS_DP * scale);
    const iconSize = Math.round(BASE_ICON_DP * scale);
    const pngBuffer = renderCenteredSplashBuffer(src, canvasSize, iconSize);
    fs.writeFileSync(path.join(targetDir, "splashscreen_logo.png"), pngBuffer);
  }
}

function withTransparentSplashIcon(config) {
  return withDangerousMod(config, [
    "android",
    async (modConfig) => {
      regenerateTransparentAndroidSplashLogos(modConfig.modRequest.projectRoot);
      return modConfig;
    },
  ]);
}

withTransparentSplashIcon.regenerateTransparentAndroidSplashLogos = regenerateTransparentAndroidSplashLogos;
module.exports = withTransparentSplashIcon;
