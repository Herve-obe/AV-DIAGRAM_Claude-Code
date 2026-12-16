import { describe, expect, it } from 'vitest'
import {
  BLOCK_SCALE_MAX,
  BLOCK_SCALE_MIN,
  blockScale,
  clampBlockScale,
  scaleFromDrag,
  storedBlockScale,
} from './blockScale'
import { estimateBlock } from './portDisplay'
import { addEquipment, createProject, isProject, scaleEquipment } from './project'
import { LIBRARY_BY_ID } from '../library/generic'

describe("taille d'affichage des blocs", () => {
  it("borne l'échelle et l'arrondit au pas de 5 %", () => {
    expect(clampBlockScale(0.1)).toBe(BLOCK_SCALE_MIN)
    expect(clampBlockScale(9)).toBe(BLOCK_SCALE_MAX)
    expect(clampBlockScale(0.72)).toBe(0.7)
    expect(clampBlockScale(0.73)).toBe(0.75)
    expect(clampBlockScale(Number.NaN)).toBe(1)
  })

  it("n'enregistre rien pour la taille normale", () => {
    expect(storedBlockScale(1)).toBeUndefined()
    expect(storedBlockScale(1.01)).toBeUndefined()
    expect(storedBlockScale(0.6)).toBe(0.6)
    expect(blockScale({})).toBe(1)
    expect(blockScale({ scale: 0.6 })).toBe(0.6)
  })

  it("déduit l'échelle du coin tiré, en gardant les proportions du bloc", () => {
    const size = { w: 200, h: 100 }
    // Coin ramené de 50 unités vers la gauche : un quart de la largeur en moins
    expect(scaleFromDrag(1, size, { x: -50, y: 0 })).toBe(0.75)
    // L'axe le plus déplacé, en proportion, l'emporte
    expect(scaleFromDrag(1, size, { x: -20, y: -40 })).toBe(0.6)
    // Un bloc déjà réduit repart de son échelle
    expect(scaleFromDrag(0.5, { w: 100, h: 50 }, { x: 100, y: 0 })).toBe(1)
    expect(scaleFromDrag(1, size, { x: -500, y: -500 })).toBe(BLOCK_SCALE_MIN)
    expect(scaleFromDrag(0.8, { w: 0, h: 0 }, { x: 10, y: 10 })).toBe(0.8)
  })

  it('redimensionne plusieurs blocs en une opération et reste un projet valide', () => {
    const template = LIBRARY_BY_ID.get('gen-console')!
    const first = addEquipment(createProject('Test'), template, { x: 0, y: 0 })
    const a = first.id
    const second = addEquipment(first.project, template, { x: 400, y: 0 })
    const scaled = scaleEquipment(second.project, [a, second.id, 'absent'], 0.62)
    expect(scaled.equipment[a].scale).toBe(0.6)
    expect(scaled.equipment[second.id].scale).toBe(0.6)
    expect(isProject(JSON.parse(JSON.stringify(scaled)))).toBe(true)
    // Retour à la taille normale : le champ disparaît du fichier
    const back = scaleEquipment(scaled, [a], 1)
    expect('scale' in back.equipment[a]).toBe(false)
    expect(back.equipment[second.id].scale).toBe(0.6)
    // Sans changement, le projet n'est pas touché
    expect(scaleEquipment(back, [a], 1)).toBe(back)
    expect(scaleEquipment(back, [], 0.5)).toBe(back)
  })

  it("refuse à l'ouverture une échelle hors bornes ou qui n'est pas un nombre", () => {
    const { project, id } = addEquipment(createProject('Test'), LIBRARY_BY_ID.get('gen-console')!, { x: 0, y: 0 })
    const withScale = (scale: unknown) =>
      JSON.parse(JSON.stringify({ ...project, equipment: { [id]: { ...project.equipment[id], scale } } }))
    expect(isProject(withScale(0.5))).toBe(true)
    expect(isProject(withScale(2))).toBe(true)
    expect(isProject(withScale(0.1))).toBe(false)
    expect(isProject(withScale(5))).toBe(false)
    expect(isProject(withScale('grand'))).toBe(false)
  })

  it("tient compte de l'échelle dans l'encombrement estimé", () => {
    const ports = Array.from({ length: 8 }, (_, i) => ({
      id: `p${i}`,
      name: `P${i}`,
      direction: i < 4 ? ('in' as const) : ('out' as const),
      signal: 'audioAnalog' as const,
      connector: 'xlr3',
    }))
    const full = estimateBlock({ ports })
    expect(estimateBlock({ ports, scale: 0.5 })).toEqual({ w: full.w / 2, h: full.h / 2 })
  })
})
