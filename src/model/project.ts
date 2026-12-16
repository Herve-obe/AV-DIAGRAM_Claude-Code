// Opérations pures sur un projet : chaque fonction renvoie un NOUVEAU projet (immuable).
// Le store (src/store) les appelle et gère l'historique d'annulation.
import { isCustomCable, suggestCable } from './cables'
import { formatCableLabel } from './numbering'
import { SIGNAL_FAMILIES, type SignalFamily } from './signals'
import { PAPER_SIZES } from './types'
import { BLOCK_SCALE_MAX, BLOCK_SCALE_MIN, storedBlockScale } from './blockScale'
import { isFloorPlan, isPlanPlacement } from './floorPlan'
import { copiedPort, isEquipmentDeployment, isPortDeployment, isPowerCircuits, templatePort } from './deployment'
import type {
  Annotation,
  Equipment,
  EquipmentTemplate,
  Link,
  Multicore,
  PortDef,
  Project,
  ProjectInfo,
  ProjectSettings,
  Rotation,
  Zone,
} from './types'

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

export function createProject(name: string): Project {
  const now = new Date().toISOString()
  return {
    format: 1,
    id: uid('prj'),
    name,
    createdAt: now,
    updatedAt: now,
    equipment: {},
    links: {},
    zones: [
      { id: 'z-scn', name: 'Scène', code: 'SCN' },
      { id: 'z-foh', name: 'Régie façade', code: 'FOH' },
      { id: 'z-mon', name: 'Régie retours', code: 'MON' },
      { id: 'z-vid', name: 'Régie vidéo', code: 'VID' },
    ],
    settings: { cableFormat: '{ZONE}-{TYPE}-{NUM:000}', defaultZoneCode: 'GEN', mainsVoltage: 230 },
    sheets: [{ id: DEFAULT_SHEET_ID, name: 'Synoptique' }],
    annotations: {},
  }
}

export const DEFAULT_SHEET_ID = 'sh-1'

/** Feuille d'un élément ; un projet ancien n'en précise pas : première feuille. */
export function sheetOf(item: { sheetId?: string }): string {
  return item.sheetId ?? DEFAULT_SHEET_ID
}

/**
 * Complète un projet ancien ou importé : feuilles, annotations, feuille de chaque équipement.
 * À appeler à chaque ouverture de fichier.
 */
export function normalizeProject(project: Project): Project {
  const sheets = project.sheets?.length ? project.sheets : [{ id: DEFAULT_SHEET_ID, name: 'Synoptique' }]
  const ids = new Set(sheets.map((s) => s.id))
  const equipment = Object.fromEntries(
    Object.entries(project.equipment).map(([k, e]) => [
      k,
      e.sheetId && ids.has(e.sheetId) ? e : { ...e, sheetId: sheets[0].id },
    ]),
  )
  return {
    ...project,
    sheets,
    equipment,
    annotations: project.annotations ?? {},
    multicores: project.multicores ?? {},
    racks: project.racks ?? {},
  }
}

function touch(p: Project): Project {
  return { ...p, updatedAt: new Date().toISOString() }
}

/** Nom unique : "Micro dynamique", puis "Micro dynamique 2", "Micro dynamique 3"... */
function uniqueName(project: Project, base: string): string {
  const names = new Set(Object.values(project.equipment).map((e) => e.name))
  if (!names.has(base)) return base
  let i = 2
  while (names.has(`${base} ${i}`)) i++
  return `${base} ${i}`
}

export function addEquipment(
  project: Project,
  template: EquipmentTemplate,
  position: { x: number; y: number },
  extra: Partial<Pick<Equipment, 'name' | 'zoneId' | 'sheetId' | 'portsExpanded'>> = {},
): { project: Project; id: string } {
  const id = uid('eq')
  const eq: Equipment = {
    id,
    templateId: template.id,
    name: extra.name ?? uniqueName(project, template.model),
    model: template.model,
    manufacturer: template.manufacturer,
    pictogram: template.pictogram,
    family: template.family,
    ...(template.domain ? { domain: template.domain } : {}),
    ports: template.ports.map(templatePort),
    powerW: template.powerW,
    weightKg: template.weightKg,
    rackU: template.rackU,
    depthMm: template.depthMm,
    poeBudgetW: template.poeBudgetW,
    slots: template.slots?.map((s) => ({ ...s })),
    moduleType: template.moduleType,
    zoneId: extra.zoneId,
    sheetId: extra.sheetId ?? project.sheets?.[0]?.id ?? DEFAULT_SHEET_ID,
    position,
    ...(extra.portsExpanded !== undefined ? { portsExpanded: extra.portsExpanded } : {}),
  }
  return { project: touch({ ...project, equipment: { ...project.equipment, [id]: eq } }), id }
}

