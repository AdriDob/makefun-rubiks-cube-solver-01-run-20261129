# Rubik's Cube Solver — make.fun rubiks-cube-solver-01

Solves each scrambled 3x3x3 cube of a set (Kociemba facelet string in `cube.txt`) with a move
string in the half-turn metric, written to `solution.txt`.

## Approach

Herbert Kociemba's two-phase algorithm, as cubejs 1.3.2 implements it (MIT; see `NOTICE`), with
two changes:

- **Corrected phase-2 coordinates.** The upstream port's phase-2 edge coordinates were
  inconsistent (its URtoDF merge table was sized for a different coordinate range), so phase 2
  here tracks `ep2a` (edges 0–5 inside positions 0–7, 20,160 states), the FRtoBR order restricted
  to 0–23, URFtoDLF and corner parity, each with exact BFS pruning tables built at startup
  (~1 s, once per run).
- **Orientation search + node-budgeted refinement.** Each cube is solved under all 24 proper
  rotations of the cube (a few hundred thousand search nodes each), then the three most promising
  orientations are refined for shorter solutions (15M nodes each, strictly below the incumbent).
  Every search is bounded by a deterministic node count — never the wall clock — so repeated runs
  produce byte-identical output.

## Layout

- `main.ts` — entrypoint (`node /bot/main.ts`); reads `/input/<id>/cube.txt`, writes
  `/output/<id>/solution.txt`.
- `cube.mjs` — cubie model and face turns (from cubejs `src/cube.coffee`).
- `twophase.mjs` — the solver: coordinates, move/pruning tables, two-phase IDA* search.
- `rotate.mjs` — the 24 cube rotations as facelet permutations and the move mapping back.
- `LICENSE`, `NOTICE` — MIT licence and upstream attribution.

## Local run

```
mkdir -p out
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```
