import * as THREE from 'three'
import type { Cable, HandTargets, Hold, Prop } from '@/utils/exercisePoses'

/** How far each finger joint curls (radians about its own X) to close a hand round a handle. */
const FINGER_CURL: Record<string, number> = { '01': 1.3, '02': 1.5, '03': 1.1 }
const FINGERS = ['index', 'middle', 'ring', 'pinky']
const SIDES = ['l', 'r'] as const

const BAR_LENGTH = 1.5
const PLATE_RADIUS = 0.19
const PLATE_OFFSET = 0.6

/**
 * Where a racked bar rests, from the base of the neck: back along the traps or forward on
 * the front of the shoulders, and a little down in each case (figure units). `grip` is how
 * far out each hand holds it, and `elbow` the way the elbows point, in the body's own
 * frame: down and back under a back squat's bar, up and forward in a front rack.
 */
const RACK = {
  barbellBack: { forward: -0.11, up: -0.04, grip: 0.42, elbow: { forward: -0.6, up: -1, out: 0.8 }, fist: true },
  barbellFront: { forward: 0.12, up: -0.07, grip: 0.26, elbow: { forward: 1, up: -0.2, out: 0.4 }, fist: false },
}

/** How far below the cupping hands a two-handed dumbbell's centre hangs: half its
 *  handle plus its top head, so the palms sit under that head. */
const CUPPED_DROP = 0.1

interface FootBones {
  ball: THREE.Bone
}

interface HandBones {
  /** The middle finger's three joints, whose curl the handle sits inside. */
  middle: THREE.Bone[]
  index: THREE.Bone
  pinky: THREE.Bone
}

/** Fixed and held equipment for the exercise figure — see {@link createEquipment}. */
export interface Equipment {
  /** Dresses the stage for a movement: what's held, what's on the floor. Cheap to call
   *  every frame — it only rebuilds when the movement changes. */
  setUp: (hold: Hold | undefined, props: Prop[], cable?: Cable) => void
  /** After the bones are posed: carries held weights to wherever the hands now are. */
  update: () => void
  /** For a bar racked on the body: where each hand must hold it, as placed by the last
   *  `update` (turntable space), and whether that's the fist's centre or the wrist (a front
   *  rack's fingers sit under the bar, the wrist bent back). Null for anything held in the hands. */
  rackGrips: () => { hands: HandTargets; fist: boolean } | null
  dispose: () => void
}

function bone(figure: THREE.Object3D, name: string): THREE.Bone {
  const found = figure.getObjectByName(name)
  if (!(found instanceof THREE.Bone)) throw new Error(`Character is missing bone ${name}`)
  return found
}

/** A cylinder whose axis runs along local Y, the convention every prop below is built in. */
function cylinder(radius: number, length: number, material: THREE.Material, sides = 20): THREE.Mesh {
  return new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, sides), material)
}

function dumbbell(metal: THREE.Material, gear: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  group.add(cylinder(0.016, 0.16, metal))
  for (const side of [-1, 1]) {
    const head = cylinder(0.065, 0.065, gear, 6)
    head.position.y = side * 0.11
    group.add(head)
  }
  return group
}

function barbell(metal: THREE.Material, gear: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  group.add(cylinder(0.014, BAR_LENGTH, metal))
  for (const side of [-1, 1]) {
    const plate = cylinder(PLATE_RADIUS, 0.05, gear, 28)
    plate.position.y = side * PLATE_OFFSET
    const collar = cylinder(0.03, 0.04, metal)
    collar.position.y = side * (PLATE_OFFSET - 0.045)
    group.add(plate, collar)
  }
  return group
}

/** A plain bar, one unit long along Y, stretched each frame to the hands' spacing. */
function cableBar(metal: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  group.add(cylinder(0.014, 1, metal))
  return group
}

const WHEEL_RADIUS = 0.1

/** An ab wheel: a wheel on a short axle whose ends are the handles, axle along Y. */
function abWheel(metal: THREE.Material, gear: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  group.add(cylinder(0.014, 0.36, metal), cylinder(WHEEL_RADIUS, 0.07, gear, 28))
  return group
}

/** A cable, one unit long along Y (stretched to fit each frame), and the pulley it runs to. */
function cableLine(metal: THREE.Material): THREE.Mesh {
  return cylinder(0.005, 1, metal, 6)
}

function pulley(to: readonly number[], metal: THREE.Material, gear: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  const wheel = cylinder(0.045, 0.03, gear, 20)
  wheel.rotation.z = Math.PI / 2
  const housing = cylinder(0.012, 0.09, metal)
  housing.rotation.z = Math.PI / 2
  group.add(wheel, housing)
  group.position.fromArray(to)
  return group
}