export function updateEquipment(project: Project, id: string, patch: Partial<Omit<Equipment, 'id'>>): Project {
  const eq = project.equipment[id]
  if (!eq) return project
  const candidate = { ...eq, ...patch }
  if (!isEquipmentDeployment(candidate) || !candidate.ports.every(isPortDeployment)) return project
  const next = touch({ ...project, equipment: { ...project.equipment, [id]: { ...eq, ...patch } } })
  // Changer la zone change le préfixe des câbles qui partent de cet équipement
  return 'zoneId' in patch ? relabelAll(next) : next
}

/** Fait pivoter des équipements d'un quart de tour (step = 1 sens horaire, -1 sens inverse). */
export function rotateEquipment(project: Project, ids: string[], step: 1 | -1): Project {
  const equipment = { ...project.equipment }
  let changed = false
  for (const id of ids) {
    const eq = equipment[id]
    if (!eq) continue
    const rotation = (((((eq.rotation ?? 0) + step * 90) % 360) + 360) % 360) as Rotation
    equipment[id] = { ...eq, rotation }
    changed = true
  }
  return changed ? touch({ ...project, equipment }) : project
}

/** Règle la taille d'affichage de plusieurs blocs en une opération (1 = taille normale). */
export function scaleEquipment(project: Project, ids: string[], value: number): Project {
  const scale = storedBlockScale(value)
  const equipment = { ...project.equipment }
  let changed = false
  for (const id of ids) {
    const eq = equipment[id]
    if (!eq || eq.scale === scale) continue
    const next = { ...eq }
    if (scale === undefined) delete next.scale
    else next.scale = scale
    equipment[id] = next
    changed = true
  }
  return changed ? touch({ ...project, equipment }) : project
}

/** Ignore ou rétablit un rappel d'un équipement (ex. « layer:sound »). */
export function setHintDismissed(project: Project, id: string, key: string, dismissed: boolean): Project {
  const eq = project.equipment[id]
  if (!eq) return project
  const list = (eq.dismissedHints ?? []).filter((k) => k !== key)
  return updateEquipment(project, id, { dismissedHints: dismissed ? [...list, key] : list.length ? list : undefined })
}

export function moveEquipment(project: Project, id: string, position: { x: number; y: number }): Project {
  const eq = project.equipment[id]
  if (!eq) return project
  return { ...project, equipment: { ...project.equipment, [id]: { ...eq, position } } }
}

/** Zone (code) et signal qui déterminent la série de numérotation d'une liaison. */
function seriesOf(project: Project, link: Pick<Link, 'source'>): { zone: string; signal: SignalFamily } {
  const eq = project.equipment[link.source.equipmentId]
  const zone = project.zones.find((z) => z.id === eq?.zoneId)?.code ?? project.settings.defaultZoneCode
  const signal = eq?.ports.find((p) => p.id === link.source.portId)?.signal ?? 'audioAnalog'
  return { zone, signal }
}

function labelOf(project: Project, link: Pick<Link, 'source' | 'num'>): string {
  const s = seriesOf(project, link)
  return formatCableLabel(project.settings.cableFormat, { ...s, num: link.num }, project.settings.typeCodes)
}

/** Recalcule toutes les étiquettes (après un changement de zone ou de format). */
export function relabelAll(project: Project): Project {
  const links: Record<string, Link> = {}
  for (const l of Object.values(project.links)) links[l.id] = { ...l, label: labelOf(project, l) }
  return { ...project, links }
}

type PortRef = { equipmentId: string; portId: string }

/**
 * Crée une liaison. Si l'utilisateur a tiré depuis une entrée vers une sortie, le sens est rétabli.
 * Les incompatibilités ne bloquent pas : elles sont signalées par les règles (rules.ts).
 */
