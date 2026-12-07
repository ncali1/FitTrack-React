import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { createArmReach } from './armReach'
import type { HandTargets } from '@/utils/exercisePoses'

/** A stand-in skeleton with just the arm bones the solver reads: arms hanging straight
 *  down from the shoulders, a short middle finger and knuckles either side of the palm. */
function skeleton() {
  const figure = new THREE.Group()
  for (const [s, x] of [
    ['l', 0.2],
    ['r', -0.2],
  ] as const) {
    const chain = (parent: THREE.Object3D, name: string, position: [number, number, number]) => {
      const b = new THREE.Bone()
      b.name = name
      b.position.set(...position)
      parent.add(b)
      return b
    }
    const upper = chain(figure, `upperarm_${s}`, [x, 1.45, 0])
    const lower = chain(upper, `lowerarm_${s}`, [0, -0.25, 0])
    const hand = chain(lower, `hand_${s}`, [0, -0.24, 0])
    let finger: THREE.Bone = hand
    for (const seg of ['01', '02', '03']) finger = chain(finger, `middle_${seg}_${s}`, [0, -0.04, 0])
    chain(hand, `index_01_${s}`, [0, -0.08, 0.03])
    chain(hand, `pinky_01_${s}`, [0, -0.08, -0.03])
  }
  const turntable = new THREE.Group()
  turntable.add(figure)
  turntable.rotation.y = 0.7
  turntable.updateMatrixWorld(true)
  return { figure, turntable, arms: createArmReach(figure, turntable) }
}

const local = (turntable: THREE.Object3D, object: THREE.Object3D) => turntable.worldToLocal(object.getWorldPosition(new THREE.Vector3()))

const fist = (figure: THREE.Object3D, turntable: THREE.Object3D, s: string) => {
  const sum = new THREE.Vector3()
  for (const seg of ['01', '02', '03']) sum.add(local(turntable, figure.getObjectByName(`middle_${seg}_${s}`)!))
  return sum.divideScalar(3)
}

const targets = (at: [number, number, number], pole: [number, number, number]): HandTargets => ({
  left: { at, pole },
  right: { at: [-at[0], at[1], at[2]], pole: [-pole[0], pole[1], pole[2]] },
})

describe('createArmReach', () => {
  it('puts each closed fist on its target, on a turned turntable', () => {
    const { figure, turntable, arms } = skeleton()
    arms.reach(targets([0.35, 1.7, 0.2], [1, -0.5, 0]), true)
    figure.updateMatrixWorld(true)
    expect(fist(figure, turntable, 'l').distanceTo(new THREE.Vector3(0.35, 1.7, 0.2))).toBeLessThan(0.005)
    expect(fist(figure, turntable, 'r').distanceTo(new THREE.Vector3(-0.35, 1.7, 0.2))).toBeLessThan(0.005)
  })

  it('aims the wrist instead when the hand holds nothing', () => {
    const { figure, turntable, arms } = skeleton()
    arms.reach(targets([0.3, 1.1, 0.3], [0, -0.3, -1]), false)
    figure.updateMatrixWorld(true)
    expect(local(turntable, figure.getObjectByName('hand_l')!).distanceTo(new THREE.Vector3(0.3, 1.1, 0.3))).toBeLessThan(0.005)
  })

  it('bends the elbow toward the pole', () => {
    const { figure, turntable, arms } = skeleton()
    arms.reach(targets([0.2, 1.45, 0.3], [1, 0, 0]), false)
    figure.updateMatrixWorld(true)
    expect(local(turntable, figure.getObjectByName('lowerarm_l')!).x).toBeGreaterThan(0.3)
  })

  it('reaches as far as it can toward a target out of reach, arm straight', () => {
    const { figure, turntable, arms } = skeleton()
    arms.reach(targets([0.2, 3, 0], [1, 0, 0]), false)
    figure.updateMatrixWorld(true)
    const wrist = local(turntable, figure.getObjectByName('hand_l')!)
    expect(wrist.y).toBeCloseTo(1.45 + 0.49, 2)
  })

  it('twists the forearm so the handle runs the asked way, without moving the wrist', () => {
    const { figure, turntable, arms } = skeleton()
    const wrist = local(turntable, figure.getObjectByName('hand_l')!)
    arms.turn({ left: [1, 0, 0], right: [-1, 0, 0] })
    figure.updateMatrixWorld(true)
    const across = local(turntable, figure.getObjectByName('index_01_l')!).sub(local(turntable, figure.getObjectByName('pinky_01_l')!)).normalize()
    expect(Math.abs(across.x)).toBeCloseTo(1, 4)
    expect(local(turntable, figure.getObjectByName('hand_l')!).distanceTo(wrist)).toBeLessThan(1e-6)
  })
})
