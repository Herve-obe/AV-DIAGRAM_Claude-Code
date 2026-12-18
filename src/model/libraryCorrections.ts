// Corrections de la bibliothèque faites sur ce poste : l'utilisateur corrige une fiche livrée
// (une prise, un connecteur, un niveau), la correction s'applique tout de suite chez lui, puis il
// exporte l'ensemble dans un fichier pour qu'elles soient reportées dans la bibliothèque livrée.
// Une correction garde la fiche d'origine : on voit l'écart, et on sait si la fiche a changé depuis.
import type { EquipmentTemplate, PortDef } from './types'
import { validateTemplate } from './validateTemplate'

export const CORRECTIONS_FORMAT = 'av-diagram.library-corrections'
export const CORRECTIONS_VERSION = 1
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const NOTE_MAX = 2000

export interface LibraryCorrection {
  /** Identifiant de la fiche corrigée */
  id: string
  /** Fiche corrigée : même identifiant et même statut que la fiche livrée */
  template: EquipmentTemplate
  /** Fiche livrée au moment de la correction */
  original: EquipmentTemplate
  /** Ce que l'utilisateur a constaté, et sur quoi il s'appuie (appareil, notice, lien) */
  note?: string
  /** Date de la correction, AAAA-MM-JJ */
  date: string
}

export interface FieldChange {
  field: string
  before?: unknown
  after?: unknown
}

export type TemplateChange =
  | ({ kind: 'field' } & FieldChange)
  | { kind: 'portAdded'; port: PortDef }
  | { kind: 'portRemoved'; port: PortDef }
  | { kind: 'portChanged'; id: string; name: string; fields: FieldChange[] }
  | { kind: 'portsReordered' }

