import type { Equipment, PortDef } from './types'

export const PORTS_COMPACT_THRESHOLD = 16

/**
 * Sans choix explicite, les petits appareils restent complets. Aucun port n'est supprimé.
 * Replié, le bloc montre ses prises reliées et celles que l'utilisateur a demandé de garder visibles.
 */
export function portsToDisplay(
  ports: PortDef[],
  used: ReadonlySet<string>,
  expanded = ports.length <= PORTS_COMPACT_THRESHOLD,
  shown: readonly string[] = [],
): PortDef[] {
  if (expanded) return ports
  const kept = new Set(shown)
  return ports.filter((p) => used.has(p.id) || kept.has(p.id))
}

/**
 * Liste à enregistrer pour les prises libres gardées visibles : identifiants existants, sans doublon,
 * dans l'ordre des prises de l'appareil. Rien (undefined) quand la liste est vide.
 */
export function shownPortsOf(ports: PortDef[], ids: Iterable<string>): string[] | undefined {
  const wanted = new Set(ids)
  const list = ports.filter((p) => wanted.has(p.id)).map((p) => p.id)
  return list.length ? list : undefined
}

/** Encombrement approximatif, en unités du schéma. */
export function estimateBlock(eq: Pick<Equipment, 'ports' | 'rotation' | 'scale'>): { w: number; h: number } {
  const ins = eq.ports.filter((p) => p.direction === 'in').length
  const rows = Math.max(ins, eq.ports.length - ins)
  const vertical = eq.rotation === 90 || eq.rotation === 270
  const s = eq.scale ?? 1
  const size = vertical ? { w: Math.max(200, rows * 70), h: 120 } : { w: 240, h: 64 + rows * 20 }
  return { w: size.w * s, h: size.h * s }
}
