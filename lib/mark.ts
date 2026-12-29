/**
 * The AH monogram (Abdul Hanan) forged on a 38 by 18 integer grid.
 * Every edge is strictly horizontal, vertical, or 45 degrees so each steel block
 * in the WebGL loader is either a full square or a clean diagonal half-block.
 * Coordinate system: y points up.
 */
export type Point = [number, number];

export const A_OUTER: Point[] = [
  [0, 0],
  [0, 12],
  [6, 18],
  [12, 18],
  [18, 12],
  [18, 0],
  [14, 0],
  [14, 6],
  [4, 6],
  [4, 0],
];

export const A_HOLE: Point[] = [
  [4, 10],
  [4, 11],
  [7, 14],
  [11, 14],
  [14, 11],
  [14, 10],
];

export const H_SHAPE: Point[] = [
  [21, 0],
  [21, 18],
  [25, 18],
  [25, 11],
  [34, 11],
  [34, 18],
  [38, 18],
  [38, 0],
  [34, 0],
  [34, 7],
  [25, 7],
  [25, 0],
];

export const COLS = 38;
export const ROWS = 18;

const toSvgPath = (shape: Point[]) => "M" + shape.map(([x, y]) => `${x} ${ROWS - y}`).join("L") + "Z";

/** Combined even-odd SVG path for Mark and favicon. */
export const markPath = [A_OUTER, A_HOLE, H_SHAPE].map(toSvgPath).join("");
