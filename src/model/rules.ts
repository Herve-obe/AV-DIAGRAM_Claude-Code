// Règles de compatibilité des liaisons. Elles signalent sans bloquer (cahier des charges, 5.4).
import { cableFits, linkCable } from './cables'
import { connectorsMate } from './connectors'
import { familiesCompatible } from './signals'
import type { Level, Link, PortDef, Project } from './types'

export type Severity = 'error' | 'warning' | 'info'

export type RuleCode =
  | 'direction'
  | 'signal-mismatch'
  | 'level-mic-to-line'
  | 'level-line-to-mic'
  | 'level-phono-to-line'
  | 'level-line-to-phono'
  | 'level-speaker-to-line'
  | 'level-line-to-speaker'
  | 'adapter-needed'
  | 'cable-mismatch'
  | 'pair-busy'
  | 'pair-range'
  | 'pair-missing'
  | 'channels-over'
  | 'input-busy'
  | 'output-busy'
  | 'output-split'
  | 'phantom-missing'
  | 'phantom-unknown'

export interface Issue {
  code: RuleCode
  severity: Severity
  linkId: string
  /** Paramètres injectés dans le message traduit (clé i18n : rules.<code>) */
  params: Record<string, string>
}

/** Sorties qui ne peuvent alimenter qu'une seule entrée (liaisons point à point). */
const POINT_TO_POINT = new Set(['audioDigital', 'audioIp', 'video', 'videoIp', 'network', 'sync', 'power', 'rf', 'dmx'])

export function findPort(project: Project, ref: { equipmentId: string; portId: string }): PortDef | undefined {
  return project.equipment[ref.equipmentId]?.ports.find((p) => p.id === ref.portId)
}

/** Niveaux acceptés par une prise : niveau principal et modes documentés (ex. entrée micro/ligne). */
function levelsOf(p: PortDef): (Level | undefined)[] {
  return [p.level, ...(p.modes ?? []).map((m) => m.level)]
}

/** Aucune alerte si un des niveaux de la source convient à un des niveaux de la destination. */
export function levelIssueOf(src: PortDef, dst: PortDef): RuleCode | null {
  let first: RuleCode | null = null
  for (const a of levelsOf(src))
    for (const b of levelsOf(dst)) {
      const issue = levelIssue(a, b)
      if (!issue) return null
      first ??= issue
    }
  return first
}

function levelIssue(src?: Level, dst?: Level): RuleCode | null {
  if (!src || !dst || src === 'none' || dst === 'none') return null
  const isLine = (l: Level) => l === 'line+4' || l === 'line-10'
  if (src === 'speaker' && dst !== 'speaker') return 'level-speaker-to-line'
  if (src !== 'speaker' && dst === 'speaker') return 'level-line-to-speaker'
  if (src === 'mic' && isLine(dst)) return 'level-mic-to-line'
  if (isLine(src) && dst === 'mic') return 'level-line-to-mic'
  // Phono : signal de cellule non corrigé RIAA (quelques mV)
  if (src === 'phono' && dst !== 'phono') return 'level-phono-to-line'
  if (src !== 'phono' && dst === 'phono') return 'level-line-to-phono'
  return null
}

const SEVERITY: Record<RuleCode, Severity> = {
  direction: 'error',
  'signal-mismatch': 'error',
  'level-speaker-to-line': 'error',
  'level-line-to-speaker': 'warning',
  'level-mic-to-line': 'warning',
  'level-line-to-mic': 'warning',
  'level-phono-to-line': 'warning',
  'level-line-to-phono': 'warning',
  'adapter-needed': 'warning',
  'cable-mismatch': 'warning',
  'pair-busy': 'error',
  'pair-range': 'error',
  'pair-missing': 'warning',
  'channels-over': 'warning',
  'input-busy': 'error',
  'output-busy': 'error',
  'output-split': 'info',
  'phantom-missing': 'warning',
  'phantom-unknown': 'info',
}

/** Vérifie une liaison dans le contexte du projet (les ports déjà occupés comptent). */
export function checkLink(project: Project, link: Link): Issue[] {
  const muted = project.settings.mutedRules ?? []
  return allIssues(project, link).filter((i) => !link.ignoredRules?.includes(i.code) && !muted.includes(i.code))
}

