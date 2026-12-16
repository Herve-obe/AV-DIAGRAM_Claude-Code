import { describe, expect, it } from 'vitest'
import { buildSampleProject } from '../library/sample'
import * as ops from './project'
import { checkLink } from './rules'
import { tpl } from './testFixtures'

describe('catalogue de câbles', () => {
  it('un câble sur mesure se choisit librement : il lève l’alerte quand il convient, et avertit sans bloquer sinon', async () => {
    const { LIBRARY } = await import('../library')
    const { buildCableBom, customCable, isCustomCable, linkCable, CUSTOM_CABLE_ID } = await import('./cables')
    const ek = LIBRARY.find((t) => t.id === 'sennheiser-ek-100-g4')!
    const ra = ops.addEquipment(ops.createProject('test'), ek, { x: 0, y: 0 })
    const rb = ops.addEquipment(ra.project, tpl('gen-console'), { x: 300, y: 0 })
    const r = ops.connect(rb.project, { equipmentId: ra.id, portId: 'out' }, { equipmentId: rb.id, portId: 'p1' })
    const codes = (p: typeof r.project) => checkLink(p, p.links[r.id!]).map((i) => i.code)
    expect(codes(r.project)).toContain('adapter-needed')
    // Câble fabriqué à la demande : jack 3,5 d'un côté, XLR 3 de l'autre
    const made = ops.updateLink(r.project, r.id!, {
      cableTypeId: undefined,
      customCable: customCable('  Bretelle atelier 0,5 m  ', ['minijack', 'xlr3']),
    })
    expect(made.links[r.id!].customCable).toEqual({ label: 'Bretelle atelier 0,5 m', ends: ['minijack', 'xlr3'] })
    expect(codes(made)).not.toContain('adapter-needed')
    expect(codes(made)).not.toContain('cable-mismatch')
    expect(linkCable(made.links[r.id!])).toMatchObject({
      id: CUSTOM_CABLE_ID,
      label: 'Bretelle atelier 0,5 m',
      custom: true,
      adapter: true,
    })
    expect(ops.isProject(JSON.parse(JSON.stringify(made)))).toBe(true)
    // N'importe quels connecteurs sont acceptés ; l'écart avec les prises reliées est seulement signalé
    const odd = ops.updateLink(made, r.id!, { customCable: customCable('', ['speakon-nl4', 'bnc']) })
    expect(odd.links[r.id!].customCable?.ends).toEqual(['speakon-nl4', 'bnc'])
    const issue = checkLink(odd, odd.links[r.id!]).find((i) => i.code === 'cable-mismatch')
    expect(issue?.severity).toBe('warning')
    expect(issue?.params?.cable).toBe('Speakon NL4 / BNC 75 Ω')
    // Revenir à un câble du catalogue efface le câble sur mesure
    const back = ops.updateLink(odd, r.id!, { cableTypeId: 'cl100', customCable: undefined })
    expect(linkCable(back.links[r.id!])?.id).toBe('cl100')
    // Nomenclature : une ligne par désignation, connecteurs et longueur
    const second = ops.connect(made, { equipmentId: ra.id, portId: 'out' }, { equipmentId: rb.id, portId: 'p2' })
    const both = second.id
      ? ops.updateLink(second.project, second.id, {
          customCable: customCable('Bretelle atelier 0,5 m', ['xlr3', 'minijack']),
        })
      : made
    const lines = buildCableBom(both, () => ['minijack', 'xlr3']).filter((l) => l.cableId === CUSTOM_CABLE_ID)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({ customLabel: 'Bretelle atelier 0,5 m', quantity: second.id ? 2 : 1 })
    // Fichier : un câble sur mesure mal formé est refusé à l'ouverture
    expect(isCustomCable({ label: 'x', ends: ['xlr3'] })).toBe(false)
    expect(isCustomCable({ label: 3, ends: ['xlr3', 'xlr3'] })).toBe(false)
    const broken = JSON.parse(JSON.stringify(made))
    broken.links[r.id!].customCable = { label: 'x', ends: 'xlr3' }
    expect(ops.isProject(broken)).toBe(false)
  })
  it('le CL 100 relie un jack 3,5 à une XLR, dans les deux sens', async () => {
    const { cableFits, getCable, cablesFor } = await import('./cables')
    const cl100 = getCable('cl100')!
    expect(cableFits(cl100, 'minijack', 'xlr3')).toBe(true)
    expect(cableFits(cl100, 'xlr3', 'minijack')).toBe(true)
    expect(cableFits(cl100, 'xlr3', 'xlr3')).toBe(false)
    expect(cablesFor('xlr3', 'xlr3').map((c) => c.id)).toContain('mod-xlr3')
  })
  it('un câble adaptateur choisi lève l’alerte, un câble inadapté en crée une autre', async () => {
    const { LIBRARY } = await import('../library')
    const ek = LIBRARY.find((t) => t.id === 'sennheiser-ek-100-g4')!
    let p = ops.createProject('test')
    const ra = ops.addEquipment(p, ek, { x: 0, y: 0 })
    const rb = ops.addEquipment(ra.project, tpl('gen-console'), { x: 300, y: 0 })
    const r = ops.connect(rb.project, { equipmentId: ra.id, portId: 'out' }, { equipmentId: rb.id, portId: 'p1' })
    p = r.project
    const codes = () => checkLink(p, p.links[r.id!]).map((i) => i.code)
    expect(codes()).toContain('adapter-needed')
    p = ops.updateLink(p, r.id!, { cableTypeId: 'cl100' })
    expect(codes()).not.toContain('adapter-needed')
    p = ops.updateLink(p, r.id!, { cableTypeId: 'hdmi' })
    expect(codes()).toContain('cable-mismatch')
  })
  it('la liste des câbles regroupe par type et par longueur', async () => {
    const { buildCableBom } = await import('./cables')
    const p = buildSampleProject()
    const ids = Object.keys(p.links)
    let q = p
    for (const id of ids.slice(0, 2)) q = ops.updateLink(q, id, { cableTypeId: 'mod-xlr3', lengthM: 10 })
    const bom = buildCableBom(q, () => ['xlr3', 'xlr3'])
    const line = bom.find((l) => l.cableId === 'mod-xlr3' && l.lengthM === 10)
    expect(line?.quantity).toBe(2)
    expect(bom.reduce((s, l) => s + l.quantity, 0)).toBe(ids.length)
  })
})

