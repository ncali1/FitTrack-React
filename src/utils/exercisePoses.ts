/**
 * Keyframes for the 3D exercise preview's character: each movement pattern is two poses
 * (start and end of a rep) that the preview eases back and forth between. Kept as plain
 * data, free of three.js, so the animation itself can be unit-tested.
 *
 * Rig conventions (three.js, Y up, the figure facing +Z, every limb hanging along its
 * parent's −Y at rest): a negative X rotation swings a limb forward, a positive one back;
 * a positive Z rotation swings it toward +X, which is the figure's left. So a left-arm
 * lateral raise is `shoulderL.z = +π/2` and the right arm mirrors it with `−π/2`.
 */
import type { MovementPattern } from './muscleRegions'

export const JOINTS = [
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
] as const
export type Joint = (typeof JOINTS)[number]

/** Euler rotation in radians, applied in three.js's default XYZ order. */
export type Rotation = [x: number, y: number, z: number]

export interface Pose {
  joints: Partial<Record<Joint, Rotation>>
  /**
   * Whole-body offset (figure units, ~1.8 tall) — e.g. dropping into a squat — and rotation
   * about the feet, for movements done on the floor: `pitch` about X (−π/2 lies face up,
   * +π/2 face down), `roll` about Z (+π/2 lies on the right side).
   */
  root?: { x?: number; y?: number; z?: number; pitch?: number; roll?: number }
  /** Where each hand must be, for movements whose hands hold a fixed point or path. */
  hands?: HandTargets
  /** Which way a dumbbell's handle runs in each hand (turntable space). */
  handles?: Record<'left' | 'right', Point>
}

/** A point or direction in turntable space (figure units, floor at y = 0, facing +Z). */
export type Point = [x: number, y: number, z: number]

/** A hand's path through the rep, `from` → `to` (or held at `from`), its elbow bending toward `pole`. */
interface HandPath {
  from: Point
  to?: Point
  pole: Point
}

/** Each hand's target and the way its elbow bends (`pole`), in turntable space. */
export type HandTargets = Record<'left' | 'right', { at: Point; pole: Point }>

/**
 * What the figure holds. The hands close into a grip for any of these; a barbell spans
 * both hands, dumbbells sit one in each (or only the right, for single-arm work), and
 * `dumbbellBoth` is one dumbbell cupped in both hands, and `handles` is a closed grip on
 * something not drawn (a cable handle, a machine's grips). A racked bar rests on the body,
 * not in the hands: across the upper back (`barbellBack`) or the front of the shoulders
 * (`barbellFront`). `cableBar` is a plain bar (a pulldown or pushdown bar, a row handle)
 * sized to the hands' spacing, and `abWheel` a wheel rolled between both hands.
 */
export type Hold =
  | 'barbell'
  | 'barbellBack'
  | 'barbellFront'
  | 'dumbbells'
  | 'dumbbellR'
  | 'dumbbellBoth'
  | 'handles'
  | 'cableBar'
  | 'abWheel'

/**
 * A cable from what the hands hold to its pulley at `to` (turntable space). Split, it is
 * one cable per hand — a rope's two ends, or a cable fly's two stacks, the right hand's
 * pulley mirroring the left's across the body.
 */
export interface Cable {
  to: Point
  split?: boolean
}

/**
 * Fixed equipment, placed in figure units (~1.8 tall) with the floor at y = 0, the figure
 * standing at the origin and facing +Z. Long equipment runs along Z unless it says so.
 */
export type Prop =
  /** A flat bench, its pad's top at `height`, centred on `z` (and `x`, if off to one side). */
  | { kind: 'bench'; z: number; length: number; height: number; x?: number }
  /** An angled pad on a post — a backrest, a preacher or chest pad — centred at `y`, `z`,
   *  tilted `tilt` from level: positive rises toward +Z (in front), negative toward −Z. */
  | { kind: 'pad'; y: number; z: number; length: number; tilt: number; width?: number }
  /** A leg-press sled: a foot plate that rides with the feet, square to `tilt` (as a pad's). */
  | { kind: 'sled'; tilt: number }
  /** A horizontal bar across the figure (along X) at `y`, `z` — for hanging work. */
  | { kind: 'bar'; y: number; z: number }
  /** Two parallel bars along Z at `y`, `width` apart — for dips. */
  | { kind: 'parallelBars'; y: number; width: number }
  /** A plyo box, `height` tall, centred on `z`. */
  | { kind: 'box'; z: number; height: number }

export interface Frame {
  y: number
  distance: number
}
/** The framing for a standing figure. */
const STANDING_FRAME: Frame = { y: 1.08, distance: 4.7 }

interface Movement {
  from: Pose
  to: Pose
  /** One full rep, start → end → start. */
  seconds: number
  /** Turntable angle to view it from, when the default three-quarter view doesn't read. */
  view?: number
  hold?: Hold
  props?: Prop[]
  /** Where the camera looks (height) and how far back it stands, for movements that
   *  reach beyond a standing figure — hanging from a bar overhead. */
  frame?: Frame
  /**
   * Keeps the feet planted where they stand (z, figure units forward of the hips' rest
   * spot) through the whole rep: each frame the legs are solved to reach them from wherever
   * the hips have got to, rather than blended joint by joint, which slides the feet about.
   * `heel` tips the foot up onto its ball (radians; past π/2 it points back, laced on a
   * bench) and `raise` lifts the ball off the floor onto a step or bench. Upright movements only.
   */
  feet?: {
    left?: number
    right?: number
    leftHeel?: number
    rightHeel?: number
    leftRaise?: number
    rightRaise?: number
  }
  /** Which half of the rep is the lift, done a little quicker than the lowering: from →
   *  to (`out`, the default) or back again (`back`, for moves that start at the top). */
  lift?: 'out' | 'back'
  /**
   * Pins the hands to points (turntable space) rather than leaving them wherever the
   * blended arm angles put them: a bar the body rises to, a press's straight path. The
   * left hand's target moves from `from` to `to` (or holds at `from`), the right mirrors
   * it, and the arm is solved each frame to reach it, its elbow bending toward `pole`.
   * Targets are the centre of the fist, or the wrist when nothing is held. One-sided work
   * (a row with the other hand braced) gives the right hand its own path in `right`.
   */
  reach?: HandPath & { right?: HandPath }
  /**
   * Which way the left hand's handle runs through the rep (turntable space; the right
   * mirrors it), when the blended arm angles would turn it wrong: a press keeps its
   * dumbbells square across the body, a fly keeps them along it. The forearm twists to
   * match, as it does in life.
   */
  handle?: Point
  /** The cable the handles hang from, for cable-machine work. */
  cable?: Cable
}

const HALF_PI = Math.PI / 2

/** Mirrors left-side rotations onto the right: Z (sideways) flips, X (fore/aft) doesn't. */
function bothSides(left: Partial<Record<'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle', Rotation>>): Pose['joints'] {
  const joints: Pose['joints'] = {}
  for (const [part, [x, y, z]] of Object.entries(left) as [string, Rotation][]) {
    joints[`${part}L` as Joint] = [x, y, z]
    joints[`${part}R` as Joint] = [x, -y, -z]
  }
  return joints
}

