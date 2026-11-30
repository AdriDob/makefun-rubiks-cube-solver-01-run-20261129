// Cube rotation helpers: rotate the facelet string by any of the 24 proper rotations,
// and map solution moves back to the original frame.
import { FACES, Cube } from './cube.mjs';

// face index in URFDLB -> normal, screen-right (col+), screen-down (row+)
const GEO = [
  { n: [0, 1, 0], sr: [1, 0, 0], sd: [0, 0, 1] },   // U
  { n: [1, 0, 0], sr: [0, 0, -1], sd: [0, -1, 0] }, // R
  { n: [0, 0, 1], sr: [1, 0, 0], sd: [0, -1, 0] },  // F
  { n: [0, -1, 0], sr: [1, 0, 0], sd: [0, 0, -1] }, // D
  { n: [-1, 0, 0], sr: [0, 0, 1], sd: [0, -1, 0] }, // L
  { n: [0, 0, -1], sr: [-1, 0, 0], sd: [0, -1, 0] },// B
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const key = (v) => v.join(',');

// position and normal of each of the 54 facelets
const POS = new Array(54), NOR = new Array(54);
for (let f = 0; f < 6; f++) {
  const { n, sr, sd } = GEO[f];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const i = 9 * f + 3 * r + c;
    POS[i] = add(n, add(mul(sr, c - 1), mul(sd, r - 1)));
    NOR[i] = n;
  }
}
const slotOf = new Map();
POS.forEach((p, i) => slotOf.set(key(p) + '|' + key(NOR[i]), i));

// all 24 proper rotations: signed permutation matrices, det +1
function rotations() {
  const out = [];
  const perms = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  for (const p of perms) for (const s0 of [1,-1]) for (const s1 of [1,-1]) for (const s2 of [1,-1]) {
    const M = [[0,0,0],[0,0,0],[0,0,0]];
    const sg = [s0,s1,s2];
    for (let r = 0; r < 3; r++) M[r][p[r]] = sg[r];
    // determinant
    const det = M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1]) - M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0]) + M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0]);
    if (det === 1) out.push(M);
  }
  return out;
}
const applyM = (M, v) => [M[0][0]*v[0]+M[0][1]*v[1]+M[0][2]*v[2], M[1][0]*v[0]+M[1][1]*v[1]+M[1][2]*v[2], M[2][0]*v[0]+M[2][1]*v[1]+M[2][2]*v[2]];

export const ROTATIONS = rotations().map((M) => {
  // perm[i] = new slot index that old facelet i moves to
  const perm = new Array(54);
  const phi = new Array(6); // old face -> new face
  for (let i = 0; i < 54; i++) {
    const p = applyM(M, POS[i]);
    const n = applyM(M, NOR[i]);
    perm[i] = slotOf.get(key(p) + '|' + key(n));
  }
  for (let f = 0; f < 6; f++) {
    const n = applyM(M, GEO[f].n);
    phi[f] = GEO.findIndex((g) => dot(g.n, n) === 1);
  }
  return { M, perm, phi };
});

// rotated facelet string: s2[perm[i]] = tau(s[i]); tau maps old face letter -> new face letter (phi)
export function rotateFacelets(s, rot) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) {
    const ch = s[i];
    const fi = FACES.indexOf(ch);
    const nch = fi >= 0 ? FACES[rot.phi[fi]] : ch;
    out[rot.perm[i]] = nch;
  }
  return out.join('');
}

// inverse: given rotated string and rot, recover original
export function unrotateFacelets(s2, rot) {
  const inv = new Array(54);
  for (let i = 0; i < 54; i++) inv[rot.perm[i]] = i;
  const phiInv = new Array(6);
  for (let f = 0; f < 6; f++) phiInv[rot.phi[f]] = f;
  const out = new Array(54);
  for (let j = 0; j < 54; j++) {
    const i = inv[j];
    const ch = s2[j];
    const fi = FACES.indexOf(ch);
    out[i] = fi >= 0 ? FACES[phiInv[fi]] : ch;
  }
  return out.join('');
}

// map a move number (face*3+power) in rotated frame back to original frame
export function mapMoveBack(m, rot) {
  const face = (m / 3) | 0;
  const power = m % 3;
  const phiInv = new Array(6);
  for (let f = 0; f < 6; f++) phiInv[rot.phi[f]] = f;
  return phiInv[face] * 3 + power;
}