describe('multipaires', () => {
  const sample = () => {
    let p = buildSampleProject()
    const r = ops.addMulticore(p, { pairs: 2 })
    p = r.project
    return { p, mc: r.id, links: Object.keys(p.links) }
  }
  it('crée MP-01 puis MP-02 et trouve la première paire libre', () => {
    const s0 = sample()
    const { mc, links } = s0
    let p = s0.p
    expect(p.multicores?.[mc].label).toBe('MP-01')
    expect(
      ops.addMulticore(p).project.multicores &&
        Object.values(ops.addMulticore(p).project.multicores!).map((m) => m.label),
    ).toContain('MP-02')
    p = ops.updateLink(p, links[0], { multicoreId: mc, pair: 1 })
    expect(ops.firstFreePair(p, mc)).toBe(2)
    p = ops.updateLink(p, links[1], { multicoreId: mc, pair: 2 })
    expect(ops.firstFreePair(p, mc)).toBeUndefined()
  })
  it('signale une paire occupée deux fois, hors capacité ou manquante', () => {
    const s0 = sample()
    const { mc, links } = s0
    let p = s0.p
    p = ops.updateLink(p, links[0], { multicoreId: mc, pair: 1 })
    p = ops.updateLink(p, links[1], { multicoreId: mc, pair: 1 })
    expect(checkLink(p, p.links[links[1]]).map((i) => i.code)).toContain('pair-busy')
    p = ops.updateLink(p, links[1], { pair: 5 })
    expect(checkLink(p, p.links[links[1]]).map((i) => i.code)).toContain('pair-range')
    p = ops.updateLink(p, links[1], { pair: undefined })
    expect(checkLink(p, p.links[links[1]]).map((i) => i.code)).toContain('pair-missing')
  })
  it('la suppression libère les liaisons et le multipaire compte dans les câbles', async () => {
    const { buildCableBom } = await import('./cables')
    const s0 = sample()
    const { mc, links } = s0
    let p = s0.p
    p = ops.updateMulticore(p, mc, { lengthM: 30 })
    p = ops.updateLink(p, links[0], { multicoreId: mc, pair: 1 })
    const bom = buildCableBom(p, () => ['xlr3', 'xlr3'])
    expect(bom.find((l) => l.multicorePairs === 2)?.lengthM).toBe(30)
    expect(bom.reduce((s, l) => s + l.quantity, 0)).toBe(links.length) // 1 multipaire + (n - 1) câbles
    p = ops.removeMulticore(p, mc)
    expect(p.links[links[0]].multicoreId).toBeUndefined()
    expect(p.links[links[0]].pair).toBeUndefined()
  })
})