export function connect(project: Project, a: PortRef, b: PortRef): { project: Project; id: string | null } {
  if (a.equipmentId === b.equipmentId && a.portId === b.portId) return { project, id: null }
  const pa = project.equipment[a.equipmentId]?.ports.find((p) => p.id === a.portId)
  const pb = project.equipment[b.equipmentId]?.ports.find((p) => p.id === b.portId)
  if (!pa || !pb) return { project, id: null }
  const [source, target] = pa.direction === 'in' && pb.direction !== 'in' ? [b, a] : [a, b]

  const duplicate = Object.values(project.links).some(
    (l) =>
      l.source.equipmentId === source.equipmentId &&
      l.source.portId === source.portId &&
      l.target.equipmentId === target.equipmentId &&
      l.target.portId === target.portId,
  )
  if (duplicate) return { project, id: null }

  const series = seriesOf(project, { source })
  const num =
    1 +
    Math.max(
      0,
      ...Object.values(project.links)
        .filter((l) => {
          const s = seriesOf(project, l)
          return s.zone === series.zone && s.signal === series.signal
        })
        .map((l) => l.num),
    )
  const id = uid('lk')
  const link: Link = { id, num, label: '', source, target }
  // Entrée D-Sub 25 et sortie XLR (ou l'inverse) : l'éclaté multipaire adapté est proposé d'office
  const [ps, pt] = source === a ? [pa, pb] : [pb, pa]
  const suggested = suggestCable(ps.connector, pt.connector)
  if (suggested) link.cableTypeId = suggested.id
  link.label = labelOf(project, link)
  return { project: touch({ ...project, links: { ...project.links, [id]: link } }), id }
}

export function updateLink(
  project: Project,
  id: string,
  patch: Partial<Omit<Link, 'id' | 'source' | 'target'>>,
): Project {
  const l = project.links[id]
  if (!l) return project
  const merged = { ...l, ...patch }
  if (merged.bitrateMbps !== undefined && (!Number.isFinite(merged.bitrateMbps) || merged.bitrateMbps < 0))
    return project
  if ([merged.bendX, merged.bendY].some((v) => v !== undefined && !Number.isFinite(v))) return project
  if ('num' in patch) merged.label = labelOf(project, merged)
  return touch({ ...project, links: { ...project.links, [id]: merged } })
}

/** Supprime des équipements (et leurs liaisons) et des liaisons. */
export function removeElements(project: Project, equipmentIds: string[], linkIds: string[]): Project {
  const eqSet = new Set(equipmentIds)
  const lkSet = new Set(linkIds)
  const equipment = Object.fromEntries(Object.entries(project.equipment).filter(([id]) => !eqSet.has(id)))
  const links = Object.fromEntries(
    Object.entries(project.links).filter(
      ([id, l]) => !lkSet.has(id) && !eqSet.has(l.source.equipmentId) && !eqSet.has(l.target.equipmentId),
    ),
  )
  return touch({ ...project, equipment, links })
}

/** Duplique des équipements avec un décalage ; les noms sont incrémentés. */
export function duplicateEquipment(project: Project, ids: string[], offset = 40): { project: Project; ids: string[] } {
  let p = project
  const created: string[] = []
  for (const id of ids) {
    const eq = project.equipment[id]
    if (!eq) continue
    const newId = uid('eq')
    const base = eq.name.replace(/\s\d+$/, '')
    const copy: Equipment = {
      ...eq,
      id: newId,
      name: uniqueName(p, base),
      ports: eq.ports.map(copiedPort),
      position: { x: eq.position.x + offset, y: eq.position.y + offset },
      plan: eq.plan ? { ...eq.plan, x: eq.plan.x + 0.5, y: eq.plan.y + 0.5 } : undefined,
    }
    // La copie n'occupe pas la place de l'original dans sa baie
    delete copy.mount
    p = { ...p, equipment: { ...p.equipment, [newId]: copy } }
    created.push(newId)
  }
  return { project: touch(p), ids: created }
}

/** Renumérote les câbles de 1 à n dans chaque série zone + type, dans l'ordre actuel. */
export function renumberLinks(project: Project): Project {
  const groups = new Map<string, Link[]>()
  for (const l of Object.values(project.links)) {
    const s = seriesOf(project, l)
    const key = `${s.zone}|${s.signal}`
    groups.set(key, [...(groups.get(key) ?? []), l])
  }
  const links: Record<string, Link> = {}
  for (const list of groups.values()) {
    list
      .sort((a, b) => a.num - b.num)
      .forEach((l, i) => {
        const next = { ...l, num: i + 1 }
        links[l.id] = { ...next, label: labelOf(project, next) }
      })
  }
  return touch({ ...project, links })
}

