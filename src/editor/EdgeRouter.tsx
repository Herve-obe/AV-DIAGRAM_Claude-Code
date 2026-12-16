// Calcule le tracé des liaisons visibles (src/model/routing.ts) à partir de la géométrie réelle des
// blocs et des ports, et le met à disposition des traits (SignalEdge). Recalcul à chaque changement
// de position ou de taille, au plus une fois par image.
import { useEffect, useRef } from 'react'
import { useStore, type Edge, type InternalNode, type Node } from '@xyflow/react'
import { create } from 'zustand'
import { boundsOf, renderedBounds, type Bounds } from '../model/exportOptions'
import { placeLabels, routeAll, type Point, type Rect, type RouteEnd, type RouteRequest } from '../model/routing'

export const useRoutes = create<{ routes: Map<string, Point[]>; labels: Map<string, Point> }>(() => ({
  routes: new Map(),
  labels: new Map(),
}))

/** Taille approximative d'une étiquette de câble (police à chasse fixe de 10 px, voir .edge-label). */
const labelSize = (text: string) => ({ w: text.length * 6 + 12, h: 16 })

/** Même encombrement pour les pages du canevas et le PDF : blocs, détours et étiquettes visibles. */
export function drawingBounds(nodes: Node[], edges: Edge[], routing = useRoutes.getState()): Bounds | null {
  const boxes: Bounds[] = []
  const content = renderedBounds(nodes)
  if (content) boxes.push(content)
  for (const edge of edges) {
    if (edge.hidden) continue
    for (const p of routing.routes.get(edge.id) ?? []) boxes.push({ x: p.x - 2, y: p.y - 2, w: 4, h: 4 })
    const data = edge.data as { label?: string; showLabel?: boolean; severity?: string } | undefined
    const at = routing.labels.get(edge.id)
    if (at && data?.label && (data.showLabel || edge.selected || data.severity)) {
      const size = labelSize(data.label)
      boxes.push({ x: at.x - size.w / 2, y: at.y - size.h / 2, ...size })
    }
  }
  return boundsOf(boxes)
}

/** Types de nœuds qui font obstacle (les notes et cadres ne gênent pas les câbles). */
const OBSTACLE_TYPES = new Set(['equipment', 'subsheet'])

export function endOf(node: InternalNode<Node> | undefined, handleId: string | null | undefined): RouteEnd | null {
  const hb = node?.internals.handleBounds
  if (!node || !hb) return null
  const h = [...(hb.source ?? []), ...(hb.target ?? [])].find((x) => x.id === handleId)
  if (!h) return null
  const abs = node.internals.positionAbsolute
  // Point d'attache : milieu du bord extérieur de la poignée (bloc pivoté : haut ou bas)
  switch (h.position) {
    case 'right':
      return { x: abs.x + h.x + h.width, y: abs.y + h.y + h.height / 2, side: 'right' }
    case 'top':
      return { x: abs.x + h.x + h.width / 2, y: abs.y + h.y, side: 'top' }
    case 'bottom':
      return { x: abs.x + h.x + h.width / 2, y: abs.y + h.y + h.height, side: 'bottom' }
    default:
      return { x: abs.x + h.x, y: abs.y + h.y + h.height / 2, side: 'left' }
  }
}

/**
 * Au-delà de ce nombre de liaisons visibles, un glisser ne recalcule que les liaisons des blocs déplacés
 * (les autres sont recalculées au lâcher) ; en dessous, tout le schéma reste propre pendant le geste.
 */
const LIVE_FULL_ROUTING_MAX = 150

/**
 * Tracés des liaisons. Pendant un glisser (moved non vide) d'un grand schéma, seules les liaisons des
 * blocs déplacés sont recalculées ; les autres gardent leur tracé jusqu'au lâcher.
 */