function bench(prop: Extract<Prop, { kind: 'bench' }>, metal: THREE.Material, gear: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  const pad = 0.07
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.3, pad, prop.length), gear)
  top.position.set(0, prop.height - pad / 2, prop.z)
  group.add(top)
  group.position.x = prop.x ?? 0
  for (const z of [prop.z - prop.length / 2 + 0.1, prop.z + prop.length / 2 - 0.1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, prop.height - pad, 0.05), metal)
    leg.position.set(0, (prop.height - pad) / 2, z)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.05), metal)
    foot.position.set(0, 0.015, z)
    group.add(leg, foot)
  }
  return group
}

/** A slab whose face is square to `tilt` (as a Prop's), its length running up the slope. */
function slab(length: number, width: number, tilt: number, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.07, length), material)
  mesh.rotation.x = -tilt
  return mesh
}

function pad(prop: Extract<Prop, { kind: 'pad' }>, metal: THREE.Material, gear: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  const top = slab(prop.length, prop.width ?? 0.3, prop.tilt, gear)
  top.position.set(0, prop.y, prop.z)
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, prop.y, 0.05), metal)
  post.position.set(0, prop.y / 2, prop.z)
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.05), metal)
  foot.position.set(0, 0.015, prop.z)
  group.add(top, post, foot)
  return group
}

function hangingBar(prop: Extract<Prop, { kind: 'bar' }>, metal: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  const bar = cylinder(0.016, 1.1, metal)
  bar.rotation.z = Math.PI / 2
  bar.position.set(0, prop.y, prop.z)
  group.add(bar)
  for (const x of [-0.55, 0.55]) {
    const post = cylinder(0.025, prop.y, metal)
    post.position.set(x, prop.y / 2, prop.z)
    group.add(post)
  }
  return group
}

function parallelBars(prop: Extract<Prop, { kind: 'parallelBars' }>, metal: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  for (const x of [-prop.width / 2, prop.width / 2]) {
    const bar = cylinder(0.02, 0.8, metal)
    bar.rotation.x = Math.PI / 2
    bar.position.set(x, prop.y, 0.05)
    group.add(bar)
    for (const z of [-0.3, 0.4]) {
      const post = cylinder(0.025, prop.y, metal)
      post.position.set(x, prop.y / 2, z)
      group.add(post)
    }
  }
  return group
}

function box(prop: Extract<Prop, { kind: 'box' }>, gear: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, prop.height, 0.5), gear)
  mesh.position.set(0, prop.height / 2, prop.z)
  return mesh
}

/**
 * The equipment around the exercise figure, so a bench press happens on a bench with a bar
 * in the hands rather than in mid-air. Static pieces (bench, bars, box) are placed from the
 * movement's data on the turntable; held weights follow the hands every frame, found from
 * the hand bones: the grip sits in the palm, its handle running across it from index to
 * pinky, so a barbell lines up between the two fists on its own.
 */
