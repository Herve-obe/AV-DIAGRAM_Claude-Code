import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const collab = vi.hoisted(() => ({
  getState: () => ({ status: 'off', role: null, claims: {}, participants: [], userId: 'me', started: true }),
  subscribe: vi.fn(),
  setState: vi.fn(),
}))
vi.mock('../collab/session', () => ({ useCollab: collab }))
vi.mock('@tauri-apps/api/core', () => ({ isTauri: () => false }))
let channel: { onmessage: ((e: { data: unknown }) => void) | null; postMessage: ReturnType<typeof vi.fn> }
beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('window', { location: { search: '' }, addEventListener: vi.fn() })
  vi.stubGlobal('requestAnimationFrame', vi.fn())
  vi.stubGlobal(
    'BroadcastChannel',
    vi.fn(function () {
      channel = { onmessage: null, postMessage: vi.fn() }
      return channel
    }),
  )
})
afterEach(() => vi.unstubAllGlobals())

it('la fenêtre principale refuse une modification interdite venant de la fenêtre Infos et lui renvoie l’état accepté', async () => {
  const { useProject, setProjectGuard } = await import('./projectStore')
  const { startWindowSync } = await import('./windowSync')
  await startWindowSync()
  const p = useProject.getState().project
  setProjectGuard(() => false)
  channel.onmessage!({ data: { from: 'infos', kind: 'project', base: p, project: { ...p, name: 'Interdit' } } })
  expect(useProject.getState().project).toBe(p)
  expect(channel.postMessage).toHaveBeenCalledWith(expect.objectContaining({ kind: 'state', project: p }))
})
it('une fenêtre Infos en retard ne peut pas écraser une modification réseau plus récente', async () => {
  const { useProject } = await import('./projectStore')
  const { startWindowSync } = await import('./windowSync')
  await startWindowSync()
  const old = useProject.getState().project,
    current = { ...old, name: 'Reçu du réseau' }
  useProject.setState({ project: current })
  channel.onmessage!({ data: { from: 'infos', kind: 'project', base: old, project: { ...old, name: 'État périmé' } } })
  expect(useProject.getState().project).toBe(current)
})

it('partage le démarrage et les droits de plusieurs membres vers la fenêtre Infos', async () => {
  const { startWindowSync } = await import('./windowSync')
  await startWindowSync()
  channel.onmessage!({ data: { from: 'infos', kind: 'hello' } })
  expect(channel.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ kind: 'access', access: expect.objectContaining({ started: true }) }),
  )
})
it('la fenêtre Infos reçoit aussi le retrait des droits et la salle d’attente', async () => {
  window.location.search = '?window=panels'
  const { startWindowSync } = await import('./windowSync')
  await startWindowSync()
  const access = {
    status: 'connected',
    role: 'guest',
    userId: 'me',
    participants: [],
    claims: {
      full: [{ userId: 'me', name: 'Son', color: '#333' }],
      sound: [
        { userId: 'me', name: 'Son', color: '#333' },
        { userId: 'other', name: 'Autre', color: '#333' },
      ],
    },
    started: true,
  }
  channel.onmessage!({ data: { from: 'main', kind: 'access', access } })
  expect(collab.setState).toHaveBeenLastCalledWith(access)
  channel.onmessage!({ data: { from: 'main', kind: 'access', access: { ...access, started: false, claims: {} } } })
  expect(collab.setState).toHaveBeenLastCalledWith({ ...access, started: false, claims: {} })
})

it('une correction de fiche faite dans une fenêtre est transmise à l’autre, sans écho', async () => {
  vi.doMock('idb-keyval', () => ({ get: vi.fn(), set: vi.fn(async () => undefined), update: vi.fn() }))
  // Une seule fiche constructeur fictive : le test ne charge pas la bibliothèque livrée
  vi.doMock('../library', () => {
    const fiche = {
      id: 'acme-mix8',
      family: 'console',
      manufacturer: 'Acme',
      model: 'Mix 8',
      pictogram: 'console',
      status: 'verified',
      sources: [{ url: 'https://example.com/mix8.pdf', accessed: '2026-11-01' }],
      ports: [{ id: 'out', name: 'Main', direction: 'out', signal: 'audioAnalog', connector: 'xlr3', level: 'line+4' }],
    }
    return { LIBRARY: [fiche], LIBRARY_INDEX: new Map([[fiche.id, fiche]]) }
  })
  const { LIBRARY } = await import('../library')
  const { buildCorrection } = await import('../model/libraryCorrections')
  const { useLibrary, getTemplate } = await import('./libraryStore')
  const { startWindowSync } = await import('./windowSync')
  await startWindowSync()
  const shipped = LIBRARY[0]
  const edited = { ...shipped, ports: shipped.ports.map((p, i) => (i ? p : { ...p, name: `${p.name} (corrigé)` })) }
  const correction = buildCorrection(shipped, edited, 'Constat', '2026-12-18').correction!

  // Correction locale : envoyée à l'autre fenêtre
  useLibrary.getState().saveCorrection(correction)
  expect(channel.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ kind: 'library', corrections: [correction], userTemplates: [] }),
  )
  // Correction reçue : appliquée ici, et pas renvoyée
  channel.postMessage.mockClear()
  channel.onmessage!({ data: { from: 'autre', kind: 'library', userTemplates: [], corrections: [] } })
  expect(useLibrary.getState().corrections).toEqual([])
  expect(getTemplate(shipped.id)).toBe(shipped)
  channel.onmessage!({ data: { from: 'autre', kind: 'library', userTemplates: [], corrections: [correction] } })
  expect(getTemplate(shipped.id)?.ports[0].name).toBe(`${shipped.ports[0].name} (corrigé)`)
  expect(channel.postMessage).not.toHaveBeenCalled()
})
