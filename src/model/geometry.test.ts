import { describe, expect, it } from 'vitest'
import { GRID, multiplyMatrix, snapToGrid, type Matrix } from './geometry'

describe('transformations affines', () => {
  const identity: Matrix = [1, 0, 0, 1, 0, 0]
  const translate: Matrix = [1, 0, 0, 1, 10, 20]
  const double: Matrix = [2, 0, 0, 2, 0, 0]
  const apply = (m: Matrix, x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]

  it('l’identité ne change rien', () => {
    expect(multiplyMatrix(identity, translate)).toEqual(translate)
    expect(multiplyMatrix(translate, identity)).toEqual(translate)
  })
  it('applique d’abord la seconde matrice, puis la première', () => {
    // Doubler puis déplacer : (1, 1) → (2, 2) → (12, 22)
    expect(apply(multiplyMatrix(translate, double), 1, 1)).toEqual([12, 22])
    // Déplacer puis doubler : (1, 1) → (11, 21) → (22, 42)
    expect(apply(multiplyMatrix(double, translate), 1, 1)).toEqual([22, 42])
  })
})

describe('grille du synoptique', () => {
  it('ramène une valeur sur le pas le plus proche', () => {
    expect(GRID).toBe(10)
    expect(snapToGrid(104)).toBe(100)
    expect(snapToGrid(105)).toBe(110)
    expect(snapToGrid(-14)).toBe(-10)
    expect(snapToGrid(0)).toBe(0)
  })
})
