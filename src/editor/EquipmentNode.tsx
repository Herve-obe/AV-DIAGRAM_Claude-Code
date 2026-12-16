// Bloc équipement : en-tête (pictogramme, nom, modèle) puis ports. Par défaut entrées à gauche, sorties à
// droite ; le bloc peut pivoter d'un quart de tour (entrées en haut, à droite ou en bas). Dans un calque,
// les ports des autres domaines sont estompés. Sa taille d'affichage se règle en tirant son coin : tout le
// contenu suit la variable CSS --eq-s, sans rien masquer.
import { memo, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import i18n from '../i18n'
import { Handle, Position, useStoreApi, useUpdateNodeInternals, type Node, type NodeProps } from '@xyflow/react'
import { connectorLabel } from '../model/connectors'
import { portInView, type LayerView } from '../model/layers'
import { SIGNAL_FAMILIES, SIGNAL_STYLE } from '../model/signals'
import type { Equipment, PortDef, Rotation } from '../model/types'
import { PORTS_COMPACT_THRESHOLD, portsToDisplay, shownPortsOf } from '../model/portDisplay'
import { BLOCK_SCALE_MAX, BLOCK_SCALE_MIN, blockScale, scaleFromDrag } from '../model/blockScale'
import { useUi } from '../store/uiStore'
import { useProject } from '../store/projectStore'
import { useEditing } from '../collab/useEditing'
import { Icon } from '../ui/Icon'
import { Pictogram } from '../ui/Pictogram'

/** offPage : pour chaque port relié à une autre feuille, le nom de cette feuille (renvoi) */
export type EquipmentNodeData = {
  equipment: Equipment
  connectedPorts: string[]
  compact: boolean
  offPage: Record<string, string>
  layer: LayerView
  /** Nombre de rappels inter-calques en attente (ports d'un autre domaine non reliés) */
  hints: number
  hintTitle?: string
  /** Participants de la session qui ont sélectionné ce bloc (nom, couleur) */
  presence?: { name: string; color: string }[]
  /** Calque réservé par quelqu'un d'autre : « Image : Marc » */
  lockedBy?: string
}
export type EquipmentFlowNode = Node<EquipmentNodeData, 'equipment'>

type Side = 'left' | 'right' | 'top' | 'bottom'
const POSITION: Record<Side, Position> = {
  left: Position.Left,
  right: Position.Right,
  top: Position.Top,
  bottom: Position.Bottom,
}
/** Bord des entrées et des sorties selon l'orientation */
const SIDES: Record<Rotation, { input: Side; output: Side }> = {
  0: { input: 'left', output: 'right' },
  90: { input: 'top', output: 'bottom' },
  180: { input: 'right', output: 'left' },
  270: { input: 'bottom', output: 'top' },
}

function PortRow({
  port,
  side,
  input,
  offPage,
  dim,
  connectable,
}: {
  port: PortDef
  side: Side
  input: boolean
  offPage?: string
  dim: boolean
  connectable: boolean
}) {
  const style = SIGNAL_STYLE[port.signal]
  // Info-bulle complète : sens, signal, niveau, connecteur (aide à choisir le bon port)
  const t = i18n.t.bind(i18n)
  const title = [
    port.name,
    t(`direction.${port.direction}`),
    t(`signal.${port.signal}`),
    port.level && port.level !== 'none' ? t(`level.${port.level}`) : '',
    connectorLabel(port.connector),
    port.format ?? '',
  ]
    .filter(Boolean)
    .join(' · ')
  // Renvoi affiché du côté extérieur du bloc
  const before = side === 'left' || side === 'top'
  return (
    <div
      className={`port port-${side}${dim ? ' port-dim' : ''}`}
      title={title}
      data-sig={port.signal}
      data-dir={port.direction}
    >
      <Handle
        id={port.id}
        isConnectable={connectable}
        type={input ? 'target' : 'source'}
        position={POSITION[side]}
        className={`handle ${port.direction === 'bidir' ? 'handle-bidir' : ''}`}
        style={{ ['--port-color' as string]: style.color }}
      />
      {offPage && before && (
        <span className="off-page" title={offPage}>
          {side === 'top' ? '▴' : '◂'} {offPage}
        </span>
      )}
      <span className="port-name">{port.name}</span>
      {offPage && !before && (
        <span className="off-page" title={offPage}>
          {offPage} {side === 'bottom' ? '▾' : '▸'}
        </span>
      )}
    </div>
  )
}

function EquipmentNodeView({ id, data, selected }: NodeProps<EquipmentFlowNode>) {
  const eq = data.equipment
  const rotation = eq.rotation ?? 0
  const t = i18n.t.bind(i18n)
  const expanded = eq.portsExpanded ?? eq.ports.length <= PORTS_COMPACT_THRESHOLD
  const editing = useEditing()
  const presenting = useUi((s) => s.presenting)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerDirection, setPickerDirection] = useState<PortDef['direction']>('in')
  // Prises libres gardées visibles : enregistrées dans le projet quand on a le droit de modifier le bloc,
  // sinon gardées sur ce poste le temps de tirer un câble (invité limité à certains ports)
  const [localShown, setLocalShown] = useState<string[]>([])
  // Cases cochées dans la liste, tant qu'elles ne sont pas validées
  const [draft, setDraft] = useState<string[] | null>(null)
  const [applied, setApplied] = useState(0)
  const connected = new Set(data.connectedPorts)
  const kept = [...(eq.shownPorts ?? []), ...localShown]
  const shown = portsToDisplay(eq.ports, connected, expanded, kept)
  const portKey = JSON.stringify(shown.map((p) => p.id))
  // Les poignées changent de bord sans forcément changer la taille du bloc : on fait remesurer
  const updateNodeInternals = useUpdateNodeInternals()
  // Taille d'affichage : pendant qu'on tire le coin, l'aperçu local remplace la valeur du projet
  const [previewScale, setPreviewScale] = useState<number | null>(null)
  const scale = previewScale ?? blockScale(eq)
  useEffect(() => updateNodeInternals(id), [id, rotation, portKey, expanded, pickerOpen, scale, updateNodeInternals])
  const flow = useStoreApi()
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    x: number
    y: number
    zoom: number
    size: { w: number; h: number }
    start: number
    last: number
  } | null>(null)
  const canResize = selected && !presenting && editing.equipment(eq)
  const resizeStart = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (e.button !== 0 || !box.current) return
    e.stopPropagation()
    e.preventDefault()
    const zoom = flow.getState().transform[2] || 1
    const rect = box.current.getBoundingClientRect()
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      zoom,
      size: { w: rect.width / zoom, h: rect.height / zoom },
      start: scale,
      last: scale,
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const resizeMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const d = drag.current
    if (!d) return
    d.last = scaleFromDrag(d.start, d.size, { x: (e.clientX - d.x) / d.zoom, y: (e.clientY - d.y) / d.zoom })
    setPreviewScale(d.last)
  }
  const resizeEnd = (e: ReactPointerEvent<HTMLSpanElement>, apply: boolean) => {
    const d = drag.current
    if (!d) return
    drag.current = null
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    setPreviewScale(null)
    if (!apply || d.last === d.start) return
    // Plusieurs blocs sélectionnés : la même taille pour tous ceux que l'on a le droit de modifier
    const project = useProject.getState().project
    const others = flow
      .getState()
      .nodes.filter((n) => n.selected && n.type === 'equipment' && n.id !== id)
      .map((n) => project.equipment[n.id])
      .filter((other) => other && editing.equipment(other))
      .map((other) => other.id)
    useProject.getState().scaleEquipment([id, ...others], d.last)
  }
  const percent = Math.round(scale * 100)
  const resizer = canResize && (
    <span
      className="eq-resize nodrag nopan"
      role="slider"
      tabIndex={0}
      aria-label={t('blockScale.handle')}
      aria-valuemin={BLOCK_SCALE_MIN * 100}
      aria-valuemax={BLOCK_SCALE_MAX * 100}
      aria-valuenow={percent}
      aria-valuetext={t('blockScale.value', { percent })}
      title={t('blockScale.handleHint', { percent })}
      onPointerDown={resizeStart}
      onPointerMove={resizeMove}
      onPointerUp={(e) => resizeEnd(e, true)}
      onPointerCancel={(e) => resizeEnd(e, false)}
      onDoubleClick={(e) => {
        e.stopPropagation()
        useProject.getState().scaleEquipment([id], 1)
      }}
      onKeyDown={(e) => {
        const step =
          e.key === 'ArrowLeft' || e.key === 'ArrowDown'
            ? -0.05
            : e.key === 'ArrowRight' || e.key === 'ArrowUp'
              ? 0.05
              : 0
        if (!step) return
        e.preventDefault()
        e.stopPropagation()
        useProject.getState().scaleEquipment([id], scale + step)
      }}
    />
  )
  const scaleStyle = scale === 1 ? undefined : { ['--eq-s' as string]: String(scale) }
  const { input, output } = SIDES[rotation]
  const inputs = shown.filter((p) => p.direction === 'in')
  const outputs = shown.filter((p) => p.direction !== 'in')
  const free = eq.ports.filter((p) => !connected.has(p.id))
  const available = free.filter(
    (p) => (portInView(p, data.layer) || editing.shared(eq) || editing.technical(eq, p)) && editing.connectable(eq, p),
  )
  const directions = (['in', 'out', 'bidir'] as const).filter((direction) =>
    available.some((p) => p.direction === direction),
  )
  const chosenDirection = directions.includes(pickerDirection) ? pickerDirection : directions[0]
  const directionLabel = { in: 'inputs', out: 'outputs', bidir: 'bidir' } as const
  const freeInputs = free.filter((p) => p.direction === 'in').length
  const summary = !expanded && free.length > 0 && (
    <div className="eq-port-summary">
      {t('portDisplay.free', {
        inputs: freeInputs,
        outputs: free.filter((p) => p.direction === 'out').length,
        bidir: free.filter((p) => p.direction === 'bidir').length,
      })}
    </div>
  )
  // Prises libres déjà affichées, et sélection en cours dans la liste
  const freeIds = new Set(free.map((p) => p.id))
  const keptFree = kept.filter((portId) => freeIds.has(portId))
  const checked = new Set(draft ?? keptFree)
  const dirty =
    draft !== null && (draft.length !== keptFree.length || draft.some((portId) => !keptFree.includes(portId)))
  const toggle = (portId: string) => {
    setApplied(0)
    setDraft([...checked].includes(portId) ? [...checked].filter((other) => other !== portId) : [...checked, portId])
  }
  const closePicker = () => {
    setPickerOpen(false)
    setDraft(null)
    setApplied(0)
  }
  const apply = () => {
    const next = [...checked].filter((portId) => freeIds.has(portId))
    // Les prises déjà reliées restent mémorisées : elles redeviennent visibles si leur câble est retiré
    const wired = (eq.shownPorts ?? []).filter((portId) => !freeIds.has(portId))
    if (editing.equipment(eq)) {
      useProject.getState().updateEquipment(id, { shownPorts: shownPortsOf(eq.ports, [...wired, ...next]) })
      setLocalShown([])
    } else setLocalShown(next)
    setDraft(null)
    setApplied(next.length)
  }
  const tools = eq.ports.length > 0 && (selected || pickerOpen) && !presenting && (
    <div className="eq-port-tools nodrag nopan nowheel" onPointerDown={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="btn btn-ghost"
        aria-pressed={expanded}
        disabled={!editing.equipment(eq)}
        onClick={() => {
          useProject.getState().updateEquipment(id, { portsExpanded: !expanded })
          closePicker()
        }}
      >
        {t(expanded ? 'portDisplay.fold' : 'portDisplay.all')}
      </button>
      {!expanded && available.length > 0 && (
        <button
          type="button"
          className="btn btn-ghost"
          aria-expanded={pickerOpen}
          onClick={() => (pickerOpen ? closePicker() : setPickerOpen(true))}
        >
          {t('portDisplay.add', { count: available.length })}
        </button>
      )}
      {pickerOpen && !expanded && (
        <>
          <div role="group" aria-label={t('portDisplay.direction')}>
            {directions.map((direction) => (
              <button
                key={direction}
                type="button"
                className="btn btn-ghost"
                aria-pressed={chosenDirection === direction}
                onClick={() => setPickerDirection(direction)}
              >
                {t(`portDisplay.${directionLabel[direction]}`)}
              </button>
            ))}
          </div>
          <fieldset className="eq-port-pick">
            <legend>{t('portDisplay.choose')}</legend>
            {SIGNAL_FAMILIES.map((signal) => {
              const ports = available.filter((p) => p.direction === chosenDirection && p.signal === signal)
              return (
                ports.length > 0 && (
                  <div key={signal} role="group" aria-label={t(`signal.${signal}`)}>
                    <span className="eq-port-pick-signal">{t(`signal.${signal}`)}</span>
                    {ports.map((p) => (
                      <label key={p.id}>
                        <input type="checkbox" value={p.id} checked={checked.has(p.id)} onChange={() => toggle(p.id)} />
                        <span>
                          {p.name} · {connectorLabel(p.connector)}
                          {p.format ? ` · ${p.format}` : ''}
                        </span>
                      </label>
                    ))}
                  </div>
                )
              )
            })}
          </fieldset>
          <div className="eq-port-pick-actions">
            <button type="button" className="btn btn-primary" disabled={!dirty} onClick={apply}>
              {checked.size === 0 ? t('portDisplay.apply_zero') : t('portDisplay.apply', { count: checked.size })}
            </button>
            <button type="button" className="btn btn-ghost" onClick={closePicker}>
              {t('portDisplay.close')}
            </button>
          </div>
          <span role="status">
            {applied > 0 ? t('portDisplay.applied', { count: applied }) : t('portDisplay.pickHint')}
          </span>
        </>
      )}
    </div>
  )
  const row = (list: PortDef[], side: Side, isInput: boolean) =>
    list.map((p) => (
      <PortRow
        key={p.id}
        port={p}
        side={side}
        input={isInput}
        offPage={data.offPage[p.id]}
        dim={!portInView(p, data.layer) && !editing.shared(eq) && !editing.technical(eq, p)}
        connectable={editing.connectable(eq, p)}
      />
    ))
  const ins = row(inputs, input, true)
  const outs = row(outputs, output, false)
  const head = (
    <header className="eq-head">
      <span className="eq-pict">
        <Pictogram id={eq.pictogram} size={16} />
      </span>
      <span className="eq-titles">
        <span className="eq-name">{eq.name}</span>
        {!data.compact && (
          <span className="eq-model">{eq.manufacturer ? `${eq.manufacturer} ${eq.model}` : eq.model}</span>
        )}
      </span>
      {data.lockedBy && (
        <span className="eq-lock" title={data.lockedBy}>
          <Icon name="lock" size={12} />
        </span>
      )}
      {data.hints > 0 && (
        <span className="eq-hint" title={data.hintTitle}>
          {data.hints}
        </span>
      )}
    </header>
  )
  // Présence : contour aux couleurs des participants qui manipulent ce bloc
  const presence = data.presence ?? []
  const presenceStyle = presence.length
    ? { boxShadow: presence.map((p, i) => `0 0 0 ${2 + i * 2}px ${p.color}`).join(', ') }
    : undefined
  const presenceTag = presence.length > 0 && (
    <span
      className="eq-presence"
      style={{ background: presence[0].color }}
      title={presence.map((p) => p.name).join(', ')}
    >
      {presence.map((p) => p.name).join(', ')}
    </span>
  )
  if (rotation === 90 || rotation === 270) {
    // Ports en rangées au-dessus et au-dessous de l'en-tête
    const [top, bottom] = rotation === 90 ? [ins, outs] : [outs, ins]
    return (
      <div
        ref={box}
        className={`eq-node eq-vertical ${selected ? 'is-selected' : ''}`}
        style={{ ...presenceStyle, ...scaleStyle }}
        data-scale={percent}
      >
        {presenceTag}
        {top.length > 0 && <div className="eq-row eq-row-top">{top}</div>}
        {head}
        {summary}
        {bottom.length > 0 && <div className="eq-row eq-row-bottom">{bottom}</div>}
        {tools}
        {resizer}
      </div>
    )
  }
  const [left, right] = rotation === 0 ? [ins, outs] : [outs, ins]
  return (
    <div
      ref={box}
      className={`eq-node ${selected ? 'is-selected' : ''}`}
      style={{ ...presenceStyle, ...scaleStyle }}
      data-scale={percent}
    >
      {presenceTag}
      {head}
      {summary}
      {(left.length > 0 || right.length > 0) && (
        <div className="eq-ports">
          <div className="eq-col">{left}</div>
          <div className="eq-col eq-col-right">{right}</div>
        </div>
      )}
      {tools}
      {resizer}
    </div>
  )
}

export const EquipmentNode = memo(EquipmentNodeView)
