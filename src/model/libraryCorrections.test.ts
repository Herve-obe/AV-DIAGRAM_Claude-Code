import { describe, expect, it } from 'vitest'
import {
  applyCorrections,
  buildCorrection,
  CORRECTIONS_FORMAT,
  correctionsFile,
  isOutdated,
  localDate,
  mergeCorrections,
  newPortId,
  parseCorrectionsFile,
  pruneCorrections,
  sameTemplate,
  templateChanges,
} from './libraryCorrections'
import type { EquipmentTemplate } from './types'

const shipped: EquipmentTemplate = {
  id: 'acme-mix8',
  family: 'console',
  manufacturer: 'Acme',
  model: 'Mix 8',
  pictogram: 'console',
  status: 'verified',
  sources: [{ url: 'https://example.com/mix8.pdf', document: 'Acme, Mix 8 User Guide', accessed: '2026-11-01' }],
  powerW: 40,
  ports: [
    { id: 'in1', name: 'Mic 1', direction: 'in', signal: 'audioAnalog', connector: 'xlr3', level: 'mic' },
    { id: 'in2', name: 'Line 2', direction: 'in', signal: 'audioAnalog', connector: 'xlr3', level: 'line+4' },
    { id: 'outL', name: 'Main L', direction: 'out', signal: 'audioAnalog', connector: 'xlr3', level: 'line+4' },
  ],
}
const generic: EquipmentTemplate = { ...shipped, id: 'gen-console', status: 'generic', sources: undefined }
const index = new Map([shipped, generic].map((t) => [t.id, t]))

/** Fiche corrigée : la prise « Line 2 » est en réalité un jack. */
const withJack = (): EquipmentTemplate => ({
  ...shipped,
  ports: shipped.ports.map((p) => (p.id === 'in2' ? { ...p, connector: 'jack-trs' } : p)),
})
const correction = (template = withJack(), note = 'Constaté sur l’appareil') =>
  buildCorrection(shipped, template, note, '2026-12-18').correction!

