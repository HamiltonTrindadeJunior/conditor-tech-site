/**
 * Gerador local de QR Code ISO/IEC 18004 (zero dependências externas).
 * Suporta modo Byte (UTF-8), correção de erro L (ECC L), Versões 1–16
 * (até 586 bytes UTF-8) com cálculo real de Reed-Solomon em GF(256),
 * máscaras oficiais 0–7 e seleção de menor penalidade.
 *
 * Produz SVG inline nítido para escaneamento direto no celular sem
 * enviar dados pessoais para APIs de terceiros.
 */

// Capacidade em bytes (modo Byte, ECC L) por versão 1..16
const BYTE_CAP_L = [0, 17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458, 520, 586];
// [totalCodewords, ecCodewordsPerBlock, blocksGroup1, dataPerBlockG1, blocksGroup2, dataPerBlockG2]
const RS_BLOCKS_L = [
  null,
  [26, 7, 1, 19, 0, 0],     // V1
  [44, 10, 1, 34, 0, 0],    // V2
  [70, 15, 1, 55, 0, 0],    // V3
  [100, 20, 1, 80, 0, 0],   // V4
  [134, 26, 1, 108, 0, 0],  // V5
  [172, 18, 2, 68, 0, 0],   // V6
  [196, 20, 2, 78, 0, 0],   // V7
  [242, 24, 2, 97, 0, 0],   // V8
  [292, 30, 2, 116, 0, 0],  // V9
  [346, 18, 2, 68, 2, 69],  // V10
  [404, 20, 4, 81, 0, 0],   // V11
  [466, 24, 2, 92, 2, 93],  // V12
  [532, 26, 4, 107, 0, 0],  // V13
  [581, 30, 3, 115, 1, 116],// V14
  [655, 22, 5, 87, 1, 88],  // V15
  [733, 24, 5, 98, 1, 99],  // V16
];
const ALIGN_POS = [
  [],
  [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
  [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
  [6, 30, 54], [6, 32, 58], [6, 34, 62],
  [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74],
];

// Tabelas GF(256) com polinômio primitivo 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree) {
  let g = [1];
  for (let i = 0; i < degree; i++) {
    const ng = new Array(g.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < g.length; j++) {
      ng[j] ^= g[j];
      ng[j + 1] ^= gfMul(g[j], factor);
    }
    g = ng;
  }
  return g;
}

function rsEncode(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function pickVersion(byteLen) {
  for (let v = 1; v <= 16; v++) {
    if (byteLen <= BYTE_CAP_L[v]) return v;
  }
  return 0;
}

function encodeData(bytes, version) {
  const [, ecLen, b1, d1, b2, d2] = RS_BLOCKS_L[version];
  const totalData = b1 * d1 + b2 * d2;
  const bits = [];
  const push = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  push(0b0100, 4); // Modo Byte
  push(bytes.length, version >= 10 ? 16 : 8);
  for (const b of bytes) push(b, 8);
  const maxBits = totalData * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const data = new Uint8Array(totalData);
  for (let i = 0; i < bits.length / 8; i++) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i * 8 + j];
    data[i] = byte;
  }
  const pad = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < totalData; i++, p ^= 1) data[i] = pad[p];

  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < b1; i++) {
    const blk = data.slice(offset, offset + d1);
    dataBlocks.push(blk);
    ecBlocks.push(rsEncode(blk, ecLen));
    offset += d1;
  }
  for (let i = 0; i < b2; i++) {
    const blk = data.slice(offset, offset + d2);
    dataBlocks.push(blk);
    ecBlocks.push(rsEncode(blk, ecLen));
    offset += d2;
  }

  const out = [];
  const maxD = Math.max(d1, d2);
  for (let i = 0; i < maxD; i++) {
    for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
  }
  for (let i = 0; i < ecLen; i++) {
    for (const blk of ecBlocks) out.push(blk[i]);
  }
  return out;
}

function makeMatrix(size) {
  const m = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));
  return { m, reserved };
}

function setMod(ctx, r, c, val, isRes = true) {
  if (r < 0 || c < 0 || r >= ctx.m.length || c >= ctx.m.length) return;
  ctx.m[r][c] = val ? 1 : 0;
  if (isRes) ctx.reserved[r][c] = 1;
}

function placeFinder(ctx, row, col) {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const dark = inBox && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
      setMod(ctx, row + r, col + c, dark);
    }
  }
}

function placeAlignment(ctx, row, col) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
      setMod(ctx, row + r, col + c, dark);
    }
  }
}

function bchEncode(val, poly, deg) {
  let d = val << deg;
  while ((31 - Math.clz32(d)) >= deg) {
    d ^= poly << ((31 - Math.clz32(d)) - deg);
  }
  return (val << deg) | d;
}

