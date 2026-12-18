// Bibliothèque : recherche, « Mon entreprise », menus dépliables (Audio, Image, Lumière, Réseau, Distribution, Divers)
// puis sous-menus par famille ; glisser-déposer vers le canevas (ou double-clic). Sur un calque, la
// liste se limite aux équipements de ce calque, pour ne pas en poser un d'un autre domaine par erreur.
import { matchesLibraryQuery } from '../model/librarySearch'
import { freeSpot, NEW_BLOCK_SIZE } from '../model/placement'
import { useEffect, useMemo, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useReactFlow } from '@xyflow/react'
import { DND_MIME } from '../editor/Canvas'
import { equipmentInView, type LayerView } from '../model/layers'
import { planOf } from '../model/floorPlan'
import { groupByDomain } from '../library/domains'
import type { EquipmentTemplate } from '../model/types'
import { BLANK_TEMPLATE, useLibrary } from '../store/libraryStore'
import { useProject } from '../store/projectStore'
import { useUi } from '../store/uiStore'
import { Icon } from './Icon'
import { Pictogram } from './Pictogram'
import { startCatalogueImport } from './CatalogueImportDialog'
import { GenericEquipmentDialog } from './GenericEquipmentDialog'
import { isCorrectable } from '../model/libraryCorrections'
import { editFiche } from './FicheEditorDialog'
import { openCorrections } from './CorrectionsDialog'

const OPEN_KEY = 'avd.libraryOpen'
/** Événement : remplir la recherche de la bibliothèque (detail = texte) */
export const LIBRARY_SEARCH = 'avd:library-search'

/** Menus et sous-menus ouverts, mémorisés sur cet ordinateur. */
function readOpen(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(OPEN_KEY) ?? '["sound"]')
    return Array.isArray(v) ? v : ['sound']
  } catch {
    return ['sound']
  }
}