/** Donne à une liaison le prochain numéro libre de sa série (zone + type), et recalcule son étiquette. */
export function assignFreshNum(project: Project, linkId: string): Project {
  const l = project.links[linkId]
  if (!l) return project
  const series = seriesOf(project, l)
  const num =
    1 +
    Math.max(
      0,
      ...Object.values(project.links)
        .filter((x) => x.id !== linkId)
        .filter((x) => {
          const s = seriesOf(project, x)
          return s.zone === series.zone && s.signal === series.signal
        })
        .map((x) => x.num),
    )
  const next = { ...l, num }
  return { ...project, links: { ...project.links, [linkId]: { ...next, label: labelOf(project, next) } } }
}

/** Contrôle de la structure chargée depuis un fichier .avd ou le stockage local. */
const RESERVED_IDS = new Set(['__proto__', 'constructor', 'prototype'])

export function isProject(value: unknown): value is Project {
  const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
  const strings = (x: unknown, required: string[], optional: string[] = []) =>
    object(x) &&
    required.every((k) => typeof x[k] === 'string') &&
    optional.every((k) => x[k] === undefined || typeof x[k] === 'string')
  const numbers = (x: unknown, required: string[], optional: string[] = []) =>
    object(x) &&
    required.every((k) => typeof x[k] === 'number' && Number.isFinite(x[k])) &&
    optional.every((k) => x[k] === undefined || (typeof x[k] === 'number' && Number.isFinite(x[k])))
  const stringList = (x: unknown) => x === undefined || (Array.isArray(x) && x.every((s) => typeof s === 'string'))
  const point = (x: unknown) => numbers(x, ['x', 'y'])
  // Identifiants réservés refusés : un fichier piégé ne peut pas viser le prototype lors d'une fusion
  const entries = (x: unknown, check: (item: Record<string, unknown>) => boolean) =>
    object(x) &&
    Object.entries(x).every(
      ([id, item]) => object(item) && item.id === id && id.length > 0 && !RESERVED_IDS.has(id) && check(item),
    )

  if (!object(value)) return false
  const v = value as unknown as Project
  if (v.format !== 1 || !strings(v, ['id', 'name', 'createdAt', 'updatedAt']) || !v.id) return false
  if (!Array.isArray(v.zones) || !v.zones.every((z) => strings(z, ['id', 'name', 'code']))) return false
  if (
    !strings(v.settings, ['cableFormat', 'defaultZoneCode']) ||
    !numbers(v.settings, ['mainsVoltage']) ||
    v.settings.mainsVoltage <= 0
  )
    return false
  if (!stringList(v.settings.mutedRules)) return false
  if (v.settings.powerCircuits !== undefined && !isPowerCircuits(v.settings.powerCircuits)) return false
  if (
    v.settings.typeCodes !== undefined &&
    (!object(v.settings.typeCodes) || !Object.values(v.settings.typeCodes).every((s) => typeof s === 'string'))
  )
    return false

  if (
    !entries(
      v.equipment,
      (e) =>
        strings(
          e,
          ['id', 'templateId', 'name', 'model', 'family', 'pictogram'],
          ['manufacturer', 'domain', 'zoneId', 'sheetId', 'notes'],
        ) &&
        isEquipmentDeployment(e as unknown as Equipment) &&
        point(e.position) &&
        (e.plan === undefined || isPlanPlacement(e.plan)) &&
        numbers(e, [], ['powerW', 'weightKg', 'rackU', 'depthMm']) &&
        ['powerW', 'weightKg', 'rackU', 'depthMm'].every((k) => e[k] === undefined || (e[k] as number) >= 0) &&
        (e.moduleType === undefined || typeof e.moduleType === 'string') &&
        (e.slots === undefined ||
          (Array.isArray(e.slots) &&
            e.slots.every(
              (s) =>
                strings(s, ['id', 'name', 'type']) &&
                s.id &&
                s.type &&
                (s.accepts === undefined ||
                  (Array.isArray(s.accepts) && s.accepts.every((a: unknown) => typeof a === 'string'))),
            ) &&
            new Set(e.slots.map((s) => s.id)).size === e.slots.length)) &&
        (e.modules === undefined ||
          (Array.isArray(e.modules) &&
            e.modules.every(
              (m) =>
                strings(m, ['id', 'slotId', 'templateId', 'model', 'type'], ['manufacturer']) &&
                m.id &&
                numbers(m, [], ['powerW', 'weightKg']) &&
                Array.isArray(e.slots) &&
                e.slots.some((s) => object(s) && s.id === m.slotId) &&
                ['powerW', 'weightKg'].every((k) => m[k] === undefined || (m[k] as number) >= 0) &&
                Array.isArray(m.portIds) &&
                m.portIds.every(
                  (id: unknown) =>
                    typeof id === 'string' && Array.isArray(e.ports) && e.ports.some((p) => object(p) && p.id === id),
                ),
            ) &&
            new Set(e.modules.map((m) => m.id)).size === e.modules.length &&
            new Set(e.modules.map((m) => m.slotId)).size === e.modules.length &&
            new Set(e.modules.flatMap((m) => m.portIds as string[])).size ===
              e.modules.flatMap((m) => m.portIds as string[]).length)) &&
        (e.rotation === undefined || [0, 90, 180, 270].includes(e.rotation as number)) &&
        (e.portsExpanded === undefined || typeof e.portsExpanded === 'boolean') &&
        stringList(e.shownPorts) &&
        (e.scale === undefined ||
          (typeof e.scale === 'number' && e.scale >= BLOCK_SCALE_MIN && e.scale <= BLOCK_SCALE_MAX)) &&
        stringList(e.dismissedHints) &&
        (e.mount === undefined ||
          (strings(e.mount, ['rackId', 'face']) &&
            numbers(e.mount, ['u']) &&
            ['front', 'rear'].includes((e.mount as Record<string, unknown>).face as string))) &&
        Array.isArray(e.ports) &&
        e.ports.every(
          (p) =>
            strings(p, ['id', 'name', 'direction', 'signal', 'connector'], ['level', 'format', 'phantom']) &&
            ['in', 'out', 'bidir'].includes(p.direction) &&
            (SIGNAL_FAMILIES as readonly string[]).includes(p.signal) &&
            isPortDeployment(p) &&
            numbers(p, [], ['channels']),
        ),
    )
  )
    return false
  if (
    !entries(
      v.links,
      (l) =>
        strings(l, ['id', 'label'], ['cableTypeId', 'cableRef', 'multicoreId', 'notes']) &&
        numbers(l, ['num'], ['lengthM', 'channels', 'pair', 'bendX', 'bendY', 'bitrateMbps']) &&
        (l.bitrateMbps === undefined || (l.bitrateMbps as number) >= 0) &&
        strings(l.source, ['equipmentId', 'portId']) &&
        strings(l.target, ['equipmentId', 'portId']) &&
        (l.customCable === undefined || isCustomCable(l.customCable)) &&
        stringList(l.ignoredRules),
    )
  )
    return false

  // Ces collections n'existaient pas dans les premiers fichiers ; normalizeProject les complète.
  if (
    v.sheets !== undefined &&
    (!Array.isArray(v.sheets) ||
      !v.sheets.every(
        (s) =>
          strings(s, ['id', 'name'], ['parentId']) &&
          (s.groupPosition === undefined || point(s.groupPosition)) &&
          (s.plan === undefined || isFloorPlan(s.plan)),
      ))
  )
    return false
  if (
    v.annotations !== undefined &&
    !entries(
      v.annotations,
      (a) =>
        strings(a, ['id', 'kind', 'sheetId', 'text'], ['color', 'zoneId']) &&
        ['note', 'frame'].includes(a.kind as string) &&
        point(a.position) &&
        numbers(a.size, ['w', 'h']),
    )
  )
    return false
  if (
    v.multicores !== undefined &&
    !entries(
      v.multicores,
      (m) => strings(m, ['id', 'label'], ['cableTypeId', 'connectors', 'notes']) && numbers(m, ['pairs'], ['lengthM']),
    )
  )
    return false
  if (
    v.racks !== undefined &&
    !entries(
      v.racks,
      (r) =>
        strings(r, ['id', 'name'], ['zoneId', 'notes']) &&
        numbers(r, ['heightU'], ['depthMm', 'maxWeightKg']) &&
        Number.isInteger(r.heightU) &&
        (r.heightU as number) > 0 &&
        (r.heightU as number) <= 100 &&
        ['depthMm', 'maxWeightKg'].every((k) => r[k] === undefined || (r[k] as number) > 0),
    )
  )
    return false
  if (
    v.info !== undefined &&
    (!strings(
      v.info,
      [],
      [
        'client',
        'venue',
        'author',
        'revision',
        'owner',
        'docNumber',
        'subtitle',
        'docType',
        'status',
        'approver',
        'techRef',
        'classification',
        'language',
        'eventDate',
      ],
    ) ||
      (v.info.revisions !== undefined &&
        (!Array.isArray(v.info.revisions) ||
          !v.info.revisions.every((r) => strings(r, ['index', 'date', 'description'], ['author'])))))
  )
    return false

  // Les réglages d'export anciens peuvent être partiels ; exportSettingsOf fournit les valeurs absentes.
  const ex = v.settings.export
  if (ex !== undefined) {
    if (!object(ex) || !numbers(ex, [], ['printScale'])) return false
    if (ex.paper !== undefined && !PAPER_SIZES.includes(ex.paper)) return false
    if (ex.orientation !== undefined && !['landscape', 'portrait'].includes(ex.orientation)) return false
    if (ex.scaleMode !== undefined && !['fit', 'tile', 'page'].includes(ex.scaleMode)) return false
    if (ex.protect !== undefined && typeof ex.protect !== 'boolean') return false
    if (ex.watermark !== undefined) {
      const w = ex.watermark
      if (!strings(w, [], ['text', 'color']) || !numbers(w, [], ['opacity']) || !stringList(w.recipients)) return false
      if (w.enabled !== undefined && typeof w.enabled !== 'boolean') return false
      if (w.images !== undefined && typeof w.images !== 'boolean') return false
      if (w.placement !== undefined && !['tiled', 'diagonal', 'top', 'bottom', 'corner'].includes(w.placement))
        return false
      if (w.zone !== undefined && !['diagram', 'sheet'].includes(w.zone)) return false
      if (w.size !== undefined && !['small', 'medium', 'large'].includes(w.size)) return false
    }
    if (
      ex.protection !== undefined &&
      (!object(ex.protection) ||
        !(['enabled', 'allowPrint', 'allowCopy', 'allowModify'] as const).every(
          (k) => ex.protection[k] === undefined || typeof ex.protection[k] === 'boolean',
        ))
    )
      return false
  }
  return true
}

