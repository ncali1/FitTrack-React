"""Paints the exercise figure's muscle map and stores it in the model file.

    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \\
        --python scripts/paint-muscle-map.py [-- path/to/exercise-figure.glb]

Each body vertex gets a region number (0 = no muscle, else 1 + its index in REGIONS),
written to the GLB as the custom vertex attribute `_MUSCLE_REGION`. figureScene reads it
to light up the targeted muscles. The regions follow anatomy (a pec shape from collarbone
to the bottom of the pec, deltoid caps, obliques with the core, lats and traps with the
back…), measured from the rest pose against landmarks taken from the skeleton.

Only the new attribute is added; the model's geometry, skin and compression are left
byte-for-byte as they were. Re-running replaces the attribute's values in place.
"""
import json
import re
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
GLB = Path(args[0]) if args else ROOT / 'src/assets/models/exercise-figure.glb'

# Must match REGION_IDS in src/utils/muscleRegions.ts (the app maps value - 1 into it).
REGIONS = ['shoulders', 'chest', 'core', 'biceps', 'triceps', 'forearms', 'back',
           'glutes', 'quadriceps', 'hamstrings', 'calves']
ATTRIBUTE = '_MUSCLE_REGION'
BODY_NODE = 'SuperHero_Male'


def rid(name):
    return REGIONS.index(name) + 1


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# --- Paint ----------------------------------------------------------------------------

for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
bpy.ops.import_scene.gltf(filepath=str(GLB), disable_bone_shape=True)
body = bpy.data.objects[BODY_NODE]
armature = bpy.data.objects['Armature']
bone_names = [g.name for g in body.vertex_groups]


def joint(name):
    return armature.matrix_world @ armature.data.bones[name].head_local


# Landmarks (Blender space: Z up, the figure faces -Y, arms out along X in the T-pose).
SHOULDER = joint('upperarm_l')
ELBOW_X = joint('lowerarm_l').x
KNEE_Z = joint('calf_l').z


def strongest_bone(vertex):
    best, weight = '', -1.0
    for group in vertex.groups:
        if group.weight > weight:
            best, weight = bone_names[group.group], group.weight
    return best


def classify(p, n, bone):
    """The region for a vertex at `p` with normal `n`, mostly moved by `bone`."""
    ax = abs(p.x)
    out = n.x if p.x >= 0 else -n.x  # how much the skin faces away from the midline
    if re.match(r'^(hand|index|middle|ring|pinky|thumb|foot|ball)_', bone) or bone in ('Head', 'neck_01'):
        return 0

    # Arms, measured along the T-pose arm from the shoulder joint.
    is_arm = ax > 0.2 and abs(p.z - SHOULDER.z) < 0.09 and bone.startswith(('upperarm', 'lowerarm', 'clavicle'))
    if is_arm or bone.startswith('lowerarm'):
        if bone.startswith('lowerarm') or ax > ELBOW_X - 0.02:
            return rid('forearms')
        radial = Vector((0, p.y - SHOULDER.y, p.z - SHOULDER.z))
        length = radial.length or 1
        # The deltoid reaches further down the outside of the arm than the armpit side.
        if ax - SHOULDER.x < 0.115 * (0.7 + 0.55 * max(radial.z / length, -0.6)):
            return rid('shoulders')
        return rid('biceps') if radial.y < 0 else rid('triceps')
    # Shoulder caps, over the joint.
    if 0.15 <= ax <= 0.24 and p.z > 1.40 and (abs(p.y - 0.03) < 0.10 or n.z > 0.3):
        return rid('shoulders')

    front = n.y < -0.25 or (n.y < 0.25 and p.y < 0.0)
    back_facing = n.y > 0.25

    # Torso.
    if bone.startswith(('spine', 'clavicle', 'pelvis')) or (ax < 0.2 and p.z > 0.9):
        u = min(ax / 0.18, 1.0)
        chest_low = 1.255 + 0.075 * u * u  # bottom of the pec, sweeping up to the armpit
        chest_top = 1.445 - 0.035 * u  # collarbone
        if p.z > 1.43 and ax < 0.15 and p.y > 0.0 and n.y > -0.2:
            return rid('back')  # traps, along the top of the shoulders
        if p.z > 1.49:
            return rid('back') if back_facing else 0
        if front and n.y < -0.1:
            if chest_low <= p.z <= chest_top and 0.004 < ax <= 0.175:
                return rid('chest')
            if p.z > chest_top:
                return 0
        crest = 0.985 + 0.04 * u  # top of the hip bone, rising toward the sides
        if out > 0.75 and crest <= p.z < 1.2 and not back_facing:
            return rid('core')  # obliques; above them the flank is lats
        if back_facing or (p.y > 0.02 and n.y > -0.05):
            if p.z >= crest:
                return rid('back')
            return rid('glutes') if p.z >= 0.80 else rid('hamstrings')
        if 0.955 + 0.05 * u <= p.z < chest_low:
            return rid('core')
        if p.z >= 0.955 + 0.05 * u:
            return 0

    # Thighs.
    if bone.startswith('thigh') or (0.56 < p.z < 0.98):
        if back_facing or (n.y > 0.05 and p.y > 0.06):
            if 0.80 - 0.03 * (ax / 0.2) <= p.z < 1.0:
                return rid('glutes')
            return rid('hamstrings') if p.z >= KNEE_Z + 0.05 else 0
        if -out > 0.55 and ax < 0.12:
            return 0  # inner thigh (adductors)
        crease = 0.905 + 0.07 * smooth(0.08, 0.19, ax)  # hip crease
        return rid('quadriceps') if KNEE_Z + 0.03 <= p.z <= crease else 0

    # Lower legs: calves on the back, shins left bare.
    if bone.startswith('calf') or p.z <= 0.56:
        return rid('calves') if n.y > 0.12 and 0.17 <= p.z <= KNEE_Z + 0.02 else 0
    return 0


