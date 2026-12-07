import { describe, it, expect } from 'vitest'
import { JOINTS, peakSeconds, poseAt, repSeconds, stagingFor, viewAngle } from './exercisePoses'
import type { FigurePose } from './exercisePoses'
import type { Rotation } from './exercisePoses'
import type { MovementPattern } from './muscleRegions'

const closeTo = ([x, y, z]: Rotation) => [expect.closeTo(x, 6), expect.closeTo(y, 6), expect.closeTo(z, 6)]

describe('exercisePoses', () => {
  const PATTERNS: MovementPattern[] = [
    'press',
    'row',
    'raise',
    'curl',
    'bob',
    'lean',
    'bridge',
    'rise',
    'twist',
    'plank',
    'sidePlank',
    'rollout',
    'deadBug',
    'carry',
    'crunch',
  ]

  it('moves the figure in every pattern', () => {
    for (const pattern of PATTERNS) {
      const start = poseAt(pattern, 0)
      const peak = poseAt(pattern, peakSeconds(pattern))
      const moved = JOINTS.some((joint) => {
        const a = start.joints[joint] ?? [0, 0, 0]
        const b = peak.joints[joint] ?? [0, 0, 0]
        return a.some((value, axis) => Math.abs(value - b[axis]) > 0.02)
      })
      expect(moved, pattern).toBe(true)
    }
  })

  it('lays the bridge flat on the floor and views it from the side', () => {
    expect(poseAt('bridge', 0).root!.pitch).toBeCloseTo(-Math.PI / 2)
    expect(viewAngle('bridge')).toBeGreaterThan(viewAngle('curl'))
  })

  it('lifts the heels in a calf raise by turning the ankles', () => {
    expect(poseAt('rise', 0).joints.ankleL).toEqual(closeTo([0, 0, 0]))
    expect(poseAt('rise', peakSeconds('rise')).joints.ankleL![0]).toBeGreaterThan(0)
    expect(poseAt('rise', peakSeconds('rise')).root!.y).toBeGreaterThan(0)
  })

  it('holds planks nearly still, tipped just off the floor', () => {
    expect(poseAt('plank', 0).root!.pitch).toBeCloseTo(Math.PI / 2 - 0.09)
    expect(poseAt('sidePlank', 0).root!.roll).toBeCloseTo(Math.PI / 2 - 0.27)
    expect(Math.abs(poseAt('plank', 0).root!.pitch! - poseAt('plank', peakSeconds('plank')).root!.pitch!)).toBeLessThan(0.05)
  })

  it('swaps the reaching arm and low leg between sides in a dead bug', () => {
    const start = poseAt('deadBug', 0).joints
    const peak = poseAt('deadBug', peakSeconds('deadBug')).joints
    expect(start.shoulderR).toEqual(closeTo(peak.shoulderL!))
    expect(start.hipL).toEqual(closeTo(peak.hipR!))
  })

  it('turns the torso from one side to the other in a twist', () => {
    expect(poseAt('twist', 0).joints.spine![1]).toBeCloseTo(-poseAt('twist', peakSeconds('twist')).joints.spine![1])
  })

  it('starts a rep at the start pose and reaches the end pose halfway through', () => {
    expect(poseAt('curl', 0)!.joints.elbowL).toEqual(closeTo([-0.15, 0, 0]))
    expect(poseAt('curl', peakSeconds('curl'))!.joints.elbowL).toEqual(closeTo([-2.3, 0, 0]))
  })

  it('loops back to the start pose after one full rep', () => {
    const rep = repSeconds('press')
    expect(poseAt('press', rep)!.joints.shoulderL).toEqual(closeTo(poseAt('press', 0)!.joints.shoulderL!))
    expect(poseAt('press', rep * 3.25)!.joints.elbowL).toEqual(closeTo(poseAt('press', rep * 0.25)!.joints.elbowL!))
  })

  it('mirrors sideways rotations onto the right side', () => {
    const peak = poseAt('raise', peakSeconds('raise'))!
    expect(peak.joints.shoulderL![2]).toBeCloseTo(Math.PI / 2)
    expect(peak.joints.shoulderR![2]).toBeCloseTo(-Math.PI / 2)
  })

  it('treats a joint missing from one keyframe as at rest', () => {
    // The squat's start pose leaves the hips at rest; the end pose bends them.
    expect(poseAt('bob', 0)!.joints.hipL).toEqual(closeTo([0, 0, 0]))
    expect(poseAt('bob', peakSeconds('bob'))!.joints.hipL).toEqual(closeTo([-1.3, 0, 0]))
  })

  it('moves the whole body only for movements that need it', () => {
    expect(poseAt('bob', peakSeconds('bob'))!.root).toEqual({ x: 0, y: expect.closeTo(-0.35, 6), z: expect.closeTo(-0.3, 6), pitch: 0, roll: 0 })
    expect(poseAt('curl', peakSeconds('curl'))!.root).toEqual({ x: 0, y: 0, z: 0, pitch: 0, roll: 0 })
  })

  it('eases between the ends, never overshooting them', () => {
    const rep = peakSeconds('curl') * 2
    for (let s = 0; s <= rep; s += rep / 40) {
      const [x] = poseAt('curl', s)!.joints.elbowL!
      expect(x).toBeLessThanOrEqual(-0.15 + 1e-9)
      expect(x).toBeGreaterThanOrEqual(-2.3 - 1e-9)
    }
  })

  it('holds the standing pose completely still, so only the turntable moves', () => {
    for (const seconds of [0, 1, peakSeconds('stand'), 3.3]) {
      const pose = poseAt('stand', seconds)
      expect(pose.joints).toEqual({})
      expect(Object.values(pose.root!).every((v) => v === 0)).toBe(true)
    }
  })

  /** Where a leg's ankle ends up (side view), from the pose — forward kinematics. */
  const ankleAt = (pattern: FigurePose, seconds: number, side: 'L' | 'R') => {
    const pose = poseAt(pattern, seconds)
    const thigh = -pose.joints[`hip${side}`]![0]
    const shin = thigh - pose.joints[`knee${side}`]![0]
    const foot = shin - pose.joints[`ankle${side}`]![0]
    return {
      y: 0.971 + pose.root!.y! - 0.429 * Math.cos(thigh) - 0.456 * Math.cos(shin),
      z: pose.root!.z! + 0.429 * Math.sin(thigh) + 0.456 * Math.sin(shin),
      foot,
    }
  }

  it('keeps planted feet still and flat as the hips move', () => {
    const PLANTED = [
      'backSquat',
      'frontSquat',
      'gobletSquat',
      'goodMorning',
      'deadlift',
      'romanianDeadlift',
      'barbellRow',
      'walkingLunge',
      'bulgarianSplitSquat',
      'singleArmRow',
      'rearDeltFly',
      'facePull',
      'cableFly',
      'cableCurl',
      'tricepPushdown',
    ] as const
    for (const pattern of PLANTED) {
      const start = ankleAt(pattern, 0, 'L')
      for (let s = 0; s < repSeconds(pattern); s += 0.2) {
        const now = ankleAt(pattern, s, 'L')
        expect(now.y, pattern).toBeCloseTo(start.y, 3)
        expect(now.z, pattern).toBeCloseTo(start.z, 3)
        expect(now.foot, pattern).toBeCloseTo(0, 6)
      }
    }
  })

  it('bends the knees forward, not backward, when the hips drop', () => {
    const bottom = poseAt('backSquat', peakSeconds('backSquat'))
    expect(bottom.joints.kneeL![0]).toBeGreaterThan(1.2)
    expect(bottom.joints.hipL![0]).toBeLessThan(-1)
  })

  it('pauses at each end of the rep and lifts quicker than it lowers', () => {
    const rep = repSeconds('barbellCurl')
    const peak = peakSeconds('barbellCurl')
    expect(peak).toBeLessThan(rep / 2)
    expect(poseAt('barbellCurl', peak - rep * 0.03).joints.elbowL).toEqual(poseAt('barbellCurl', peak + rep * 0.03).joints.elbowL)
    expect(poseAt('barbellCurl', rep * 0.98).joints.elbowL).toEqual(closeTo(poseAt('barbellCurl', 0).joints.elbowL!))
    // A press starts at the top, so its lift is the way back.
    expect(peakSeconds('benchPress')).toBeGreaterThan(repSeconds('benchPress') / 2)
  })

  it('stages each lift with its own equipment', () => {
    expect(stagingFor('benchPress')).toMatchObject({ hold: 'barbell', props: [{ kind: 'bench' }] })
    expect(stagingFor('dumbbellCurl').hold).toBe('dumbbells')
    expect(stagingFor('pullUp').props).toEqual([expect.objectContaining({ kind: 'bar' })])
    expect(stagingFor('plank')).toMatchObject({ hold: undefined, props: [] })
  })

  it('pulls the camera back for movements that hang from a bar overhead', () => {
    expect(stagingFor('pullUp').frame.distance).toBeGreaterThan(stagingFor('barbellCurl').frame.distance)
    expect(stagingFor('pullUp').frame.y).toBeGreaterThan(stagingFor('barbellCurl').frame.y)
  })

  it('keeps the hands on the bar for the whole of a pull-up, chin-up and dip', () => {
    for (const move of ['pullUp', 'chinUp', 'hangingLegRaise', 'dip'] as const) {
      const bars = stagingFor(move).props
      const barY = bars[0].kind === 'bar' || bars[0].kind === 'parallelBars' ? bars[0].y : NaN
      for (let s = 0; s < repSeconds(move); s += 0.2) {
        const { hands, root } = poseAt(move, s)
        expect(hands, move).toBeDefined()
        expect(hands!.left.at[1]).toBeCloseTo(barY, 5)
        expect(hands!.right.at).toEqual([-hands!.left.at[0], hands!.left.at[1], hands!.left.at[2]])
        // The body is what moves, not the hands.
        expect(hands!.left.at).toEqual(poseAt(move, 0).hands!.left.at)
        expect(root).toBeDefined()
      }
    }
  })

  it('presses dumbbells straight up from beside the chest, handles square across the body', () => {
    const bottom = poseAt('dumbbellBenchPress', peakSeconds('dumbbellBenchPress'))
    const top = poseAt('dumbbellBenchPress', 0)
    expect(top.hands!.left.at[1] - bottom.hands!.left.at[1]).toBeGreaterThan(0.3)
    // Beside the chest at the bottom, not up by the face: within a hand's width along the body.
    expect(Math.abs(top.hands!.left.at[2] - bottom.hands!.left.at[2])).toBeLessThan(0.15)
    for (const move of ['dumbbellBenchPress', 'inclinePress', 'dumbbellShoulderPress'] as const) {
      expect(poseAt(move, 0).handles?.left).toEqual([1, 0, 0])
    }
    expect(poseAt('dumbbellFly', 0).handles?.left).toEqual([0, 0, 1])
  })

  it('leaves the hands to the keyframes when nothing pins them', () => {
    expect(poseAt('dumbbellCurl', 0.5).hands).toBeUndefined()
    expect(poseAt('stand', 0).handles).toBeUndefined()
  })

  it('lifts a deadlift from the floor and rows one arm while the other stays braced', () => {
    // The plates (radius 0.19) start on the floor.
    expect(poseAt('deadlift', 0).hands!.left.at[1]).toBeCloseTo(0.2, 2)
    const start = poseAt('singleArmRow', 0).hands!
    const top = poseAt('singleArmRow', peakSeconds('singleArmRow')).hands!
    expect(top.left.at).toEqual(start.left.at)
    expect(top.right.at[1] - start.right.at[1]).toBeGreaterThan(0.3)
  })

  it('hangs cable work from a pulley', () => {
    expect(stagingFor('latPulldown')).toMatchObject({ hold: 'cableBar', cable: { to: [0, expect.any(Number), expect.any(Number)] } })
    expect(stagingFor('cableFly').cable?.split).toBe(true)
    expect(stagingFor('benchPress').cable).toBeUndefined()
  })
})