/* ---------- Ports (éditeur de blocs) ---------- */

export function addPort(
  project: Project,
  equipmentId: string,
  port: Omit<PortDef, 'id'>,
): { project: Project; id: string | null } {
  const eq = project.equipment[equipmentId]
  if (!eq) return { project, id: null }
  // Deux postes peuvent ajouter un port au même appareil avant de recevoir l'ajout de l'autre.
  const id = uid('p')
  return { project: updateEquipment(project, equipmentId, { ports: [...eq.ports, { ...port, id }] }), id }
}

export function updatePort(
  project: Project,
  equipmentId: string,
  portId: string,
  patch: Partial<Omit<PortDef, 'id'>>,
): Project {
  const eq = project.equipment[equipmentId]
  if (!eq) return project
  const ports = eq.ports.map((p) => (p.id === portId ? { ...p, ...patch } : p))
  if (!ports.every(isPortDeployment)) return project
  // Le signal détermine la série de numérotation des câbles
  return relabelAll(updateEquipment(project, equipmentId, { ports }))
}

/** Supprime un port et les liaisons qui l'utilisent. */
export function removePort(project: Project, equipmentId: string, portId: string): Project {
  const eq = project.equipment[equipmentId]
  if (!eq) return project
  if (eq.modules?.some((m) => m.portIds.includes(portId))) return project
  const uses = (r: { equipmentId: string; portId: string }) => r.equipmentId === equipmentId && r.portId === portId
  const linkIds = Object.values(project.links)
    .filter((l) => uses(l.source) || uses(l.target))
    .map((l) => l.id)
  const p = removeElements(project, [], linkIds)
  return updateEquipment(p, equipmentId, { ports: eq.ports.filter((x) => x.id !== portId) })
}