world, normals = body.matrix_world, body.matrix_world.to_3x3()
regions = [
    classify(world @ v.co, (normals @ v.normal).normalized(), strongest_bone(v))
    for v in body.data.vertices
]

# --- Store ----------------------------------------------------------------------------

data = bytearray(GLB.read_bytes())
json_length = struct.unpack_from('<I', data, 12)[0]
gltf = json.loads(data[20:20 + json_length])
bin_offset = 20 + json_length + 8
binary = bytearray(data[bin_offset:])

node = next(n for n in gltf['nodes'] if n.get('name') == BODY_NODE)
primitive = gltf['meshes'][node['mesh']]['primitives'][0]
count = gltf['accessors'][primitive['attributes']['POSITION']]['count']
if count != len(regions):
    sys.exit(f'{BODY_NODE} has {count} vertices in the GLB but {len(regions)} in Blender; order is not shared')

# FLOAT keeps every element 4-byte aligned, as glTF requires of vertex attributes.
values = struct.pack(f'<{count}f', *regions)
if ATTRIBUTE in primitive['attributes']:
    accessor = gltf['accessors'][primitive['attributes'][ATTRIBUTE]]
    view = gltf['bufferViews'][accessor['bufferView']]
    start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    binary[start:start + len(values)] = values
else:
    start = (len(binary) + 3) & ~3
    binary.extend(b'\0' * (start - len(binary)))
    binary.extend(values)
    gltf['bufferViews'].append({'buffer': 0, 'byteOffset': start, 'byteLength': len(values), 'target': 34962})
    gltf['accessors'].append({
        'bufferView': len(gltf['bufferViews']) - 1, 'componentType': 5126, 'count': count, 'type': 'SCALAR',
        'min': [float(min(regions))], 'max': [float(max(regions))],
    })
    primitive['attributes'][ATTRIBUTE] = len(gltf['accessors']) - 1
gltf['buffers'][0]['byteLength'] = len(binary)

encoded = json.dumps(gltf, separators=(',', ':')).encode()
encoded += b' ' * (-len(encoded) % 4)
binary += b'\0' * (-len(binary) % 4)
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(encoded) + 8 + len(binary))
out += struct.pack('<II', len(encoded), 0x4E4F534A) + encoded
out += struct.pack('<II', len(binary), 0x004E4942) + binary
GLB.write_bytes(out)

summary = {name: regions.count(i + 1) for i, name in enumerate(REGIONS)}
print(f'Painted {GLB.name}: {summary}, unpainted {regions.count(0)}')