/** Torso lean for the bent-over row; the arms counter-rotate by it to hang plumb. */
const ROW_LEAN = 0.9
/** Torso lean for the hip hinge; the arms counter-rotate by it to hang plumb. */
const HINGE_LEAN = 1.1
/** Thigh and shin pose for sitting on the floor with the feet planted. */
const SEATED_LEGS = { hip: [-2, 0, 0], knee: [1, 0, 0], ankle: [1, 0, 0] } satisfies Partial<Record<'hip' | 'knee' | 'ankle', Rotation>>
/** Arms reaching forward with the hands together, as if holding a weight. */
const ARMS_HOLDING = { shoulder: [-0.7, 0, -0.25], elbow: [-0.6, 0, 0] } satisfies Partial<Record<'shoulder' | 'elbow', Rotation>>
/** Forearm plank with the body tipped `lean` off the floor, upper arms plumb and forearms flat. */
function plankPose(lean: number): Pose {
  return {
    joints: bothSides({ shoulder: [lean - HALF_PI, 0, 0], elbow: [-HALF_PI, 0, 0] }),
    root: { pitch: HALF_PI - lean, y: 0.16, z: -0.85 },
  }
}
/** Side plank on the right forearm, tipped `lean` off the floor, top arm reaching straight up. */
function sidePlankPose(lean: number): Pose {
  return {
    joints: {
      shoulderR: [0, 0, lean - HALF_PI],
      elbowR: [-HALF_PI, 0, 0],
      shoulderL: [0, 0, HALF_PI + lean],
      ...bothSides({ hip: [0, 0, -0.1] }),
    },
    root: { roll: HALF_PI - lean, x: 0.8, y: 0.08 },
  }
}
/** Kneeling with the shins flat on the floor behind the knees, given the thigh's total tilt. */
const kneeling = (thighTilt: number) => ({ knee: [HALF_PI - thighTilt, 0, 0], ankle: [HALF_PI, 0, 0] }) satisfies Partial<Record<'knee' | 'ankle', Rotation>>
/** Flat on the back with the pelvis near the middle of the floor disc. */
const LYING_ON_BACK = { pitch: -HALF_PI, y: 0.12, z: 1.25 }
/** A dead bug's reaching arm and low leg on one side, the opposite side stacked over the hips. */
const ARM_OVERHEAD: Rotation = [-2.8, 0, 0]
const ARM_UP: Rotation = [-HALF_PI, 0, 0]
const LEG_LOW = { hip: [-0.25, 0, 0], knee: [0.1, 0, 0] } satisfies Record<string, Rotation>
const LEG_TABLETOP = { hip: [-HALF_PI, 0, 0], knee: [HALF_PI, 0, 0] } satisfies Record<string, Rotation>
/** Walking stride height and leg angles, front leg first. */
const STRIDE_DROP = -0.03
const LEG_FORWARD = { hip: [-0.35, 0, 0], knee: [0.2, 0, 0] } satisfies Record<string, Rotation>
const LEG_BEHIND = { hip: [0.3, 0, 0], knee: [0.5, 0, 0] } satisfies Record<string, Rotation>
const ARMS_LOADED = bothSides({ shoulder: [0, 0, 0.2] })
/** Hands held by the head while kneeling, as if gripping the cable's rope. */
const HANDS_BY_HEAD = { shoulder: [-2.1, 0, 0.2], elbow: [-2.3, 0, 0] } satisfies Partial<Record<'shoulder' | 'elbow', Rotation>>
/** The default three-quarter view of the figure. */
const DEFAULT_VIEW = 0.5

/** Forearm turned palms-forward (supinated) from the arms-down rest, where palms face the body. */
const PALMS_FORWARD = HALF_PI
/** Forearm turned palms-back (pronated). */
const PALMS_BACK = -HALF_PI

/** Lying face up along a flat bench, the back on its pad. */
const ON_BENCH = { pitch: -HALF_PI, y: 0.57, z: 1.3 }
const FLAT_BENCH: Prop = { kind: 'bench', z: 0.05, length: 1.2, height: 0.44 }
/** Feet planted on the floor either side of the bench, shins upright. */
const BENCH_LEGS = bothSides({ hip: [0, 0, 0.32], knee: [1.45, 0, 0], ankle: [0.12, 0, 0] })
/** Reclined on an incline bench, sitting on the seat with the back on the raised pad. */
const ON_INCLINE = { pitch: -0.95, y: 0.12, z: 0.55 }
const INCLINE_BENCH: Prop[] = [
  { kind: 'bench', z: -0.05, length: 0.45, height: 0.44 },
  { kind: 'pad', y: 0.62, z: -0.5, length: 0.8, tilt: -0.62 },
]
const INCLINE_LEGS = bothSides({ hip: [-0.62, 0, 0.25], knee: [1.6, 0, 0], ankle: [0.5, 0, 0] })
/** Lying face down along a bench, forearms hugging its front end. */
const FACE_DOWN_ON_BENCH = { pitch: HALF_PI, y: 0.6, z: -1.1 }
const PRONE_BENCH: Prop = { kind: 'bench', z: 0, length: 1.3, height: 0.46 }
const FACE_DOWN_ARMS = bothSides({ shoulder: [-2.4, 0, 0.35], elbow: [-1.3, 0, 0] })
/** Hanging from a bar overhead, knees slightly bent so the feet clear the floor. */
const PULL_UP_BAR: Prop = { kind: 'bar', y: 2.32, z: 0.14 }
const HANGING_FRAME: Frame = { y: 1.4, distance: 5.9 }
const HANGING_LEGS = bothSides({ hip: [-0.15, 0, 0], knee: [0.55, 0, 0], ankle: [0.5, 0, 0] })
/** Sitting on a bench or machine seat: thighs level, shins upright, feet flat. */
const SEAT: Prop = { kind: 'bench', z: -0.12, length: 0.45, height: 0.46 }
const SEATED_ROOT = { y: -0.46, z: -0.32 }
const SEATED_LEG_JOINTS = { hip: [-HALF_PI, 0, 0.12], knee: [HALF_PI, 0, 0] } satisfies Partial<Record<'hip' | 'knee', Rotation>>
const SEATED_ON_BENCH = bothSides(SEATED_LEG_JOINTS)
/** Hands holding the machine's grips beside the seat. */
const MACHINE_SEAT_ARMS = bothSides({ shoulder: [-0.25, 0, 0.3], elbow: [-0.3, 0, 0] })
/** Reclined in a leg-press sled. */
const RECLINED = { pitch: -0.85, y: -0.11, z: 0.62 }

/** Hip-width-plus stance for squats; the solve bends the legs. */
const SQUAT_STANCE = bothSides({ hip: [0, 0, 0.22] })
/** Bar across the upper back: elbows down and back, hands wide on the bar. */
const BAR_ON_BACK = bothSides({ shoulder: [0.7, 0, 1.0], elbow: [0.1, 0, 1.75] })
/** Bar racked on the front of the shoulders, elbows up. */
const FRONT_RACK = bothSides({ shoulder: [-0.7, 0, 0.55], elbow: [-2.3, 0, 0], wrist: [-1.2, 0, 0] })
/** One dumbbell held upright at the chest in both hands. */
const GOBLET = bothSides({ shoulder: [-0.4, 0, 0.12], elbow: [-1.85, 0, -0.55] })

/**
 * Movements for individual catalog exercises, where the shared rep-loop archetypes below
 * would misrepresent the lift (a bench press isn't a standing overhead press). Each also
 * says what's held and what the figure works on.
 */