/** Alerte écartée : contrôle désactivé pour tout le schéma, ou pour cette seule liaison. */
export interface MutedIssue extends Issue {
  scope: 'project' | 'link'
}

/** Alertes écartées, pour l'onglet Alertes (où on peut les réactiver). */
export function mutedIssues(project: Project): MutedIssue[] {
  const muted = project.settings.mutedRules ?? []
  return Object.values(project.links).flatMap((l) =>
    allIssues(project, l).flatMap((i): MutedIssue[] => {
      if (l.ignoredRules?.includes(i.code)) return [{ ...i, scope: 'link' }]
      if (muted.includes(i.code)) return [{ ...i, scope: 'project' }]
      return []
    }),
  )
}

/** Toutes les alertes d'une liaison, avant les contrôles désactivés. */
function allIssues(project: Project, link: Link): Issue[] {
  const src = findPort(project, link.source)
  const dst = findPort(project, link.target)
  if (!src || !dst) return []
  const codes: { code: RuleCode; params?: Record<string, string> }[] = []

  if (src.direction === 'in' || dst.direction === 'out') codes.push({ code: 'direction' })

  if (!familiesCompatible(src.signal, dst.signal)) {
    codes.push({ code: 'signal-mismatch', params: { from: src.signal, to: dst.signal } })
  } else {
    const lvl = levelIssueOf(src, dst)
    if (lvl) codes.push({ code: lvl })
  }

  if (src.phantom === 'required' && dst.phantom !== 'supplied') {
    codes.push({ code: dst.phantom === 'none' ? 'phantom-missing' : 'phantom-unknown' })
  }

  const cable = linkCable(link)
  if (cable && !cableFits(cable, src.connector, dst.connector)) {
    codes.push({ code: 'cable-mismatch', params: { cable: cable.label, from: src.connector, to: dst.connector } })
  } else if (!cable && !connectorsMate(src.connector, dst.connector)) {
    codes.push({ code: 'adapter-needed', params: { from: src.connector, to: dst.connector } })
  }

  const all = Object.values(project.links)

  if (link.channels) {
    const cap = Math.min(src.channels ?? Infinity, dst.channels ?? Infinity)
    if (link.channels > cap)
      codes.push({ code: 'channels-over', params: { n: String(link.channels), max: String(cap) } })
  }

  const mc = link.multicoreId ? project.multicores?.[link.multicoreId] : undefined
  if (mc) {
    if (!link.pair) codes.push({ code: 'pair-missing', params: { cable: mc.label } })
    else if (link.pair < 1 || link.pair > mc.pairs)
      codes.push({ code: 'pair-range', params: { cable: mc.label, pair: String(link.pair), pairs: String(mc.pairs) } })
    else if (all.some((l) => l.id !== link.id && l.multicoreId === mc.id && l.pair === link.pair)) {
      codes.push({ code: 'pair-busy', params: { cable: mc.label, pair: String(link.pair) } })
    }
  }
  const sameTarget = all.filter(
    (l) => l.target.equipmentId === link.target.equipmentId && l.target.portId === link.target.portId,
  )
  // Prise multivoie (ex. D-Sub 25 de 8 voies) : une liaison par voie, jusqu'à sa capacité
  const capacity = (p: PortDef) => (p.signal === 'audioAnalog' && (p.channels ?? 1) > 1 ? p.channels! : 1)
  if (sameTarget.length > capacity(dst)) codes.push({ code: 'input-busy' })

  const sameSource = all.filter(
    (l) => l.source.equipmentId === link.source.equipmentId && l.source.portId === link.source.portId,
  )
  // Une ligne d'intercom partyline est un bus : plusieurs postes sur la même ligne est normal
  if (sameSource.length > capacity(src) && src.signal !== 'intercom') {
    codes.push({ code: POINT_TO_POINT.has(src.signal) ? 'output-busy' : 'output-split' })
  }

  return codes.map((c) => ({ code: c.code, severity: SEVERITY[c.code], linkId: link.id, params: c.params ?? {} }))
}

export function checkProject(project: Project): Issue[] {
  const order: Record<Severity, number> = { error: 0, warning: 1, info: 2 }
  return Object.values(project.links)
    .flatMap((l) => checkLink(project, l))
    .sort((a, b) => order[a.severity] - order[b.severity])
}
