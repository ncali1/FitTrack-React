import * as THREE from 'three'
import { REGION_IDS, activeRegionsFor } from '@/utils/muscleRegions'
import type { RegionId } from '@/utils/muscleRegions'
import { poseAt, stagingFor, viewAngle } from '@/utils/exercisePoses'
import type { Frame } from '@/utils/exercisePoses'
import type { FigurePose, Joint } from '@/utils/exercisePoses'
import { BONE_FOR_JOINT, JOINT_ORDER, PARENT_JOINT } from '@/utils/figureRig'
import { createArmReach } from './armReach'
import { createEquipment } from './figureProps'
import type { Equipment } from './figureProps'

/** Reads a theme colour token — WebGL materials can't use Tailwind classes. */
function themeColor(token: string): THREE.Color {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  return new THREE.Color(value || 'grey')
}

/** Turns the model's T-pose arms (pointing out along ±X) down to hang at its sides —
 *  the rest pose the keyframes in exercisePoses are written against. */
const ARMS_DOWN: Partial<Record<Joint, THREE.Quaternion>> = {
  shoulderL: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2),
  elbowL: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2),
  shoulderR: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2),
  elbowR: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2),
  wristL: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2),
  wristR: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2),
}

/**
 * Paints each vertex of the character by the muscle region it belongs to, so the
 * targeted muscles show in the highlight colour and move with the skin. The regions are
 * stored in the model itself (`_MUSCLE_REGION`, painted to anatomy in Blender by
 * scripts/paint-muscle-map.py) rather than worked out from the skeleton here, which could
 * only cut the body into bands along each bone.
 */
