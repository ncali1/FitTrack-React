/**
 * How the 3D exercise preview's character model (src/assets/models/exercise-figure.glb,
 * an Unreal-style skeleton) maps onto the pose data in exercisePoses and onto the muscle
 * regions it highlights. Kept free of three.js so the mapping can be unit-tested.
 */
import type { Joint } from './exercisePoses'

/** The model bone each pose joint drives. Bones in between (spine_02, clavicles,
 *  fingers) keep their rest pose and simply follow along; figureProps curls the fingers
 *  into a grip separately. */
export const BONE_FOR_JOINT: Record<Joint, string> = {
  spine: 'spine_01',
  chest: 'spine_03',
  shoulderL: 'upperarm_l',
  elbowL: 'lowerarm_l',
  wristL: 'hand_l',
  shoulderR: 'upperarm_r',
  elbowR: 'lowerarm_r',
  wristR: 'hand_r',
  hipL: 'thigh_l',
  kneeL: 'calf_l',
  ankleL: 'foot_l',
  hipR: 'thigh_r',
  kneeR: 'calf_r',
  ankleR: 'foot_r',
}

/** Joints in parent-before-child order, so each bone is posed after the bones it hangs from. */
export const JOINT_ORDER: Joint[] = [
  'spine',
  'chest',
  'shoulderL',
  'elbowL',
  'wristL',
  'shoulderR',
  'elbowR',
  'wristR',
  'hipL',
  'kneeL',
  'ankleL',
  'hipR',
  'kneeR',
  'ankleR',
]

/** The joint whose world rotation a joint's rotation is relative to — matching the pose
 *  data's rig, where the upper back bends on the lower, the arms hang from the upper back
 *  and the legs from the hips. */
export const PARENT_JOINT: Partial<Record<Joint, Joint>> = {
  chest: 'spine',
  shoulderL: 'chest',
  shoulderR: 'chest',
  elbowL: 'shoulderL',
  elbowR: 'shoulderR',
  wristL: 'elbowL',
  wristR: 'elbowR',
  kneeL: 'hipL',
  kneeR: 'hipR',
  ankleL: 'kneeL',
  ankleR: 'kneeR',
}
