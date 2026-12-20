import { feature } from 'topojson-client'
import type { FeatureCollection, MultiPolygon, Polygon, Feature } from 'geojson'

// natural earth 110m land, via world-atlas. loaded once, shared by the globe + the flat map
let cached: Promise<Feature<Polygon | MultiPolygon>> | null = null

export function loadLand() {
  if (!cached)
    cached = import('world-atlas/land-110m.json').then((m) => {
      const topo = (m.default ?? m) as unknown as Parameters<typeof feature>[0]
      const fc = feature(topo, (topo as unknown as { objects: { land: Parameters<typeof feature>[1] } }).objects.land) as unknown as FeatureCollection<Polygon | MultiPolygon>
      return fc.features[0]
    })
  return cached
}