function placeFormat(ctx, mask) {
  const size = ctx.m.length;
  // ECC L = 0b01
  const raw = bchEncode((0b01 << 3) | mask, 0b10100110111, 10) ^ 0b101010000010010;
  const bit = (i) => (raw >>> i) & 1;
  // Top-left horizontal & vertical
  for (let i = 0; i < 6; i++) setMod(ctx, 8, i, bit(14 - i));
  setMod(ctx, 8, 7, bit(8));
  setMod(ctx, 8, 8, bit(7));
  setMod(ctx, 7, 8, bit(6));
  for (let i = 0; i < 6; i++) setMod(ctx, 5 - i, 8, bit(5 - i));
  // Bottom-left vertical & top-right horizontal
  for (let i = 0; i < 7; i++) setMod(ctx, size - 1 - i, 8, bit(14 - i));
  for (let i = 0; i < 8; i++) setMod(ctx, 8, size - 8 + i, bit(7 - i));
}

function placeVersion(ctx, version) {
  if (version < 7) return;
  const size = ctx.m.length;
  const bits = bchEncode(version, 0b1111100100101, 12);
  for (let i = 0; i < 18; i++) {
    const val = (bits >>> i) & 1;
    const r = Math.floor(i / 3);
    const c = size - 11 + (i % 3);
    setMod(ctx, r, c, val);
    setMod(ctx, c, r, val);
  }
}

function maskFn(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function penalty(m) {
  const n = m.length;
  let score = 0;
  // Rule 1: runs
  for (let r = 0; r < n; r++) {
    let run = 1;
    for (let c = 1; c < n; c++) {
      if (m[r][c] === m[r][c - 1]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let c = 0; c < n; c++) {
    let run = 1;
    for (let r = 1; r < n; r++) {
      if (m[r][c] === m[r - 1][c]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
    }
  }
  // Rule 4: dark ratio
  let dark = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) dark++;
  const pct = (dark * 100) / (n * n);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function generateQRMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  const version = pickVersion(bytes.length);
  if (!version) return null;

  const size = version * 4 + 17;
  const codewords = encodeData(bytes, version);
  const bits = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1);
  }

  let bestMatrix = null;
  let bestScore = Infinity;

  for (let mask = 0; mask < 8; mask++) {
    const ctx = makeMatrix(size);
    placeFinder(ctx, 0, 0);
    placeFinder(ctx, 0, size - 7);
    placeFinder(ctx, size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const v = i % 2 === 0;
      setMod(ctx, 6, i, v);
      setMod(ctx, i, 6, v);
    }

    // Alignment patterns
    const pos = ALIGN_POS[version];
    for (const r of pos) {
      for (const c of pos) {
        if ((r < 9 && c < 9) || (r < 9 && c > size - 10) || (r > size - 10 && c < 9)) continue;
        placeAlignment(ctx, r, c);
      }
    }

    // Dark module + reserve format/version areas
    setMod(ctx, 4 * version + 9, 8, 1);
    placeFormat(ctx, mask);
    placeVersion(ctx, version);

    // Zigzag data placement
    let bi = 0;
    let upward = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let i = 0; i < size; i++) {
        const r = upward ? size - 1 - i : i;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!ctx.reserved[r][c]) {
            const rawBit = bi < bits.length ? bits[bi++] : 0;
            const masked = maskFn(mask, r, c) ? rawBit ^ 1 : rawBit;
            ctx.m[r][c] = masked;
          }
        }
      }
      upward = !upward;
    }

    const s = penalty(ctx.m);
    if (s < bestScore) {
      bestScore = s;
      bestMatrix = ctx.m;
    }
  }
  return bestMatrix;
}

/**
 * Gera um elemento <svg> seguro (DOM API, sem innerHTML).
 * Sempre renderizado com quiet zone de 4 módulos e alto contraste (escuro sobre claro)
 * para garantir leitura confiável em qualquer câmera mobile, inclusive em Dark Mode.
 */
export function renderQRSvgElement(text, { label = 'QR Code', sizePx = 156 } = {}) {
  const NS = 'http://www.w3.org/2000/svg';
  const matrix = generateQRMatrix(text);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  svg.setAttribute('width', String(sizePx));
  svg.setAttribute('height', String(sizePx));

  if (!matrix) {
    svg.setAttribute('viewBox', '0 0 100 100');
    const bg = document.createElementNS(NS, 'rect');
    bg.setAttribute('width', '100');
    bg.setAttribute('height', '100');
    bg.setAttribute('fill', '#F4F5F7');
    svg.appendChild(bg);
    return svg;
  }

  const quiet = 4;
  const dim = matrix.length + quiet * 2;
  svg.setAttribute('viewBox', `0 0 ${dim} ${dim}`);
  svg.setAttribute('shape-rendering', 'crispEdges');

  const bg = document.createElementNS(NS, 'rect');
  bg.setAttribute('width', String(dim));
  bg.setAttribute('height', String(dim));
  bg.setAttribute('fill', '#F4F5F7');
  svg.appendChild(bg);

  let d = '';
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (matrix[r][c]) {
        d += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
  }
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', '#0B0D10');
  svg.appendChild(path);
  return svg;
}