function paintMuscles(mesh: THREE.SkinnedMesh, active: Set<RegionId>, body: THREE.Color, muscle: THREE.Color) {
  const { geometry } = mesh
  const count = geometry.getAttribute('position').count
  // GLTFLoader lower-cases custom attribute names.
  const regions = geometry.getAttribute('_muscle_region')
  if (!regions) console.error('Failed to find the muscle map in the 3D character; showing no highlight')
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const region = regions ? REGION_IDS[Math.round(regions.getX(i)) - 1] : undefined
    const color = region && active.has(region) ? muscle : body
    color.toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

/** A lit stage with the exercise character on a turntable, ready to pose and render. */
export interface FigureStage {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  setAspect: (aspect: number) => void
  /** Puts the loaded character on the stage with `targetMuscleGroups` painted on. */
  addFigure: (model: THREE.Object3D, targetMuscleGroups: string[]) => void
  /** Poses the character `seconds` into the rep; `sway` turns the turntable to show the back. */
  pose: (pattern: FigurePose, seconds: number, sway: boolean) => void
  dispose: () => void
}

/**
 * Builds the scene shared by the live 3D preview and the Library grid's still snapshots,
 * so both show the same lighting, framing and muscle colours. Each movement is two
 * keyframes in utils/exercisePoses, retargeted onto the model's bones on every `pose`.
 */
export function createFigureStage(): FigureStage {
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222233, 1.6))
  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(-2, 4, 3)
  scene.add(key)

  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })
  const eyes = new THREE.MeshStandardMaterial({ color: themeColor('--color-canvas-950'), roughness: 0.3 })
  const floorMaterial = new THREE.MeshStandardMaterial({ color: themeColor('--color-figure-floor'), roughness: 1 })

  const turntable = new THREE.Group()
  scene.add(turntable)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.7, 40), floorMaterial)
  floor.rotation.x = -Math.PI / 2
  turntable.add(floor)

  // Framed to fit the tallest pose (arms locked out overhead, ~2.25 high) without cropping.
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20)
  camera.position.set(0, 1.2, 4.7)
  camera.lookAt(0, 1.08, 0)

  let model: THREE.Object3D | null = null
  let equipment: Equipment | null = null
  let arms: ReturnType<typeof createArmReach> | null = null
  let framed: Frame | null = null
  const bones = {} as Record<Joint, THREE.Bone>
  /** Each driven bone's rest orientation (arms hanging) relative to the turntable. */
  const rest = {} as Record<Joint, THREE.Quaternion>
  const poseWorld = {} as Record<Joint, THREE.Quaternion>
  for (const joint of JOINT_ORDER) poseWorld[joint] = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const local = new THREE.Quaternion()
  const parentWorld = new THREE.Quaternion()
  const modelWorld = new THREE.Quaternion()

  return {
    scene,
    camera,
    setAspect(aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    },
    addFigure(figure, targetMuscleGroups) {
      // Measure the rest pose with the turntable square-on, so world space is turntable
      // space for the bones' rest orientations below.
      turntable.rotation.y = 0
      turntable.add(figure)
      turntable.updateMatrixWorld(true)

      const active = activeRegionsFor(targetMuscleGroups)
      const body = themeColor('--color-figure-body')
      const muscle = themeColor('--color-figure-muscle')
      figure.traverse((object) => {
        if (object instanceof THREE.SkinnedMesh) {
          // The eyes are their own small mesh; everything else is skin.
          if (object.geometry.getAttribute('position').count < 1000) {
            object.material = eyes
          } else {
            paintMuscles(object, active, body, muscle)
            object.material = skin
          }
        }
      })

      for (const joint of JOINT_ORDER) {
        const bone = figure.getObjectByName(BONE_FOR_JOINT[joint])
        if (!(bone instanceof THREE.Bone)) throw new Error(`Character is missing bone ${BONE_FOR_JOINT[joint]}`)
        bones[joint] = bone
        rest[joint] = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(ARMS_DOWN[joint] ?? new THREE.Quaternion())
      }
      equipment = createEquipment(figure, turntable, {
        metal: themeColor('--color-figure-metal'),
        gear: themeColor('--color-figure-gear'),
      })
      arms = createArmReach(figure, turntable)
      model = figure
    },
    pose(pattern, seconds, sway) {
      // A three-quarter view reads most movements best; the sway reveals the back,
      // kept short of fully side-on, where the arms hide behind the body.
      turntable.rotation.y = viewAngle(pattern) + (sway ? Math.sin(seconds * 0.5) * 0.7 : 0)
      turntable.updateMatrixWorld()
      if (!model) return

      const pose = poseAt(pattern, seconds)
      const { hold, props, frame, cable } = stagingFor(pattern)
      equipment?.setUp(hold, props, cable)
      if (frame !== framed) {
        camera.position.set(0, frame.y + 0.12, frame.distance)
        camera.lookAt(0, frame.y, 0)
        framed = frame
      }
      model.position.x = pose.root?.x ?? 0
      model.position.y = pose.root?.y ?? 0
      model.position.z = pose.root?.z ?? 0
      model.rotation.x = pose.root?.pitch ?? 0
      model.rotation.z = pose.root?.roll ?? 0
      model.getWorldQuaternion(modelWorld)
      for (const joint of JOINT_ORDER) {
        // The pose data's rig rotates each joint relative to its parent joint; build
        // that up into a world rotation, then solve for the bone's local rotation.
        const [x, y, z] = pose.joints[joint] ?? [0, 0, 0]
        local.setFromEuler(euler.set(x, y, z))
        const parent = PARENT_JOINT[joint]
        poseWorld[joint].copy(parent ? poseWorld[parent] : modelWorld).multiply(local)

        const bone = bones[joint]
        bone.parent!.updateWorldMatrix(true, false)
        bone.parent!.getWorldQuaternion(parentWorld)
        bone.quaternion.copy(parentWorld.invert().multiply(poseWorld[joint]).multiply(rest[joint]))
      }
      // Turn the handles square first, then reach: twisting the forearm swings the fist
      // about it, so the reach has the last word on where the hand ends up.
      if (pose.handles) arms?.turn(pose.handles)
      if (pose.hands) {
        arms?.reach(pose.hands, hold !== undefined)
        if (pose.handles) {
          arms?.turn(pose.handles)
          arms?.reach(pose.hands, hold !== undefined)
        }
      }
      equipment?.update()
      // A bar racked on the body is placed from the shoulders, so the hands go to it after.
      const racked = equipment?.rackGrips()
      if (racked) arms?.reach(racked.hands, racked.fist)
    },
    dispose() {
      equipment?.dispose()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) object.geometry.dispose()
      })
      skin.dispose()
      eyes.dispose()
      floorMaterial.dispose()
    },
  }
}
