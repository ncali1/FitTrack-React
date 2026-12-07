# 3D models

## exercise-figure.glb

The character in the Library's 3D exercise preview (`src/components/library/ExercisePreview3D.tsx`).

- **Source:** `Superhero_Male_FullBody` from Quaternius's
  [Universal Base Characters](https://quaternius.itch.io/universal-base-characters) (free Standard pack).
- **License:** CC0 1.0 Universal (public domain), per the pack's `License_Standard.txt`. No attribution
  required.
- **Changes:** eyebrows, textures, UVs and vertex colours removed; geometry quantized
  (`KHR_mesh_quantization`) with glTF-Transform. Skeleton (Unreal-style bone names) left as-is — the
  bone names in `src/utils/figureRig.ts` depend on it.
- **Muscle map:** the body carries a custom vertex attribute, `_MUSCLE_REGION` (one float per vertex:
  0 = no muscle, else 1 + the region's index in `REGION_IDS`, `src/utils/muscleRegions.ts`). It's
  painted to anatomy in Blender by `scripts/paint-muscle-map.py`, which writes only that attribute
  and leaves the rest of the file untouched:

  ```bash
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/paint-muscle-map.py
  ```

  Re-run it after replacing the model; tune the region boundaries in the script.
