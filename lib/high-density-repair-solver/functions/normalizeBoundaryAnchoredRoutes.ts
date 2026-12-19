import type { BoundaryRect, HdRoute, RoutePoint } from "../shared/types"

const BOUNDARY_ENDPOINT_SNAP_TOLERANCE = 1e-3

const snapPointToBoundary = (
  point: RoutePoint,
  boundary: BoundaryRect,
): RoutePoint => {
  const nextPoint = { ...point }

  if (
    Math.abs(nextPoint.x - boundary.minX) <= BOUNDARY_ENDPOINT_SNAP_TOLERANCE
  ) {
    nextPoint.x = boundary.minX
  } else if (
    Math.abs(nextPoint.x - boundary.maxX) <= BOUNDARY_ENDPOINT_SNAP_TOLERANCE
  ) {
    nextPoint.x = boundary.maxX
  }

  if (
    Math.abs(nextPoint.y - boundary.minY) <= BOUNDARY_ENDPOINT_SNAP_TOLERANCE
  ) {
    nextPoint.y = boundary.minY
  } else if (
    Math.abs(nextPoint.y - boundary.maxY) <= BOUNDARY_ENDPOINT_SNAP_TOLERANCE
  ) {
    nextPoint.y = boundary.maxY
  }

  return nextPoint
}

export const normalizeBoundaryAnchoredRoutes = (
  routes: HdRoute[],
  boundary: BoundaryRect,
): HdRoute[] =>
  routes.map((route) => {
    const points = route.route ?? []
    if (points.length === 0) return route

    const originalStart = points[0]!
    const snappedStart = snapPointToBoundary(originalStart, boundary)
    const originalEnd = points[points.length - 1]!
    const snappedEnd = snapPointToBoundary(originalEnd, boundary)

    let leadingCoincidentEnd = 0
    while (
      leadingCoincidentEnd + 1 < points.length &&
      points[leadingCoincidentEnd + 1]!.x === originalStart.x &&
      points[leadingCoincidentEnd + 1]!.y === originalStart.y
    ) {
      leadingCoincidentEnd += 1
    }

    let trailingCoincidentStart = points.length - 1
    while (
      trailingCoincidentStart - 1 >= 0 &&
      points[trailingCoincidentStart - 1]!.x === originalEnd.x &&
      points[trailingCoincidentStart - 1]!.y === originalEnd.y
    ) {
      trailingCoincidentStart -= 1
    }

    const nextPoints = points.map((point, index) => {
      if (index <= leadingCoincidentEnd) {
        return { ...point, x: snappedStart.x, y: snappedStart.y }
      }
      if (index >= trailingCoincidentStart) {
        return { ...point, x: snappedEnd.x, y: snappedEnd.y }
      }
      return point
    })

    const startMoved =
      snappedStart.x !== originalStart.x || snappedStart.y !== originalStart.y
    const endMoved =
      snappedEnd.x !== originalEnd.x || snappedEnd.y !== originalEnd.y
    const nextVias =
      route.vias && (startMoved || endMoved)
        ? route.vias.map((via) => {
            if (
              startMoved &&
              via.x === originalStart.x &&
              via.y === originalStart.y
            ) {
              return { ...via, x: snappedStart.x, y: snappedStart.y }
            }
            if (
              endMoved &&
              via.x === originalEnd.x &&
              via.y === originalEnd.y
            ) {
              return { ...via, x: snappedEnd.x, y: snappedEnd.y }
            }
            return via
          })
        : route.vias

    return {
      ...route,
      route: nextPoints,
      ...(nextVias !== undefined ? { vias: nextVias } : {}),
    }
  })
