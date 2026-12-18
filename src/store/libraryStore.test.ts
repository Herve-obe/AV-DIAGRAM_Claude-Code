// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest'
const db = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn(), update: vi.fn() }))
vi.mock('idb-keyval', () => db)
vi.mock('../library', async () => {
  const { GENERIC_LIBRARY } = await import('../library/generic')
  // Une fiche constructeur fictive à côté des blocs génériques, pour les corrections
  const shipped = {
    id: 'acme-mix8',
    family: 'console',
    manufacturer: 'Acme',
    model: 'Mix 8',
    pictogram: 'console',
    status: 'verified',
    sources: [{ url: 'https://example.com/mix8.pdf', accessed: '2026-11-01' }],
    ports: [
      { id: 'in1', name: 'Mic 1', direction: 'in', signal: 'audioAnalog', connector: 'xlr3', level: 'mic' },
      { id: 'out', name: 'Main', direction: 'out', signal: 'audioAnalog', connector: 'xlr3', level: 'line+4' },
    ],
  }
  const LIBRARY = [shipped, ...GENERIC_LIBRARY]
  return { LIBRARY, LIBRARY_INDEX: new Map(LIBRARY.map((t) => [t.id, t])) }
})
import { getTemplate, restoreUserLibrary, useLibrary, withCorrections } from './libraryStore'
import { LIBRARY, LIBRARY_INDEX } from '../library'
import { buildCorrection, type LibraryCorrection } from '../model/libraryCorrections'
import type { EquipmentTemplate } from '../model/types'
const fixture = (id = 'user-test'): EquipmentTemplate => ({
  id,
  manufacturer: 'Test',
  model: 'Modèle fictif',
  family: 'camera',
  pictogram: 'camera',
  status: 'user',
  ports: [],
  portStatus: 'pending',
})
let stored: EquipmentTemplate[] | undefined
beforeEach(() => {
  vi.resetAllMocks()
  stored = undefined
  db.update.mockImplementation(async (_key, change) => {
    stored = change(stored)
  })
  db.set.mockResolvedValue(undefined)
  useLibrary.setState({ userTemplates: [], ...withCorrections([]) })
})
it('enregistre le lot local avant de l’afficher et ignore les identités déjà importées', async () => {
  expect(await useLibrary.getState().importTemplates([fixture(), fixture('user-duplicate')])).toBe(1)
  expect(stored).toHaveLength(1)
  expect(useLibrary.getState().userTemplates).toHaveLength(1)
  expect(await useLibrary.getState().importTemplates([fixture('user-next')])).toBe(0)
  expect(stored).toHaveLength(1)
})
it('conserve une quantité nulle et signale un échec d’enregistrement sans écraser le stockage', async () => {
  await useLibrary.getState().importTemplates([fixture()])
  expect(await useLibrary.getState().setCompanyQuantity('user-test', 0)).toBe(true)
  expect(stored?.[0].companyQuantity).toBe(0)
  expect(await useLibrary.getState().setCompanyQuantity('user-test', -1)).toBe(false)
  db.update.mockRejectedValueOnce(new Error('storage'))
  expect(await useLibrary.getState().setCompanyQuantity('user-test', 2)).toBe(false)
  expect(stored?.[0].companyQuantity).toBe(0)
})
it('préserve la bibliothèque si le stockage échoue ou si un modèle est invalide', async () => {
  db.update.mockRejectedValueOnce(new Error('storage'))
  await expect(useLibrary.getState().importTemplates([fixture()])).rejects.toThrow('storage')
  expect(useLibrary.getState().userTemplates).toEqual([])
  await expect(useLibrary.getState().importTemplates([{ ...fixture(), status: 'verified' }])).rejects.toThrow('invalid')
  expect(db.update).toHaveBeenCalledOnce()
})
it('fusionne le stockage de l’autre fenêtre sans perdre une modification locale pendant l’écriture', async () => {
  const other = { ...fixture('user-other'), model: 'Autre modèle fictif' }
  stored = [other]
  const local = { ...fixture('user-local'), model: 'Modèle local fictif' }
  db.update.mockImplementationOnce(async (_key, change) => {
    stored = change(stored)
    useLibrary.getState().addUserTemplate(local)
  })
  expect(await useLibrary.getState().importTemplates([fixture()])).toBe(1)
  expect(useLibrary.getState().userTemplates.map((t) => t.id)).toEqual(['user-other', 'user-test', 'user-local'])
  expect(stored?.map((t) => t.id)).toEqual(['user-other', 'user-test', 'user-local'])
})

const shipped = () => LIBRARY_INDEX.get('acme-mix8')!
/** Correction : la sortie « Main » est en réalité un jack. */
const jackCorrection = (): LibraryCorrection =>
  buildCorrection(
    shipped(),
    { ...shipped(), ports: shipped().ports.map((p) => (p.id === 'out' ? { ...p, connector: 'jack-trs' } : p)) },
    'Constaté sur l’appareil',
    '2026-12-18',
  ).correction!

it('applique une correction à la bibliothèque du poste, l’enregistre et sait revenir à l’origine', () => {
  expect(useLibrary.getState().library).toBe(LIBRARY)
  useLibrary.getState().saveCorrection(jackCorrection())
  expect(getTemplate('acme-mix8')?.ports[1].connector).toBe('jack-trs')
  expect(useLibrary.getState().library.find((t) => t.id === 'acme-mix8')?.ports[1].connector).toBe('jack-trs')
  // La fiche livrée elle-même n'est pas touchée
  expect(shipped().ports[1].connector).toBe('xlr3')
  expect(db.set).toHaveBeenLastCalledWith('avd.libraryCorrections', [jackCorrection()])
  // Corriger de nouveau la même fiche remplace la correction
  useLibrary.getState().saveCorrection({ ...jackCorrection(), note: 'Seconde lecture' })
  expect(useLibrary.getState().corrections).toHaveLength(1)
  useLibrary.getState().removeCorrection('acme-mix8')
  expect(getTemplate('acme-mix8')).toBe(shipped())
  expect(useLibrary.getState().library).toBe(LIBRARY)
  expect(db.set).toHaveBeenLastCalledWith('avd.libraryCorrections', [])
})
it('importe des corrections et écarte celles qui ne visent aucune fiche livrée', () => {
  const unknown = { ...jackCorrection(), id: 'absente', template: { ...jackCorrection().template, id: 'absente' } }
  expect(useLibrary.getState().importCorrections([jackCorrection(), unknown])).toEqual({ added: 1, ignored: 1 })
  expect(useLibrary.getState().corrections.map((c) => c.id)).toEqual(['acme-mix8'])
  db.set.mockClear()
  expect(useLibrary.getState().importCorrections([unknown])).toEqual({ added: 0, ignored: 1 })
  expect(db.set).not.toHaveBeenCalled()
})
it('au démarrage, reprend les corrections enregistrées et retire celles que la bibliothèque contient déjà', async () => {
  const integrated = { ...jackCorrection(), template: shipped() }
  const broken = { ...jackCorrection(), id: 'x', template: { id: 'x' } }
  db.get.mockImplementation(async (key: string) =>
    key === 'avd.libraryCorrections' ? [jackCorrection(), integrated, broken] : undefined,
  )
  await restoreUserLibrary()
  expect(useLibrary.getState().corrections).toEqual([jackCorrection()])
  expect(db.set).toHaveBeenCalledWith('avd.libraryCorrections', [jackCorrection()])
  expect(getTemplate('acme-mix8')?.ports[1].connector).toBe('jack-trs')
})
