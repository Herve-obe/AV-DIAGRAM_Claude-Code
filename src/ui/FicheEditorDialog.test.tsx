// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../i18n'
import { useLibrary, withCorrections } from '../store/libraryStore'
import { useUi } from '../store/uiStore'
import { buttonByName, click, mount, press, typeInto, type Mounted } from '../test-utils/dom'
import { CorrectionsDialog, openCorrections } from './CorrectionsDialog'
import { editFiche, FicheEditorDialog } from './FicheEditorDialog'

const files = vi.hoisted(() => ({ save: vi.fn(), error: vi.fn(), pick: vi.fn() }))
vi.mock('../io/files', () => ({ saveContent: files.save, notifyError: files.error }))
vi.mock('../io/pickFile', () => ({ pickFile: files.pick }))
vi.mock('idb-keyval', () => ({ get: async () => undefined, set: async () => undefined, update: async () => undefined }))
// Une fiche constructeur fictive et les blocs génériques : le test ne dépend pas de la bibliothèque livrée
vi.mock('../library', async () => {
  const { GENERIC_LIBRARY } = await import('../library/generic')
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

const t = (k: string, o?: Record<string, unknown>) => i18n.t(k, o) as string
const Dialogs = () => (
  <>
    <CorrectionsDialog />
    <FicheEditorDialog />
  </>
)
const editor = () => document.querySelector<HTMLElement>('.fiche-dialog')
const rows = () => [...document.querySelectorAll<HTMLTableRowElement>('.fiche-ports tbody tr')]
const connector = (row: HTMLTableRowElement) => row.querySelectorAll('select')[2]
const corrections = () => useLibrary.getState().corrections
const open = (id: string) => act(() => editFiche(id))

let view: Mounted
beforeEach(() => {
  vi.resetAllMocks()
  useUi.setState({ mode: 'expert' })
  useLibrary.setState({ userTemplates: [], ...withCorrections([]) })
  view = mount(<Dialogs />)
})
afterEach(() => {
  press(window as unknown as Element, 'Escape')
  press(window as unknown as Element, 'Escape')
  view.unmount()
})

describe('correction d’une fiche de bibliothèque', () => {
  it('ne s’ouvre que sur une fiche constructeur', () => {
    open('gen-console')
    expect(editor()).toBeNull()
    open('inconnue')
    expect(editor()).toBeNull()
    open('acme-mix8')
    expect(editor()!.textContent).toContain('Acme Mix 8')
    expect(rows()).toHaveLength(2)
  })

  it('corrige un connecteur, repère la ligne et enregistre la correction avec sa note', () => {
    open('acme-mix8')
    const save = buttonByName(editor()!, t('fiche.save')) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    typeInto(connector(rows()[1]), 'jack-trs')
    expect(rows()[1].className).toBe('is-changed')
    expect(rows()[0].className).toBe('')
    expect(save.disabled).toBe(false)
    typeInto(document.querySelector<HTMLTextAreaElement>('#fiche-note')!, 'Constaté sur l’appareil')
    click(save)
    expect(editor()).toBeNull()
    expect(corrections()).toHaveLength(1)
    expect(corrections()[0]).toMatchObject({ id: 'acme-mix8', note: 'Constaté sur l’appareil' })
    expect(corrections()[0].template.ports[1].connector).toBe('jack-trs')
    expect(corrections()[0].template.status).toBe('verified')
    expect(useLibrary.getState().libraryIndex.get('acme-mix8')?.ports[1].connector).toBe('jack-trs')
  })

  it('ajoute une prise, en supprime une et sait la remettre à sa place', () => {
    open('acme-mix8')
    click(buttonByName(editor()!, t('ports.add')))
    expect(rows()).toHaveLength(3)
    // La prise ajoutée reprend le signal et le connecteur de la dernière
    expect(connector(rows()[2]).value).toBe('xlr3')
    click(rows()[0].querySelector('button')!)
    expect(rows()).toHaveLength(2)
    expect(document.querySelector('.fiche-removed')!.textContent).toContain('Mic 1')
    click(buttonByName(editor()!, t('fiche.restorePort')))
    expect(rows().map((r) => r.querySelector('input')!.value)).toEqual(['Mic 1', 'Main', t('ports.newName')])
    click(buttonByName(editor()!, t('fiche.save')))
    expect(corrections()[0].template.ports.map((p) => p.id)).toEqual(['in1', 'out', 'p3'])
  })

  it('refuse une prise sans nom et un nombre illisible, sans rien enregistrer', () => {
    open('acme-mix8')
    typeInto(rows()[0].querySelector('input')!, '  ')
    typeInto(document.querySelector<HTMLInputElement>('#fiche-powerW')!, 'beaucoup')
    click(buttonByName(editor()!, t('fiche.save')))
    const alert = editor()!.querySelector('[role="alert"]')!.textContent
    expect(alert).toContain(t('fiche.error.portName'))
    expect(alert).toContain(t('fiche.error.number'))
    expect(corrections()).toHaveLength(0)
  })

  it('revient à la fiche d’origine, par le bouton ou en défaisant la correction à la main', () => {
    open('acme-mix8')
    typeInto(connector(rows()[1]), 'jack-trs')
    click(buttonByName(editor()!, t('fiche.save')))
    open('acme-mix8')
    expect(connector(rows()[1]).value).toBe('jack-trs')
    typeInto(connector(rows()[1]), 'xlr3')
    click(buttonByName(editor()!, t('fiche.save')))
    expect(corrections()).toHaveLength(0)
    open('acme-mix8')
    typeInto(connector(rows()[1]), 'jack-trs')
    click(buttonByName(editor()!, t('fiche.save')))
    open('acme-mix8')
    click(buttonByName(editor()!, t('fiche.revert')))
    expect(corrections()).toHaveLength(0)
    expect(editor()).toBeNull()
  })

  it('liste les corrections en clair et les exporte dans un fichier relisible', async () => {
    open('acme-mix8')
    typeInto(connector(rows()[1]), 'jack-trs')
    click(buttonByName(editor()!, t('fiche.save')))
    act(() => openCorrections())
    const list = document.querySelector<HTMLElement>('.corrections-dialog')!
    expect(list.textContent).toContain('Acme Mix 8')
    expect(list.textContent).toContain('XLR 3 → Jack 6,35 TRS')
    files.save.mockResolvedValue(true)
    click(buttonByName(list, t('corrections.export')))
    await vi.waitFor(() => expect(files.save).toHaveBeenCalled())
    const [name, content, mime] = files.save.mock.calls[0] as [string, string, string]
    expect(name).toMatch(/^AV-Diagram_corrections-bibliotheque_\d{4}-\d{2}-\d{2}\.json$/)
    expect(mime).toBe('application/json')
    const file = JSON.parse(content)
    expect(file.format).toBe('av-diagram.library-corrections')
    expect(file.corrections[0].changes[0]).toMatchObject({ kind: 'portChanged', id: 'out' })

    // Le même fichier se réimporte sur un poste qui n'a pas la correction
    useLibrary.getState().removeCorrection('acme-mix8')
    files.pick.mockResolvedValue({ name, data: new TextEncoder().encode(content) })
    click(buttonByName(list, t('corrections.import')))
    await vi.waitFor(() => expect(corrections()).toHaveLength(1))
    // Un fichier étranger est refusé avec un message, sans rien changer
    files.pick.mockResolvedValue({ name: 'autre.json', data: new TextEncoder().encode('{"a":1}') })
    click(buttonByName(list, t('corrections.import')))
    await vi.waitFor(() => expect(files.error).toHaveBeenCalledWith(t('corrections.error.format')))
    expect(corrections()).toHaveLength(1)
  })
})
