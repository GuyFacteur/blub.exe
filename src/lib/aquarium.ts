import type { DailyLog, Workout, WorkoutExercise } from "../types";

export const evolutions = [
  "Œuf de Blub", "Éclosion", "Mini Blub", "Bébé nageur", "Blub Juvénile", "Blub Actif", "Blub Alerte", "Blub Évolué", "Blub Étincelant", "Blub Sportif",
  "Blub Corallien", "Blub Plongeur", "Blub Voltigeur", "Blub Solaire", "Blub Ninja", "Blub Corsaire", "Blub Gardien", "Blub Mécanique", "Blub Astronaute", "Blub Fantôme",
  "Blub Mage", "Blub Draconique", "Blub DJ des abysses", "Blub Monarque", "Blub Cyber", "Blub Céleste", "Blub Cristallin", "Blub Divin", "Blub Nébuleux", "Blub Galactique",
] as const;

export const levelThreshold = (level: number) => {
  let total = 0;
  for (let current = 1; current < level; current += 1) total += 150 + (current - 1) * 30;
  return total;
};

export const getLevelState = (totalXp: number) => {
  let level = 1;
  while (level < 30 && totalXp >= levelThreshold(level + 1)) level += 1;
  const floor = levelThreshold(level);
  const next = level < 30 ? levelThreshold(level + 1) : floor;
  return {
    level,
    name: evolutions[level - 1],
    nextName: level < 30 ? evolutions[level] : null,
    currentXp: Math.max(0, totalXp - floor),
    neededXp: Math.max(0, next - floor),
    progress: level < 30 ? Math.min(1, Math.max(0, (totalXp - floor) / (next - floor))) : 1,
    totalXp,
  };
};

export const getLocalDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const formatLogDate = (date: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Intl.DateTimeFormat("fr-FR", options).format(new Date(`${date}T12:00:00`));

export const effectiveSets = (workout: Workout) => workout.exercises.reduce((total, exercise) =>
  total + exercise.sets.filter((set) => set.completed !== false && set.reps >= 1 && (set.rpe === undefined || set.rpe >= 6)).length, 0);

type Performance = { weight: number; reps: number };
const exerciseKey = (exercise: WorkoutExercise) => exercise.exerciseId || exercise.exerciseName.trim().toLocaleLowerCase("fr");

export function calculateXp(workouts: Workout[], logs: DailyLog[]) {
  const byDate = new Map<string, number>();
  const add = (date: string, amount: number) => byDate.set(date, (byDate.get(date) ?? 0) + amount);
  const bestByExercise = new Map<string, Performance>();
  const completed = workouts.filter((workout) => workout.endedAt).sort((a, b) => a.endedAt!.localeCompare(b.endedAt!));

  completed.forEach((workout) => {
    const date = getLocalDateKey(new Date(workout.endedAt!));
    const sets = effectiveSets(workout);
    add(date, 8 + Math.min(20, sets));

    const bestInWorkout = new Map<string, Performance>();
    workout.exercises.forEach((exercise) => {
      const key = exerciseKey(exercise);
      const candidate = exercise.sets.reduce<Performance | null>((best, set) => {
        if (set.completed === false || set.reps < 1 || (set.rpe !== undefined && set.rpe < 6)) return best;
        if (!best || set.weight > best.weight || (set.weight === best.weight && set.reps > best.reps)) return { weight: set.weight, reps: set.reps };
        return best;
      }, null);
      if (!candidate) return;
      const previous = bestInWorkout.get(key);
      if (!previous || candidate.weight > previous.weight || (candidate.weight === previous.weight && candidate.reps > previous.reps)) bestInWorkout.set(key, candidate);
    });
    bestInWorkout.forEach((candidate, key) => {
      const previous = bestByExercise.get(key);
      if (previous && (candidate.weight > previous.weight || (candidate.weight === previous.weight && candidate.reps > previous.reps))) {
        add(date, 4);
        bestByExercise.set(key, candidate);
      } else if (!previous) bestByExercise.set(key, candidate);
    });
  });

  logs.forEach((log) => {
    const recorded = [log.bodyWeight, log.calories, log.steps].filter((value) => value !== undefined).length;
    if (!recorded) return;
    add(log.date, recorded * 2);
    if (log.steps !== undefined) {
      if (log.steps >= 5000) add(log.date, 3);
      if (log.steps >= 8000) add(log.date, 2);
      if (log.steps >= 10000) add(log.date, 2);
    }
  });

  const totalXp = [...byDate.values()].reduce((total, amount) => total + amount, 0);
  const todayXp = byDate.get(getLocalDateKey(new Date())) ?? 0;
  return { ...getLevelState(totalXp), todayXp, xpByDate: byDate };
}