describe('corrections de la bibliothèque', () => {
  it('compare deux fiches sans tenir compte de l’ordre des champs ni des champs vides', () => {
    const reordered = { ...shipped, ports: shipped.ports.map((p) => ({ level: p.level, ...p, format: undefined })) }
    expect(sameTemplate(shipped, reordered as EquipmentTemplate)).toBe(true)
    expect(sameTemplate(shipped, withJack())).toBe(false)
  })

  it('décrit l’écart prise par prise', () => {
    const edited: EquipmentTemplate = {
      ...shipped,
      powerW: 45,
      ports: [
        { ...shipped.ports[1], connector: 'jack-trs', name: 'Line 2 (jack)' },
        shipped.ports[0],
        { id: 'p4', name: 'USB', direction: 'bidir', signal: 'audioDigital', connector: 'usb-b' },
      ],
    }
    expect(templateChanges(shipped, edited)).toEqual([
      { kind: 'field', field: 'powerW', before: 40, after: 45 },
      { kind: 'portRemoved', port: shipped.ports[2] },
      {
        kind: 'portChanged',
        id: 'in2',
        name: 'Line 2',
        fields: [
          { field: 'name', before: 'Line 2', after: 'Line 2 (jack)' },
          { field: 'connector', before: 'xlr3', after: 'jack-trs' },
        ],
      },
      { kind: 'portAdded', port: edited.ports[2] },
      { kind: 'portsReordered' },
    ])
    expect(templateChanges(shipped, shipped)).toEqual([])
  })

  it('prépare une correction qui garde l’identité, le statut et la fiche d’origine', () => {
    const built = buildCorrection(shipped, { ...withJack(), id: 'autre', status: 'user' }, '  Constaté  ', '2026-12-18')
    expect(built.errors).toEqual([])
    expect(built.correction).toMatchObject({ id: 'acme-mix8', note: 'Constaté', date: '2026-12-18', original: shipped })
    expect(built.correction!.template.id).toBe('acme-mix8')
    expect(built.correction!.template.status).toBe('verified')
    expect(built.correction!.template.sources).toEqual(shipped.sources)
  })

  it('ne crée rien sans écart, refuse une fiche invalide ou une fiche qui ne se corrige pas', () => {
    expect(buildCorrection(shipped, { ...shipped }, 'note seule', '2026-12-18')).toEqual({
      correction: null,
      errors: [],
    })
    const broken = { ...shipped, ports: [{ ...shipped.ports[0], connector: 'inconnu' }] }
    const invalid = buildCorrection(shipped, broken, '', '2026-12-18')
    expect(invalid.correction).toBeNull()
    expect(invalid.errors.join(' ')).toContain('connecteur inconnu')
    expect(buildCorrection(generic, { ...generic, model: 'Autre' }, '', '2026-12-18').correction).toBeNull()
  })

  it('une fiche sans connectique qui reçoit une prise n’est plus « sans connectique »', () => {
    const accessory: EquipmentTemplate = { ...shipped, id: 'acme-pied', ports: [], portStatus: 'none' }
    const built = buildCorrection(accessory, { ...accessory, ports: [shipped.ports[0]] }, '', '2026-12-18')
    expect(built.errors).toEqual([])
    expect(built.correction!.template.portStatus).toBeUndefined()
  })

  it('applique les corrections aux fiches livrées, jamais aux blocs génériques', () => {
    const library = [shipped, generic]
    expect(applyCorrections(library, [])).toBe(library)
    const stray = { ...correction(), id: 'gen-console', template: { ...generic, model: 'Détourné' } }
    const applied = applyCorrections(library, [correction(), stray])
    expect(applied[0].ports[1].connector).toBe('jack-trs')
    expect(applied[1]).toBe(generic)
  })

  it('retire une correction reprise dans la bibliothèque livrée ou dont la fiche a disparu', () => {
    const c = correction()
    expect(pruneCorrections([c], index)).toEqual([c])
    expect(pruneCorrections([c], new Map([[shipped.id, withJack()]]))).toEqual([])
    expect(pruneCorrections([c], new Map())).toEqual([])
    // La fiche livrée a changé autrement : la correction reste, signalée comme à revoir
    const moved = { ...shipped, powerW: 50 }
    expect(pruneCorrections([c], new Map([[shipped.id, moved]]))).toEqual([c])
    expect(isOutdated(c, moved)).toBe(true)
    expect(isOutdated(c, shipped)).toBe(false)
  })

  it('exporte un fichier relisible, avec l’écart de chaque fiche', () => {
    const file = correctionsFile([correction()], '0.5.43', '2026-12-18')
    expect(file).toMatchObject({ format: CORRECTIONS_FORMAT, version: 1, app: '0.5.43', exported: '2026-12-18' })
    expect(file.corrections[0].changes).toEqual([
      {
        kind: 'portChanged',
        id: 'in2',
        name: 'Line 2',
        fields: [{ field: 'connector', before: 'xlr3', after: 'jack-trs' }],
      },
    ])
    const back = parseCorrectionsFile(JSON.stringify(file))
    expect(back).toEqual({ corrections: [correction()], rejected: 0 })
  })

  it('refuse un fichier étranger et écarte les entrées invalides', () => {
    expect(() => parseCorrectionsFile('pas du JSON')).toThrow('format')
    expect(() => parseCorrectionsFile(JSON.stringify({ format: 'autre', corrections: [] }))).toThrow('format')
    const file = correctionsFile([correction()], '0.5.43', '2026-12-18')
    expect(() => parseCorrectionsFile(JSON.stringify({ ...file, version: 2 }))).toThrow('version')
    const good = file.corrections[0]
    const entries = [
      good,
      { ...good, template: { ...good.template, id: 'autre' } },
      { ...good, template: { ...good.template, ports: [{ ...good.template.ports[0], signal: 'inconnu' }] } },
      { ...good, template: good.original },
      { ...good, date: 'hier' },
      { ...good, template: { ...good.template, status: 'user' } },
      'texte',
      null,
    ]
    expect(parseCorrectionsFile(JSON.stringify({ ...file, corrections: entries }))).toEqual({
      corrections: [correction()],
      rejected: 7,
    })
  })

  it('fusionne un import : la correction importée remplace celle de la même fiche', () => {
    const mine = correction(withJack(), 'ancienne')
    const theirs = correction({ ...withJack(), powerW: 60 }, 'nouvelle')
    const unknown = { ...theirs, id: 'absente', template: { ...theirs.template, id: 'absente' } }
    const merged = mergeCorrections([mine], [theirs, unknown], index)
    expect(merged).toEqual({ corrections: [theirs], added: 1, ignored: 1 })
  })

  it('donne un identifiant libre à une prise ajoutée et la date locale du jour', () => {
    expect(newPortId([])).toBe('p1')
    expect(newPortId([{ id: 'p3' }, { id: 'in1' }])).toBe('p4')
    expect(newPortId([{ id: 'p2' }, { id: 'p3' }])).toBe('p4')
    expect(localDate(new Date(2026, 11, 8, 23, 30))).toBe('2026-12-08')
  })
})
