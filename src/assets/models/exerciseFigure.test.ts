import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { REGION_IDS } from '@/utils/muscleRegions'

interface Gltf {
  nodes: { name?: string; mesh?: number }[]
  meshes: { primitives: { attributes: Record<string, number> }[] }[]
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number }[]
  bufferViews: { byteOffset?: number; byteStride?: number }[]
}

/** The body's `_MUSCLE_REGION` values, read straight out of the GLB. */
function muscleMap(): number[] {
  const glb = readFileSync(path.resolve(import.meta.dirname, 'exercise-figure.glb'))
  const jsonLength = glb.readUInt32LE(12)
  const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength).toString()) as Gltf
  const bin = glb.subarray(20 + jsonLength + 8)
  const node = gltf.nodes.find((n) => n.name === 'SuperHero_Male')!
  const accessor = gltf.accessors[gltf.meshes[node.mesh!].primitives[0].attributes._MUSCLE_REGION]
  expect(accessor, 'the body carries no _MUSCLE_REGION attribute').toBeDefined()
  expect(accessor.componentType).toBe(5126)
  const start = (gltf.bufferViews[accessor.bufferView].byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  return Array.from({ length: accessor.count }, (_, i) => bin.readFloatLE(start + i * 4))
}

describe('exercise-figure.glb muscle map', () => {
  it('numbers every body vertex with a known region', () => {
    for (const value of muscleMap()) {
      expect(Number.isInteger(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(REGION_IDS.length)
    }
  })

  it('paints every region the app can highlight', () => {
    const map = muscleMap()
    REGION_IDS.forEach((region, index) => {
      const painted = map.filter((value) => value === index + 1).length
      expect(painted, `${region} has no vertices`).toBeGreaterThan(40)
    })
  })
})
