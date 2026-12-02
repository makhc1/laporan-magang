/**
 * Generator QR Code murni JavaScript (ISO/IEC 18004, Byte Mode, EC Level L, Versi 1-10).
 * Bekerja 100% offline tanpa layanan pihak ketiga.
 */

const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
;(function initGalois() {
  let x = 1
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
})()

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGeneratorPoly(degree) {
  let poly = [1]
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0)
    const factor = GF_EXP[i]
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], factor)
    }
    poly = next
  }
  return poly
}

function rsEncode(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount)
  const buf = new Uint8Array(data.length + ecCount)
  buf.set(data)
  for (let i = 0; i < data.length; i += 1) {
    const coef = buf[i]
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j += 1) {
        buf[i + j] ^= gfMul(gen[j], coef)
      }
    }
  }
  return Array.from(buf.slice(data.length))
}

// Versi 1-10 untuk Error Correction Level L (format: [dataBytes, ecPerBlock, blocksGroup1, dataGroup1, blocksGroup2, dataGroup2, alignCenters])
const VERSION_SPECS = [
  null,
  { totalData: 19, ec: 7, g1: [1, 19], g2: [0, 0], align: [] },
  { totalData: 34, ec: 10, g1: [1, 34], g2: [0, 0], align: [6, 18] },
  { totalData: 55, ec: 15, g1: [1, 55], g2: [0, 0], align: [6, 22] },
  { totalData: 80, ec: 20, g1: [1, 80], g2: [0, 0], align: [6, 26] },
  { totalData: 108, ec: 26, g1: [1, 108], g2: [0, 0], align: [6, 30] },
  { totalData: 136, ec: 18, g1: [2, 68], g2: [0, 0], align: [6, 34] },
  { totalData: 156, ec: 20, g1: [2, 78], g2: [0, 0], align: [6, 22, 38] },
  { totalData: 194, ec: 24, g1: [2, 97], g2: [0, 0], align: [6, 24, 42] },
  { totalData: 232, ec: 30, g1: [2, 116], g2: [0, 0], align: [6, 26, 46] },
  { totalData: 274, ec: 18, g1: [2, 68], g2: [2, 69], align: [6, 28, 50] },
]

// Format information bits untuk EC Level L (01) dan mask 0..7 (sudah di-BCH & XOR 0x5412)
const FORMAT_BITS_L = [
  0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976,
]

// Version information bits (BCH 18,6) untuk versi 7..10
const VERSION_BITS = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
}

function encodeUtf8Bytes(text) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(text))
  }
  const out = []
  for (let i = 0; i < text.length; i += 1) {
    out.push(text.charCodeAt(i) & 0xff)
  }
  return out
}

function chooseVersion(byteLen) {
  for (let v = 1; v <= 10; v += 1) {
    const countBits = v <= 9 ? 8 : 16
    const capacityBits = VERSION_SPECS[v].totalData * 8
    const neededBits = 4 + countBits + byteLen * 8
    if (neededBits <= capacityBits) return v
  }
  return 10
}

function buildCodewords(bytes, version) {
  const spec = VERSION_SPECS[version]
  const countBits = version <= 9 ? 8 : 16
  const maxBytes = Math.floor((spec.totalData * 8 - 4 - countBits) / 8)
  const payload = bytes.slice(0, maxBytes)

  const bits = []
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >>> i) & 1)
    }
  }

  // Mode Byte (0100) + panjang + payload
  pushBits(0b0100, 4)
  pushBits(payload.length, countBits)
  for (const b of payload) pushBits(b, 8)

  // Terminator (maks 4 bit 0)
  const totalBits = spec.totalData * 8
  const term = Math.min(4, totalBits - bits.length)
  for (let i = 0; i < term; i += 1) bits.push(0)
  while (bits.length % 8 !== 0) bits.push(0)

  const dataBytes = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j]
    dataBytes.push(byte)
  }

  const pads = [0xec, 0x11]
  let padIdx = 0
  while (dataBytes.length < spec.totalData) {
    dataBytes.push(pads[padIdx % 2])
    padIdx += 1
  }

  const blocks = []
  let offset = 0
  const [g1Count, g1Len] = spec.g1
  const [g2Count, g2Len] = spec.g2
  for (let i = 0; i < g1Count; i += 1) {
    const slice = dataBytes.slice(offset, offset + g1Len)
    offset += g1Len
    blocks.push({ data: slice, ec: rsEncode(slice, spec.ec) })
  }
  for (let i = 0; i < g2Count; i += 1) {
    const slice = dataBytes.slice(offset, offset + g2Len)
    offset += g2Len
    blocks.push({ data: slice, ec: rsEncode(slice, spec.ec) })
  }

  const interleaved = []
  const maxDataLen = Math.max(g1Len, g2Len)
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const blk of blocks) {
      if (i < blk.data.length) interleaved.push(blk.data[i])
    }
  }
  for (let i = 0; i < spec.ec; i += 1) {
    for (const blk of blocks) {
      interleaved.push(blk.ec[i])
    }
  }
  return interleaved
}

