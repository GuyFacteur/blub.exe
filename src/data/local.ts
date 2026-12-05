import type { DailyLog, Exercise, Workout } from "../types";
import { seedExercises } from "./seed";

const key = (scope: string, name: string) => `repere.${scope}.${name}.v1`;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const loadLocalWorkouts = (scope = "local") => read<Workout[]>(key(scope, "workouts"), []);
export const loadLocalExercises = (scope = "local") => read<Exercise[]>(key(scope, "exercises"), seedExercises);
export const loadLocalDraft = (scope = "local") => read<Workout | null>(key(scope, "draft"), null);
export const loadLocalDailyLogs = (scope = "local") => read<DailyLog[]>(key(scope, "daily-logs"), []);
export const saveLocalWorkouts = (items: Workout[], scope = "local") => localStorage.setItem(key(scope, "workouts"), JSON.stringify(items));
export const saveLocalExercises = (items: Exercise[], scope = "local") => localStorage.setItem(key(scope, "exercises"), JSON.stringify(items));
export const saveLocalDailyLogs = (items: DailyLog[], scope = "local") => localStorage.setItem(key(scope, "daily-logs"), JSON.stringify(items));
export const saveLocalDraft = (draft: Workout | null, scope = "local") => {
  if (draft) localStorage.setItem(key(scope, "draft"), JSON.stringify(draft));
  else localStorage.removeItem(key(scope, "draft"));
};
