// Rubik's Cube solver for rubiks-cube-solver-01: Kociemba's two-phase algorithm (twophase.mjs, corrected phase-2
// coordinates) run under all 24 cube orientations, keeping the shortest solution found, then refined on the best
// orientations. Every search is bounded by a node count, never the clock, so two runs write the same bytes.
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS, rotateFacelets, mapMoveBack } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Work budgets per cube (search nodes, deterministic): a small pass over all 24 orientations, then a deeper
// refinement of the three most promising ones, strictly shorter than the incumbent each time.
const PER_ROT = 700_000;
const REFINE = 15_000_000;
const TOPK = 3;

initTables();
for (const id of readdirSync(I).sort()) {
  const text = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(text);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  const results = [];
  for (let ri = 0; ri < ROTATIONS.length; ri++) {
    const c2 = Cube.fromFacelets(rotateFacelets(text, ROTATIONS[ri]));
    const r = solve(c2, { maxLength: 22, nodes: PER_ROT });
    if (r.moves !== null) results.push({ ri, len: r.moves.length, moves: r.moves });
  }
  results.sort((a, b) => a.len - b.len);

  let best = results.length > 0 ? results[0] : null;
  for (let k = 0; k < Math.min(TOPK, results.length); k++) {
    const { ri } = results[k];
    const c2 = Cube.fromFacelets(rotateFacelets(text, ROTATIONS[ri]));
    const r = solve(c2, { maxLength: (best === null ? 22 : best.len - 1), nodes: REFINE });
    if (r.moves !== null && (best === null || r.moves.length < best.len)) {
      best = { ri, len: r.moves.length, moves: r.moves };
    }
  }

  // Fallback: the plain first solution, as the house baseline answers; only when the budgeted search found none.
  if (best === null) {
    const r = solve(cube, { maxLength: 22, first: true });
    best = { ri: -1, len: r.moves ? r.moves.length : 0, moves: r.moves };
  }

  let moves = best.moves;
  if (best.ri >= 0) moves = moves.map((m) => mapMoveBack(m, ROTATIONS[best.ri]));

  // Last-resort check: never write a move string that does not solve the cube.
  const check = cube.clone();
  check.apply(moves);
  if (!check.isSolved()) {
    const r = solve(cube, { maxLength: 22, first: true });
    moves = r.moves;
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