function computeRoutes(
  nodeLookup: Map<string, InternalNode<Node>>,
  edges: Edge[],
  moved?: Set<string>,
  previous?: Map<string, Point[]>,
): { routes: Map<string, Point[]>; obstacles: Rect[] } {
  const obstacles: Rect[] = []
  for (const n of nodeLookup.values()) {
    if (!OBSTACLE_TYPES.has(n.type ?? '') || n.hidden) continue
    const w = n.measured?.width
    const h = n.measured?.height
    if (!w || !h) continue
    obstacles.push({ x: n.internals.positionAbsolute.x, y: n.internals.positionAbsolute.y, w, h })
  }
  const requests: RouteRequest[] = []
  for (const e of edges) {
    if (e.hidden) continue
    if (moved?.size && !moved.has(e.source) && !moved.has(e.target)) continue
    // Multipaire : tracé propre (éclatés et câble, voir BundleEdge)
    if ((e.data as { ends?: unknown } | undefined)?.ends) continue
    const source = endOf(nodeLookup.get(e.source), e.sourceHandle)
    const target = endOf(nodeLookup.get(e.target), e.targetHandle)
    const bendX = (e.data as { bendX?: number } | undefined)?.bendX
    const bendY = (e.data as { bendY?: number } | undefined)?.bendY
    if (source && target)
      requests.push({
        id: e.id,
        source,
        target,
        ...(bendX !== undefined ? { bendX } : {}),
        ...(bendY !== undefined ? { bendY } : {}),
      })
  }
  const routes = routeAll(obstacles, requests)
  if (!moved?.size || !previous) return { routes, obstacles }
  const merged = new Map(previous)
  for (const [id, pts] of routes) merged.set(id, pts)
  return { routes: merged, obstacles }
}

function withLabels(result: { routes: Map<string, Point[]>; obstacles: Rect[] }, edges: Edge[]) {
  const sizes = new Map<string, { w: number; h: number }>()
  for (const e of edges) {
    const label = (e.data as { label?: string } | undefined)?.label
    if (label && result.routes.has(e.id)) sizes.set(e.id, labelSize(label))
  }
  return { routes: result.routes, labels: placeLabels(result.routes, sizes, result.obstacles) }
}

/**
 * Empreinte de la géométrie : positions et tailles des blocs, position des poignées (elle change quand
 * un bloc pivote, une fois React Flow ayant remesuré le bloc), extrémités et visibilité des liaisons.
 */
function geometryKey(nodeLookup: Map<string, InternalNode<Node>>, edges: Edge[]): string {
  const n: string[] = []
  for (const x of nodeLookup.values()) {
    const hb = x.internals.handleBounds
    let handles = 0
    for (const h of [...(hb?.source ?? []), ...(hb?.target ?? [])]) handles += h.x * 3 + h.y * 7 + h.position.length
    const p = x.internals.positionAbsolute
    n.push(
      `${x.id}:${Math.round(p.x)},${Math.round(p.y)},${x.measured?.width},${x.measured?.height},${x.hidden ? 1 : 0}${x.dragging ? 'd' : ''}:${Math.round(handles)}`,
    )
  }
  const e = edges.map(
    (x) =>
      `${x.id}:${x.source}.${x.sourceHandle}>${x.target}.${x.targetHandle}${x.hidden ? 'h' : ''}:${(x.data as { label?: string } | undefined)?.label ?? ''}:${(x.data as { bendX?: number } | undefined)?.bendX ?? ''}:${(x.data as { bendY?: number } | undefined)?.bendY ?? ''}`,
  )
  return `${n.join(';')}|${e.join(';')}`
}

export function EdgeRouter({ enabled }: { enabled: boolean }) {
  // nodes et edges changent d'identité à chaque déplacement ou mesure : c'est le signal de recalcul
  const nodes = useStore((s) => s.nodes)
  const edges = useStore((s) => s.edges)
  const nodeLookup = useStore((s) => s.nodeLookup)
  const frame = useRef(0)
  const lastKey = useRef('')
  useEffect(() => {
    if (!enabled) {
      lastKey.current = ''
      useRoutes.setState({ routes: new Map(), labels: new Map() })
      return
    }
    // Sélection, survol : rien ne bouge, pas de recalcul
    const key = geometryKey(nodeLookup as Map<string, InternalNode<Node>>, edges)
    if (key === lastKey.current) return
    lastKey.current = key
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const dragging = nodes.filter((n) => n.dragging).map((n) => n.id)
      const visible = edges.filter((e) => !e.hidden).length
      const moved = new Set(visible > LIVE_FULL_ROUTING_MAX ? dragging : [])
      useRoutes.setState(
        withLabels(
          computeRoutes(nodeLookup as Map<string, InternalNode<Node>>, edges, moved, useRoutes.getState().routes),
          edges,
        ),
      )
    })
    // Pas d'annulation au rendu suivant : s'il ne change pas la géométrie (fin de glisser, sélection),
    // il ne reprogramme rien et le tracé resterait celui d'avant le déplacement.
  }, [nodes, edges, nodeLookup, enabled])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  return null
}
