// Palette de commandes (Ctrl+K) : commandes et ajout rapide d'équipements.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useTranslation } from 'react-i18next'
import { useReactFlow } from '@xyflow/react'
import { planOf } from '../model/floorPlan'
import { useExportPdf } from '../store/exportPdfStore'
import { groupSelected, ungroupSelected } from './groupActions'
import { startMerge } from './MergeDialog'
import { useProject } from '../store/projectStore'
import { useUi } from '../store/uiStore'
import { useLibrary } from '../store/libraryStore'
import { startCatalogueImport } from './CatalogueImportDialog'

interface Command {
  id: string
  label: string
  hint?: string
  searchText?: string
  run: () => void
}

export function CommandPalette() {
  const { t } = useTranslation()
  const { paletteOpen, setPaletteOpen } = useUi(
    useShallow((s) => ({ paletteOpen: s.paletteOpen, setPaletteOpen: s.setPaletteOpen })),
  )
  const rf = useReactFlow()
  const userTemplates = useLibrary((s) => s.userTemplates)
  const shipped = useLibrary((s) => s.library)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const commands = useMemo<Command[]>(() => {
    const ui = useUi.getState()
    const library = [...userTemplates, ...shipped]
    const addAtCenter = (tplId: string) => {
      const tpl = library.find((x) => x.id === tplId)
      if (tpl && ui.view === 'plan') {
        const project = useProject.getState().project,
          p = planOf(project, ui.currentSheetId)
        const eqs = Object.values(project.equipment).filter((e) => e.sheetId === ui.currentSheetId)
        ui.select(
          [
            useProject
              .getState()
              .addEquipment(
                tpl,
                { x: eqs.length ? Math.max(...eqs.map((e) => e.position.x)) + 320 : 0, y: 0 },
                ui.currentSheetId,
                { x: p.width / 2, y: p.height / 2, angle: 0 },
              ),
          ],
          [],
        )
        return
      }
      const el = document.querySelector('.react-flow')?.getBoundingClientRect()
      if (!tpl || !el) return
      const pos = rf.screenToFlowPosition({ x: el.left + el.width / 2, y: el.top + el.height / 2 })
      ui.select([useProject.getState().addEquipment(tpl, pos, ui.currentSheetId)], [])
    }
    return [
      { id: 'all', label: t('palette.showAll'), hint: 'Alt 0', run: () => ui.showOnly(null) },
      {
        id: 'audio',
        label: t('palette.showAudio'),
        hint: 'Alt 1',
        run: () => ui.showOnly(['audioAnalog', 'audioDigital', 'audioIp']),
      },
      { id: 'video', label: t('palette.showVideo'), hint: 'Alt 2', run: () => ui.showOnly(['video', 'videoIp']) },
      {
        id: 'net',
        label: t('palette.showNetwork'),
        hint: 'Alt 3',
        run: () => ui.showOnly(['network', 'audioIp', 'videoIp', 'sync']),
      },
      { id: 'issues', label: t('palette.issues'), run: () => ui.setDockTab('issues') },
      { id: 'new', label: t('palette.newProject'), run: () => ui.setNewProjectOpen(true) },
      { id: 'merge', label: t('merge.menu'), run: () => startMerge(t) },
      { id: 'catalogue', label: t('catalogue.title'), run: () => void startCatalogueImport(t) },
      { id: 'settings', label: t('palette.settings'), run: () => ui.setSettingsOpen(true) },
      { id: 'present', label: t('presentation.enter'), hint: 'F5', run: () => ui.setPresenting(true) },
      { id: 'pdf', label: t('palette.exportPdf'), run: () => useExportPdf.getState().setOpen(true) },
      { id: 'group', label: t('groups.group'), hint: 'Ctrl G', run: () => groupSelected() },
      { id: 'ungroup', label: t('groups.ungroup'), hint: t('keys.ungroup'), run: () => ungroupSelected() },
      { id: 'renumber', label: t('palette.renumber'), run: () => useProject.getState().renumber() },
      { id: 'fit', label: t('palette.fit'), hint: 'F', run: () => rf.fitView({ duration: 300, padding: 0.15 }) },
      {
        id: 'mode',
        label: t('palette.toggleMode'),
        run: () => ui.setPref('mode', ui.mode === 'expert' ? 'beginner' : 'expert'),
      },
      {
        id: 'theme',
        label: t('palette.toggleTheme'),
        run: () => ui.setPref('theme', ui.theme === 'light' ? 'dark' : 'light'),
      },
      { id: 'lang', label: t('palette.toggleLang'), run: () => ui.setPref('lang', ui.lang === 'fr' ? 'en' : 'fr') },
      ...library.map((tpl) => ({
        id: `add-${tpl.id}`,
        label: t('palette.add', { name: `${tpl.manufacturer ?? ''} ${tpl.model}`.trim() }),
        searchText: (tpl.aliases ?? []).join(' '),
        run: () => addAtCenter(tpl.id),
      })),
    ]
  }, [t, rf, userTemplates, shipped])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (q ? commands.filter((c) => `${c.label} ${c.searchText ?? ''}`.toLowerCase().includes(q)) : commands).slice(
      0,
      12,
    )
  }, [commands, query])

  useEffect(() => {
    if (paletteOpen) {
      setQuery('')
      setIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [paletteOpen])

  if (!paletteOpen) return null
  const run = (c?: Command) => {
    if (!c) return
    setPaletteOpen(false)
    c.run()
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && setPaletteOpen(false)}>
      <div className="palette" role="dialog" aria-label={t('menu.search')}>
        <input
          ref={inputRef}
          id="palette-input"
          value={query}
          placeholder={t('palette.placeholder')}
          onChange={(e) => {
            setQuery(e.target.value)
            setIndex(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setIndex((i) => Math.min(i + 1, results.length - 1))
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setIndex((i) => Math.max(i - 1, 0))
            }
            if (e.key === 'Enter') run(results[index])
            if (e.key === 'Escape') setPaletteOpen(false)
          }}
          aria-label={t('palette.placeholder')}
        />
        <ul role="listbox">
          {results.length === 0 && <li className="empty">{t('palette.none')}</li>}
          {results.map((c, i) => (
            <li
              key={c.id}
              role="option"
              aria-selected={i === index}
              onMouseEnter={() => setIndex(i)}
              onClick={() => run(c)}
            >
              {c.label}
              {c.hint && <kbd>{c.hint}</kbd>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
