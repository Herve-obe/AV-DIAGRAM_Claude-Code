// Inspecteur : propriétés de l'équipement ou de la liaison sélectionnés.
import { useMemo, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useTranslation } from 'react-i18next'
import { CUSTOM_CABLE_ID, LINK_CABLES, cablesFor, customCable, linkCable, type CableType } from '../model/cables'
import { CONNECTORS, connectorLabel, connectorsMate } from '../model/connectors'
import { crossLayerHints, hintKey } from '../model/layers'
import { findPort } from '../model/rules'
import { SIGNAL_STYLE } from '../model/signals'
import { groupInterface, isGroupNodeId, isInside, sheetIdOfGroupNode } from '../model/groups'
import { firstFreePair, multicoreUsage, templateFromEquipment, removeElements, sheetOf } from '../model/project'
import type { Annotation, Equipment, EquipmentFamily, Link, PictogramId, PortDef } from '../model/types'
import { editFiche } from './FicheEditorDialog'
import { getTemplate, useLibrary } from '../store/libraryStore'
import { useProject } from '../store/projectStore'
import { useIssues } from '../store/useIssues'
import { useUi } from '../store/uiStore'
import { Field, toNumber } from './Field'
import { groupSelected, ungroupSelected } from './groupActions'
import { Icon } from './Icon'
import { ArrangeToolbar } from './ArrangeToolbar'
import { GuideSteps, NextSteps } from './BeginnerGuide'
import { Pictogram } from './Pictogram'
import { PortEditor } from './PortEditor'
import { ModuleEditor } from './ModuleEditor'
import { PlanFields } from './FloorPlanView'
import { openExternal } from '../io/external'
import { useEditing } from '../collab/useEditing'
import { PORTS_COMPACT_THRESHOLD } from '../model/portDisplay'
import { BLOCK_SCALE_MAX, BLOCK_SCALE_MIN, BLOCK_SCALE_STEP, blockScale } from '../model/blockScale'

