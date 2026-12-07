import { describe, it, expect } from 'vitest'
import { BONE_FOR_JOINT, JOINT_ORDER, PARENT_JOINT } from './figureRig'
import { JOINTS } from './exercisePoses'

describe('figureRig', () => {
  it('drives a bone for every pose joint, posing parents before children', () => {
    expect(new Set(JOINT_ORDER)).toEqual(new Set(JOINTS))
    for (const joint of JOINTS) expect(BONE_FOR_JOINT[joint]).toBeTruthy()
    for (const [child, parent] of Object.entries(PARENT_JOINT)) {
      expect(JOINT_ORDER.indexOf(parent)).toBeLessThan(JOINT_ORDER.indexOf(child as (typeof JOINTS)[number]))
    }
  })
})
