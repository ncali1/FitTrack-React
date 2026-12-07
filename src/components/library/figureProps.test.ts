import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { createEquipment } from './figureProps'

/** A stand-in skeleton with just the hand and foot bones the equipment reads, hands at
 *  hip height either side and fingers hanging below them. */
function skeleton() {
  const figure = new THREE.Group()
  for (const [s, x] of [
    ['l', 0.2],
    ['r', -0.2],
  ] as const) {
    const hand = new THREE.Bone()
    hand.name = `hand_${s}`
    hand.position.set(x, 0.95, 0)
    figure.add(hand)
    for (const [finger, z] of [
      ['index', 0.03],
      ['middle', 0],
      ['ring', -0.02],
      ['pinky', -0.04],
    ] as const) {
      let parent: THREE.Object3D = hand
      for (const seg of ['01', '02', '03']) {
        const bone = new THREE.Bone()
        bone.name = `${finger}_${seg}_${s}`
        bone.position.set(0, -0.04, seg === '01' ? z : 0)
        parent.add(bone)
        parent = bone
      }
    }
    for (const seg of ['01', '02']) {
      const thumb = new THREE.Bone()
      thumb.name = `thumb_${seg}_${s}`
      hand.add(thumb)
    }
    const ball = new THREE.Bone()
    ball.name = `ball_${s}`
    ball.position.set(x / 2, 0.02, 0.15)
    figure.add(ball)
  }
  for (const [name, x, y, z] of [
    ['spine_03', 0, 1.3, 0],
    ['neck_01', 0, 1.52, -0.04],
    ['upperarm_l', 0.21, 1.45, -0.06],
    ['upperarm_r', -0.21, 1.45, -0.06],
  ] as const) {
    const b = new THREE.Bone()
    b.name = name
    b.position.set(x, y, z)
    figure.add(b)
  }
  const turntable = new THREE.Group()
  turntable.add(figure)
  const colors = { metal: new THREE.Color('#999'), gear: new THREE.Color('#222') }
  return { figure, turntable, equipment: createEquipment(figure, turntable, colors) }
}

const meshes = (object: THREE.Object3D) => {
  let count = 0
  object.traverse((o) => {
    if (o instanceof THREE.Mesh) count++
  })
  return count
}