/** Crée une fiche "utilisateur" à partir d'un équipement du projet (modèle perso réutilisable). */
export function templateFromEquipment(eq: Equipment): EquipmentTemplate {
  return {
    id: uid('usr'),
    family: eq.family,
    manufacturer: eq.manufacturer,
    model: eq.name,
    pictogram: eq.pictogram,
    ports: eq.ports.filter((p) => !eq.modules?.some((m) => m.portIds.includes(p.id))).map(templatePort),
    powerW: eq.powerW,
    weightKg: eq.weightKg,
    rackU: eq.rackU,
    depthMm: eq.depthMm,
    poeBudgetW: eq.poeBudgetW,
    slots: eq.slots?.map((s) => ({ ...s })),
    moduleType: eq.moduleType,
    status: 'user',
  }
}

/* ---------- Zones et réglages ---------- */

/** Code de zone : majuscules et chiffres, 2 à 6 caractères. */
export function normalizeZoneCode(code: string): string {
  return code
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
}

export function addZone(project: Project, name: string, code: string): { project: Project; id: string } {
  const id = uid('z')
  const zone: Zone = { id, name, code: normalizeZoneCode(code) || 'Z' }
  return { project: touch({ ...project, zones: [...project.zones, zone] }), id }
}

export function updateZone(project: Project, id: string, patch: Partial<Omit<Zone, 'id'>>): Project {
  const zones = project.zones.map((z) =>
    z.id === id
      ? { ...z, ...patch, code: patch.code !== undefined ? normalizeZoneCode(patch.code) || z.code : z.code }
      : z,
  )
  return relabelAll(touch({ ...project, zones }))
}

