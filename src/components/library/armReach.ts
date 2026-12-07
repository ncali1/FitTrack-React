import * as THREE from 'three'
import type { HandTargets, Pose } from '@/utils/exercisePoses'

const SIDES = [
  ['l', 'left'],
  ['r', 'right'],
] as const

/** Solver passes per arm per frame, and the miss (figure units) that counts as on target. */
const MAX_PASSES = 8
const CLOSE_ENOUGH = 0.002

interface ArmBones {
  upper: THREE.Bone
  lower: THREE.Bone
  hand: THREE.Bone
  /** The middle finger's joints; the centre of the closed fist is their average. */
  middle: THREE.Bone[]
  /** Knuckles either side of the palm: a handle runs from one to the other. */
  index: THREE.Bone
  pinky: THREE.Bone
}

function bone(figure: THREE.Object3D, name: string): THREE.Bone {
  const found = figure.getObjectByName(name)
  if (!(found instanceof THREE.Bone)) throw new Error(`Character is missing bone ${name}`)
  return found
}

/**
 * Puts the figure's hands on fixed points: a pull-up bar, a dip station, the straight
 * up-and-down path of a press. Blending joint angles between two keyframes can't do that,
 * since the hand sweeps an arc and drifts off the bar or toward the face mid-rep, so each
 * frame the arm is solved as two bones (upper arm, forearm) to reach the point, the elbow
 * bending toward the movement's `pole`. Each bone turns by the smallest rotation that
 * aims it, so the forearm's twist and the wrist keep their keyframed angles.
 */