function createBaseMatrix(version) {
  const size = version * 4 + 17
  const matrix = Array.from({ length: size }, () => new Array(size).fill(null))
  const reserved = Array.from({ length: size }, () => new Array(size).fill(false))

  const setModule = (r, c, dark) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return
    matrix[r][c] = dark
    reserved[r][c] = true
  }

  const placeFinder = (top, left) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = top + r
        const cc = left + c
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6
        const dark =
          inOuter &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4))
        setModule(rr, cc, dark)
      }
    }
  }

  placeFinder(0, 0)
  placeFinder(0, size - 7)
  placeFinder(size - 7, 0)

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    setModule(6, i, i % 2 === 0)
    setModule(i, 6, i % 2 === 0)
  }

  // Alignment patterns
  const centers = VERSION_SPECS[version].align
  for (const cr of centers) {
    for (const cc of centers) {
      if (reserved[cr][cc]) continue
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc))
          setModule(cr + dr, cc + dc, dist !== 1)
        }
      }
    }
  }

  // Dark module
  setModule(size - 8, 8, true)

  // Reserve format areas
  for (let i = 0; i <= 8; i += 1) {
    if (!reserved[8][i]) reserved[8][i] = true
    if (!reserved[i][8]) reserved[i][8] = true
  }
  for (let i = size - 8; i < size; i += 1) {
    reserved[8][i] = true
    reserved[i][8] = true
  }

  // Version info area (v >= 7)
  if (version >= 7) {
    const vbits = VERSION_BITS[version]
    for (let i = 0; i < 18; i += 1) {
      const bit = Boolean((vbits >>> i) & 1)
      const r = Math.floor(i / 3)
      const c = size - 11 + (i % 3)
      setModule(r, c, bit)
      setModule(c, r, bit)
    }
  }

  return { size, matrix, reserved }
}

function placeData(size, matrix, reserved, codewords) {
  let bitIndex = 0
  const totalBits = codewords.length * 8
  let upward = true

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1
    for (let step = 0; step < size; step += 1) {
      const row = upward ? size - 1 - step : step
      for (let dc = 0; dc < 2; dc += 1) {
        const c = col - dc
        if (reserved[row][c]) continue
        let dark = false
        if (bitIndex < totalBits) {
          const byte = codewords[bitIndex >>> 3]
          dark = Boolean((byte >>> (7 - (bitIndex & 7))) & 1)
          bitIndex += 1
        }
        matrix[row][c] = dark
      }
    }
    upward = !upward
  }
}

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
]

function applyFormat(matrix, size, maskId) {
  const bits = FORMAT_BITS_L[maskId]
  const getBit = (idx) => Boolean((bits >>> idx) & 1)

  // Sekitar finder kiri atas
  const topLeftCoords = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ]
  for (let i = 0; i < 15; i += 1) {
    const [r, c] = topLeftCoords[i]
    matrix[r][c] = getBit(14 - i)
  }

  // Finder kiri bawah & kanan atas
  for (let i = 0; i < 7; i += 1) {
    matrix[size - 1 - i][8] = getBit(14 - i)
  }
  for (let i = 7; i < 15; i += 1) {
    matrix[8][size - 15 + i] = getBit(14 - i)
  }
}

function penaltyScore(matrix, size) {
  let score = 0
  // Runs in rows and cols
  for (let r = 0; r < size; r += 1) {
    let runColor = matrix[r][0]
    let runLen = 1
    for (let c = 1; c < size; c += 1) {
      if (matrix[r][c] === runColor) {
        runLen += 1
        if (runLen === 5) score += 3
        else if (runLen > 5) score += 1
      } else {
        runColor = matrix[r][c]
        runLen = 1
      }
    }
  }
  for (let c = 0; c < size; c += 1) {
    let runColor = matrix[0][c]
    let runLen = 1
    for (let r = 1; r < size; r += 1) {
      if (matrix[r][c] === runColor) {
        runLen += 1
        if (runLen === 5) score += 3
        else if (runLen > 5) score += 1
      } else {
        runColor = matrix[r][c]
        runLen = 1
      }
    }
  }
  // 2x2 blocks
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = matrix[r][c]
      if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) {
        score += 3
      }
    }
  }
  return score
}

export function generateQrMatrix(text) {
  const safeText = String(text || 'https://www.kemhan.go.id/kuathan').trim()
  const bytes = encodeUtf8Bytes(safeText)
  const version = chooseVersion(bytes.length)
  const codewords = buildCodewords(bytes, version)
  const { size, matrix: baseMatrix, reserved } = createBaseMatrix(version)

  placeData(size, baseMatrix, reserved, codewords)

  let bestMatrix = null
  let bestScore = Infinity

  for (let maskId = 0; maskId < 8; maskId += 1) {
    const candidate = baseMatrix.map((row) => row.slice())
    const fn = MASK_FNS[maskId]
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (!reserved[r][c] && fn(r, c)) {
          candidate[r][c] = !candidate[r][c]
        }
      }
    }
    applyFormat(candidate, size, maskId)
    const s = penaltyScore(candidate, size)
    if (s < bestScore) {
      bestScore = s
      bestMatrix = candidate
    }
  }

  return bestMatrix
}
