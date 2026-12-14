import { create } from 'zustand'
import type { Exercise } from '@/types'
import { storageService } from '@/services/storage'
import { validateExerciseForm } from '@/utils/validators'
import { useAuthStore } from '@/stores/auth'
import { syncUpsertExercise, syncDeleteExercise } from '@/services/cloudSync'

interface ExercisesState {
  exercises: Exercise[]
  loading: boolean
  error: string | null

  exerciseById: (id: string) => Exercise | undefined
  createExercise: (
    name: string,
    targetSets: number,
    targetReps: number,
    targetMuscleGroups: string[],
    notes?: string,
    restSeconds?: number,
    /** Makes it a timed exercise: each set is a hold of this many seconds. */
    targetSeconds?: number
  ) => Promise<Exercise>
  updateExercise: (id: string, updates: Partial<Omit<Exercise, 'id' | 'createdAt'>>) => Promise<Exercise>
  deleteExercise: (id: string) => Promise<void>
  loadExercises: () => Promise<void>
}

/**
 * Zustand store for managing the exercise library, backed by IndexedDB.
 */
export const useExercisesStore = create<ExercisesState>()((set, get) => ({
  exercises: [],
  loading: false,
  error: null,

  exerciseById: (id) => get().exercises.find((ex) => ex.id === id),

  createExercise: async (name, targetSets, targetReps, targetMuscleGroups, notes, restSeconds, targetSeconds) => {
    set({ loading: true, error: null })
    try {
      const errors = validateExerciseForm({ name, targetSets, targetReps, targetSeconds, targetMuscleGroups })
      const firstError = Object.values(errors)[0]
      if (firstError) throw new Error(firstError)

      const now = Date.now()
      const trimmedNotes = notes?.trim()
      const exercise: Exercise = {
        id: crypto.randomUUID(),
        name: name.trim(),
        targetSets,
        targetReps,
        ...(targetSeconds ? { targetSeconds } : {}),
        targetMuscleGroups,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        ...(restSeconds ? { restSeconds } : {}),
        createdAt: now,
        updatedAt: now,
      }

      set((state) => ({ exercises: [...state.exercises, exercise] }))
      await storageService.saveExercise(exercise)

      // Fire-and-forget cloud push — never blocks the UI; queued locally on failure
      // and retried automatically (see services/cloudSync.ts).
      const authUser = useAuthStore.getState().user
      if (authUser) syncUpsertExercise(authUser.id, exercise)

      return exercise
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to create exercise' })
      throw err
    } finally {
      set({ loading: false })
    }
  },

  updateExercise: async (id, updates) => {
    set({ loading: true, error: null })
    try {
      const existing = get().exercises.find((ex) => ex.id === id)
      if (!existing) {
        throw new Error('Exercise not found')
      }

      const merged = {
        name: updates.name ?? existing.name,
        targetSets: updates.targetSets ?? existing.targetSets,
        targetReps: updates.targetReps ?? existing.targetReps,
        // An explicit `targetSeconds: undefined` turns a timed exercise back into a rep-based one.
        targetSeconds: 'targetSeconds' in updates ? updates.targetSeconds : existing.targetSeconds,
        targetMuscleGroups: updates.targetMuscleGroups ?? existing.targetMuscleGroups,
        notes: 'notes' in updates ? updates.notes : existing.notes,
        restSeconds: 'restSeconds' in updates ? updates.restSeconds : existing.restSeconds,
      }
      const errors = validateExerciseForm(merged)
      const firstError = Object.values(errors)[0]
      if (firstError) throw new Error(firstError)

      const trimmedNotes = merged.notes?.trim()
      const updated: Exercise = {
        id: existing.id,
        name: merged.name.trim(),
        targetSets: merged.targetSets,
        targetReps: merged.targetReps,
        ...(merged.targetSeconds ? { targetSeconds: merged.targetSeconds } : {}),
        targetMuscleGroups: merged.targetMuscleGroups,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        ...(merged.restSeconds ? { restSeconds: merged.restSeconds } : {}),
        createdAt: existing.createdAt,
        updatedAt: Date.now(),
      }

      set((state) => ({
        exercises: state.exercises.map((ex) => (ex.id === id ? updated : ex)),
      }))
      await storageService.saveExercise(updated)

      const authUser = useAuthStore.getState().user
      if (authUser) syncUpsertExercise(authUser.id, updated)

      return updated
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update exercise' })
      throw err
    } finally {
      set({ loading: false })
    }
  },

  deleteExercise: async (id) => {
    set({ loading: true, error: null })
    try {
      set((state) => ({ exercises: state.exercises.filter((ex) => ex.id !== id) }))
      await storageService.deleteExercise(id)

      const authUser = useAuthStore.getState().user
      if (authUser) syncDeleteExercise(authUser.id, id)
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to delete exercise' })
      throw err
    } finally {
      set({ loading: false })
    }
  },

  loadExercises: async () => {
    set({ loading: true, error: null })
    try {
      const loaded = await storageService.getAllExercises()
      set({ exercises: loaded })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to load exercises' })
      throw err
    } finally {
      set({ loading: false })
    }
  },
}))