/** Supprime une zone : les équipements concernés n'ont plus de zone. */
export function removeZone(project: Project, id: string): Project {
  const equipment = Object.fromEntries(
    Object.entries(project.equipment).map(([k, e]) => [k, e.zoneId === id ? { ...e, zoneId: undefined } : e]),
  )
  // Les cadres qui la délimitaient redeviennent de simples cadres
  const annotations =
    project.annotations &&
    Object.fromEntries(
      Object.entries(project.annotations).map(([k, a]) => [k, a.zoneId === id ? { ...a, zoneId: undefined } : a]),
    )
  return relabelAll(touch({ ...project, zones: project.zones.filter((z) => z.id !== id), equipment, annotations }))
}

export function updateSettings(project: Project, patch: Partial<ProjectSettings>): Project {
  if (patch.powerCircuits !== undefined && !isPowerCircuits(patch.powerCircuits)) return project
  return relabelAll(touch({ ...project, settings: { ...project.settings, ...patch } }))
}

export function updateInfo(project: Project, patch: Partial<ProjectInfo>): Project {
  return touch({ ...project, info: { ...project.info, ...patch } })
}

/* ---------- Feuilles ---------- */

export function addSheet(project: Project, name: string): { project: Project; id: string } {
  const id = uid('sh')
  const sheets = [...(normalizeProject(project).sheets ?? []), { id, name }]
  return { project: touch({ ...project, sheets }), id }
}

export function renameSheet(project: Project, id: string, name: string): Project {
  return touch({ ...project, sheets: (project.sheets ?? []).map((s) => (s.id === id ? { ...s, name } : s)) })
}

/** Supprime une feuille et tout ce qu'elle contient. La dernière feuille ne peut pas être supprimée. */
export function removeSheet(project: Project, id: string): Project {
  const sheets = project.sheets ?? []
  if (sheets.length <= 1) return project
  const eqIds = Object.values(project.equipment)
    .filter((e) => e.sheetId === id)
    .map((e) => e.id)
  const p = removeElements(project, eqIds, [])
  const annotations = Object.fromEntries(Object.entries(p.annotations ?? {}).filter(([, a]) => a.sheetId !== id))
  // Les sous-schémas de la feuille supprimée remontent d'un niveau
  const removed = sheets.find((s) => s.id === id)
  const rest = sheets
    .filter((s) => s.id !== id)
    .map((s) => (s.parentId === id ? { ...s, parentId: removed?.parentId } : s))
  return touch({ ...p, sheets: rest, annotations })
}

/** Nom de la feuille d'un équipement (pour les renvois entre feuilles). */
export function sheetName(project: Project, sheetId: string | undefined): string {
  return project.sheets?.find((s) => s.id === sheetId)?.name ?? ''
}

/* ---------- Annotations ---------- */

export function addAnnotation(project: Project, a: Omit<Annotation, 'id'>): { project: Project; id: string } {
  const id = uid('an')
  return { project: touch({ ...project, annotations: { ...project.annotations, [id]: { ...a, id } } }), id }
}

export function updateAnnotation(project: Project, id: string, patch: Partial<Omit<Annotation, 'id'>>): Project {
  const a = project.annotations?.[id]
  if (!a) return project
  return {
    ...project,
    annotations: { ...project.annotations, [id]: { ...a, ...patch } },
    updatedAt: new Date().toISOString(),
  }
}

export function removeAnnotations(project: Project, ids: string[]): Project {
  if (!ids.length) return project
  const set = new Set(ids)
  return touch({
    ...project,
    annotations: Object.fromEntries(Object.entries(project.annotations ?? {}).filter(([k]) => !set.has(k))),
  })
}

