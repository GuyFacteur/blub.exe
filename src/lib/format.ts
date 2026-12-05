import type { Workout } from "../types";

export const formatDate = (value: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Intl.DateTimeFormat("fr-FR", options).format(new Date(value));

export const formatWeight = (value: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(value)} kg`;

export const workoutVolume = (workout: Workout) => workout.exercises.reduce((total, exercise) =>
  total + exercise.sets.reduce((sum, set) => sum + set.weight * set.reps, 0), 0);

export const workoutSetCount = (workout: Workout) => workout.exercises.reduce((total, exercise) => total + exercise.sets.length, 0);

export const workoutDuration = (workout: Workout) => {
  if (!workout.endedAt) return 0;
  return Math.max(0, Math.round((new Date(workout.endedAt).getTime() - new Date(workout.startedAt).getTime()) / 60_000));
};

export const getWeekStart = (date: Date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
};