const EXERCISE_MOVES = {
  // Barbell overhead press: bar racked at the shoulders → pressed to lockout overhead.
  overheadPress: {
    from: { joints: { spine: [-0.12, 0, 0], ...bothSides({ shoulder: [-0.5, 0, 0.55], elbow: [-2.2, PALMS_FORWARD, 0] }) } },
    to: { joints: { spine: [-0.03, 0, 0], ...bothSides({ shoulder: [0, 0, 2.85], elbow: [0, PALMS_FORWARD, 0.15] }) } },
    seconds: 2.4,
    hold: 'barbell',
    reach: { from: [0.27, 1.5, 0.17], to: [0.32, 2.04, -0.02], pole: [0.6, -1, 0.6] },
  },
  dumbbellShoulderPress: {
    from: { joints: bothSides({ shoulder: [-0.2, 0, 1.4], elbow: [0, 0, 1.7] }) },
    to: { joints: bothSides({ shoulder: [0, 0, 2.75], elbow: [0, 0, 0.3] }) },
    seconds: 2.4,
    hold: 'dumbbells',
    handle: [1, 0, 0],
  },
  lateralRaise: {
    from: { joints: bothSides({ shoulder: [-0.15, 0, 0.15], elbow: [-0.15, 0, 0] }) },
    to: { joints: bothSides({ shoulder: [-0.15, 0, HALF_PI - 0.1], elbow: [-0.15, 0, 0] }) },
    seconds: 2.4,
    hold: 'dumbbells',
  },
  barbellCurl: {
    from: { joints: bothSides({ shoulder: [-0.2, 0, 0.12], elbow: [-0.1, PALMS_FORWARD, 0] }) },
    to: { joints: bothSides({ shoulder: [-0.15, 0, 0.12], elbow: [-2.05, PALMS_FORWARD, 0] }) },
    seconds: 2,
    hold: 'barbell',
  },
  reverseCurl: {
    from: { joints: bothSides({ shoulder: [-0.2, 0, 0.12], elbow: [-0.1, PALMS_BACK, 0] }) },
    to: { joints: bothSides({ shoulder: [-0.15, 0, 0.12], elbow: [-2.0, PALMS_BACK, 0] }) },
    seconds: 2,
    hold: 'barbell',
  },
  dumbbellCurl: {
    from: { joints: bothSides({ shoulder: [-0.05, 0, 0.08], elbow: [-0.1, PALMS_FORWARD, 0] }) },
    to: { joints: bothSides({ shoulder: [-0.1, 0, 0.1], elbow: [-2.0, PALMS_FORWARD, 0] }) },
    seconds: 2,
    hold: 'dumbbells',
  },
  hammerCurl: {
    from: { joints: bothSides({ shoulder: [-0.05, 0, 0.1], elbow: [-0.1, 0, 0] }) },
    to: { joints: bothSides({ shoulder: [-0.1, 0, 0.12], elbow: [-2.0, 0, 0] }) },
    seconds: 2,
    hold: 'dumbbells',
  },
  // Bent-over row with a barbell: torso tipped forward, bar hanging → pulled to the navel.
  barbellRow: {
    from: {
      joints: { spine: [ROW_LEAN, 0, 0], ...bothSides({ shoulder: [-ROW_LEAN, 0, 0.15], elbow: [0, PALMS_BACK, 0], hip: [0, 0, 0.1] }) },
      root: { y: -0.07, z: -0.16 },
    },
    to: {
      joints: { spine: [ROW_LEAN, 0, 0], ...bothSides({ shoulder: [0.35, 0, 0.3], elbow: [-1.5, PALMS_BACK, 0], hip: [0, 0, 0.1] }) },
      root: { y: -0.07, z: -0.16 },
    },
    seconds: 2.2,
    view: 1,
    hold: 'barbell',
    feet: { left: 0, right: 0 },
  },
  // Deadlift: bar at mid-shin, hips back and knees bent, back flat → standing tall.
  deadlift: {
    from: {
      joints: { spine: [1.15, 0, 0], ...bothSides({ shoulder: [-1.15, 0, 0.12], elbow: [0, PALMS_BACK, 0], hip: [0, 0, 0.1] }) },
      root: { y: -0.38, z: -0.3 },
    },
    to: { joints: bothSides({ shoulder: [0, 0, 0.12], elbow: [0, PALMS_BACK, 0], hip: [0, 0, 0.1] }) },
    seconds: 3,
    view: 1,
    hold: 'barbell',
    feet: { left: 0, right: 0 },
    reach: { from: [0.26, 0.2, 0.12], to: [0.26, 0.82, 0.1], pole: [0.3, 0, -1] },
  },
  // Romanian deadlift: knees soft and fixed, hips pushed back until the bar passes the knees.
  romanianDeadlift: {
    from: { joints: bothSides({ shoulder: [0, 0, 0.12], elbow: [0, PALMS_BACK, 0], hip: [0, 0, 0.08] }), root: { y: -0.02 } },
    to: {
      joints: { spine: [1.3, 0, 0], ...bothSides({ shoulder: [-1.3, 0, 0.12], elbow: [0, PALMS_BACK, 0], hip: [0, 0, 0.08] }) },
      root: { y: -0.07, z: -0.21 },
    },
    seconds: 2.8,
    view: 1,
    hold: 'barbell',
    feet: { left: 0, right: 0 },
    reach: { from: [0.26, 0.82, 0.1], to: [0.26, 0.58, 0.12], pole: [0.3, 0, -1] },
  },
  farmersCarry: {
    from: {
      joints: { ...ARMS_LOADED, hipL: LEG_FORWARD.hip, kneeL: LEG_FORWARD.knee, hipR: LEG_BEHIND.hip, kneeR: LEG_BEHIND.knee },
      root: { y: STRIDE_DROP },
    },
    to: {
      joints: { ...ARMS_LOADED, hipL: LEG_BEHIND.hip, kneeL: LEG_BEHIND.knee, hipR: LEG_FORWARD.hip, kneeR: LEG_FORWARD.knee },
      root: { y: STRIDE_DROP },
    },
    seconds: 1.4,
    view: 0.9,
    hold: 'dumbbells',
  },
  standingCalfRaise: {
    from: { joints: bothSides({ shoulder: [0, 0, 0.1] }) },
    to: { joints: bothSides({ shoulder: [0, 0, 0.1], ankle: [0.55, 0, 0] }), root: { y: 0.08, z: 0.02 } },
    seconds: 2,
    hold: 'dumbbells',
  },
  benchPress: {
    from: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [-1.5, 0, 0.18], elbow: [-0.05, PALMS_BACK, 0] }) }, root: ON_BENCH },
    to: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [0.3, 0, 1.05], elbow: [-1.45, PALMS_BACK, 0] }) }, root: ON_BENCH },
    seconds: 2.6,
    view: 1.25,
    hold: 'barbell',
    props: [FLAT_BENCH],
    lift: 'back',
    reach: { from: [0.3, 1.08, -0.12], to: [0.3, 0.74, 0.02], pole: [1, -0.6, 0.2] },
  },
  closeGripBench: {
    from: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [-1.5, 0, 0.05], elbow: [-0.05, PALMS_BACK, 0] }) }, root: ON_BENCH },
    to: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [0.45, 0, 0.35], elbow: [-1.7, PALMS_BACK, 0] }) }, root: ON_BENCH },
    seconds: 2.6,
    view: 1.25,
    hold: 'barbell',
    props: [FLAT_BENCH],
    lift: 'back',
    reach: { from: [0.15, 1.08, -0.1], to: [0.15, 0.74, 0.06], pole: [0.4, -0.7, 0.4] },
  },
  dumbbellBenchPress: {
    from: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [-1.5, 0, 0.12], elbow: [-0.05, PALMS_BACK, 0] }) }, root: ON_BENCH },
    to: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [0.3, 0, 1.15], elbow: [-1.5, PALMS_BACK, 0] }) }, root: ON_BENCH },
    seconds: 2.6,
    view: 1.25,
    hold: 'dumbbells',
    props: [FLAT_BENCH],
    lift: 'back',
    reach: { from: [0.2, 1.08, -0.12], to: [0.3, 0.74, -0.02], pole: [1, -0.6, 0.2] },
    handle: [1, 0, 0],
  },
  inclinePress: {
    from: { joints: { ...INCLINE_LEGS, ...bothSides({ shoulder: [-1.95, 0, 0.12], elbow: [-0.05, PALMS_BACK, 0] }) }, root: ON_INCLINE },
    to: { joints: { ...INCLINE_LEGS, ...bothSides({ shoulder: [0.2, 0, 1.15], elbow: [-1.5, PALMS_BACK, 0] }) }, root: ON_INCLINE },
    seconds: 2.6,
    view: 1.25,
    hold: 'dumbbells',
    props: INCLINE_BENCH,
    lift: 'back',
    reach: { from: [0.22, 1.48, -0.6], to: [0.3, 1.04, -0.4], pole: [1, -0.7, -0.5] },
    handle: [1, 0, 0],
  },
  // Dumbbell fly: arms wide with soft elbows → hugged together over the chest.
  dumbbellFly: {
    from: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [-1.45, 0, 0.1], elbow: [-0.25, 0, 0] }) }, root: ON_BENCH },
    to: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [-0.15, 0, 1.4], elbow: [-0.35, 0, 0] }) }, root: ON_BENCH },
    seconds: 2.8,
    view: 0.8,
    hold: 'dumbbells',
    props: [FLAT_BENCH],
    lift: 'back',
    handle: [0, 0, 1],
  },
  skullCrusher: {
    from: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [-1.75, 0, 0.12], elbow: [0, PALMS_BACK, 0] }) }, root: ON_BENCH },
    to: { joints: { ...BENCH_LEGS, ...bothSides({ shoulder: [-2.0, 0, 0.12], elbow: [-1.25, PALMS_BACK, 0] }) }, root: ON_BENCH },
    seconds: 2.4,
    view: 1.25,
    hold: 'barbell',
    props: [FLAT_BENCH],
    lift: 'back',
  },
  // Leg curl: lying face down on the machine's bench, heels curled up toward the glutes.
  legCurl: {
    from: { joints: { ...FACE_DOWN_ARMS, ...bothSides({ knee: [0.1, 0, 0], ankle: [-0.3, 0, 0] }) }, root: FACE_DOWN_ON_BENCH },
    to: { joints: { ...FACE_DOWN_ARMS, ...bothSides({ knee: [1.9, 0, 0], ankle: [-0.3, 0, 0] }) }, root: FACE_DOWN_ON_BENCH },
    seconds: 2.4,
    view: 1.3,
    hold: 'handles',
    props: [PRONE_BENCH],
  },
  pushUp: {
    from: { joints: bothSides({ shoulder: [-1.2, 0, 0.15], elbow: [0, -0.4, 0], wrist: [-1.3, 0, 0], ankle: [-0.35, 0, 0] }), root: { pitch: 1.26, y: 0.07, z: -0.88 } },
    to: { joints: bothSides({ shoulder: [-0.15, 0, 0.55], elbow: [-1.3, -0.4, 0], wrist: [-1.3, 0, 0], ankle: [-0.2, 0, 0] }), root: { pitch: 1.43, y: 0.07, z: -0.88 } },
    seconds: 2.2,
    view: 1.25,
    lift: 'back',
    reach: { from: [0.3, 0.06, 0.42], pole: [0.5, 0.3, -1] },
  },
  // Dip: supported on the bars, arms straight → lowered until the upper arms are level.
  dip: {
    from: { joints: { spine: [0.15, 0, 0], ...bothSides({ shoulder: [-0.1, 0, 0.12], hip: [-0.2, 0, 0], knee: [1.1, 0, 0], ankle: [0.4, 0, 0] }) }, root: { y: 0.42, z: 0.02 } },
    to: { joints: { spine: [0.35, 0, 0], ...bothSides({ shoulder: [1.05, 0, 0.12], elbow: [-1.55, 0, 0], hip: [-0.3, 0, 0], knee: [1.1, 0, 0], ankle: [0.4, 0, 0] }) }, root: { y: 0.1, z: 0.08 } },
    seconds: 2.4,
    view: 1.2,
    hold: 'handles',
    props: [{ kind: 'parallelBars', y: 1.32, width: 0.56 }],
    lift: 'back',
    reach: { from: [0.28, 1.32, 0.02], pole: [0.2, 0, -1] },
  },
  // Pull-up: hanging at arm's length → chin over the bar, elbows driven down to the sides.
  pullUp: {
    from: { joints: { ...HANGING_LEGS, ...bothSides({ shoulder: [0, 0, 2.75], elbow: [0, PALMS_FORWARD, 0.1] }) }, root: { y: 0.36 } },
    to: { joints: { spine: [-0.1, 0, 0], ...HANGING_LEGS, ...bothSides({ shoulder: [-0.3, 0, 1.1], elbow: [-0.2, 0, 2.0] }) }, root: { y: 0.77, z: -0.04 } },
    seconds: 2.6,
    view: 0.9,
    hold: 'handles',
    props: [PULL_UP_BAR],
    frame: HANGING_FRAME,
    reach: { from: [0.4, 2.32, 0.14], pole: [1, -0.4, 0.15] },
  },
  chinUp: {
    from: { joints: { ...HANGING_LEGS, ...bothSides({ shoulder: [-0.25, 0, 2.95], elbow: [0, PALMS_BACK, 0] }) }, root: { y: 0.36 } },
    to: { joints: { spine: [-0.1, 0, 0], ...HANGING_LEGS, ...bothSides({ shoulder: [0.35, 0, 0.35], elbow: [-2.4, PALMS_BACK, 0] }) }, root: { y: 0.77, z: -0.04 } },
    seconds: 2.6,
    view: 0.9,
    hold: 'handles',
    props: [PULL_UP_BAR],
    frame: HANGING_FRAME,
    reach: { from: [0.2, 2.32, 0.14], pole: [0.3, -1, 0.3] },
  },
  hangingLegRaise: {
    from: { joints: { ...bothSides({ shoulder: [0, 0, 2.75], elbow: [0, PALMS_FORWARD, 0.1], knee: [0.1, 0, 0], ankle: [0.3, 0, 0] }) }, root: { y: 0.38 } },
    to: { joints: { spine: [-0.15, 0, 0], ...bothSides({ shoulder: [0, 0, 2.75], elbow: [0, PALMS_FORWARD, 0.1], hip: [-1.65, 0, 0], knee: [0.15, 0, 0], ankle: [0.3, 0, 0] }) }, root: { y: 0.38, z: -0.05 } },
    seconds: 2.8,
    view: 1.1,
    hold: 'handles',
    props: [PULL_UP_BAR],
    frame: HANGING_FRAME,
    reach: { from: [0.33, 2.32, 0.14], pole: [1, -0.4, 0] },
  },
  // Lat pulldown: seated, thighs pinned, arms reaching up wide → bar pulled to the collarbone.
  latPulldown: {
    from: { joints: { spine: [-0.1, 0, 0], ...SEATED_ON_BENCH, ...bothSides({ shoulder: [0, 0, 2.7], elbow: [0, PALMS_FORWARD, 0.1] }) }, root: SEATED_ROOT },
    to: { joints: { spine: [-0.25, 0, 0], ...SEATED_ON_BENCH, ...bothSides({ shoulder: [-0.25, 0, 1.0], elbow: [-0.2, 0, 2.1] }) }, root: SEATED_ROOT },
    seconds: 2.4,
    view: 0.9,
    hold: 'cableBar',
    props: [SEAT],
    reach: { from: [0.44, 1.55, -0.42], to: [0.45, 1.05, -0.2], pole: [1, -1, 0] },
    cable: { to: [0, 2.2, -0.25] },
  },
  seatedCableRow: {
    from: { joints: { spine: [0.3, 0, 0], ...SEATED_ON_BENCH, ...bothSides({ shoulder: [-1.65, 0, 0.12], elbow: [0, 0, 0] }) }, root: SEATED_ROOT },
    to: { joints: { spine: [-0.1, 0, 0], ...SEATED_ON_BENCH, ...bothSides({ shoulder: [0.45, 0, 0.15], elbow: [-1.9, 0, 0] }) }, root: SEATED_ROOT },
    seconds: 2.4,
    view: 1.3,
    hold: 'cableBar',
    props: [SEAT],
    reach: { from: [0.1, 0.84, 0.32], to: [0.1, 0.78, -0.12], pole: [0.3, 0, -1] },
    cable: { to: [0, 0.5, 0.95] },
  },
  // Face pull: rope at face height → pulled apart to the ears, elbows high and wide.
  facePull: {
    from: { joints: bothSides({ shoulder: [-1.5, 0, 0.12], elbow: [-0.05, 0, 0] }) },
    to: { joints: bothSides({ shoulder: [-0.25, 0, 1.5], elbow: [-1.7, 0, 0] }) },
    seconds: 2.4,
    view: 0.9,
    hold: 'handles',
    feet: { left: 0.06, right: -0.06 },
    cable: { to: [0, 1.6, 1.0], split: true },
  },
  // Cable fly: hands wide and high → swept down and together in front of the chest.
  cableFly: {
    from: { joints: { spine: [0.15, 0, 0], ...bothSides({ shoulder: [-0.4, 0, 1.55], elbow: [-0.35, 0, 0] }) } },
    to: { joints: { spine: [0.15, 0, 0], ...bothSides({ shoulder: [-1.25, 0, 0.3], elbow: [-0.35, 0, 0] }) } },
    seconds: 2.6,
    view: 0.4,
    hold: 'handles',
    feet: { left: 0.18, right: -0.14 },
    cable: { to: [1.0, 1.95, 0], split: true },
  },
  rearDeltFly: {
    from: { joints: { spine: [1.15, 0, 0], ...bothSides({ shoulder: [-1.15, 0, 0.12], elbow: [-0.25, 0, 0] }) }, root: { y: -0.06, z: -0.12 } },
    to: { joints: { spine: [1.15, 0, 0], ...bothSides({ shoulder: [-1.15, 0, 1.4], elbow: [-0.25, 0, 0] }) }, root: { y: -0.06, z: -0.12 } },
    seconds: 2.4,
    view: 0.3,
    hold: 'dumbbells',
    feet: { left: 0, right: 0 },
  },
  // Chest-supported row: lying face down on an incline bench, dumbbells rowed up to the ribs.
  chestSupportedRow: {
    from: { joints: bothSides({ shoulder: [-0.55, 0, 0.25], elbow: [0, 0, 0], knee: [0.15, 0, 0], ankle: [0.45, 0, 0] }), root: { pitch: 0.55, z: -0.35 } },
    to: { joints: bothSides({ shoulder: [0.6, 0, 0.4], elbow: [-1.6, 0, 0], knee: [0.15, 0, 0], ankle: [0.45, 0, 0] }), root: { pitch: 0.55, z: -0.35 } },
    seconds: 2.4,
    view: 1.25,
    hold: 'dumbbells',
    props: [{ kind: 'pad', y: 0.81, z: 0.54, length: 0.5, tilt: 1.02, width: 0.2 }],
  },
  // Single-arm row: left hand braced on a bench, right dumbbell rowed to the hip.
  singleArmRow: {
    from: {
      joints: { spine: [1.25, 0, 0], shoulderL: [-1.5, 0, 0.05], shoulderR: [-1.25, 0, -0.12], elbowR: [0, 0, 0] },
      root: { y: -0.1, z: -0.12 },
    },
    to: {
      joints: { spine: [1.25, 0, 0], shoulderL: [-1.5, 0, 0.05], shoulderR: [0.25, 0, -0.25], elbowR: [-1.6, 0, 0] },
      root: { y: -0.1, z: -0.12 },
    },
    seconds: 2.4,
    view: -1.1,
    hold: 'dumbbellR',
    props: [{ kind: 'bench', z: 0.45, length: 0.5, height: 0.54, x: 0.24 }],
    feet: { left: 0.12, right: -0.22 },
    reach: { from: [0.24, 0.58, 0.42], pole: [1, 0, -0.3], right: { from: [-0.24, 0.55, 0.25], to: [-0.22, 0.95, -0.05], pole: [-0.2, 1, -0.6] } },
  },
  tricepPushdown: {
    from: { joints: { spine: [0.15, 0, 0], ...bothSides({ shoulder: [-0.1, 0, 0.12], elbow: [-1.65, PALMS_BACK, 0] }) } },
    to: { joints: { spine: [0.15, 0, 0], ...bothSides({ shoulder: [-0.1, 0, 0.12], elbow: [-0.05, PALMS_BACK, 0] }) } },
    seconds: 2,
    view: 1.1,
    hold: 'cableBar',
    feet: { left: 0.05, right: -0.05 },
    reach: { from: [0.17, 1.2, 0.33], to: [0.17, 0.92, 0.15], pole: [0.2, -0.2, -1] },
    cable: { to: [0, 2.2, 0.5] },
  },
  // Overhead extension: one dumbbell held in both hands behind the head → pressed overhead.
  overheadExtension: {
    from: { joints: bothSides({ shoulder: [-2.75, 0, 0.18], elbow: [-2.2, 0, -0.35] }) },
    to: { joints: bothSides({ shoulder: [-2.85, 0, 0.12], elbow: [-0.1, 0, -0.1] }) },
    seconds: 2.4,
    view: 1.15,
    hold: 'dumbbellBoth',
  },
  preacherCurl: {
    from: { joints: { spine: [0.2, 0, 0], ...SEATED_ON_BENCH, ...bothSides({ shoulder: [-0.85, 0, 0.12], elbow: [-0.1, PALMS_FORWARD, 0] }) }, root: SEATED_ROOT },
    to: { joints: { spine: [0.2, 0, 0], ...SEATED_ON_BENCH, ...bothSides({ shoulder: [-0.85, 0, 0.12], elbow: [-2.0, PALMS_FORWARD, 0] }) }, root: SEATED_ROOT },
    seconds: 2.2,
    view: 1.2,
    hold: 'dumbbells',
    props: [SEAT, { kind: 'pad', y: 0.82, z: -0.17, length: 0.32, tilt: -0.52 }],
  },
  cableCurl: {
    from: { joints: bothSides({ shoulder: [-0.22, 0, 0.12], elbow: [-0.15, PALMS_FORWARD, 0] }) },
    to: { joints: bothSides({ shoulder: [-0.2, 0, 0.12], elbow: [-2.25, PALMS_FORWARD, 0] }) },
    seconds: 2,
    hold: 'cableBar',
    feet: { left: 0.06, right: -0.06 },
    cable: { to: [0, 0.08, 0.55] },
  },
  // Wrist curl: seated, forearms along the thighs palms up, only the wrists curling.
  wristCurl: {
    from: { joints: { spine: [0.45, 0, 0], ...SEATED_ON_BENCH, ...bothSides({ shoulder: [-0.5, 0, 0.05], elbow: [-0.95, PALMS_FORWARD, 0], wrist: [0, 0, 0.6] }) }, root: SEATED_ROOT },
    to: { joints: { spine: [0.45, 0, 0], ...SEATED_ON_BENCH, ...bothSides({ shoulder: [-0.5, 0, 0.05], elbow: [-0.95, PALMS_FORWARD, 0], wrist: [0, 0, -0.7] }) }, root: SEATED_ROOT },
    seconds: 1.6,
    view: 1.2,
    hold: 'dumbbells',
    props: [SEAT],
  },
  legExtension: {
    from: { joints: { spine: [-0.1, 0, 0], ...MACHINE_SEAT_ARMS, ...bothSides({ hip: [-HALF_PI, 0, 0.05], knee: [HALF_PI, 0, 0] }) }, root: SEATED_ROOT },
    to: { joints: { spine: [-0.1, 0, 0], ...MACHINE_SEAT_ARMS, ...bothSides({ hip: [-HALF_PI, 0, 0.05], knee: [0.05, 0, 0], ankle: [-0.2, 0, 0] }) }, root: SEATED_ROOT },
    seconds: 2.2,
    view: 1.3,
    hold: 'handles',
    props: [SEAT],
  },
  seatedCalfRaise: {
    from: { joints: { spine: [0.25, 0, 0], ...bothSides({ ...SEATED_LEG_JOINTS, shoulder: [-0.55, 0, 0.12], elbow: [-0.5, 0, 0] }) }, root: SEATED_ROOT },
    to: { joints: { spine: [0.25, 0, 0], ...bothSides({ ...SEATED_LEG_JOINTS, ankle: [0.6, 0, 0], shoulder: [-0.55, 0, 0.12], elbow: [-0.5, 0, 0] }) }, root: SEATED_ROOT },
    seconds: 1.8,
    view: 1.3,
    props: [SEAT],
  },
  // Leg press: reclined in the sled seat, knees drawn to the chest → legs pressed out.
  legPress: {
    from: { joints: { ...MACHINE_SEAT_ARMS, ...bothSides({ hip: [-1.95, 0, 0.2], knee: [1.75, 0, 0], ankle: [-0.45, 0, 0] }) }, root: RECLINED },
    to: { joints: { ...MACHINE_SEAT_ARMS, ...bothSides({ hip: [-1.3, 0, 0.15], knee: [0.12, 0, 0], ankle: [-0.2, 0, 0] }) }, root: RECLINED },
    seconds: 2.6,
    view: 1.3,
    hold: 'handles',
    props: [
      { kind: 'bench', z: -0.05, length: 0.4, height: 0.42 },
      { kind: 'pad', y: 0.58, z: -0.45, length: 0.8, tilt: -0.72 },
      { kind: 'sled', tilt: -0.72 },
    ],
  },
  backSquat: {
    from: { joints: { spine: [0.1, 0, 0], ...BAR_ON_BACK, ...SQUAT_STANCE } },
    to: { joints: { spine: [0.6, 0, 0], ...BAR_ON_BACK, ...SQUAT_STANCE }, root: { y: -0.4, z: -0.2 } },
    seconds: 3,
    view: 1,
    hold: 'barbellBack',
    feet: { left: 0, right: 0 },
    lift: 'back',
  },
  // Front squat: bar racked on the shoulders, elbows high, torso kept tall.
  frontSquat: {
    from: { joints: { ...FRONT_RACK, ...SQUAT_STANCE } },
    to: { joints: { spine: [0.3, 0, 0], ...FRONT_RACK, ...SQUAT_STANCE }, root: { y: -0.42, z: -0.12 } },
    seconds: 3,
    view: 1,
    hold: 'barbellFront',
    feet: { left: 0, right: 0 },
    lift: 'back',
  },
  gobletSquat: {
    from: { joints: { ...GOBLET, ...SQUAT_STANCE } },
    to: { joints: { spine: [0.4, 0, 0], ...GOBLET, ...SQUAT_STANCE }, root: { y: -0.45, z: -0.15 } },
    seconds: 3,
    view: 1,
    hold: 'dumbbellBoth',
    feet: { left: 0, right: 0 },
    lift: 'back',
  },
  goodMorning: {
    from: { joints: { ...BAR_ON_BACK, ...bothSides({ hip: [0, 0, 0.1] }) } },
    to: { joints: { spine: [1.15, 0, 0], ...BAR_ON_BACK, ...bothSides({ hip: [0, 0, 0.1] }) }, root: { y: -0.04, z: -0.14 } },
    seconds: 3,
    view: 1.2,
    hold: 'barbellBack',
    feet: { left: 0, right: 0 },
    lift: 'back',
  },
  // Lunge, in place: tall in a long split stance → back knee lowered toward the floor.
  walkingLunge: {
    from: { joints: { spine: [0.05, 0, 0], ...bothSides({ shoulder: [0, 0, 0.1] }) }, root: { y: -0.08, z: 0.04 } },
    to: { joints: { spine: [0.1, 0, 0], ...bothSides({ shoulder: [0, 0, 0.1] }) }, root: { y: -0.42, z: 0.02 } },
    seconds: 2.6,
    view: 1.25,
    feet: { left: 0.36, right: -0.38, rightHeel: 1.0 },
    lift: 'back',
  },
  // Bulgarian split squat: rear foot laced on a bench behind, front leg doing the work.
  bulgarianSplitSquat: {
    from: {
      joints: { spine: [0.1, 0, 0], ...bothSides({ shoulder: [0, 0, 0.1] }) },
      root: { y: -0.06, z: 0.08 },
    },
    to: {
      joints: { spine: [0.25, 0, 0], ...bothSides({ shoulder: [0, 0, 0.1] }) },
      root: { y: -0.36, z: -0.08 },
    },
    seconds: 2.8,
    view: 1.25,
    hold: 'dumbbells',
    props: [{ kind: 'bench', z: -0.72, length: 0.45, height: 0.46 }],
    feet: { left: 0.3, right: -0.68, rightHeel: 2.3, rightRaise: 0.46 },
    lift: 'back',
  },
  // Box jump: loaded with hips back and arms swung behind → landed softly on the box.
  boxJump: {
    from: {
      joints: { spine: [0.65, 0, 0], ...bothSides({ shoulder: [0.7, 0, 0.1], elbow: [-0.2, 0, 0], hip: [-1.0, 0, 0], knee: [1.3, 0, 0], ankle: [-0.3, 0, 0] }) },
      root: { y: -0.22, z: -0.45 },
    },
    to: {
      joints: { spine: [0.35, 0, 0], ...bothSides({ shoulder: [-1.2, 0, 0.1], elbow: [-0.4, 0, 0], hip: [-0.8, 0, 0], knee: [1.1, 0, 0], ankle: [-0.3, 0, 0] }) },
      root: { y: 0.3, z: 0.18 },
    },
    seconds: 1.8,
    view: 1.25,
    props: [{ kind: 'box', z: 0.25, height: 0.5 }],
  },
  // Hip thrust: upper back on a bench, bar across the hips → hips driven up level.
  hipThrust: {
    from: {
      joints: bothSides({ shoulder: [-0.25, 0, 0.3], elbow: [-0.3, 0, 0], hip: [-1.49, 0, 0.12], knee: [1.8, 0, 0], ankle: [0.51, 0, 0] }),
      root: { pitch: -0.82, y: -0.5, z: 0.77 },
    },
    to: {
      joints: bothSides({ shoulder: [-0.25, 0, 0.3], elbow: [-0.3, 0, 0], hip: [0, 0, 0.12], knee: [HALF_PI, 0, 0], ankle: [0, 0, 0] }),
      root: { pitch: -HALF_PI, y: 0.55, z: 1.12 },
    },
    seconds: 2.6,
    view: 1.25,
    hold: 'barbell',
    props: [{ kind: 'bench', z: -0.6, length: 0.6, height: 0.38 }],
    reach: { from: [0.3, 0.21, 0.13], to: [0.3, 0.64, 0.17], pole: [1, 0.3, -0.3] },
  },
  // Single-leg calf raise on a step, the free foot hooked behind.
  singleLegCalfRaise: {
    from: { joints: { ...bothSides({ shoulder: [0, 0, 0.1] }), hipR: [0.1, 0, 0], kneeR: [1.1, 0, 0], ankleL: [-0.35, 0, 0] }, root: { y: 0.12 } },
    to: { joints: { ...bothSides({ shoulder: [0, 0, 0.1] }), hipR: [0.1, 0, 0], kneeR: [1.1, 0, 0], ankleL: [0.55, 0, 0] }, root: { y: 0.24, z: 0.02 } },
    seconds: 2,
    view: 1.1,
    hold: 'dumbbellR',
    props: [{ kind: 'box', z: 0.02, height: 0.12 }],
  },
} satisfies Record<string, Movement>

