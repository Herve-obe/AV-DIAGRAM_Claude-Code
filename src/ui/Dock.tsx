// Dock inférieur : listes générées automatiquement depuis le schéma.
import { useEffect, useMemo, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useTranslation } from 'react-i18next'
import { buildBom, computeTotals } from '../model/bom'
import { crossLayerHints } from '../model/layers'
import { buildCableBom, getCable, linkCable, MULTICORE_CATALOG } from '../model/cables'
import { connectorLabel } from '../model/connectors'
import { multicoreUsage } from '../model/project'
import { findPort, mutedIssues, type MutedIssue } from '../model/rules'
import { SIGNAL_STYLE } from '../model/signals'
import { useProject } from '../store/projectStore'
import { useIssues } from '../store/useIssues'
import { RACK_HINT, rackHints } from '../model/racks'
import { useUi, type DockTab } from '../store/uiStore'
import { Icon } from './Icon'
import { Splitter } from './Splitter'
import { translateParams } from './Inspector'
import { companyAlerts } from '../model/company'
import { useLibrary } from '../store/libraryStore'
import { CompanyAlerts } from './CompanyAlerts'

const fmt = (n: number, digits = 0) =>
  n.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits })

function CablesTable() {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const selected = useUi((s) => s.selectedLinks)
  const rows = useMemo(
    () => Object.values(project.links).sort((a, b) => a.label.localeCompare(b.label)),
    [project.links],
  )
  if (!rows.length) return <p className="empty">{t('dock.none')}</p>
  return (
    <table>
      <thead>
        <tr>
          <th>{t('dock.number')}</th>
          <th>{t('dock.signal')}</th>
          <th>{t('dock.from')}</th>
          <th>{t('dock.to')}</th>
          <th>{t('dock.connectors')}</th>
          <th>{t('dock.cable')}</th>
          <th className="num">{t('dock.length')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((l) => {
          const sp = findPort(project, l.source)
          const tp = findPort(project, l.target)
          return (
            <tr
              key={l.id}
              className={selected.includes(l.id) ? 'is-selected' : ''}
              onClick={() => useUi.getState().focus('link', l.id)}
            >
              <td className="mono">{l.label}</td>
              <td>
                {sp && (
                  <>
                    <i className="swatch" style={{ background: SIGNAL_STYLE[sp.signal].color }} />
                    {t(`signal.${sp.signal}`)}
                  </>
                )}
              </td>
              <td>
                {project.equipment[l.source.equipmentId]?.name} <span className="dim">/ {sp?.name}</span>
              </td>
              <td>
                {project.equipment[l.target.equipmentId]?.name} <span className="dim">/ {tp?.name}</span>
              </td>
              <td className="mono">
                {sp && tp ? `${connectorLabel(sp.connector)} → ${connectorLabel(tp.connector)}` : ''}
              </td>
              <td>
                {l.multicoreId && project.multicores?.[l.multicoreId] ? (
                  <span className="mono">
                    {project.multicores[l.multicoreId].label} / {l.pair ?? '?'}
                  </span>
                ) : (
                  (linkCable(l)?.label ?? <span className="dim">{t('dock.undefined')}</span>)
                )}
              </td>
              <td className="num mono">
                {l.lengthM !== undefined ? (
                  `${fmt(l.lengthM, 1)} m`
                ) : (
                  <span className="dim">{t('dock.undefined')}</span>
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function BomTable() {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const bom = useMemo(() => buildBom(project), [project])
  const totals = useMemo(() => computeTotals(project), [project])
  const cables = useMemo(
    () =>
      buildCableBom(project, (l) => {
        const sp = findPort(project, l.source)
        const tp = findPort(project, l.target)
        return sp && tp ? [sp.connector, tp.connector] : undefined
      }),
    [project],
  )
  return (
    <>
      <table>
        <thead>
          <tr>
            <th>{t('dock.designation')}</th>
            <th className="num">{t('dock.qty')}</th>
            <th className="num">{t('dock.unitPower')}</th>
            <th className="num">{t('dock.unitWeight')}</th>
          </tr>
        </thead>
        <tbody>
          {bom.map((b) => (
            <tr key={b.key}>
              <td>
                {b.manufacturer ? `${b.manufacturer} ` : ''}
                {b.model}
              </td>
              <td className="num mono">{b.quantity}</td>
              <td className="num mono">
                {b.powerW !== undefined ? `${fmt(b.powerW)} W` : <span className="dim">{t('dock.undefined')}</span>}
              </td>
              <td className="num mono">
                {b.weightKg !== undefined ? (
                  `${fmt(b.weightKg, 1)} kg`
                ) : (
                  <span className="dim">{t('dock.undefined')}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>
              <strong>{t('dock.total')}</strong>
              <span className="dim">
                {' '}
                · {t('dock.current', { v: project.settings.mainsVoltage, a: fmt(totals.currentA, 1) })}
              </span>
              {totals.missingPower > 0 && (
                <span className="dim"> · {t('dock.missingPower', { n: totals.missingPower })}</span>
              )}
            </td>
            <td className="num mono">{totals.equipmentCount}</td>
            <td className="num mono">
              <strong>{fmt(totals.powerW)} W</strong>
            </td>
            <td className="num mono">
              <strong>{fmt(totals.weightKg, 1)} kg</strong>
            </td>
          </tr>
        </tfoot>
      </table>
      {cables.length > 0 && (
        <table className="bom-cables">
          <thead>
            <tr>
              <th>{t('dock.cableType')}</th>
              <th className="num">{t('dock.qty')}</th>
              <th className="num">{t('dock.length')}</th>
              <th className="num">{t('dock.cableTotal')}</th>
            </tr>
          </thead>
          <tbody>
            {cables.map((c) => {
              const cable = getCable(c.cableId)
              return (
                <tr key={c.key}>
                  <td>
                    {c.multicorePairs ? (
                      <>
                        {t('dock.multicoreLine', { n: c.multicorePairs })}
                        {cable && <span className="dim"> · {cable.label}</span>}
                      </>
                    ) : c.customLabel !== undefined ? (
                      <>
                        {c.customLabel}
                        <span className="dim">
                          {' '}
                          · {t('dock.customCable')}
                          {c.connectors
                            ? ` : ${connectorLabel(c.connectors[0])} / ${connectorLabel(c.connectors[1])}`
                            : ''}
                        </span>
                      </>
                    ) : cable ? (
                      <>
                        {cable.label}
                        {cable.reference && <span className="dim"> · {cable.reference}</span>}
                      </>
                    ) : (
                      <span className="dim">
                        {t('dock.cableUnassigned')}
                        {c.connectors
                          ? ` : ${connectorLabel(c.connectors[0])} / ${connectorLabel(c.connectors[1])}`
                          : ''}
                      </span>
                    )}
                  </td>
                  <td className="num mono">{c.quantity}</td>
                  <td className="num mono">
                    {c.lengthM !== undefined ? (
                      `${fmt(c.lengthM, 1)} m`
                    ) : (
                      <span className="dim">{t('dock.undefined')}</span>
                    )}
                  </td>
                  <td className="num mono">{c.lengthM !== undefined ? `${fmt(c.lengthM * c.quantity, 1)} m` : ''}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </>
  )
}

function MulticoresTable() {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const { addMulticore, updateMulticore, removeMulticore } = useProject.getState()
  const list = Object.values(project.multicores ?? {}).sort((a, b) => a.label.localeCompare(b.label))
  return (
    <div className="mc-list">
      <div className="mc-toolbar">
        <button className="btn" onClick={() => addMulticore()}>
          <Icon name="plus" size={14} />
          {t('dock.multicoreNew')}
        </button>
        {list.length > 0 && <span className="dim small">{t('dock.multicoreHelp')}</span>}
      </div>
      {list.length === 0 && <p className="empty">{t('dock.noMulticore')}</p>}
      {list.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>{t('dock.number')}</th>
              <th>{t('dock.multicoreType')}</th>
              <th className="num">{t('dock.pairs')}</th>
              <th>{t('dock.multicoreConnectors')}</th>
              <th className="num">{t('dock.length')}</th>
              <th>{t('dock.usage')}</th>
              <th>{t('dock.contents')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((m) => {
              const usage = multicoreUsage(project, m.id)
              const used = [...usage.keys()].filter((n) => n >= 1 && n <= m.pairs).length
              return (
                <tr key={m.id}>
                  <td>
                    <input
                      className="cell-input mono"
                      aria-label={t('dock.number')}
                      defaultValue={m.label}
                      onBlur={(e) =>
                        e.target.value.trim() &&
                        e.target.value !== m.label &&
                        updateMulticore(m.id, { label: e.target.value.trim() })
                      }
                    />
                  </td>
                  <td>
                    <select
                      className="cell-input"
                      aria-label={t('dock.multicoreType')}
                      value={m.cableTypeId ?? ''}
                      onChange={(e) => {
                        const c = getCable(e.target.value)
                        updateMulticore(
                          m.id,
                          c?.pairs
                            ? { cableTypeId: c.id, pairs: c.pairs, connectors: c.label }
                            : { cableTypeId: undefined },
                        )
                      }}
                    >
                      <option value="">{t('dock.multicoreCustom')}</option>
                      {MULTICORE_CATALOG.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="num">
                    <input
                      key={m.pairs}
                      className="cell-input num mono"
                      type="number"
                      min={1}
                      aria-label={t('dock.pairs')}
                      defaultValue={m.pairs}
                      onBlur={(e) => {
                        const n = Math.max(1, Math.round(Number(e.target.value) || 1))
                        if (n !== m.pairs) updateMulticore(m.id, { pairs: n })
                      }}
                    />
                  </td>
                  <td>
                    <input
                      key={m.connectors ?? ''}
                      className="cell-input"
                      aria-label={t('dock.multicoreConnectors')}
                      defaultValue={m.connectors ?? ''}
                      onBlur={(e) =>
                        e.target.value !== (m.connectors ?? '') &&
                        updateMulticore(m.id, { connectors: e.target.value || undefined })
                      }
                    />
                  </td>
                  <td className="num">
                    <input
                      className="cell-input num mono"
                      type="number"
                      min={0}
                      step="any"
                      aria-label={t('dock.length')}
                      defaultValue={m.lengthM ?? ''}
                      onBlur={(e) => {
                        const v =
                          e.target.value.trim() === ''
                            ? undefined
                            : Math.max(0, Number(e.target.value.replace(',', '.')) || 0)
                        if (v !== m.lengthM) updateMulticore(m.id, { lengthM: v })
                      }}
                    />
                  </td>
                  <td className="mono">
                    {used} / {m.pairs}
                  </td>
                  <td className="mc-pairs">
                    {Array.from({ length: m.pairs }, (_, i) => i + 1).map((n) => {
                      const ids = usage.get(n) ?? []
                      const label = ids.map((id) => project.links[id]?.label).join(', ')
                      return (
                        <button
                          key={n}
                          className={`mc-pair${ids.length > 1 ? ' is-conflict' : ids.length ? ' is-used' : ''}`}
                          title={`${n} : ${label || t('dock.free')}`}
                          onClick={() => ids[0] && useUi.getState().focus('link', ids[0])}
                        >
                          {n}
                        </button>
                      )
                    })}
                  </td>
                  <td>
                    <button
                      className="icon-btn"
                      aria-label={t('dock.delete')}
                      title={t('dock.delete')}
                      onClick={() => removeMulticore(m.id)}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}

/** Rappels inter-calques : ports d'un autre domaine non reliés (caméra avec entrées audio…). */
function LayerHintsTable() {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const hints = useMemo(() => crossLayerHints(project).filter((h) => !h.dismissed), [project])
  if (!hints.length) return null
  return (
    <table className="hints-table">
      <thead>
        <tr>
          <th>{t('layers.hintsTitle')}</th>
          <th>{t('dock.from')}</th>
          <th>{t('layers.ports')}</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {hints.map((h) => {
          const eq = project.equipment[h.equipmentId]
          return (
            <tr
              key={`${h.equipmentId}-${h.layer}`}
              className="sev-info"
              onClick={() => useUi.getState().focus('equipment', h.equipmentId)}
            >
              <td>
                <span className="sev-pill">
                  {t(`library.domain.${h.home}`)} → {t(`library.domain.${h.layer}`)}
                </span>
              </td>
              <td>{eq?.name}</td>
              <td className="dim">{h.ports.map((p) => p.name).join(', ')}</td>
              <td>
                <button
                  className="link-btn"
                  onClick={(e) => {
                    e.stopPropagation()
                    useProject.getState().setHintDismissed(h.equipmentId, `layer:${h.layer}`, true)
                  }}
                >
                  {t('layers.ignore')}
                </button>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

/** Alertes des vues liées : rackable absent des baies (désactivable), montage à revoir. */
function RackHintsTable() {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const hints = useMemo(() => rackHints(project), [project])
  if (!hints.length) return null
  return (
    <table className="hints-table">
      <thead>
        <tr>
          <th>{t('racks.hintsTitle')}</th>
          <th>{t('dock.from')}</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {hints.map((h) => {
          const eq = project.equipment[h.equipmentId]
          return (
            <tr
              key={`${h.equipmentId}-${h.kind}`}
              className={h.kind === 'invalid' ? 'sev-warning' : 'sev-info'}
              onClick={() => {
                useUi.getState().select([h.equipmentId], [])
                useUi.getState().setView('racks')
              }}
            >
              <td>
                <span className="sev-pill">{t(`racks.hint.${h.kind}`)}</span>
              </td>
              <td>{eq?.name}</td>
              <td>
                {h.kind === 'unmounted' && (
                  <button
                    className="link-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      useProject.getState().setHintDismissed(h.equipmentId, RACK_HINT, true)
                    }}
                  >
                    {t('layers.ignore')}
                  </button>
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

/** Alertes désactivées (pour le schéma ou pour une liaison) : clic droit pour réactiver. */
function MutedTable() {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const muted = useMemo(() => mutedIssues(project), [project])
  const [menu, setMenu] = useState<{ x: number; y: number; issue: MutedIssue } | null>(null)
  useEffect(() => {
    if (!menu) return
    const close = () => setMenu(null)
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', close)
    }
  }, [menu])
  if (!muted.length) return null
  const reactivate = (i: MutedIssue) => {
    const s = useProject.getState()
    if (i.scope === 'project')
      s.updateSettings({ mutedRules: (s.project.settings.mutedRules ?? []).filter((c) => c !== i.code) })
    else
      s.updateLink(i.linkId, {
        ignoredRules: (s.project.links[i.linkId]?.ignoredRules ?? []).filter((c) => c !== i.code),
      })
  }
  const sameCode = (i: MutedIssue) => muted.filter((m) => m.scope === 'project' && m.code === i.code).length
  return (
    <>
      <table className="muted-table">
        <thead>
          <tr>
            <th colSpan={4}>
              {t('dock.mutedTitle')} <span className="dim">· {t('dock.mutedHint')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {muted.map((i) => (
            <tr
              key={`${i.linkId}-${i.code}-${i.scope}`}
              className="is-muted"
              onClick={() => useUi.getState().focus('link', i.linkId)}
              onContextMenu={(e) => {
                e.preventDefault()
                setMenu({ x: e.clientX, y: e.clientY, issue: i })
              }}
              title={t('dock.mutedHint')}
            >
              <td>
                <span className="sev-pill">{t(i.scope === 'project' ? 'dock.mutedProject' : 'dock.mutedLink')}</span>
              </td>
              <td className="mono">{project.links[i.linkId]?.label}</td>
              <td>{t(`rules.${i.code}.msg`, translateParams(i.params, t))}</td>
              <td className="dim">{t(`severity.${i.severity}`)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {menu && (
        <div
          className="menu-pop canvas-menu"
          role="menu"
          style={{ left: Math.min(menu.x, window.innerWidth - 300), top: Math.min(menu.y, window.innerHeight - 80) }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            role="menuitem"
            onClick={() => {
              reactivate(menu.issue)
              setMenu(null)
            }}
          >
            {menu.issue.scope === 'project'
              ? t('dock.reactivateProject', { count: sameCode(menu.issue) })
              : t('dock.reactivateLink')}
          </button>
        </div>
      )}
    </>
  )
}

function IssuesTable() {
  const { t } = useTranslation()
  const issues = useIssues()
  const links = useProject((s) => s.project.links)
  const project = useProject((s) => s.project)
  if (!issues.length)
    return (
      <>
        <CompanyAlerts project={project} />
        <p className="empty ok-text">
          <Icon name="check" size={14} /> {t('dock.noIssues')}
        </p>
        <LayerHintsTable />
        <RackHintsTable />
        <MutedTable />
      </>
    )
  return (
    <>
      <CompanyAlerts project={project} />
      <LayerHintsTable />
      <RackHintsTable />
      <table>
        <thead>
          <tr>
            <th>{t('dock.severity')}</th>
            <th>{t('dock.number')}</th>
            <th>{t('dock.problem')}</th>
            <th>{t('dock.fix')}</th>
          </tr>
        </thead>
        <tbody>
          {issues.map((i) => (
            <tr
              key={`${i.linkId}-${i.code}`}
              className={`sev-${i.severity}`}
              onClick={() => useUi.getState().focus('link', i.linkId)}
            >
              <td>
                <span className="sev-pill">{t(`severity.${i.severity}`)}</span>
              </td>
              <td className="mono">{links[i.linkId]?.label}</td>
              <td>{t(`rules.${i.code}.msg`, translateParams(i.params, t))}</td>
              <td className="dim">{t(`rules.${i.code}.fix`)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <MutedTable />
    </>
  )
}

export function Dock() {
  const { t } = useTranslation()
  const { dockTab, dockOpen, mode, setDockTab, setPref } = useUi(
    useShallow((s) => ({
      dockTab: s.dockTab,
      dockOpen: s.dockOpen,
      mode: s.mode,
      setDockTab: s.setDockTab,
      setPref: s.setPref,
    })),
  )
  const issues = useIssues()
  const project = useProject((s) => s.project)
  const company = useLibrary((s) => s.userTemplates)
  const companyCount = useMemo(() => companyAlerts(project, company).length, [project, company])
  const linkCount = Object.keys(project.links).length
  const errors = issues.filter((i) => i.severity === 'error').length
  const hintCount = useMemo(
    () => crossLayerHints(project).filter((h) => !h.dismissed).length + rackHints(project).length,
    [project],
  )
  const tabs: { id: DockTab; label: string; count?: number; tone?: string }[] = [
    { id: 'cables', label: t('dock.cables'), count: linkCount },
    { id: 'multicores', label: t('dock.multicores'), count: Object.keys(project.multicores ?? {}).length || undefined },
    { id: 'bom', label: t('dock.bom') },
    {
      id: 'issues',
      label: t('dock.issues'),
      count: issues.length + hintCount + companyCount,
      tone: errors ? 'err' : issues.length || companyCount ? 'warn' : undefined,
    },
  ]
  return (
    <section className={`dock ${dockOpen ? '' : 'is-collapsed'}`} aria-label={t('dock.cables')}>
      {dockOpen && <Splitter panel="dock" />}
      <div className="dock-bar" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={dockOpen && dockTab === tab.id}
            className="dock-tab"
            onClick={() => setDockTab(tab.id)}
          >
            {tab.label}
            {tab.count !== undefined && <span className={`count-chip ${tab.tone ?? ''}`}>{tab.count}</span>}
          </button>
        ))}
        <span className="spacer" />
        {dockOpen && dockTab === 'cables' && mode === 'expert' && (
          <button className="btn btn-ghost" onClick={() => useProject.getState().renumber()}>
            {t('dock.renumber')}
          </button>
        )}
        <button
          className="icon-btn"
          onClick={() => setPref('dockOpen', !dockOpen)}
          aria-label={dockOpen ? t('dock.collapse') : t('dock.expand')}
          title={dockOpen ? t('dock.collapse') : t('dock.expand')}
        >
          <Icon name={dockOpen ? 'chevronDown' : 'chevronUp'} />
        </button>
      </div>
      {dockOpen && (
        <div className="dock-body">
          {dockTab === 'cables' && <CablesTable />}
          {dockTab === 'multicores' && <MulticoresTable />}
          {dockTab === 'bom' && <BomTable />}
          {dockTab === 'issues' && <IssuesTable />}
        </div>
      )}
    </section>
  )
}
