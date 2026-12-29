/**
 * The FH monogram (Fadhilah Hanan) forged on a 38 by 18 integer grid.
 * Every edge is strictly horizontal, vertical, or 45 degrees so each steel block
 * in the WebGL loader is either a full square or a clean diagonal half-block.
 * Coordinate system: y points up.
 */
export type Point = [number, number];

export const F_SHAPE: Point[] = [
  [0, 0],
  [0, 15],
  [3, 18],
  [17, 18],
  [17, 14],
  [4, 14],
  [4, 11],
  [13, 11],
  [13, 7],
  [4, 7],
  [4, 0],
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
export const markPath = [F_SHAPE, H_SHAPE].map(toSvgPath).join("");
