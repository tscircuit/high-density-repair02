import { expect, test } from "bun:test"
import { clampRoutePointsToBoundary } from "../lib/high-density-repair-solver/functions/clampRoutePointsToBoundary"
import { dedupeRoutePoints } from "../lib/high-density-repair-solver/functions/dedupeRoutePoints"
import { getRoutePushableIndexes } from "../lib/high-density-repair-solver/functions/getRoutePushableIndexes"
import { normalizeBoundaryAnchoredRoutes } from "../lib/high-density-repair-solver/functions/normalizeBoundaryAnchoredRoutes"
import { synchronizeRouteVias } from "../lib/high-density-repair-solver/functions/synchronizeRouteVias"
import type {
  BoundaryRect,
  HdRoute,
} from "../lib/high-density-repair-solver/shared/types"

test("getRoutePushableIndexes excludes points coincident with fixed route endpoints", () => {
  const route: HdRoute = {
    connectionName: "net_endpoint_via",
    traceThickness: 0.15,
    viaDiameter: 0.3,
    route: [
      { x: 0, y: 5, z: 0 },
      { x: 0, y: 5, z: 1 },
      { x: 5, y: 5, z: 1 },
      { x: 10, y: 5, z: 1 },
      { x: 10, y: 5, z: 0 },
    ],
    vias: [
      { x: 0, y: 5, diameter: 0.3 },
      { x: 10, y: 5, diameter: 0.3 },
    ],
  }

  expect(getRoutePushableIndexes(route, ["top", "bottom", "via"])).toEqual([2])
  expect(getRoutePushableIndexes(route, ["bottom"], [1, 2, 3])).toEqual([2])
})

test("dedupeRoutePoints treats omitted z as layer 0 when deduplicating consecutive points", () => {
  const deduped = dedupeRoutePoints([
    { x: 1, y: 2 },
    { x: 1, y: 2, z: 0 },
    { x: 3, y: 2, z: 0 },
    { x: 3, y: 2 },
  ])

  expect(deduped).toHaveLength(2)
  expect(deduped[0]).toEqual({ x: 1, y: 2 })
  expect(deduped[1]).toEqual({ x: 3, y: 2, z: 0 })
})

test("normalizeBoundaryAnchoredRoutes keeps endpoint via transitions and via records coincident", () => {
  const boundary: BoundaryRect = {
    minX: 0,
    maxX: 10,
    minY: 0,
    maxY: 10,
    width: 10,
    height: 10,
    center: { x: 5, y: 5 },
  }
  const route: HdRoute = {
    connectionName: "net_via",
    traceThickness: 0.15,
    viaDiameter: 0.3,
    route: [
      { x: 0.0005, y: 5, z: 0 },
      { x: 0.0005, y: 5, z: 1 },
      { x: 9.9995, y: 5, z: 1 },
      { x: 9.9995, y: 5, z: 0 },
    ],
    vias: [
      { x: 0.0005, y: 5, diameter: 0.3 },
      { x: 9.9995, y: 5, diameter: 0.3 },
    ],
  }

  const [normalized] = normalizeBoundaryAnchoredRoutes([route], boundary)
  expect(normalized!.route![0]).toEqual({ x: 0, y: 5, z: 0 })
  expect(normalized!.route![1]).toEqual({ x: 0, y: 5, z: 1 })
  expect(normalized!.route![2]).toEqual({ x: 10, y: 5, z: 1 })
  expect(normalized!.route![3]).toEqual({ x: 10, y: 5, z: 0 })
  expect(normalized!.vias).toEqual([
    { x: 0, y: 5, diameter: 0.3 },
    { x: 10, y: 5, diameter: 0.3 },
  ])
  expect(() => synchronizeRouteVias(normalized!)).not.toThrow()
})

test("clampRoutePointsToBoundary clamps out-of-bounds via coordinates alongside route points", () => {
  const boundary: BoundaryRect = {
    minX: 0,
    maxX: 10,
    minY: 0,
    maxY: 10,
    width: 10,
    height: 10,
    center: { x: 5, y: 5 },
  }
  const route: HdRoute = {
    connectionName: "net_clamp",
    traceThickness: 0.15,
    viaDiameter: 0.3,
    route: [
      { x: -0.05, y: 5, z: 0 },
      { x: -0.05, y: 5, z: 1 },
      { x: 5, y: 5, z: 1 },
    ],
    vias: [{ x: -0.05, y: 5, diameter: 0.3 }],
  }

  const [clamped] = clampRoutePointsToBoundary([route], boundary)
  expect(clamped!.route![0]).toEqual({ x: 0, y: 5, z: 0 })
  expect(clamped!.route![1]).toEqual({ x: 0, y: 5, z: 1 })
  expect(clamped!.vias).toEqual([{ x: 0, y: 5, diameter: 0.3 }])
})