describe('createEquipment', () => {
  it('lays a barbell across both hands, centred between them', () => {
    const { turntable, equipment } = skeleton()
    equipment.setUp('barbell', [])
    equipment.update()
    const bar = turntable.children.at(-1)!
    expect(bar.position.x).toBeCloseTo(0, 5)
    expect(bar.position.y).toBeLessThan(0.95)
    // The bar's length (its local Y) runs across the body, from hand to hand.
    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(bar.quaternion)
    expect(Math.abs(axis.x)).toBeCloseTo(1, 5)
  })

  it('rests a racked bar across the upper back or the front of the shoulders, not in the hands', () => {
    const { turntable, equipment } = skeleton()
    equipment.setUp('barbellBack', [])
    equipment.update()
    const back = turntable.children.at(-1)!
    expect(back.position.x).toBeCloseTo(0, 5)
    expect(back.position.y).toBeGreaterThan(1.4)
    expect(back.position.z).toBeLessThan(-0.1)

    equipment.setUp('barbellFront', [])
    equipment.update()
    const front = turntable.children.at(-1)!
    expect(front.position.z).toBeGreaterThan(0.05)
    expect(Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(front.quaternion).x)).toBeCloseTo(1, 5)
  })

  it('cups a single dumbbell between both hands', () => {
    const { turntable, equipment } = skeleton()
    equipment.setUp('dumbbellBoth', [])
    equipment.update()
    expect(turntable.children.slice(2)).toHaveLength(1)
    expect(turntable.children.at(-1)!.position.x).toBeCloseTo(0, 5)
  })

  it('closes the hands round a held weight and opens them again without one', () => {
    const { figure, equipment } = skeleton()
    const knuckle = figure.getObjectByName('middle_01_l')!
    const open = knuckle.quaternion.clone()
    equipment.setUp('dumbbells', [])
    expect(knuckle.quaternion.angleTo(open)).toBeGreaterThan(1)
    equipment.setUp(undefined, [])
    expect(knuckle.quaternion.angleTo(open)).toBeCloseTo(0, 6)
  })

  it('puts one dumbbell in each hand, or only the right for single-arm work', () => {
    const { turntable, equipment } = skeleton()
    equipment.setUp('dumbbells', [])
    equipment.update()
    const pair = turntable.children.slice(2)
    expect(pair).toHaveLength(2)
    expect(Math.sign(pair[0].position.x)).not.toBe(Math.sign(pair[1].position.x))

    equipment.setUp('dumbbellR', [])
    equipment.update()
    const single = turntable.children.slice(2)
    expect(single).toHaveLength(1)
    expect(single[0].position.x).toBeLessThan(0)
  })

  it('builds fixed equipment once and clears it when the movement changes', () => {
    const { turntable, equipment } = skeleton()
    const fixed = turntable.children[1]
    equipment.setUp(undefined, [{ kind: 'bench', z: 0, length: 1.2, height: 0.44 }])
    const benchMeshes = meshes(fixed)
    expect(benchMeshes).toBeGreaterThan(0)
    const bench = fixed.children[0]
    equipment.setUp(undefined, [{ kind: 'bench', z: 0, length: 1.2, height: 0.44 }])
    expect(fixed.children[0]).toBe(bench)

    equipment.setUp(undefined, [])
    expect(meshes(fixed)).toBe(0)
  })

  it('rides a leg-press sled on the balls of the feet', () => {
    const { figure, turntable, equipment } = skeleton()
    equipment.setUp(undefined, [{ kind: 'sled', tilt: -0.7 }])
    equipment.update()
    const sled = turntable.children.at(-1)!
    const before = sled.position.z
    for (const s of ['l', 'r']) figure.getObjectByName(`ball_${s}`)!.position.z += 0.3
    equipment.update()
    expect(sled.position.z - before).toBeCloseTo(0.3, 5)
  })

  it('stretches a cable bar to the hands and runs its cable up to the pulley', () => {
    const { turntable, equipment } = skeleton()
    equipment.setUp('cableBar', [], { to: [0, 2.2, 0.5] })
    equipment.update()
    const bar = turntable.children.find((c) => c instanceof THREE.Group && c.scale.y !== 1)!
    // Hands 0.4 apart, plus a little bar beyond each.
    expect(bar.scale.y).toBeCloseTo(0.4 + 0.16, 2)
    const cable = turntable.children.find((c) => c instanceof THREE.Mesh && c.scale.y > 1)!
    const top = new THREE.Vector3(0, 0.5, 0).applyQuaternion(cable.quaternion).multiplyScalar(cable.scale.y).add(cable.position)
    expect(top.distanceTo(new THREE.Vector3(0, 2.2, 0.5))).toBeLessThan(1e-6)
    expect(meshes(turntable.children[1])).toBeGreaterThan(0) // the pulley
  })

  it('gives each hand its own cable when they split', () => {
    const { turntable, equipment } = skeleton()
    equipment.setUp('handles', [], { to: [1, 2, 0], split: true })
    equipment.update()
    const cables = turntable.children.filter((c) => c instanceof THREE.Mesh)
    expect(cables).toHaveLength(2)
    expect(Math.sign(cables[0].position.x)).not.toBe(Math.sign(cables[1].position.x))
  })

  it('rolls an ab wheel between the hands', () => {
    const { turntable, equipment } = skeleton()
    equipment.setUp('abWheel', [])
    equipment.update()
    expect(turntable.children.at(-1)!.position.x).toBeCloseTo(0, 5)
  })

  it('puts the hands either side of a racked bar, and only a racked one', () => {
    const { turntable, equipment } = skeleton()
    equipment.setUp('barbellBack', [])
    equipment.update()
    const bar = turntable.children.at(-1)!.position
    const grips = equipment.rackGrips()!
    expect(grips.fist).toBe(true)
    expect(grips.hands.left.at[0]).toBeGreaterThan(0.3)
    expect(grips.hands.right.at[0]).toBeLessThan(-0.3)
    expect(grips.hands.left.at[1]).toBeCloseTo(bar.y, 5)

    equipment.setUp('barbell', [])
    equipment.update()
    expect(equipment.rackGrips()).toBeNull()
  })
})

