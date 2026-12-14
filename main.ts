// Fastest top-10 word frequency (Node.js 22, standard library only).
//
// Strategy: one pass over the raw input Buffer. Words are hashed byte by
// byte while scanning and counted in a custom open-addressing hash table
// backed by typed arrays (start offset, length, count, hash per slot).
// No string is allocated per occurrence -- the only strings built are the
// at most ten output words. Occupied slot indices are remembered so the
// top-10 selection scans distinct words only, keeping a running worst-of-
// ten threshold (count descending, then word ascending for ties).
const fs = require("node:fs");

const inName = fs.readdirSync("/input")[0];
const id = inName.endsWith(".in") ? inName.slice(0, -3) : inName;
const buf = fs.readFileSync("/input/" + inName);
const n = buf.length;

// Size the table from the input length; it doubles if the distinct-word
// load ever passes 70%, so all-unique inputs stay correct and fast.
let cap = 256;
while (cap < n / 32) cap *= 2;
let starts = new Int32Array(cap);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let hashes = new Int32Array(cap);
let occ = [];
let distinct = 0;

function grow() {
  const oldStarts = starts, oldLens = lens, oldCounts = counts, oldHashes = hashes;
  cap *= 2;
  starts = new Int32Array(cap);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  hashes = new Int32Array(cap);
  const mask = cap - 1;
  for (let k = 0; k < occ.length; k++) {
    const o = occ[k];
    const h = oldHashes[o];
    let idx = (h ^ (h >>> 16)) & mask;
    while (counts[idx] !== 0) idx = (idx + 1) & mask;
    starts[idx] = oldStarts[o];
    lens[idx] = oldLens[o];
    counts[idx] = oldCounts[o];
    hashes[idx] = h;
    occ[k] = idx;
  }
}

let i = 0;
while (i < n) {
  while (i < n && buf[i] <= 32) i++;
  if (i >= n) break;
  const s = i;
  let h = 0;
  // Polynomial hash (h * 31 + byte) via shifts; benchmarked level with
  // Math.imul and FNV variants on the 1.37 MB practice case, and the
  // table sizing above (length / 32) was within noise of the fastest
  // smaller table while keeping load factor low for larger vocabularies.
  while (i < n && buf[i] > 32) {
    h = ((h << 5) - h + buf[i]) | 0;
    i++;
  }
  const len = i - s;
  let mask = cap - 1;
  let idx = (h ^ (h >>> 16)) & mask;
  for (;;) {
    if (counts[idx] === 0) {
      if (distinct + 1 > cap * 0.7) {
        grow();
        mask = cap - 1;
        idx = (h ^ (h >>> 16)) & mask;
        continue;
      }
      starts[idx] = s;
      lens[idx] = len;
      counts[idx] = 1;
      hashes[idx] = h;
      occ.push(idx);
      distinct++;
      break;
    }
    if (hashes[idx] === h && lens[idx] === len) {
      const st = starts[idx];
      let eq = true;
      for (let j = 0; j < len; j++) {
        if (buf[st + j] !== buf[s + j]) { eq = false; break; }
      }
      if (eq) { counts[idx]++; break; }
    }
    idx = (idx + 1) & mask;
  }
}

// Lexicographic compare of two table words by raw bytes: -1, 0 or 1.
function lexCmp(a, b) {
  const la = lens[a], lb = lens[b];
  const sa = starts[a], sb = starts[b];
  const m = la < lb ? la : lb;
  for (let j = 0; j < m; j++) {
    const d = buf[sa + j] - buf[sb + j];
    if (d !== 0) return d;
  }
  return la - lb;
}

// Rank order: higher count first, ties by ascending word.
// "Worse" = lower count, or equal count and lexicographically larger.
function worse(a, b) {
  if (counts[a] !== counts[b]) return counts[a] < counts[b];
  return lexCmp(a, b) > 0;
}

const best = [];
let worstPos = -1;
function recomputeWorst() {
  worstPos = 0;
  for (let j = 1; j < best.length; j++) {
    if (worse(best[j], best[worstPos])) worstPos = j;
  }
}

for (let k = 0; k < occ.length; k++) {
  const idx = occ[k];
  if (best.length < 10) {
    best.push(idx);
    if (best.length === 10) recomputeWorst();
  } else if (
    counts[idx] > counts[best[worstPos]] ||
    (counts[idx] === counts[best[worstPos]] && lexCmp(idx, best[worstPos]) < 0)
  ) {
    best[worstPos] = idx;
    recomputeWorst();
  }
}

best.sort((a, b) => counts[b] - counts[a] || lexCmp(a, b));

let out = "";
for (let k = 0; k < best.length; k++) {
  const idx = best[k];
  out += buf.toString("latin1", starts[idx], starts[idx] + lens[idx]) +
    " " + counts[idx] + "\n";
}

try {
  fs.writeFileSync("/output/" + id + ".out", out);
} catch (e) {
  fs.mkdirSync("/output", { recursive: true });
  fs.writeFileSync("/output/" + id + ".out", out);
}