export function createArmReach(figure: THREE.Object3D, turntable: THREE.Object3D) {
  const arms = Object.fromEntries(
    SIDES.map(([s]) => [
      s,
      {
        upper: bone(figure, `upperarm_${s}`),
        lower: bone(figure, `lowerarm_${s}`),
        hand: bone(figure, `hand_${s}`),
        middle: ['01', '02', '03'].map((seg) => bone(figure, `middle_${seg}_${s}`)),
        index: bone(figure, `index_01_${s}`),
        pinky: bone(figure, `pinky_01_${s}`),
      },
    ])
  ) as Record<'l' | 'r', ArmBones>

  const shoulder = new THREE.Vector3()
  const elbow = new THREE.Vector3()
  const wrist = new THREE.Vector3()
  const anchor = new THREE.Vector3()
  const goal = new THREE.Vector3()
  const toGoal = new THREE.Vector3()
  const bend = new THREE.Vector3()
  const newElbow = new THREE.Vector3()
  const from = new THREE.Vector3()
  const to = new THREE.Vector3()
  const scratch = new THREE.Vector3()
  const turn = new THREE.Quaternion()
  const world = new THREE.Quaternion()
  const parent = new THREE.Quaternion()
  const tableQuat = new THREE.Quaternion()

  /** Turns `b` in world space by `q`, keeping its parent where it is. */
  const rotateWorld = (b: THREE.Bone, q: THREE.Quaternion) => {
    b.getWorldQuaternion(world)
    b.parent!.getWorldQuaternion(parent)
    b.quaternion.copy(parent.invert().multiply(q.multiply(world)))
    b.updateMatrixWorld(true)
  }

  /** Where the hand's reach is measured from: the closed fist's centre, or the wrist. */
  const anchorOf = (arm: ArmBones, fist: boolean, out: THREE.Vector3) => {
    if (!fist) return arm.hand.getWorldPosition(out)
    out.set(0, 0, 0)
    for (const b of arm.middle) out.add(b.getWorldPosition(scratch))
    return out.divideScalar(arm.middle.length)
  }

  const solve = (arm: ArmBones, target: THREE.Vector3, pole: THREE.Vector3, fist: boolean) => {
    // Repeated until it lands: the fist sits off the wrist, so where the wrist must go
    // shifts as the arm turns.
    for (let pass = 0; pass < MAX_PASSES; pass++) {
      arm.upper.getWorldPosition(shoulder)
      arm.lower.getWorldPosition(elbow)
      arm.hand.getWorldPosition(wrist)
      anchorOf(arm, fist, anchor)
      if (anchor.distanceToSquared(target) < CLOSE_ENOUGH ** 2) return
      goal.copy(target).sub(anchor).add(wrist)

      const upperLength = shoulder.distanceTo(elbow)
      const foreLength = elbow.distanceTo(wrist)
      toGoal.subVectors(goal, shoulder)
      const reach = THREE.MathUtils.clamp(toGoal.length(), Math.abs(upperLength - foreLength) + 1e-4, upperLength + foreLength - 1e-4)
      toGoal.normalize()
      // The elbow bends toward the pole, square to the shoulder → wrist line.
      bend.copy(pole).addScaledVector(toGoal, -pole.dot(toGoal))
      if (bend.lengthSq() < 1e-8) bend.subVectors(elbow, shoulder).addScaledVector(toGoal, -scratch.subVectors(elbow, shoulder).dot(toGoal))
      bend.normalize()
      const cos = (upperLength ** 2 + reach ** 2 - foreLength ** 2) / (2 * upperLength * reach)
      const angle = Math.acos(THREE.MathUtils.clamp(cos, -1, 1))
      newElbow
        .copy(shoulder)
        .addScaledVector(toGoal, upperLength * Math.cos(angle))
        .addScaledVector(bend, upperLength * Math.sin(angle))

      rotateWorld(arm.upper, turn.setFromUnitVectors(from.subVectors(elbow, shoulder).normalize(), to.subVectors(newElbow, shoulder).normalize()))
      arm.hand.getWorldPosition(wrist)
      goal.copy(shoulder).addScaledVector(toGoal, reach)
      rotateWorld(arm.lower, turn.setFromUnitVectors(from.subVectors(wrist, newElbow).normalize(), to.subVectors(goal, newElbow).normalize()))
    }
  }

  /** Turns the forearm about its own length until the palm's knuckle line — the way a
   *  held handle runs — lies as close to `dir` as it can, whichever way round. */
  const twist = (arm: ArmBones, dir: THREE.Vector3) => {
    arm.lower.getWorldPosition(elbow)
    arm.hand.getWorldPosition(wrist)
    const axis = toGoal.subVectors(wrist, elbow).normalize()
    arm.index.getWorldPosition(from)
    from.sub(arm.pinky.getWorldPosition(scratch))
    from.addScaledVector(axis, -from.dot(axis))
    to.copy(dir).addScaledVector(axis, -dir.dot(axis))
    if (from.lengthSq() < 1e-8 || to.lengthSq() < 1e-8) return
    from.normalize()
    to.normalize()
    let angle = Math.atan2(bend.crossVectors(from, to).dot(axis), from.dot(to))
    // A dumbbell is the same either way round: take the shorter turn.
    if (angle > Math.PI / 2) angle -= Math.PI
    else if (angle < -Math.PI / 2) angle += Math.PI
    rotateWorld(arm.lower, turn.setFromAxisAngle(axis, angle))
  }

  const target = new THREE.Vector3()
  const pole = new THREE.Vector3()
  return {
    /** After the keyframed pose is applied: moves both hands onto their targets
     *  (turntable space). `fist` aims the closed hand's centre, otherwise the wrist. */
    reach(hands: HandTargets, fist: boolean) {
      figure.updateMatrixWorld(true)
      turntable.getWorldQuaternion(tableQuat)
      for (const [s, side] of SIDES) {
        turntable.localToWorld(target.fromArray(hands[side].at))
        pole.fromArray(hands[side].pole).applyQuaternion(tableQuat).normalize()
        solve(arms[s], target, pole, fist)
      }
    },
    /** Turns each forearm so the hand's handle runs along `handles` (turntable space). */
    turn(handles: NonNullable<Pose['handles']>) {
      figure.updateMatrixWorld(true)
      turntable.getWorldQuaternion(tableQuat)
      for (const [s, side] of SIDES) twist(arms[s], target.fromArray(handles[side]).applyQuaternion(tableQuat))
    },
  }
}
