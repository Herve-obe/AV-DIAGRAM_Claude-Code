// Droits de la session : métiers (calques) attribués par l'hôte à un ou plusieurs membres.
// Le contrôle des modifications se fait dans access.ts (invité) et hostValidation.ts (hôte).
import type { Layer } from '../model/layers'

export interface Claim {
  peerId?: number
  userId: string
  name: string
  color: string
}
// Un ancien instantané peut encore contenir une réservation unique.
export type Claims = Partial<Record<Layer | 'full', Claim[] | Claim>>
export function claimMembers(value: Claims[Layer]): Claim[] {
  return value ? (Array.isArray(value) ? value : [value]) : []
}
