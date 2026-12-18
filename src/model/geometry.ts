/** Types géométriques communs au canevas, au routage, à la mise en page et aux imports. */

export interface Point {
  x: number
  y: number
}

/** Rectangle aligné sur les axes : coin haut gauche, largeur et hauteur */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Transformation affine 2D [a, b, c, d, e, f] : x' = a·x + c·y + e ; y' = b·x + d·y + f (convention PDF, SVG et DXF). */
export type Matrix = [number, number, number, number, number, number]

/** Composition m·n : `n` s'applique d'abord, puis `m`. */
export const multiplyMatrix = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
]

/** Pas de la grille du synoptique, en pixels */
export const GRID = 10

/** Valeur ramenée sur la grille du synoptique */
export const snapToGrid = (v: number): number => Math.round(v / GRID) * GRID