// ---------- Multipaires ----------

/** Crée un multipaire ; l'étiquette par défaut suit la série MP-01, MP-02... */
export function addMulticore(
  project: Project,
  init: Partial<Omit<Multicore, 'id'>> = {},
): { project: Project; id: string } {
  const id = uid('mc')
  const existing = new Set(Object.values(project.multicores ?? {}).map((m) => m.label))
  let n = 1
  while (existing.has(`MP-${String(n).padStart(2, '0')}`)) n++
  const mc: Multicore = { id, label: `MP-${String(n).padStart(2, '0')}`, pairs: 8, ...init }
  return { project: touch({ ...project, multicores: { ...project.multicores, [id]: mc } }), id }
}

export function updateMulticore(project: Project, id: string, patch: Partial<Omit<Multicore, 'id'>>): Project {
  const m = project.multicores?.[id]
  if (!m) return project
  return touch({ ...project, multicores: { ...project.multicores, [id]: { ...m, ...patch } } })
}

/** Supprime un multipaire ; les liaisons qui l'empruntaient redeviennent des câbles simples. */
export function removeMulticore(project: Project, id: string): Project {
  const multicores = Object.fromEntries(Object.entries(project.multicores ?? {}).filter(([k]) => k !== id))
  const links = Object.fromEntries(
    Object.entries(project.links).map(([k, l]) => {
      if (l.multicoreId !== id) return [k, l]
      const rest = { ...l }
      delete rest.multicoreId
      delete rest.pair
      return [k, rest]
    }),
  )
  return touch({ ...project, multicores, links })
}

/** Occupation d'un multipaire : numéro de paire vers identifiants des liaisons. */
export function multicoreUsage(project: Project, id: string): Map<number, string[]> {
  const used = new Map<number, string[]>()
  for (const l of Object.values(project.links)) {
    if (l.multicoreId !== id || !l.pair) continue
    used.set(l.pair, [...(used.get(l.pair) ?? []), l.id])
  }
  return used
}

/** Première paire libre d'un multipaire, ou undefined s'il est plein. */
export function firstFreePair(project: Project, id: string): number | undefined {
  const m = project.multicores?.[id]
  if (!m) return undefined
  const used = multicoreUsage(project, id)
  for (let i = 1; i <= m.pairs; i++) if (!used.has(i)) return i
  return undefined
}

/** Capacités usuelles proposées pour un nouveau multipaire */
const MULTICORE_SIZES = [4, 8, 12, 16, 24, 32, 48]

/**
 * Fait passer des liaisons dans un multipaire (nouveau si mcId est null), sur les premières paires
 * libres, dans l'ordre de leurs numéros. Un multipaire trop petit est agrandi d'autant.
 */
export function assignToMulticore(
  project: Project,
  linkIds: string[],
  mcId: string | null,
): { project: Project; id: string | null } {
  const links = linkIds
    .map((id) => project.links[id])
    .filter(Boolean)
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }))
  if (!links.length) return { project, id: null }
  let p = project
  let id = mcId
  if (!id || !p.multicores?.[id]) {
    const r = addMulticore(p, { pairs: MULTICORE_SIZES.find((n) => n >= links.length) ?? links.length })
    p = r.project
    id = r.id
  }
  // Les liaisons déjà dans ce multipaire gardent leur paire
  for (const l of links) {
    if (l.multicoreId === id && l.pair) continue
    let pair = firstFreePair(p, id)
    if (pair === undefined) {
      pair = p.multicores![id].pairs + 1
      p = updateMulticore(p, id, { pairs: pair })
    }
    p = updateLink(p, l.id, { multicoreId: id, pair })
  }
  return { project: p, id }
}

/** Ajoute n exemplaires d'un équipement, rangés en colonne sous l'original (pas vertical en px). */
export function addCopies(project: Project, id: string, n: number, stepY: number): { project: Project; ids: string[] } {
  const eq = project.equipment[id]
  if (!eq || n < 1) return { project, ids: [] }
  let p = project
  const ids: string[] = []
  for (let k = 1; k <= n; k++) {
    const r = duplicateEquipment(p, [id])
    p = moveEquipment(r.project, r.ids[0], { x: eq.position.x, y: eq.position.y + k * stepY })
    ids.push(r.ids[0])
  }
  return { project: p, ids }
}
