// Taille d'affichage d'un bloc du synoptique. Le bloc garde toutes ses informations : son contenu
// (texte, prises, pictogramme) est réduit ou agrandi dans la même proportion.
import type { Equipment } from './types'

/** Bornes de l'échelle : en dessous de 50 %, les noms de prises ne se lisent plus à l'impression. */
export const BLOCK_SCALE_MIN = 0.5
export const BLOCK_SCALE_MAX = 2
/** Pas du réglage : 5 % */
export const BLOCK_SCALE_STEP = 0.05

/** Échelle d'un bloc ; 1 quand rien n'est réglé. */
export const blockScale = (eq: Pick<Equipment, 'scale'>): number => eq.scale ?? 1

/** Ramène une valeur dans les bornes et sur le pas de 5 %. Une valeur illisible vaut 1. */
export function clampBlockScale(value: number): number {
  if (!Number.isFinite(value)) return 1
  const stepped = Math.round(value / BLOCK_SCALE_STEP) * BLOCK_SCALE_STEP
  return Math.round(Math.min(BLOCK_SCALE_MAX, Math.max(BLOCK_SCALE_MIN, stepped)) * 100) / 100
}

/** Valeur à enregistrer dans le projet : rien pour la taille normale, sinon l'échelle bornée. */
export function storedBlockScale(value: number): number | undefined {
  const scale = clampBlockScale(value)
  return scale === 1 ? undefined : scale
}

/**
 * Échelle obtenue en tirant le coin d'un bloc. Le bloc reste proportionné : l'axe le plus
 * déplacé, rapporté à la taille de départ, donne le rapport.
 */
export function scaleFromDrag(start: number, size: { w: number; h: number }, delta: { x: number; y: number }): number {
  if (!(size.w > 0) || !(size.h > 0)) return clampBlockScale(start)
  const fx = (size.w + delta.x) / size.w
  const fy = (size.h + delta.y) / size.h
  const factor = Math.abs(fx - 1) >= Math.abs(fy - 1) ? fx : fy
  return clampBlockScale(start * Math.max(factor, 0))
}