function PortList({ title, ports }: { title: string; ports: PortDef[] }) {
  const { t } = useTranslation()
  if (!ports.length) return null
  return (
    <section className="insp-section">
      <h3 className="group-title">
        {title} <span className="count-chip">{ports.length}</span>
      </h3>
      <ul className="port-list">
        {ports.map((p) => (
          <li key={p.id}>
            <i style={{ background: SIGNAL_STYLE[p.signal].color }} />
            <span className="pl-name">{p.name}</span>
            <span className="pl-meta">
              {connectorLabel(p.connector)}
              {p.level && p.level !== 'none' ? ` · ${t(`level.${p.level}`)}` : ''}
              {p.format ? ` · ${p.format}` : ''}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

const FAMILIES: EquipmentFamily[] = [
  'capture',
  'console',
  'stagebox',
  'processing',
  'amplification',
  'speaker',
  'wireless',
  'recording',
  'camera',
  'videoSwitcher',
  'videoRouting',
  'display',
  'intercom',
  'network',
  'sync',
  'control',
  'power',
  'passive',
  'luminaire',
  'lightingControl',
  'dmxDistribution',
  'module',
]
const PICTOGRAMS: PictogramId[] = [
  'mic',
  'di',
  'console',
  'stagebox',
  'processor',
  'amp',
  'speaker',
  'wireless',
  'recorder',
  'camera',
  'switcher',
  'router',
  'display',
  'projector',
  'intercom',
  'switch',
  'clock',
  'control',
  'power',
  'patch',
  'light',
]

/** Provenance des caractéristiques : fiche constructeur (avec ses sources), bloc générique ou modèle perso. */
function SourceNote({ templateId }: { templateId: string }) {
  const { t } = useTranslation()
  const tpl = getTemplate(templateId)
  const corrected = useLibrary((s) => s.corrections.some((c) => c.id === templateId))
  const expert = useUi((s) => s.mode) === 'expert'
  if (tpl?.status === 'verified' || tpl?.status === 'community') {
    return (
      <div className="source-note">
        <span className={`tag tag-${tpl.status}`}>{t(`library.status.${tpl.status}`)}</span>
        {corrected && <span className="tag tag-corrected">{t('corrections.tag')}</span>}
        {tpl.description && <p>{tpl.description}</p>}
        {tpl.portStatus && <p>{t(`library.ports.${tpl.portStatus}`)}</p>}
        <details>
          <summary>{t('inspector.documentation', { count: tpl.sources?.length ?? 0 })}</summary>
          <ul>
            {tpl.sources?.map((s, i) => (
              <li key={i}>
                {s.url && s.url.startsWith('https://') ? (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.preventDefault()
                      void openExternal(s.url!).catch(console.error)
                    }}
                  >
                    {s.document ?? s.url}
                  </a>
                ) : (
                  s.document
                )}{' '}
                <span className="dim">({s.accessed})</span>
              </li>
            ))}
          </ul>
        </details>
        {expert && (
          <button className="btn" onClick={() => editFiche(tpl.id)} title={t('fiche.openHint')}>
            <Icon name="pencil" size={14} />
            {t('fiche.open')}
          </button>
        )}
      </div>
    )
  }
  return (
    <p className="source-note">
      {t('inspector.source')} : {tpl?.status === 'user' ? t('inspector.userSource') : t('inspector.genericSource')}
    </p>
  )
}

function EquipmentInspector({ eq }: { eq: Equipment }) {
  const { t } = useTranslation()
  const editing = useEditing()
  const project = useProject((s) => s.project)
  const zones = useProject((s) => s.project.zones)
  const sheets = useProject((s) => s.project.sheets ?? [])
  const { updateEquipment, duplicate, remove } = useProject.getState()
  const expert = useUi((s) => s.mode) === 'expert'
  const [savedTpl, setSavedTpl] = useState(false)
  const reason = editing.equipmentReason(eq)
  const disabled = !editing.equipment(eq)
  const deleteReason = editing.changeReason(removeElements(project, [eq.id], []))
  const set = (patch: Partial<Equipment>) => updateEquipment(eq.id, patch)
  const saveAsTemplate = () => {
    useLibrary.getState().addUserTemplate(templateFromEquipment(eq))
    setSavedTpl(true)
  }
  return (
    <>
      <fieldset
        disabled={disabled}
        title={disabled ? t(`collab.notice.access.${reason.code}`, reason.params) : undefined}
      >
        <div className="insp-head">
          <span className="insp-pict">
            <Pictogram id={eq.pictogram} size={20} />
          </span>
          <div>
            <div className="insp-kind">{t('inspector.equipment')}</div>
            <div className="insp-title">{eq.name}</div>
          </div>
        </div>
        <Field
          id="eq-name"
          label={t('inspector.name')}
          value={eq.name}
          onCommit={(v) => set({ name: v.trim() || eq.name })}
        />
        <div className="field">
          <label>{t('inspector.model')}</label>
          <div className="readonly">{eq.manufacturer ? `${eq.manufacturer} ${eq.model}` : eq.model}</div>
        </div>
        <div className="field">
          <label htmlFor="eq-zone">{t('inspector.zone')}</label>
          <select id="eq-zone" value={eq.zoneId ?? ''} onChange={(e) => set({ zoneId: e.target.value || undefined })}>
            <option value="">{t('inspector.noZone')}</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name} ({z.code})
              </option>
            ))}
          </select>
          <span className="source-note">{zones.length ? t('inspector.zoneHint') : t('inspector.zoneNoneYet')}</span>
        </div>
        {sheets.length > 1 && (
          <div className="field">
            <label htmlFor="eq-sheet">{t('sheets.sheet')}</label>
            <select
              id="eq-sheet"
              value={eq.sheetId ?? sheets[0].id}
              onChange={(e) => {
                useProject.getState().moveToSheet([eq.id], e.target.value)
                useUi.getState().setSheet(e.target.value)
              }}
            >
              {sheets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {expert && (
          <div className="field-row">
            <div className="field">
              <label htmlFor="eq-family">{t('inspector.family')}</label>
              <select
                disabled={!editing.common}
                id="eq-family"
                value={eq.family}
                onChange={(e) => set({ family: e.target.value as EquipmentFamily })}
              >
                {FAMILIES.map((f) => (
                  <option key={f} value={f}>
                    {t(`family.${f}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="eq-pict">{t('inspector.pictogram')}</label>
              <select
                id="eq-pict"
                value={eq.pictogram}
                onChange={(e) => set({ pictogram: e.target.value as PictogramId })}
              >
                {PICTOGRAMS.map((p) => (
                  <option key={p} value={p}>
                    {t(`pictogram.${p}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
        {expert && (
          <div className="field-row">
            <Field
              id="eq-power"
              type="number"
              label={t('inspector.power')}
              value={eq.powerW}
              onCommit={(v) => set({ powerW: toNumber(v) })}
            />
            <Field
              id="eq-weight"
              type="number"
              label={t('inspector.weight')}
              value={eq.weightKg}
              onCommit={(v) => set({ weightKg: toNumber(v) })}
            />
          </div>
        )}
        <RackFields eq={eq} />
        <PlanFields eq={eq} />
        <ModuleEditor eq={eq} />
        <div className="field">
          <label>{t('inspector.orientation')}</label>
          <div className="insp-rotate">
            <button
              className="icon-btn"
              title={t('inspector.rotateCcw')}
              aria-label={t('inspector.rotateCcw')}
              onClick={() => useProject.getState().rotateEquipment([eq.id], -1)}
            >
              <Icon name="rotateCcw" size={15} />
            </button>
            <span className="mono">{eq.rotation ?? 0}°</span>
            <button
              className="icon-btn"
              title={t('inspector.rotateCw')}
              aria-label={t('inspector.rotateCw')}
              onClick={() => useProject.getState().rotateEquipment([eq.id], 1)}
            >
              <Icon name="rotateCw" size={15} />
            </button>
            <span className="dim">{t(`inspector.orientationHint.${eq.rotation ?? 0}`)}</span>
          </div>
        </div>
        <BlockScaleField eq={eq} disabled={!editing.equipment(eq)} />
        <LayerHints eq={eq} />
        {eq.ports.length > 0 && (
          <div className="field">
            <label htmlFor="eq-port-display">{t('portDisplay.title')}</label>
            <select
              id="eq-port-display"
              value={eq.portsExpanded === undefined ? 'auto' : eq.portsExpanded ? 'all' : 'connected'}
              disabled={!editing.equipment(eq)}
              onChange={(e) => set({ portsExpanded: e.target.value === 'auto' ? undefined : e.target.value === 'all' })}
            >
              <option value="auto">{t('portDisplay.auto', { count: PORTS_COMPACT_THRESHOLD })}</option>
              <option value="all">{t('portDisplay.all')}</option>
              <option value="connected">{t('portDisplay.fold')}</option>
            </select>
          </div>
        )}
        {expert && (
          <Field
            id="eq-notes"
            label={t('inspector.notes')}
            value={eq.notes}
            multiline
            onCommit={(v) => set({ notes: v || undefined })}
          />
        )}
      </fieldset>
      {expert ? (
        <PortEditor eq={eq} />
      ) : (
        <>
          <PortList title={t('inspector.inputs')} ports={eq.ports.filter((p) => p.direction === 'in')} />
          <PortList title={t('inspector.outputs')} ports={eq.ports.filter((p) => p.direction === 'out')} />
          <PortList title={t('inspector.bidir')} ports={eq.ports.filter((p) => p.direction === 'bidir')} />
        </>
      )}
      {(expert || getTemplate(eq.templateId)?.portStatus) && <SourceNote templateId={eq.templateId} />}
      {!expert && getTemplate(eq.templateId)?.portStatus === 'pending' && (
        <button className="btn" onClick={() => useUi.getState().setPref('mode', 'expert')}>
          {t('inspector.completePorts')}
        </button>
      )}
      <div className="insp-actions wrap">
        <button className="btn" disabled={disabled} onClick={() => useUi.getState().select(duplicate([eq.id]), [])}>
          <Icon name="copy" size={14} />
          {t('inspector.duplicate')}
        </button>
        {expert && (
          <button
            className="btn"
            onClick={saveAsTemplate}
            disabled={
              savedTpl ||
              (eq.ports.length === 0 && !eq.slots?.length) ||
              (eq.family === 'module' && !eq.moduleType?.trim())
            }
            title={t('inspector.saveTemplateHint')}
          >
            <Icon name={savedTpl ? 'check' : 'bookmark'} size={14} />
            {savedTpl ? t('inspector.templateSaved') : t('inspector.saveTemplate')}
          </button>
        )}
        <button
          className="btn btn-danger"
          disabled={!!deleteReason}
          title={deleteReason ? t(`collab.notice.access.${deleteReason.code}`, deleteReason.params) : undefined}
          onClick={() => remove([eq.id], [])}
        >
          <Icon name="trash" size={14} />
          {t('inspector.delete')}
        </button>
      </div>
    </>
  )
}

/** Rappels inter-calques de l'équipement : ports d'un autre domaine non reliés, à prendre en compte ou à ignorer. */
function LayerHints({ eq }: { eq: Equipment }) {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const hints = useMemo(() => crossLayerHints(project).filter((h) => h.equipmentId === eq.id), [project, eq.id])
  if (!hints.length) return null
  const { setHintDismissed } = useProject.getState()
  return (
    <div className="field layer-hints">
      <label>
        <Icon name="layers" size={13} /> {t('layers.hintsTitle')}
      </label>
      {hints.map((h) => (
        <div key={h.layer} className={`layer-hint ${h.dismissed ? 'is-dismissed' : ''}`}>
          <div>
            {t('layers.hintText', { count: h.ports.length, layer: t(`library.domain.${h.layer}`) })}
            <div className="dim">{h.ports.map((p) => p.name).join(', ')}</div>
          </div>
          <div className="layer-hint-actions">
            {!h.dismissed && (
              <button className="link-btn" onClick={() => useUi.getState().setPref('layer', h.layer)}>
                {t('layers.show', { layer: t(`library.domain.${h.layer}`) })}
              </button>
            )}
            <button className="link-btn" onClick={() => setHintDismissed(eq.id, hintKey(h.layer), !h.dismissed)}>
              {h.dismissed ? t('layers.restore') : t('layers.ignore')}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

function LinkInspector({ link }: { link: Link }) {
  const { t } = useTranslation()
  const editing = useEditing()
  const project = useProject((s) => s.project)
  const { updateLink, remove } = useProject.getState()
  const expert = useUi((s) => s.mode) === 'expert'
  const issues = useIssues().filter((i) => i.linkId === link.id)
  const sp = findPort(project, link.source)
  const tp = findPort(project, link.target)
  const se = project.equipment[link.source.equipmentId]
  const te = project.equipment[link.target.equipmentId]
  const cable = linkCable(link)
  const disabled = !editing.existingLink(link)
  const reason = editing.changeReason(removeElements(project, [], [link.id]))
  if (!sp || !tp || !se || !te) return null
  return (
    <fieldset
      disabled={disabled}
      title={disabled && reason ? t(`collab.notice.access.${reason.code}`, reason.params) : undefined}
    >
      <div className="insp-head">
        <span className="insp-swatch" style={{ background: SIGNAL_STYLE[sp.signal].color }} />
        <div>
          <div className="insp-kind">{t('inspector.link')}</div>
          <div className="insp-title mono">{link.label}</div>
        </div>
      </div>
      <div className="field">
        <label>{t('inspector.signal')}</label>
        <div className="readonly">
          {t(`signal.${sp.signal}`)}
          {sp.format ? ` · ${sp.format}` : ''}
        </div>
      </div>
      <div className="field">
        <label>{t('inspector.from')}</label>
        <div className="readonly">
          {se.name} / {sp.name}
        </div>
      </div>
      <div className="field">
        <label>{t('inspector.to')}</label>
        <div className="readonly">
          {te.name} / {tp.name}
        </div>
      </div>
      <div className="field">
        <label>{t('inspector.connectors')}</label>
        <div className="readonly mono">
          {connectorLabel(sp.connector)} → {connectorLabel(tp.connector)}
        </div>
      </div>
      {((sp.channels ?? 1) > 1 || (tp.channels ?? 1) > 1) && (
        <>
          <Field
            id="lk-channels"
            type="number"
            label={t('inspector.channels')}
            value={link.channels}
            onCommit={(v) => updateLink(link.id, { channels: toNumber(v) ? Math.round(toNumber(v)!) : undefined })}
          />
          <p className="field-hint">
            {t('inspector.channelsHint', { max: Math.min(sp.channels ?? Infinity, tp.channels ?? Infinity) })}
          </p>
        </>
      )}
      <MulticorePicker link={link} />
      {!link.multicoreId && (
        <CablePicker
          link={link}
          from={sp.connector}
          to={tp.connector}
          fromName={`${se.name} / ${sp.name}`}
          toName={`${te.name} / ${tp.name}`}
        />
      )}
      <Field
        id="lk-length"
        type="number"
        label={t('inspector.length')}
        value={link.lengthM}
        onCommit={(v) => updateLink(link.id, { lengthM: toNumber(v) })}
      />
      {cable?.lengthsM && (
        <div className="chips" role="group" aria-label={t('inspector.stockLengths')}>
          {cable.lengthsM.map((m) => (
            <button
              key={m}
              className="chip"
              aria-pressed={link.lengthM === m}
              onClick={() => updateLink(link.id, { lengthM: m })}
            >
              {m} m
            </button>
          ))}
        </div>
      )}
      {expert && (
        <Field
          id="lk-ref"
          label={t('inspector.cableRef')}
          value={link.cableRef}
          onCommit={(v) => updateLink(link.id, { cableRef: v || undefined })}
        />
      )}
      {expert && (
        <Field
          id="lk-notes"
          label={t('inspector.notes')}
          value={link.notes}
          multiline
          onCommit={(v) => updateLink(link.id, { notes: v || undefined })}
        />
      )}
      <section className="insp-section">
        <h3 className="group-title">{t('inspector.checks')}</h3>
        {issues.length === 0 && (
          <p className="check ok">
            <Icon name="check" size={14} />
            {t('inspector.compatible')}
          </p>
        )}
        {issues.map((i) => (
          <div key={i.code} className={`check sev-${i.severity}`}>
            <div className="check-head">
              <span className="sev-pill">{t(`severity.${i.severity}`)}</span>
              {expert && (
                <button
                  className="link-btn"
                  onClick={() => updateLink(link.id, { ignoredRules: [...(link.ignoredRules ?? []), i.code] })}
                >
                  {t('inspector.ignore')}
                </button>
              )}
            </div>
            <p>{t(`rules.${i.code}.msg`, translateParams(i.params, t))}</p>
            <p className="check-fix">{t(`rules.${i.code}.fix`)}</p>
          </div>
        ))}
      </section>
      <div className="insp-actions">
        <button className="btn btn-danger" onClick={() => remove([], [link.id])}>
          <Icon name="trash" size={14} />
          {t('inspector.delete')}
        </button>
      </div>
    </fieldset>
  )
}

/** Taille d'affichage du bloc sur le synoptique : tout son contenu est réduit ou agrandi ensemble. */
function BlockScaleField({ eq, disabled }: { eq: Equipment; disabled: boolean }) {
  const { t } = useTranslation()
  const scale = blockScale(eq)
  const percent = Math.round(scale * 100)
  const set = (value: number) => useProject.getState().scaleEquipment([eq.id], value)
  return (
    <>
      <div className="field">
        <label id="eq-scale-label">{t('blockScale.title')}</label>
        <div className="insp-rotate" role="group" aria-labelledby="eq-scale-label">
          <button
            type="button"
            className="icon-btn"
            title={t('blockScale.smaller')}
            aria-label={t('blockScale.smaller')}
            disabled={disabled || scale <= BLOCK_SCALE_MIN}
            onClick={() => set(scale - BLOCK_SCALE_STEP * 2)}
          >
            −
          </button>
          <span className="mono" aria-live="polite">
            {t('blockScale.value', { percent })}
          </span>
          <button
            type="button"
            className="icon-btn"
            title={t('blockScale.larger')}
            aria-label={t('blockScale.larger')}
            disabled={disabled || scale >= BLOCK_SCALE_MAX}
            onClick={() => set(scale + BLOCK_SCALE_STEP * 2)}
          >
            +
          </button>
          <button type="button" className="btn btn-ghost" disabled={disabled || scale === 1} onClick={() => set(1)}>
            {t('blockScale.reset')}
          </button>
        </div>
      </div>
      <p className="field-hint">{t('blockScale.hint')}</p>
    </>
  )
}

/** Affectation de la liaison à une paire d'un multipaire. */
function MulticorePicker({ link }: { link: Link }) {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const { updateLink, addMulticore } = useProject.getState()
  const multicores = Object.values(project.multicores ?? {}).sort((a, b) => a.label.localeCompare(b.label))
  const mc = link.multicoreId ? project.multicores?.[link.multicoreId] : undefined
  const usage = mc ? multicoreUsage(project, mc.id) : new Map<number, string[]>()
  const choose = (value: string) => {
    if (value === '__new') {
      const id = addMulticore()
      const p = useProject.getState().project
      updateLink(link.id, { multicoreId: id, pair: firstFreePair(p, id) })
    } else if (!value) updateLink(link.id, { multicoreId: undefined, pair: undefined })
    else updateLink(link.id, { multicoreId: value, pair: firstFreePair(project, value) })
  }
  return (
    <>
      <div className="field">
        <label htmlFor="lk-mc">{t('inspector.multicore')}</label>
        <select id="lk-mc" value={link.multicoreId ?? ''} onChange={(e) => choose(e.target.value)}>
          <option value="">{t('inspector.multicoreNone')}</option>
          {multicores.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label} ({m.pairs})
            </option>
          ))}
          <option value="__new">+ {t('inspector.multicoreNew')}</option>
        </select>
      </div>
      {mc && (
        <div className="field">
          <label htmlFor="lk-pair">{t('inspector.pair')}</label>
          <select
            id="lk-pair"
            value={link.pair ?? ''}
            onChange={(e) => updateLink(link.id, { pair: e.target.value ? Number(e.target.value) : undefined })}
          >
            <option value="">-</option>
            {Array.from({ length: mc.pairs }, (_, i) => i + 1).map((n) => {
              const others = (usage.get(n) ?? []).filter((id) => id !== link.id)
              return (
                <option key={n} value={n}>
                  {n}
                  {others.length ? ` (${t('inspector.pairUsed')} : ${project.links[others[0]]?.label})` : ''}
                </option>
              )
            })}
          </select>
        </div>
      )}
    </>
  )
}

/** Choix du câble du catalogue : les câbles compatibles avec les deux connecteurs sont proposés en premier. */
/** Connecteurs proposés pour un câble sur mesure : tout le catalogue, par ordre alphabétique. */
const CABLE_END_CHOICES = CONNECTORS.filter((c) => c.id !== 'unspecified').sort((a, b) =>
  a.label.localeCompare(b.label, 'fr'),
)

/**
 * Câble d'une liaison : un câble du catalogue, quel qu'il soit, ou un câble sur mesure dont on écrit la
 * désignation et dont on choisit librement les deux connecteurs. Rien n'est refusé : un câble qui ne
 * correspond pas aux prises reliées est signalé ici et dans les contrôles de la liaison.
 */
function CablePicker({
  link,
  from,
  to,
  fromName,
  toName,
}: {
  link: Link
  from: string
  to: string
  fromName: string
  toName: string
}) {
  const { t } = useTranslation()
  const { updateLink } = useProject.getState()
  const fitting = cablesFor(from, to)
  const others = LINK_CABLES.filter((c) => !fitting.includes(c))
  const label = (c: CableType) => (c.reference ? `${c.label} (${c.reference})` : c.label)
  const custom = link.customCable
  const choose = (value: string) => {
    if (value === CUSTOM_CABLE_ID)
      updateLink(link.id, {
        cableTypeId: undefined,
        customCable: customCable(t('inspector.customCableDefault'), [from, to]),
      })
    else updateLink(link.id, { cableTypeId: value || undefined, customCable: undefined })
  }
  const setEnd = (index: 0 | 1, connector: string) => {
    if (!custom) return
    const ends: [string, string] = [custom.ends[0], custom.ends[1]]
    ends[index] = connector
    updateLink(link.id, { customCable: customCable(custom.label, ends) })
  }
  const endField = (index: 0 | 1, port: string, name: string) => {
    const id = `lk-cable-end-${index}`
    const value = custom!.ends[index]
    const fits = connectorsMate(value, port)
    return (
      <div className="field">
        <label htmlFor={id}>
          {t(index === 0 ? 'inspector.customCableSource' : 'inspector.customCableTarget', { name })}
        </label>
        <select
          id={id}
          value={value}
          aria-describedby={fits ? undefined : `${id}-warn`}
          onChange={(e) => setEnd(index, e.target.value)}
        >
          {!CABLE_END_CHOICES.some((c) => c.id === value) && <option value={value}>{connectorLabel(value)}</option>}
          {CABLE_END_CHOICES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        {!fits && (
          <p id={`${id}-warn`} className="check sev-warning" role="status">
            {t('inspector.customCableEndWarning', { cable: connectorLabel(value), port: connectorLabel(port) })}
          </p>
        )}
      </div>
    )
  }
  return (
    <>
      <div className="field">
        <label htmlFor="lk-cable">{t('inspector.cable')}</label>
        <select
          id="lk-cable"
          value={custom ? CUSTOM_CABLE_ID : (link.cableTypeId ?? '')}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">{t('inspector.cableNone')}</option>
          <option value={CUSTOM_CABLE_ID}>{t('inspector.customCable')}</option>
          {fitting.length > 0 && (
            <optgroup label={t('inspector.cableFitting')}>
              {fitting.map((c) => (
                <option key={c.id} value={c.id}>
                  {label(c)}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label={t('inspector.cableOthers')}>
            {others.map((c) => (
              <option key={c.id} value={c.id}>
                {label(c)}
              </option>
            ))}
          </optgroup>
        </select>
      </div>
      {custom && (
        <fieldset className="custom-cable">
          <legend>{t('inspector.customCableLegend')}</legend>
          <Field
            id="lk-cable-custom"
            label={t('inspector.customCableLabel')}
            value={custom.label}
            onCommit={(v) => updateLink(link.id, { customCable: customCable(v, custom.ends) })}
          />
          {endField(0, from, fromName)}
          {endField(1, to, toName)}
          <p className="field-hint">{t('inspector.customCableHint')}</p>
        </fieldset>
      )}
    </>
  )
}

const ANNOTATION_COLORS = [
  'var(--sig-audio-analog)',
  'var(--sig-audio-digital)',
  'var(--sig-audio-ip)',
  'var(--sig-video)',
  'var(--sig-sync)',
  'var(--sig-intercom)',
  'var(--sig-network)',
  'var(--sig-power)',
  'var(--text-3)',
]

function AnnotationInspector({ a }: { a: Annotation }) {
  const { t } = useTranslation()
  const { updateAnnotation, remove } = useProject.getState()
  return (
    <>
      <div className="insp-head">
        <span className="insp-pict">
          <Icon name={a.kind === 'frame' ? 'frame' : 'note'} size={20} />
        </span>
        <div>
          <div className="insp-kind">
            {t(a.kind === 'frame' && a.zoneId ? 'annotations.zoneTool' : `annotations.${a.kind}`)}
          </div>
          <div className="insp-title">{a.text.split('\n')[0] || '-'}</div>
        </div>
      </div>
      <Field
        id="an-text"
        label={t(a.zoneId ? 'annotations.zoneName' : 'annotations.text')}
        value={a.text}
        multiline={a.kind === 'note'}
        onCommit={(v) => updateAnnotation(a.id, { text: v })}
      />
      <div className="field">
        <label>{t('annotations.color')}</label>
        <div className="swatches" role="radiogroup" aria-label={t('annotations.color')}>
          {ANNOTATION_COLORS.map((c) => (
            <button
              key={c}
              role="radio"
              aria-checked={(a.color ?? 'var(--accent)') === c}
              className="swatch-btn"
              style={{ background: c }}
              onClick={() => updateAnnotation(a.id, { color: c })}
              aria-label={c}
            />
          ))}
        </div>
      </div>
      {a.kind === 'frame' && <FrameZone a={a} />}
      <p className="source-note">{t('annotations.hint')}</p>
      <div className="insp-actions">
        <button className="btn btn-danger" onClick={() => remove([a.id], [])}>
          <Icon name="trash" size={14} />
          {t('inspector.delete')}
        </button>
      </div>
    </>
  )
}

/** Zone délimitée par un cadre : les équipements posés dedans prennent cette zone. */
function FrameZone({ a }: { a: Annotation }) {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const store = useProject.getState()
  const zone = project.zones.find((z) => z.id === a.zoneId)
  const inside = zone ? Object.values(project.equipment).filter((e) => e.zoneId === zone.id).length : 0
  const choose = (v: string) => {
    if (v === '__new') store.zoneFromFrame(a.id)
    else store.updateAnnotation(a.id, { zoneId: v || undefined })
  }
  return (
    <>
      <div className="field">
        <label htmlFor="an-zone">{t('annotations.zone')}</label>
        <select id="an-zone" value={a.zoneId ?? ''} onChange={(e) => choose(e.target.value)}>
          <option value="">{t('annotations.zoneNone')}</option>
          {project.zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name} ({z.code})
            </option>
          ))}
          <option value="__new">
            + {t('annotations.zoneNew', { name: a.text.split('\n')[0].trim() || t('annotations.frameText') })}
          </option>
        </select>
      </div>
      {zone ? (
        <>
          <div className="field-row">
            <Field
              id="an-zone-code"
              label={t('settings.zoneCode')}
              value={zone.code}
              onCommit={(v) => v.trim() && store.updateZone(zone.id, { code: v })}
            />
          </div>
          <p className="source-note">{t('annotations.zoneLinked', { count: inside, code: zone.code })}</p>
        </>
      ) : (
        <p className="source-note">{t('annotations.zoneHint')}</p>
      )}
    </>
  )
}

/** Plusieurs liaisons sélectionnées : les faire passer dans un multipaire. */
function MulticoreGrouping({ linkIds }: { linkIds: string[] }) {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const multicores = Object.values(project.multicores ?? {}).sort((a, b) => a.label.localeCompare(b.label))
  const assign = (v: string) => {
    if (!v) return
    const id = useProject.getState().assignToMulticore(linkIds, v === '__new' ? null : v)
    if (id) useUi.getState().setPref('linkView', 'cables')
  }
  return (
    <div className="insp-mc-group">
      <div className="field">
        <label htmlFor="multi-mc">{t('inspector.groupInMulticore', { count: linkIds.length })}</label>
        <select id="multi-mc" value="" onChange={(e) => assign(e.target.value)}>
          <option value="">{t('inspector.groupChoose')}</option>
          <option value="__new">+ {t('inspector.multicoreNew')}</option>
          {multicores.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label} ({m.pairs})
            </option>
          ))}
        </select>
      </div>
      <p className="source-note">{t('inspector.groupHint')}</p>
    </div>
  )
}

/** Traduit les paramètres des messages : familles de signal et connecteurs. */
export function translateParams(params: Record<string, string>, t: (k: string) => string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(params)) {
    out[k] = v in SIGNAL_STYLE ? t(`signal.${v}`) : connectorLabel(v)
  }
  return out
}

/** Sous-schéma replié : nom, contenu, ouverture et dissolution. */
function GroupInspector({ sheetId }: { sheetId: string }) {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const sheet = project.sheets?.find((sh) => sh.id === sheetId)
  if (!sheet) return null
  const count = Object.values(project.equipment).filter((e) => isInside(project, sheetOf(e), sheetId)).length
  const ports = groupInterface(project, sheetId)
  return (
    <>
      <div className="insp-head">
        <span className="insp-swatch" style={{ background: 'var(--accent)' }} />
        <div>
          <div className="insp-kind">{t('groups.kind')}</div>
          <div className="insp-title">{sheet.name}</div>
        </div>
      </div>
      <Field
        id="grp-name"
        label={t('groups.name')}
        value={sheet.name}
        onCommit={(v) => v.trim() && useProject.getState().renameSheet(sheetId, v.trim())}
      />
      <div className="field">
        <label>{t('groups.contents')}</label>
        <div className="readonly">
          {t('groups.summary', { count })} · {t('groups.interface', { count: ports.length })}
        </div>
      </div>
      <div className="insp-actions">
        <button className="btn" onClick={() => useUi.getState().setSheet(sheetId)}>
          <Icon name="select" size={14} />
          {t('groups.open')}
        </button>
        <button className="btn" onClick={ungroupSelected} title={t('keys.ungroup')}>
          <Icon name="close" size={14} />
          {t('groups.ungroup')}
        </button>
      </div>
    </>
  )
}

export function Inspector() {
  const { t } = useTranslation()
  const { selectedEquipment, selectedLinks } = useUi(
    useShallow((s) => ({ selectedEquipment: s.selectedEquipment, selectedLinks: s.selectedLinks })),
  )
  const project = useProject((s) => s.project)
  const count = selectedEquipment.length + selectedLinks.length
  const eq =
    selectedEquipment.length === 1 && selectedLinks.length === 0 ? project.equipment[selectedEquipment[0]] : undefined
  const link =
    selectedLinks.length === 1 && selectedEquipment.length === 0 ? project.links[selectedLinks[0]] : undefined
  const annotation =
    selectedEquipment.length === 1 && selectedLinks.length === 0
      ? project.annotations?.[selectedEquipment[0]]
      : undefined
  const groupSheet =
    selectedEquipment.length === 1 && selectedLinks.length === 0 && isGroupNodeId(selectedEquipment[0])
      ? project.sheets?.find((sh) => sh.id === sheetIdOfGroupNode(selectedEquipment[0]))
      : undefined
  const canGroup = selectedEquipment.some((id) => project.equipment[id])
  const beginner = useUi((s) => s.mode) === 'beginner'

  return (
    <aside className="panel inspector" aria-label={t('inspector.title')}>
      <div className="panel-title">{t('inspector.title')}</div>
      <div className="insp-body">
        {eq && beginner && <NextSteps key={`next-${eq.id}`} eq={eq} />}
        {eq && <EquipmentInspector key={eq.id} eq={eq} />}
        {link && <LinkInspector key={link.id} link={link} />}
        {annotation && <AnnotationInspector key={annotation.id} a={annotation} />}
        {groupSheet && <GroupInspector key={groupSheet.id} sheetId={groupSheet.id} />}
        {!eq &&
          !link &&
          !annotation &&
          !groupSheet &&
          (count === 0 && beginner ? (
            <GuideSteps />
          ) : (
            <p className="empty">{count > 1 ? t('inspector.multi', { count }) : t('inspector.empty')}</p>
          ))}
        {selectedLinks.length > 1 && <MulticoreGrouping linkIds={selectedLinks} />}
        {selectedEquipment.length > 1 && (
          <div className="field">
            <label>{t('arrange.title')}</label>
            <ArrangeToolbar />
          </div>
        )}
        {count > 1 && canGroup && (
          <div className="insp-actions">
            <button
              className="btn"
              onClick={() => useUi.getState().setSeriesFrom(selectedEquipment.filter((id) => project.equipment[id]))}
            >
              <Icon name="synoptic" size={14} />
              {t('series.menu')}
            </button>
            <button className="btn" onClick={groupSelected} title="Ctrl+G">
              <Icon name="frame" size={14} />
              {t('groups.group')}
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}

/** Hauteur en U et place dans une baie (vue Baies, même instance que sur le synoptique). */
function RackFields({ eq }: { eq: Equipment }) {
  const { t } = useTranslation()
  const project = useProject((s) => s.project)
  const rack = eq.mount ? project.racks?.[eq.mount.rackId] : undefined
  return (
    <div className="rack-fields">
      <Field
        id="eq-depth"
        type="number"
        label={t('racks.equipmentDepth')}
        value={eq.depthMm}
        onCommit={(v) => useProject.getState().updateEquipment(eq.id, { depthMm: toNumber(v) })}
      />
      <Field
        id="eq-rackU"
        type="number"
        label={t('inspector.rackU')}
        value={eq.rackU}
        onCommit={(v) => {
          const n = toNumber(v)
          useProject.getState().updateEquipment(eq.id, { rackU: n && n > 0 ? Math.round(n) : undefined })
        }}
      />
      <div className="field">
        <label>{t('inspector.mount')}</label>
        {rack && eq.mount ? (
          <div className="insp-mount">
            <button className="link-btn" onClick={() => useUi.getState().setView('racks')}>
              {t('inspector.mountAt', { rack: rack.name, u: eq.mount.u, face: t(`racks.face.${eq.mount.face}`) })}
            </button>
            <button
              className="icon-btn small"
              onClick={() => useProject.getState().unmountEquipment(eq.id)}
              title={t('racks.unmount')}
              aria-label={t('racks.unmount')}
            >
              ×
            </button>
          </div>
        ) : (
          <span className="dim">{t('inspector.notMounted')}</span>
        )}
      </div>
    </div>
  )
}