export function LibraryPanel() {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [quantityError, setQuantityError] = useState(false)
  const [genericOpen, setGenericOpen] = useState(false)
  const [tab, setTab] = useState<'company' | 'general'>(() => {
    try {
      return localStorage.getItem('avd.libraryTab') === 'company' ? 'company' : 'general'
    } catch {
      return 'general'
    }
  })
  const chooseTab = (next: 'company' | 'general') => {
    setTab(next)
    try {
      localStorage.setItem('avd.libraryTab', next)
    } catch {
      /* préférence gardée pour cette session */
    }
  }
  const mode = useUi((s) => s.mode)
  const userTemplates = useLibrary((s) => s.userTemplates)
  const library = useLibrary((s) => s.library)
  const corrections = useLibrary((s) => s.corrections)
  const corrected = useMemo(() => new Set(corrections.map((c) => c.id)), [corrections])
  const rf = useReactFlow()
  const layer = useUi((s) => s.layer)
  // « Tout afficher » vaut pour le calque où on l'a demandé ; changer de calque rétablit le filtre
  const [unfilteredOn, setUnfilteredOn] = useState<LayerView | null>(null)
  useEffect(() => setUnfilteredOn(null), [layer])
  const filtered = layer !== 'all' && unfilteredOn !== layer

  // Recherche demandée ailleurs (guide du mode débutant)
  useEffect(() => {
    const onSearch = (e: Event) => {
      setQuery((e as CustomEvent<string>).detail)
      document.getElementById('library-search')?.focus()
    }
    window.addEventListener(LIBRARY_SEARCH, onSearch)
    return () => window.removeEventListener(LIBRARY_SEARCH, onSearch)
  }, [])
  const [open, setOpen] = useState<string[]>(readOpen)
  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      try {
        localStorage.setItem(OPEN_KEY, JSON.stringify(next))
      } catch {
        // stockage indisponible : l'état reste pour la session
      }
      return next
    })

  const q = query.trim().toLowerCase()
  const { mine, domains, total, hidden } = useMemo(() => {
    const match = (tpl: EquipmentTemplate) => matchesLibraryQuery(tpl, q, (family) => t(`family.${family}`))
    const matching = library.filter(match)
    // Les modèles de « Mon entreprise » restent tous visibles : ce sont des blocs choisis à la main
    const found = filtered ? matching.filter((tpl) => equipmentInView(tpl, layer)) : matching
    return {
      mine: userTemplates.filter(match),
      domains: groupByDomain(found),
      total: found.length,
      hidden: matching.length - found.length,
    }
  }, [q, t, userTemplates, library, filtered, layer])
  // Pendant une recherche, tout ce qui correspond est déplié
  const isOpen = (key: string) => !!q || open.includes(key)

  const onDragStart = (e: DragEvent, tpl: EquipmentTemplate) => {
    e.dataTransfer.setData(DND_MIME, tpl.id)
    e.dataTransfer.effectAllowed = 'copy'
  }

  const addAtCenter = (tpl: EquipmentTemplate) => {
    const ui = useUi.getState(),
      store = useProject.getState()
    if (ui.view === 'plan') {
      const plan = planOf(store.project, ui.currentSheetId)
      const eqs = Object.values(store.project.equipment).filter((e) => e.sheetId === ui.currentSheetId)
      const id = store.addEquipment(
        tpl,
        { x: eqs.length ? Math.max(...eqs.map((e) => e.position.x)) + 320 : 0, y: 0 },
        ui.currentSheetId,
        { x: plan.width / 2, y: plan.height / 2, angle: 0 },
      )
      ui.select([id], [])
      return
    }
    const el = document.querySelector('.react-flow')?.getBoundingClientRect()
    const c = el ? rf.screenToFlowPosition({ x: el.left + el.width / 2, y: el.top + el.height / 2 }) : { x: 0, y: 0 }
    // Blocs déjà dessinés sur la feuille : le nouveau se range à leur droite au lieu de les recouvrir.
    // Les cadres et notes ne comptent pas : on pose volontiers un bloc dans un cadre de zone
    const rects = rf
      .getNodes()
      .filter((n) => n.type !== 'annotation' && !n.hidden && n.measured?.width && n.measured.height)
      .map((n) => ({ x: n.position.x, y: n.position.y, w: n.measured!.width!, h: n.measured!.height! }))
    const pos = freeSpot({ x: c.x - NEW_BLOCK_SIZE.w / 2, y: c.y - NEW_BLOCK_SIZE.h / 2 }, NEW_BLOCK_SIZE, rects)
    const id = useProject.getState().addEquipment(tpl, pos, useUi.getState().currentSheetId)
    useUi.getState().select([id], [])
  }

  /** Nouveau bloc vide : passe en mode Expert pour afficher l'éditeur de ports. */
  const newBlock = () => {
    if (useUi.getState().mode !== 'expert') useUi.getState().setPref('mode', 'expert')
    addAtCenter({ ...BLANK_TEMPLATE, model: t('library.blankName') })
  }

  const renderItem = (tpl: EquipmentTemplate) => {
    const ins = tpl.ports.filter((p) => p.direction === 'in').length
    const outs = tpl.ports.length - ins
    return (
      <div key={tpl.id}>
        <div
          className="lib-item"
          draggable
          onDragStart={(e) => onDragStart(e, tpl)}
          onDoubleClick={() => addAtCenter(tpl)}
          onKeyDown={(e) => e.key === 'Enter' && addAtCenter(tpl)}
          tabIndex={0}
          role="button"
          title={t('library.hint')}
        >
          <span className="lib-pict">
            <Pictogram id={tpl.pictogram} />
          </span>
          <span className="lib-text">
            <span className="lib-name">{tpl.manufacturer ? `${tpl.manufacturer} ${tpl.model}` : tpl.model}</span>
            <span className="lib-meta">
              {tpl.portStatus ? t(`library.ports.${tpl.portStatus}`) : `${ins} in · ${outs} out`}
            </span>
          </span>
          {tpl.status === 'user' ? (
            <button
              className="icon-btn small"
              onClick={(e) => {
                e.stopPropagation()
                useLibrary.getState().removeUserTemplate(tpl.id)
              }}
              title={t('library.removeMine')}
              aria-label={t('library.removeMine')}
            >
              <Icon name="trash" size={13} />
            </button>
          ) : (
            <>
              {corrected.has(tpl.id) ? (
                <span className="tag tag-corrected">{t('corrections.tag')}</span>
              ) : (
                mode === 'expert' && (
                  <span className={`tag tag-${tpl.status}`}>{t(`library.status.${tpl.status}`)}</span>
                )
              )}
              {mode === 'expert' && isCorrectable(tpl) && (
                <button
                  className="icon-btn small lib-edit"
                  onClick={(e) => {
                    e.stopPropagation()
                    editFiche(tpl.id)
                  }}
                  onDoubleClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  title={t('fiche.open')}
                  aria-label={`${t('fiche.open')} : ${tpl.model}`}
                >
                  <Icon name="pencil" size={13} />
                </button>
              )}
            </>
          )}
        </div>
        {tpl.status === 'user' && (
          <label className="lib-quantity">
            {t('catalogue.quantity')}
            <input
              type="number"
              min={0}
              max={1000000}
              step={1}
              value={tpl.companyQuantity ?? ''}
              placeholder={t('company.unspecified')}
              aria-label={t('company.quantityFor', { name: tpl.model })}
              onChange={(e) => {
                void useLibrary
                  .getState()
                  .setCompanyQuantity(tpl.id, e.target.value === '' ? undefined : Number(e.target.value))
                  .then((ok) => setQuantityError(!ok))
              }}
            />
          </label>
        )}
      </div>
    )
  }

  return (
    <aside className="panel library" aria-label={t('library.title')}>
      <div className="panel-title">
        {t('library.title')}
        <span className="count-chip">{library.length + userTemplates.length}</span>
      </div>
      <div className="lib-tabs" role="tablist" aria-label={t('library.title')}>
        {(['company', 'general'] as const).map((id) => (
          <button
            id={`library-tab-${id}`}
            aria-controls="library-panel"
            tabIndex={tab === id ? 0 : -1}
            className="seg-btn"
            role="tab"
            aria-selected={tab === id}
            key={id}
            onClick={() => chooseTab(id)}
            onKeyDown={(e) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
              e.preventDefault()
              const next =
                e.key === 'Home' ? 'company' : e.key === 'End' ? 'general' : id === 'company' ? 'general' : 'company'
              chooseTab(next)
              document.getElementById(`library-tab-${next}`)?.focus()
            }}
          >
            {t(`company.${id}`)}
            <span className="count-chip">{id === 'company' ? userTemplates.length : library.length}</span>
          </button>
        ))}
      </div>
      <label className="search">
        <Icon name="search" size={14} />
        <input
          id="library-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query) {
              e.stopPropagation()
              setQuery('')
            }
          }}
          placeholder={t('library.search')}
          aria-label={t('library.search')}
        />
        {query && (
          <button
            type="button"
            className="search-clear"
            onClick={() => {
              setQuery('')
              document.getElementById('library-search')?.focus()
            }}
            title={t('library.clearSearch')}
            aria-label={t('library.clearSearch')}
          >
            <Icon name="close" size={12} />
          </button>
        )}
      </label>
      {mode === 'beginner' && <p className="hint">{t('library.hint')}</p>}
      {quantityError && (
        <p className="hint" role="alert">
          {t('company.quantitySaveError')}
        </p>
      )}
      {tab === 'general' && layer !== 'all' && (
        <div className="lib-layer-filter" role="status">
          {filtered ? (
            <>
              <span>{t('library.layerFilter', { layer: t(`library.domain.${layer}`), count: hidden })}</span>
              {hidden > 0 && (
                <button className="link-btn" onClick={() => setUnfilteredOn(layer)}>
                  {t('library.layerShowAll')}
                </button>
              )}
            </>
          ) : (
            <>
              <span>{t('library.layerUnfiltered', { layer: t(`library.domain.${layer}`) })}</span>
              <button className="link-btn" onClick={() => setUnfilteredOn(null)}>
                {t('library.layerFilterAgain', { layer: t(`library.domain.${layer}`) })}
              </button>
            </>
          )}
        </div>
      )}
      <div id="library-panel" className="library-list" role="tabpanel" aria-labelledby={`library-tab-${tab}`}>
        {(tab === 'company' ? mine.length : total) === 0 && (
          <p className="empty">{t(tab === 'company' && !q ? 'company.empty' : 'library.empty')}</p>
        )}
        {tab === 'company' && mine.length > 0 && (
          <section>
            <h3 className="group-title">{t('library.mine')}</h3>
            {mine.map(renderItem)}
          </section>
        )}
        {tab === 'general' &&
          domains.map(({ domain, families }) => {
            const count = families.reduce((n, f) => n + f.items.length, 0)
            if ((q || filtered) && count === 0) return null
            return (
              <section key={domain} className="lib-domain">
                <button className="lib-domain-head" aria-expanded={isOpen(domain)} onClick={() => toggle(domain)}>
                  <Icon name={isOpen(domain) ? 'chevronDown' : 'chevronRight'} size={14} />
                  <span>{t(`library.domain.${domain}`)}</span>
                  <span className="count-chip">{count}</span>
                </button>
                {isOpen(domain) && (
                  <div className="lib-domain-body">
                    {families.length === 0 && <p className="empty">{t('library.domainEmpty')}</p>}
                    {families.map(({ family, items }) => {
                      const key = `${domain}:${family}`
                      return (
                        <div key={key} className="lib-family">
                          <button className="lib-family-head" aria-expanded={isOpen(key)} onClick={() => toggle(key)}>
                            <Icon name={isOpen(key) ? 'chevronDown' : 'chevronRight'} size={12} />
                            <span>{t(`family.${family}`)}</span>
                            <span className="dim">{items.length}</span>
                          </button>
                          {isOpen(key) && items.map(renderItem)}
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            )
          })}
      </div>
      <div className="library-foot">
        <button className="btn" onClick={() => void startCatalogueImport(t)}>
          {t('catalogue.title')}
        </button>
        <button className="btn" onClick={() => setGenericOpen(true)}>
          <Icon name="plus" size={14} />
          {t('library.newBlock')}
        </button>
        <button className="btn btn-ghost" onClick={openCorrections}>
          {t('corrections.title')}
          <span className="count-chip">{corrections.length}</span>
        </button>
      </div>
      {genericOpen && (
        <GenericEquipmentDialog onClose={() => setGenericOpen(false)} onCreate={addAtCenter} onBlank={newBlock} />
      )}
    </aside>
  )
}