export function createEquipment(
  figure: THREE.Object3D,
  turntable: THREE.Object3D,
  colors: { metal: THREE.Color; gear: THREE.Color }
): Equipment {
  const metal = new THREE.MeshStandardMaterial({ color: colors.metal, metalness: 0.6, roughness: 0.35 })
  const gear = new THREE.MeshStandardMaterial({ color: colors.gear, roughness: 0.8 })

  const hands = Object.fromEntries(
    SIDES.map((s) => [
      s,
      {
        middle: ['01', '02', '03'].map((seg) => bone(figure, `middle_${seg}_${s}`)),
        index: bone(figure, `index_01_${s}`),
        pinky: bone(figure, `pinky_01_${s}`),
      },
    ])
  ) as Record<(typeof SIDES)[number], HandBones>

  const fingers = SIDES.flatMap((s) =>
    FINGERS.flatMap((f) => Object.keys(FINGER_CURL).map((seg) => ({ bone: bone(figure, `${f}_${seg}_${s}`), seg })))
  )
  const thumbs = SIDES.map((s) => bone(figure, `thumb_02_${s}`))
  const restFingers = fingers.map(({ bone }) => bone.quaternion.clone())
  const restThumbs = thumbs.map((b) => b.quaternion.clone())
  const curl = new THREE.Quaternion()
  const xAxis = new THREE.Vector3(1, 0, 0)

  const balls: FootBones[] = SIDES.map((s) => ({ ball: bone(figure, `ball_${s}`) }))
  const neck = bone(figure, 'neck_01')
  const chest = bone(figure, 'spine_03')
  const shoulders = SIDES.map((s) => bone(figure, `upperarm_${s}`))
  let rack: (typeof RACK)[keyof typeof RACK] | null = null
  /** The racked bar's frame, from the last update: across (toward the left), up the spine, forward. */
  const rackFrame = { across: new THREE.Vector3(), rise: new THREE.Vector3(), forward: new THREE.Vector3() }

  const fixed = new THREE.Group()
  turntable.add(fixed)
  let held: { left?: THREE.Group; right?: THREE.Group; bar?: THREE.Group; both?: THREE.Group; stretch?: THREE.Group; wheel?: THREE.Group } = {}
  let cables: { lines: THREE.Mesh[]; to: THREE.Vector3[]; split: boolean } | null = null
  let sled: { plate: THREE.Mesh; tilt: number } | null = null
  let current = ''

  const clearGroup = (group: THREE.Object3D) => {
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose()
    })
    group.removeFromParent()
  }

  const grip = (closed: boolean) => {
    fingers.forEach(({ bone, seg }, i) => {
      bone.quaternion.copy(restFingers[i])
      if (closed) bone.quaternion.multiply(curl.setFromAxisAngle(xAxis, FINGER_CURL[seg]))
    })
    thumbs.forEach((b, i) => {
      b.quaternion.copy(restThumbs[i])
      if (closed) b.quaternion.multiply(curl.setFromAxisAngle(xAxis, 0.6))
    })
  }

  // Scratch vectors for update().
  const joint = new THREE.Vector3()
  const across = new THREE.Vector3()
  const along = new THREE.Vector3()
  const pinky = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const tableQuat = new THREE.Quaternion()
  const grips = { l: new THREE.Vector3(), r: new THREE.Vector3() }
  const axes = { l: new THREE.Vector3(), r: new THREE.Vector3() }

  /** Where a hand's grip is (turntable space) and which way a handle runs through it: the
   *  handle passes through the middle of the closed fist — the centre of the curled middle
   *  finger's joints — and across the palm, from the index knuckle to the little finger's. */
  const measure = (side: (typeof SIDES)[number]) => {
    const h = hands[side]
    const point = grips[side].set(0, 0, 0)
    for (const b of h.middle) point.add(b.getWorldPosition(joint))
    point.divideScalar(h.middle.length)
    h.index.getWorldPosition(across)
    h.pinky.getWorldPosition(pinky)
    across.sub(pinky).normalize()
    turntable.worldToLocal(point)
    turntable.getWorldQuaternion(tableQuat).invert()
    axes[side].copy(across).applyQuaternion(tableQuat)
  }

  return {
    setUp(hold, props, cable) {
      const key = `${hold ?? ''}|${JSON.stringify(props)}|${JSON.stringify(cable ?? null)}`
      if (key === current) return
      current = key
      fixed.children.slice().forEach(clearGroup)
      Object.values(held).forEach((g) => g && clearGroup(g))
      held = {}
      if (sled) clearGroup(sled.plate)
      sled = null
      cables?.lines.forEach(clearGroup)
      cables = null
      grip(hold !== undefined)

      for (const prop of props) {
        if (prop.kind === 'bench') fixed.add(bench(prop, metal, gear))
        else if (prop.kind === 'pad') fixed.add(pad(prop, metal, gear))
        else if (prop.kind === 'sled') {
          sled = { plate: slab(0.45, 0.6, prop.tilt + Math.PI / 2, metal), tilt: prop.tilt }
          turntable.add(sled.plate)
        } else if (prop.kind === 'bar') fixed.add(hangingBar(prop, metal))
        else if (prop.kind === 'parallelBars') fixed.add(parallelBars(prop, metal))
        else fixed.add(box(prop, gear))
      }
      rack = hold === 'barbellBack' || hold === 'barbellFront' ? RACK[hold] : null
      if (hold === 'barbell' || rack) held.bar = barbell(metal, gear)
      if (hold === 'dumbbells') held = { left: dumbbell(metal, gear), right: dumbbell(metal, gear) }
      if (hold === 'dumbbellR') held = { right: dumbbell(metal, gear) }
      if (hold === 'dumbbellBoth') held = { both: dumbbell(metal, gear) }
      if (hold === 'cableBar') held = { stretch: cableBar(metal) }
      if (hold === 'abWheel') held = { wheel: abWheel(metal, gear) }
      Object.values(held).forEach((g) => g && turntable.add(g))
      if (cable) {
        const [x, y, z] = cable.to
        const to = cable.split ? [new THREE.Vector3(x, y, z), new THREE.Vector3(-x, y, z)] : [new THREE.Vector3(x, y, z)]
        cables = { lines: to.map(() => cableLine(metal)), to, split: cable.split ?? false }
        cables.lines.forEach((line) => turntable.add(line))
        // Split cables that meet at one point (a rope's two ends) share a pulley.
        for (const point of x === 0 ? to.slice(0, 1) : to) fixed.add(pulley(point.toArray(), metal, gear))
      }
    },
    update() {
      if (!Object.values(held).some(Boolean) && !sled && !cables) return
      figure.updateMatrixWorld(true)
      if (sled) {
        // The plate rides on the balls of the feet, just in front of the soles.
        const plate = sled.plate.position.set(0, 0, 0)
        for (const { ball } of balls) plate.add(turntable.worldToLocal(ball.getWorldPosition(joint)))
        plate.multiplyScalar(0.5)
        plate.x = 0
        plate.y += 0.05 * Math.cos(sled.tilt)
        plate.z -= 0.05 * Math.sin(sled.tilt)
      }
      measure('l')
      measure('r')
      if (held.left) {
        held.left.position.copy(grips.l)
        held.left.quaternion.setFromUnitVectors(up, axes.l)
      }
      if (held.right) {
        held.right.position.copy(grips.r)
        held.right.quaternion.setFromUnitVectors(up, axes.r)
      }
      if (held.both) {
        // One dumbbell held upright in both hands, the palms cupping its top end, so it
        // hangs plumb below them however the arms are turned.
        held.both.position.addVectors(grips.l, grips.r).multiplyScalar(0.5)
        held.both.position.y -= CUPPED_DROP
        held.both.quaternion.identity()
      }
      if (held.bar && rack) {
        // Racked: square across the shoulders, on the traps or the front delts.
        const at = held.bar.position
        turntable.worldToLocal(neck.getWorldPosition(at))
        const rise = along.copy(at).sub(turntable.worldToLocal(chest.getWorldPosition(joint))).normalize()
        const side = turntable.worldToLocal(shoulders[0].getWorldPosition(across))
        side.sub(turntable.worldToLocal(shoulders[1].getWorldPosition(pinky))).normalize()
        const forward = pinky.crossVectors(side, rise).normalize()
        at.addScaledVector(forward, rack.forward).addScaledVector(rise, rack.up)
        held.bar.quaternion.setFromUnitVectors(up, side)
        rackFrame.across.copy(side)
        rackFrame.rise.copy(rise)
        rackFrame.forward.copy(forward)
      } else if (held.bar) {
        held.bar.position.addVectors(grips.l, grips.r).multiplyScalar(0.5)
        held.bar.quaternion.setFromUnitVectors(up, along.subVectors(grips.l, grips.r).normalize())
      }
      for (const g of [held.stretch, held.wheel]) {
        if (!g) continue
        g.position.addVectors(grips.l, grips.r).multiplyScalar(0.5)
        // Hands close together (a row handle, the wheel) hold it across their palms.
        const span = along.subVectors(grips.l, grips.r)
        if (span.length() < 0.12) span.subVectors(axes.l, axes.r)
        g.quaternion.setFromUnitVectors(up, span.normalize())
      }
      if (held.stretch) held.stretch.scale.y = Math.max(grips.l.distanceTo(grips.r) + 0.16, 0.28)
      if (cables) {
        const ends = cables.split ? [grips.l, grips.r] : [joint.addVectors(grips.l, grips.r).multiplyScalar(0.5)]
        cables.lines.forEach((line, i) => {
          const end = ends[i]
          const to = cables!.to[i]
          line.position.addVectors(end, to).multiplyScalar(0.5)
          line.scale.y = end.distanceTo(to)
          line.quaternion.setFromUnitVectors(up, across.subVectors(to, end).normalize())
        })
      }
    },
    rackGrips() {
      if (!rack || !held.bar) return null
      const { across: a, rise: r, forward: f } = rackFrame
      const centre = held.bar.position
      const hand = (sign: 1 | -1) => {
        const at = centre.clone().addScaledVector(a, sign * rack!.grip)
        const pole = f.clone().multiplyScalar(rack!.elbow.forward).addScaledVector(r, rack!.elbow.up).addScaledVector(a, sign * rack!.elbow.out)
        return { at: at.toArray(), pole: pole.toArray() }
      }
      return { hands: { left: hand(1), right: hand(-1) }, fist: rack.fist }
    },
    dispose() {
      clearGroup(fixed)
      if (sled) clearGroup(sled.plate)
      cables?.lines.forEach(clearGroup)
      Object.values(held).forEach((g) => g && clearGroup(g))
      metal.dispose()
      gear.dispose()
    },
  }
}
