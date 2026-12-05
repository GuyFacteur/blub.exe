import type { Workout } from "../types";

export type PlannedExercise = {
  name: string;
  muscleGroup: string;
  sets: number;
  repsMin: number;
  repsMax: number;
};

export type PlannedSession = {
  id: string;
  name: string;
  focus: string;
  exercises: PlannedExercise[];
};

export const trainingBlock: { name: string; sessions: PlannedSession[] } = {
  name: "Bloc 01 · Upper / Lower",
  sessions: [
    {
      id: "upper",
      name: "Séance UPPER",
      focus: "Haut du corps · poussée et tirage",
      exercises: [
        { name: "Chest Press", muscleGroup: "Pectoraux", sets: 5, repsMin: 6, repsMax: 8 },
        { name: "Développé couché incliné (Smith machine)", muscleGroup: "Pectoraux", sets: 4, repsMin: 8, repsMax: 12 },
        { name: "Écarté unilatéral à la poulie", muscleGroup: "Pectoraux", sets: 3, repsMin: 12, repsMax: 15 },
        { name: "Triceps Pushdown", muscleGroup: "Triceps", sets: 4, repsMin: 10, repsMax: 12 },
        { name: "Développé militaire (haltère)", muscleGroup: "Épaules", sets: 3, repsMin: 6, repsMax: 8 },
        { name: "Tirage vertical", muscleGroup: "Dos", sets: 2, repsMin: 12, repsMax: 15 },
        { name: "Curl incliné full amplitude", muscleGroup: "Biceps", sets: 4, repsMin: 10, repsMax: 12 },
        { name: "Rowing Machine", muscleGroup: "Dos", sets: 3, repsMin: 8, repsMax: 10 },
      ],
    },
    {
      id: "lower",
      name: "Séance LOWER",
      focus: "Bas du corps · jambes et gainage",
      exercises: [
        { name: "Extension triceps (poulie haute)", muscleGroup: "Triceps", sets: 3, repsMin: 12, repsMax: 15 },
        { name: "Élévation latérale (haltère)", muscleGroup: "Épaules", sets: 5, repsMin: 10, repsMax: 12 },
        { name: "Cyclist Squat", muscleGroup: "Quadriceps", sets: 5, repsMin: 12, repsMax: 12 },
        { name: "Presse à cuisse (toes)", muscleGroup: "Quadriceps", sets: 5, repsMin: 6, repsMax: 10 },
        { name: "RDL", muscleGroup: "Ischio-jambiers", sets: 3, repsMin: 8, repsMax: 10 },
        { name: "Adduction Machine", muscleGroup: "Adducteurs", sets: 2, repsMin: 15, repsMax: 20 },
        { name: "Kickback (poulie basse)", muscleGroup: "Fessiers", sets: 4, repsMin: 12, repsMax: 15 },
        { name: "Crunch (poulie)", muscleGroup: "Abdominaux", sets: 6, repsMin: 10, repsMax: 12 },
      ],
    },
    {
      id: "upper2",
      name: "Séance UPPER2",
      focus: "Haut du corps · deuxième variante",
      exercises: [
        { name: "Magyc Triceps", muscleGroup: "Triceps", sets: 3, repsMin: 10, repsMax: 12 },
        { name: "Chest Press", muscleGroup: "Pectoraux", sets: 4, repsMin: 6, repsMax: 8 },
        { name: "Écarté unilatéral (poulie basse)", muscleGroup: "Pectoraux", sets: 4, repsMin: 10, repsMax: 12 },
        { name: "Extension triceps (poulie haute)", muscleGroup: "Triceps", sets: 3, repsMin: 10, repsMax: 12 },
        { name: "Développé militaire (machine)", muscleGroup: "Épaules", sets: 4, repsMin: 6, repsMax: 8 },
        { name: "Élévation frontale (haltère)", muscleGroup: "Épaules", sets: 4, repsMin: 10, repsMax: 12 },
        { name: "Tirage vertical PN", muscleGroup: "Dos", sets: 3, repsMin: 8, repsMax: 12 },
        { name: "Tirage buste soutenu (haltère)", muscleGroup: "Dos", sets: 2, repsMin: 8, repsMax: 10 },
      ],
    },
  ],
};

export const plannedSetCount = (session: PlannedSession) =>
  session.exercises.reduce((total, exercise) => total + exercise.sets, 0);

export const repRangeLabel = (exercise: PlannedExercise) =>
  exercise.repsMin === exercise.repsMax ? `${exercise.repsMin}` : `${exercise.repsMin}–${exercise.repsMax}`;

export function createWorkoutFromPlan(session: PlannedSession): Workout {
  const startedAt = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: session.name,
    startedAt,
    notes: `${trainingBlock.name} · ${session.focus}`,
    exercises: session.exercises.map((exercise) => ({
      id: crypto.randomUUID(),
      exerciseId: `plan-${exercise.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
      exerciseName: exercise.name,
      muscleGroup: exercise.muscleGroup,
      note: `Cible : ${repRangeLabel(exercise)} répétitions.`,
      sets: Array.from({ length: exercise.sets }, () => ({ id: crypto.randomUUID(), reps: 0, weight: 0, completed: false })),
    })),
  };
}