/** Date du jour à l'heure locale, AAAA-MM-JJ : celle que l'utilisateur lit sur son poste. */
export function localDate(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

/** Écriture stable d'une valeur : clés triées, champs non renseignés ignorés. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v as Record<string, unknown>)
            .filter(([, x]) => x !== undefined)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        )
      : v,
  )
}

const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)

/** Deux fiches identiques, quel que soit l'ordre de leurs champs. */
export const sameTemplate = (a: EquipmentTemplate, b: EquipmentTemplate): boolean => same(a, b)

function fieldChanges(before: object, after: object, skip: string[] = []): FieldChange[] {
  const a = before as Record<string, unknown>,
    b = after as Record<string, unknown>
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((field) => !skip.includes(field) && !same(a[field], b[field]))
    .map((field) => ({ field, before: a[field], after: b[field] }))
}

/** Écart entre la fiche livrée et la fiche corrigée, prise par prise. */
export function templateChanges(original: EquipmentTemplate, corrected: EquipmentTemplate): TemplateChange[] {
  const changes: TemplateChange[] = fieldChanges(original, corrected, ['ports']).map((c) => ({ kind: 'field', ...c }))
  const before = new Map(original.ports.map((p) => [p.id, p]))
  const after = new Map(corrected.ports.map((p) => [p.id, p]))
  for (const port of original.ports) if (!after.has(port.id)) changes.push({ kind: 'portRemoved', port })
  for (const port of corrected.ports) {
    const old = before.get(port.id)
    if (!old) changes.push({ kind: 'portAdded', port })
    else {
      const fields = fieldChanges(old, port)
      if (fields.length) changes.push({ kind: 'portChanged', id: port.id, name: old.name, fields })
    }
  }
  const kept = (ports: PortDef[], other: Map<string, PortDef>) => ports.filter((p) => other.has(p.id)).map((p) => p.id)
  if (kept(original.ports, after).join('\n') !== kept(corrected.ports, before).join('\n'))
    changes.push({ kind: 'portsReordered' })
  return changes
}

/** Une fiche livrée par un constructeur se corrige ; un bloc générique ou un modèle perso, non. */
export const isCorrectable = (t: Pick<EquipmentTemplate, 'status'>): boolean =>
  t.status === 'verified' || t.status === 'community'

/** Identifiant libre pour une prise ajoutée à une fiche. */
export function newPortId(ports: Pick<PortDef, 'id'>[]): string {
  const used = new Set(ports.map((p) => p.id))
  let n = used.size + 1
  while (used.has(`p${n}`)) n++
  return `p${n}`
}

/**
 * Prépare la correction d'une fiche livrée. L'identifiant et le statut restent ceux de la fiche ;
 * une fiche qui reçoit des prises n'est plus « sans connectique ». Sans écart avec la fiche livrée,
 * il n'y a pas de correction (correction: null).
 */
export function buildCorrection(
  original: EquipmentTemplate,
  edited: EquipmentTemplate,
  note: string,
  date: string,
): { correction: LibraryCorrection | null; errors: string[] } {
  const template: EquipmentTemplate = { ...edited, id: original.id, status: original.status }
  if (template.ports.length && template.portStatus) delete template.portStatus
  const errors = validateTemplate(template)
  if (!isCorrectable(original)) errors.push(`${original.id} : cette fiche ne se corrige pas`)
  if (errors.length || sameTemplate(original, template)) return { correction: null, errors }
  const text = note.trim().slice(0, NOTE_MAX)
  return { correction: { id: original.id, template, original, date, ...(text ? { note: text } : {}) }, errors }
}

/** Bibliothèque telle que l'utilisateur la voit : les fiches corrigées remplacent les fiches livrées. */
export function applyCorrections(library: EquipmentTemplate[], corrections: LibraryCorrection[]): EquipmentTemplate[] {
  if (!corrections.length) return library
  const byId = new Map(corrections.map((c) => [c.id, c.template]))
  return library.map((t) => (isCorrectable(t) ? (byId.get(t.id) ?? t) : t))
}

/**
 * Corrections encore utiles avec la bibliothèque livrée : celles dont la fiche a disparu, ou dont la
 * fiche livrée contient désormais la correction, sont retirées.
 */
export function pruneCorrections(
  corrections: LibraryCorrection[],
  shipped: ReadonlyMap<string, EquipmentTemplate>,
): LibraryCorrection[] {
  return corrections.filter((c) => {
    const current = shipped.get(c.id)
    return !!current && isCorrectable(current) && !sameTemplate(current, c.template)
  })
}

/** La fiche livrée a changé depuis la correction : l'écart affiché part d'une ancienne version. */
export const isOutdated = (c: LibraryCorrection, shipped: EquipmentTemplate | undefined): boolean =>
  !shipped || !sameTemplate(shipped, c.original)

export interface CorrectionsFile {
  format: typeof CORRECTIONS_FORMAT
  version: number
  /** Version de l'application qui a produit le fichier */
  app: string
  exported: string
  corrections: (LibraryCorrection & { changes: TemplateChange[] })[]
}

/** Contenu du fichier d'export : chaque correction avec son écart, lisible sans l'application. */
export function correctionsFile(corrections: LibraryCorrection[], app: string, exported: string): CorrectionsFile {
  return {
    format: CORRECTIONS_FORMAT,
    version: CORRECTIONS_VERSION,
    app,
    exported,
    corrections: [...corrections]
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((c) => ({ ...c, changes: templateChanges(c.original, c.template) })),
  }
}

const isTemplateShape = (v: unknown): v is EquipmentTemplate =>
  !!v &&
  typeof v === 'object' &&
  typeof (v as EquipmentTemplate).id === 'string' &&
  typeof (v as EquipmentTemplate).model === 'string' &&
  Array.isArray((v as EquipmentTemplate).ports) &&
  (v as EquipmentTemplate).ports.every((p) => !!p && typeof p === 'object' && typeof p.id === 'string')

/** Relit une correction venue d'un fichier ou du stockage ; null si elle est illisible ou invalide. */
export function readCorrection(entry: unknown): LibraryCorrection | null {
  if (!entry || typeof entry !== 'object') return null
  const { id, template, original, note, date } = entry as Record<string, unknown>
  if (typeof id !== 'string' || !isTemplateShape(template) || !isTemplateShape(original)) return null
  if (template.id !== id || original.id !== id || template.status !== original.status) return null
  if (typeof date !== 'string' || !DATE_RE.test(date)) return null
  if (note !== undefined && typeof note !== 'string') return null
  try {
    if (!isCorrectable(original) || validateTemplate(template).length || sameTemplate(original, template)) return null
  } catch {
    // Fiche trop abîmée pour être seulement contrôlée
    return null
  }
  const text = note?.trim().slice(0, NOTE_MAX)
  return { id, template, original, date, ...(text ? { note: text } : {}) }
}

/**
 * Lit un fichier de corrections. Lève Error('format') si ce n'est pas un fichier de corrections ;
 * les entrées illisibles ou invalides sont comptées dans « rejected », les autres rendues telles quelles.
 */
export function parseCorrectionsFile(text: string): { corrections: LibraryCorrection[]; rejected: number } {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('format')
  }
  const file = data as Partial<CorrectionsFile> | null
  if (!file || file.format !== CORRECTIONS_FORMAT || !Array.isArray(file.corrections)) throw new Error('format')
  if (typeof file.version !== 'number' || file.version > CORRECTIONS_VERSION) throw new Error('version')
  const byId = new Map<string, LibraryCorrection>()
  let rejected = 0
  for (const entry of file.corrections) {
    const correction = readCorrection(entry)
    if (correction) byId.set(correction.id, correction)
    else rejected++
  }
  return { corrections: [...byId.values()], rejected }
}

/**
 * Ajoute des corrections importées à celles du poste : une correction importée remplace celle de la
 * même fiche. Celles qui ne correspondent à aucune fiche livrée sont écartées et comptées.
 */
export function mergeCorrections(
  current: LibraryCorrection[],
  incoming: LibraryCorrection[],
  shipped: ReadonlyMap<string, EquipmentTemplate>,
): { corrections: LibraryCorrection[]; added: number; ignored: number } {
  const usable = pruneCorrections(incoming, shipped)
  const ids = new Set(usable.map((c) => c.id))
  return {
    corrections: [...current.filter((c) => !ids.has(c.id)), ...usable],
    added: usable.length,
    ignored: incoming.length - usable.length,
  }
}