/** A movement drawn for one particular catalog exercise. */
export type ExerciseMove = keyof typeof EXERCISE_MOVES

/**
 * What the 3D figure can be posed doing: one exercise's own movement, a shared rep-loop
 * archetype, or `stand` — a still, relaxed stance for custom exercises, which don't have
 * a movement of their own yet.
 */
export type FigurePose = ExerciseMove | MovementPattern | 'stand'

const MOVEMENTS: Record<FigurePose, Movement> = {
  ...EXERCISE_MOVES,
  // Relaxed stance: both ends at rest, so only the turntable moves.
  stand: { from: { joints: {} }, to: { joints: {} }, seconds: 4 },
  // Overhead press: hands at the shoulders (upper arms out, forearms up) → arms locked out.
  press: {
    from: { joints: bothSides({ shoulder: [0, 0, HALF_PI], elbow: [0, 0, HALF_PI] }) },
    to: { joints: bothSides({ shoulder: [0, 0, Math.PI - 0.15], elbow: [0, 0, 0] }) },
    seconds: 2.4,
  },
  // Bent-over row: arms hanging plumb from a forward-leaning torso → elbows pulled back.
  row: {
    from: {
      joints: { spine: [ROW_LEAN, 0, 0], ...bothSides({ shoulder: [-ROW_LEAN, 0, 0], hip: [-0.3, 0, 0], knee: [0.3, 0, 0] }) },
    },
    to: {
      joints: { spine: [ROW_LEAN, 0, 0], ...bothSides({ shoulder: [0.2, 0, 0.15], elbow: [-1.1, 0, 0], hip: [-0.3, 0, 0], knee: [0.3, 0, 0] }) },
    },
    seconds: 2.2,
  },
  // Lateral raise: arms by the sides → out to shoulder height, elbows soft.
  raise: {
    from: { joints: bothSides({ shoulder: [0, 0, 0.12], elbow: [0, 0, 0.15] }) },
    to: { joints: bothSides({ shoulder: [0, 0, HALF_PI], elbow: [0, 0, 0.15] }) },
    seconds: 2.4,
  },
  // Curl: forearms hanging → curled up to the shoulders, upper arms still.
  curl: {
    from: { joints: bothSides({ shoulder: [-0.08, 0, 0.05], elbow: [-0.15, 0, 0] }) },
    to: { joints: bothSides({ shoulder: [-0.08, 0, 0.05], elbow: [-2.3, 0, 0] }) },
    seconds: 2,
  },
  // Squat: standing → hips back and down to about parallel, arms forward for balance.
  // The root shifts back as it drops so the feet stay roughly planted.
  bob: {
    from: { joints: bothSides({ shoulder: [-0.2, 0, 0] }) },
    to: {
      joints: { spine: [0.5, 0, 0], ...bothSides({ shoulder: [-1.5, 0, 0], hip: [-1.3, 0, 0], knee: [1.6, 0, 0] }) },
      root: { y: -0.35, z: -0.3 },
    },
    seconds: 2.6,
  },
  // Hip hinge: standing → torso tipped forward with soft knees, arms hanging plumb. The
  // root shifts back so the feet stay planted as the hips push behind them.
  lean: {
    from: { joints: bothSides({ shoulder: [-0.05, 0, 0.05] }) },
    to: {
      joints: { spine: [HINGE_LEAN, 0, 0], ...bothSides({ shoulder: [-HINGE_LEAN, 0, 0], hip: [-0.35, 0, 0], knee: [0.45, 0, 0] }) },
      root: { y: -0.03, z: -0.1 },
    },
    seconds: 2.8,
    view: 1,
  },
  // Glute bridge: lying face up with knees bent and feet planted → hips driven up until
  // shoulders, hips and knees line up. Viewed side-on, since it would otherwise be end-on.
  bridge: {
    from: {
      joints: bothSides({ shoulder: [0, 0, 0.15], hip: [-1.1, 0, 0], knee: [2.3, 0, 0], ankle: [0.37, 0, 0] }),
      root: { pitch: -HALF_PI, y: 0.12, z: 1.25 },
    },
    to: {
      joints: { spine: [0.2, 0, 0], ...bothSides({ shoulder: [0, 0, 0.15], knee: [2.08, 0, 0], ankle: [-0.06, 0, 0] }) },
      root: { pitch: -HALF_PI - 0.45, y: 0.76, z: 1.16 },
    },
    seconds: 2.6,
    view: 1.2,
  },
  // Calf raise: flat-footed → up on the balls of the feet, which stay planted.
  rise: {
    from: { joints: bothSides({ shoulder: [0, 0, 0.1] }) },
    to: { joints: bothSides({ shoulder: [0, 0, 0.1], ankle: [0.55, 0, 0] }), root: { y: 0.08, z: 0.02 } },
    seconds: 2,
  },
  // Russian twist: seated, leaning back, with the hands carried from one side to the other.
  twist: {
    from: { joints: { spine: [-0.5, 0.55, 0], ...bothSides({ ...SEATED_LEGS, ...ARMS_HOLDING }) }, root: { y: -0.81, z: -0.35 } },
    to: { joints: { spine: [-0.5, -0.55, 0], ...bothSides({ ...SEATED_LEGS, ...ARMS_HOLDING }) }, root: { y: -0.81, z: -0.35 } },
    seconds: 2.4,
  },
  // Plank: an isometric hold, so only a slow, slight rise and settle shows it's alive.
  plank: { from: plankPose(0.09), to: plankPose(0.12), seconds: 4, view: 1.2 },
  // Side plank: likewise a hold, seen from the front so the stacked side reads.
  sidePlank: { from: sidePlankPose(0.27), to: sidePlankPose(0.3), seconds: 4, view: 0.25 },
  // Ab wheel: kneeling with hips flexed and hands under the shoulders → hips opened and
  // arms reaching far out, knees and hands staying on the floor as the wheel rolls.
  rollout: {
    from: {
      joints: { spine: [1.1, 0, 0], ...bothSides({ shoulder: [-1.645, 0, 0], hip: [-0.3, 0, 0], ...kneeling(0) }) },
      root: { pitch: 0.3, y: -0.45, z: -0.58 },
    },
    to: {
      joints: bothSides({ shoulder: [-2.44, 0, 0], hip: [-0.15, 0, 0], ...kneeling(1.2) }),
      root: { pitch: 1.35, y: -0.02, z: -0.83 },
    },
    seconds: 3.2,
    view: 1.2,
    hold: 'abWheel',
    reach: { from: [0.11, 0.1, 0.3], to: [0.11, 0.1, 1.16], pole: [0.3, 0, -1] },
  },
  // Dead bug: lying face up, one arm overhead and the opposite leg low, then swapping sides.
  deadBug: {
    from: {
      joints: {
        shoulderL: ARM_UP,
        shoulderR: ARM_OVERHEAD,
        hipL: LEG_LOW.hip,
        kneeL: LEG_LOW.knee,
        hipR: LEG_TABLETOP.hip,
        kneeR: LEG_TABLETOP.knee,
      },
      root: LYING_ON_BACK,
    },
    to: {
      joints: {
        shoulderL: ARM_OVERHEAD,
        shoulderR: ARM_UP,
        hipL: LEG_TABLETOP.hip,
        kneeL: LEG_TABLETOP.knee,
        hipR: LEG_LOW.hip,
        kneeR: LEG_LOW.knee,
      },
      root: LYING_ON_BACK,
    },
    seconds: 3.2,
    view: 1.2,
  },
  // Farmer's carry: walking in place, arms straight at the sides under the load.
  carry: {
    from: {
      joints: { ...ARMS_LOADED, hipL: LEG_FORWARD.hip, kneeL: LEG_FORWARD.knee, hipR: LEG_BEHIND.hip, kneeR: LEG_BEHIND.knee },
      root: { y: STRIDE_DROP },
    },
    to: {
      joints: { ...ARMS_LOADED, hipL: LEG_BEHIND.hip, kneeL: LEG_BEHIND.knee, hipR: LEG_FORWARD.hip, kneeR: LEG_FORWARD.knee },
      root: { y: STRIDE_DROP },
    },
    seconds: 1.4,
    view: 0.9,
  },
  // Cable crunch: kneeling tall, hands by the head → ribs curled down toward the hips.
  crunch: {
    from: { joints: { spine: [0.1, 0, 0], ...bothSides({ ...HANDS_BY_HEAD, ...kneeling(0) }) }, root: { y: -0.46, z: 0.15 } },
    to: { joints: { spine: [0.9, 0, 0], ...bothSides({ ...HANDS_BY_HEAD, ...kneeling(0) }) }, root: { y: -0.46, z: 0.15 } },
    seconds: 2.4,
    view: 0.9,
    hold: 'handles',
    cable: { to: [0, 2.15, 0.6], split: true },
  },
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Share of a rep spent paused at each end, and the lift's share of the moving time. */
const PAUSE = 0.08
const LIFT_SHARE = 0.42

/** Rep progress 0 → 1 → 0, with a brief pause at each end and a lift quicker than the
 *  lowering — the rhythm of a controlled rep, rather than a metronome's even swing. */
function repProgress(movement: Movement, seconds: number): number {
  const u = (((seconds / movement.seconds) % 1) + 1) % 1
  const moving = 1 - 2 * PAUSE
  const out = moving * (movement.lift === 'back' ? 1 - LIFT_SHARE : LIFT_SHARE)
  const ease = (x: number) => (1 - Math.cos(Math.PI * x)) / 2
  if (u < out) return ease(u / out)
  if (u < out + PAUSE) return 1
  if (u < 1 - PAUSE) return 1 - ease((u - out - PAUSE) / (moving - out))
  return 0
}

/** Leg proportions of the model (figure units), from its skeleton. */
const THIGH = 0.429
const SHIN = 0.456
const HIP_HEIGHT = 0.971
const BALL_HEIGHT = 0.015
/** Ankle → ball of the foot: its length and its rise above flat. */
const FOOT = 0.16
const FOOT_ANGLE = 0.46

/**
 * Hip, knee and ankle angles that reach a planted foot from the hips' position — a two-bone
 * solve in the side view, the knee bending forward as a knee does. The foot stays flat
 * (or tipped up onto its ball by `heel`).
 */
function plantLeg(root: { y: number; z: number }, footZ: number, heel = 0, raise = 0): Record<'hip' | 'knee' | 'ankle', Rotation> {
  const ballZ = footZ + FOOT * Math.cos(FOOT_ANGLE)
  const ankleY = BALL_HEIGHT + raise + FOOT * Math.sin(FOOT_ANGLE + heel)
  const ankleZ = ballZ - FOOT * Math.cos(FOOT_ANGLE + heel)
  const dy = ankleY - (HIP_HEIGHT + root.y)
  const dz = ankleZ - root.z
  const reach = Math.min(Math.max(Math.hypot(dy, dz), 0.2), THIGH + SHIN - 1e-6)
  const toFoot = Math.atan2(dz, -dy)
  const atHip = Math.acos((THIGH ** 2 + reach ** 2 - SHIN ** 2) / (2 * THIGH * reach))
  const thigh = toFoot + atHip
  const knee = Math.PI - Math.acos((THIGH ** 2 + SHIN ** 2 - reach ** 2) / (2 * THIGH * SHIN))
  return { hip: [-thigh, 0, 0], knee: [knee, 0, 0], ankle: [thigh - knee + heel, 0, 0] }
}

/**
 * The pose `seconds` into an endlessly repeating rep, eased so each end of the movement
 * slows to a stop like a controlled rep rather than bouncing. Joints missing from a
 * keyframe count as rest (zero rotation).
 */
export function poseAt(pattern: FigurePose, seconds: number): Pose {
  const movement = MOVEMENTS[pattern]

  const t = repProgress(movement, seconds)
  const { from, to } = movement

  const joints: Pose['joints'] = {}
  for (const joint of JOINTS) {
    const a = from.joints[joint]
    const b = to.joints[joint]
    if (!a && !b) continue
    const [ax, ay, az] = a ?? [0, 0, 0]
    const [bx, by, bz] = b ?? [0, 0, 0]
    joints[joint] = [lerp(ax, bx, t), lerp(ay, by, t), lerp(az, bz, t)]
  }

  const root = {
    x: lerp(from.root?.x ?? 0, to.root?.x ?? 0, t),
    y: lerp(from.root?.y ?? 0, to.root?.y ?? 0, t),
    z: lerp(from.root?.z ?? 0, to.root?.z ?? 0, t),
    pitch: lerp(from.root?.pitch ?? 0, to.root?.pitch ?? 0, t),
    roll: lerp(from.root?.roll ?? 0, to.root?.roll ?? 0, t),
  }
  const { feet } = movement
  if (feet) {
    for (const [side, footZ, heel, raise] of [
      ['L', feet.left, feet.leftHeel, feet.leftRaise],
      ['R', feet.right, feet.rightHeel, feet.rightRaise],
    ] as const) {
      // A foot left out (on a bench, in the air) keeps its keyframed angles.
      if (footZ === undefined) continue
      const leg = plantLeg(root, footZ, heel, raise)
      // Keep any sideways spread from the keyframes; the solve owns the bend.
      const spread = joints[`hip${side}`]
      joints[`hip${side}`] = [leg.hip[0], spread?.[1] ?? 0, spread?.[2] ?? 0]
      joints[`knee${side}`] = leg.knee
      joints[`ankle${side}`] = leg.ankle
    }
  }
  const pose: Pose = { joints, root }
  if (movement.reach) pose.hands = handTargets(movement.reach, t)
  if (movement.handle) {
    const [x, y, z] = movement.handle
    pose.handles = { left: [x, y, z], right: [-x, y, z] }
  }
  return pose
}

/** Both hands' targets `t` of the way through the rep, the right mirroring the left
 *  unless it has a path of its own. */
function handTargets(reach: NonNullable<Movement['reach']>, t: number): HandTargets {
  const along = (path: HandPath): Point => {
    const to = path.to ?? path.from
    const [x, y, z] = path.from.map((a, i) => lerp(a, to[i], t))
    return [x, y, z]
  }
  const [x, y, z] = along(reach)
  const [px, py, pz] = reach.pole
  const right = reach.right ? { at: along(reach.right), pole: reach.right.pole } : { at: [-x, y, z] as Point, pole: [-px, py, pz] as Point }
  return { left: { at: [x, y, z], pole: [px, py, pz] }, right }
}

/** How long one full rep of a movement takes, there and back. */
export function repSeconds(pattern: FigurePose): number {
  return MOVEMENTS[pattern].seconds
}

/** Seconds into the rep at its far end — the most telling still frame when motion is off. */
export function peakSeconds(pattern: FigurePose): number {
  const movement = MOVEMENTS[pattern]
  const out = (1 - 2 * PAUSE) * (movement.lift === 'back' ? 1 - LIFT_SHARE : LIFT_SHARE)
  return movement.seconds * (out + PAUSE / 2)
}

/** The turntable angle a movement reads best from. */
export function viewAngle(pattern: FigurePose): number {
  return MOVEMENTS[pattern].view ?? DEFAULT_VIEW
}

/** How a movement is staged: what the figure holds, the equipment around it and the
 *  camera's framing. Bodyweight moves hold nothing and stand in the open. */
export function stagingFor(pattern: FigurePose): { hold?: Hold; props: Prop[]; frame: Frame; cable?: Cable } {
  const { hold, props = [], frame = STANDING_FRAME, cable } = MOVEMENTS[pattern]
  return { hold, props, frame, cable }
}
