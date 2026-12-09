import { createClient } from "@supabase/supabase-js";
import type { DailyLog, Exercise, Workout } from "../types";
import { seedExercises } from "./seed";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
export const supabase = url && anonKey ? createClient(url, anonKey) : null;
const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export type CloudSnapshot = {
  exercises: Exercise[];
  workouts: Workout[];
  dailyLogs: DailyLog[];
  role: "viewer" | "athlete";
};

export type SharedProfile = { id: string; displayName: string };
export type SharedProfileSnapshot = SharedProfile & { workouts: Workout[]; dailyLogs: DailyLog[] };

export async function loadCloudData() {
  if (!supabase) throw new Error("Supabase n'est pas configuré.");
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Session Supabase expirée.");

  const [profileResult, exerciseResult, workoutResult, dailyLogResult] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase.from("exercises").select("id,name,muscle_group,category,equipment").eq("owner_id", user.id).order("name"),
    supabase.from("workouts").select("id,title,started_at,ended_at,notes,workout_exercises(id,exercise_id,exercise_name,note,order_index,sets(id,set_number,reps,weight,rpe,notes))").eq("owner_id", user.id).order("started_at", { ascending: false }),
    supabase.from("daily_logs").select("log_date,body_weight,calories,steps").eq("owner_id", user.id).order("log_date"),
  ]);
  if (profileResult.error) throw profileResult.error;
  if (exerciseResult.error) throw exerciseResult.error;
  if (workoutResult.error) throw workoutResult.error;
  if (dailyLogResult.error) throw dailyLogResult.error;
  const role: "viewer" | "athlete" = profileResult.data.role === "viewer" ? "viewer" : "athlete";
  let exercises: Exercise[] = (exerciseResult.data ?? []).map((row) => ({
    id: row.id, name: row.name, muscleGroup: row.muscle_group, category: row.category, equipment: row.equipment,
  }));
  if (!exercises.length && role === "athlete") {
    const defaults = seedExercises.map((exercise) => ({
      id: crypto.randomUUID(), owner_id: user.id, name: exercise.name, muscle_group: exercise.muscleGroup, category: exercise.category, equipment: exercise.equipment,
    }));
    const { error } = await supabase.from("exercises").upsert(defaults, { onConflict: "owner_id,name", ignoreDuplicates: true });
    if (error) throw error;
    const { data: seeded, error: seedReadError } = await supabase.from("exercises").select("id,name,muscle_group,category,equipment").eq("owner_id", user.id).order("name");
    if (seedReadError) throw seedReadError;
    exercises = (seeded ?? []).map((row) => ({ id: row.id, name: row.name, muscleGroup: row.muscle_group, category: row.category, equipment: row.equipment }));
  }
  const workouts: Workout[] = (workoutResult.data ?? []).map((row) => ({
    id: row.id, title: row.title, startedAt: row.started_at, endedAt: row.ended_at ?? undefined, notes: row.notes ?? "",
    exercises: [...(row.workout_exercises ?? [])].sort((a, b) => a.order_index - b.order_index).map((item) => ({
      id: item.id, exerciseId: item.exercise_id ?? "", exerciseName: item.exercise_name, note: item.note ?? "",
      sets: [...(item.sets ?? [])].sort((a, b) => a.set_number - b.set_number).map((set) => ({
        id: set.id, reps: set.reps, weight: Number(set.weight), rpe: set.rpe == null ? undefined : Number(set.rpe), notes: set.notes ?? "",
      })),
    })),
  }));
  const dailyLogs: DailyLog[] = (dailyLogResult.data ?? []).map((row) => ({
    date: row.log_date,
    bodyWeight: row.body_weight == null ? undefined : Number(row.body_weight),
    calories: row.calories == null ? undefined : Number(row.calories),
    steps: row.steps == null ? undefined : Number(row.steps),
  }));
  return { exercises, workouts, dailyLogs, role } satisfies CloudSnapshot;
}

export async function loadSharedProfiles(): Promise<SharedProfile[]> {
  if (!supabase) return [];
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Session Supabase expirée.");

  const { data: shares, error: shareError } = await supabase
    .from("profile_shares")
    .select("owner_id")
    .eq("reader_id", user.id);
  if (shareError) throw shareError;
  const profileIds = [...new Set((shares ?? []).map((share) => share.owner_id))];
  if (!profileIds.length) return [];

  const { data: profiles, error: profileError } = await supabase
    .from("profiles")
    .select("id,display_name")
    .in("id", profileIds);
  if (profileError) throw profileError;
  return (profiles ?? []).map((profile) => ({ id: profile.id, displayName: profile.display_name }));
}

export async function loadSharedProfileData(profileId: string): Promise<SharedProfileSnapshot> {
  if (!supabase) throw new Error("Supabase n'est pas configuré.");
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Session Supabase expirée.");

  const { data: share, error: shareError } = await supabase
    .from("profile_shares")
    .select("owner_id")
    .eq("reader_id", user.id)
    .eq("owner_id", profileId)
    .maybeSingle();
  if (shareError) throw shareError;
  if (!share) throw new Error("Cet aquarium n’est plus partagé avec ton compte.");

  const [profileResult, workoutResult, dailyLogResult] = await Promise.all([
    supabase.from("profiles").select("id,display_name").eq("id", profileId).single(),
    supabase.from("workouts").select("id,title,started_at,ended_at,notes,workout_exercises(id,exercise_id,exercise_name,note,order_index,sets(id,set_number,reps,weight,rpe,notes))").eq("owner_id", profileId).order("started_at", { ascending: false }),
    supabase.from("daily_logs").select("log_date,body_weight,calories,steps").eq("owner_id", profileId).order("log_date", { ascending: false }),
  ]);
  if (profileResult.error) throw profileResult.error;
  if (workoutResult.error) throw workoutResult.error;
  if (dailyLogResult.error) throw dailyLogResult.error;

  const workouts: Workout[] = (workoutResult.data ?? []).map((row) => ({
    id: row.id, title: row.title, startedAt: row.started_at, endedAt: row.ended_at ?? undefined, notes: row.notes ?? "",
    exercises: [...(row.workout_exercises ?? [])].sort((a, b) => a.order_index - b.order_index).map((item) => ({
      id: item.id, exerciseId: item.exercise_id ?? "", exerciseName: item.exercise_name, note: item.note ?? "",
      sets: [...(item.sets ?? [])].sort((a, b) => a.set_number - b.set_number).map((set) => ({
        id: set.id, reps: set.reps, weight: Number(set.weight), rpe: set.rpe == null ? undefined : Number(set.rpe), notes: set.notes ?? "",
      })),
    })),
  }));
  const dailyLogs: DailyLog[] = (dailyLogResult.data ?? []).map((row) => ({
    date: row.log_date,
    bodyWeight: row.body_weight == null ? undefined : Number(row.body_weight),
    calories: row.calories == null ? undefined : Number(row.calories),
    steps: row.steps == null ? undefined : Number(row.steps),
  }));

  return { id: profileResult.data.id, displayName: profileResult.data.display_name, workouts, dailyLogs };
}

export async function saveCloudWorkout(workout: Workout) {
  if (!supabase) return;
  const { error } = await supabase.rpc("save_workout", {
    p_workout: {
      id: workout.id, title: workout.title, started_at: workout.startedAt, ended_at: workout.endedAt ?? null, notes: workout.notes ?? "",
      exercises: workout.exercises.map((exercise, index) => ({
        // Planned exercises use stable slugs (for example `plan-chest-press`),
        // while the database relation accepts only UUIDs from the exercise library.
        id: exercise.id, exercise_id: UUID_PATTERN.test(exercise.exerciseId) ? exercise.exerciseId : null, exercise_name: exercise.exerciseName, note: exercise.note ?? "", order_index: index,
        sets: exercise.sets.map((set, setIndex) => ({ id: set.id, set_number: setIndex + 1, reps: set.reps, weight: set.weight, rpe: set.rpe ?? null, notes: set.notes ?? "" })),
      })),
    },
  });
  if (error) throw error;
}

export async function deleteCloudWorkout(id: string) {
  if (!supabase) return;
  const { error } = await supabase.from("workouts").delete().eq("id", id);
  if (error) throw error;
}

export async function saveCloudDailyLog(log: DailyLog) {
  if (!supabase) return;
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Session Supabase expirée.");
  const { error } = await supabase.from("daily_logs").upsert({
    owner_id: user.id,
    log_date: log.date,
    body_weight: log.bodyWeight ?? null,
    calories: log.calories ?? null,
    steps: log.steps ?? null,
  }, { onConflict: "owner_id,log_date" });
  if (error) throw error;
}

export async function mergeLocalDataIntoCloud(
  local: { exercises: Exercise[]; workouts: Workout[]; dailyLogs: DailyLog[] },
  cloud: CloudSnapshot,
) {
  if (!supabase || cloud.role === "viewer") return cloud;
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Session Supabase expirée.");

  const cloudExerciseNames = new Set(cloud.exercises.map((exercise) => exercise.name));
  const missingExercises = local.exercises.filter((exercise) => !cloudExerciseNames.has(exercise.name));
  if (missingExercises.length) {
    const { error } = await supabase.from("exercises").upsert(missingExercises.map((exercise) => ({
      id: exercise.id,
      owner_id: user.id,
      name: exercise.name,
      muscle_group: exercise.muscleGroup,
      category: exercise.category,
      equipment: exercise.equipment,
    })), { onConflict: "owner_id,name", ignoreDuplicates: true });
    if (error) throw error;
  }

  const cloudWorkoutIds = new Set(cloud.workouts.map((workout) => workout.id));
  for (const workout of local.workouts) {
    if (!cloudWorkoutIds.has(workout.id)) await saveCloudWorkout(workout);
  }

  const cloudLogDates = new Set(cloud.dailyLogs.map((log) => log.date));
  const missingLogs = local.dailyLogs.filter((log) => !cloudLogDates.has(log.date));
  if (missingLogs.length) {
    const { error } = await supabase.from("daily_logs").upsert(missingLogs.map((log) => ({
      owner_id: user.id,
      log_date: log.date,
      body_weight: log.bodyWeight ?? null,
      calories: log.calories ?? null,
      steps: log.steps ?? null,
    })), { onConflict: "owner_id,log_date", ignoreDuplicates: true });
    if (error) throw error;
  }

  return missingExercises.length || local.workouts.some((workout) => !cloudWorkoutIds.has(workout.id)) || missingLogs.length
    ? loadCloudData()
    : cloud;
}

export async function saveCloudExercise(exercise: Exercise) {
  if (!supabase) return;
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Session Supabase expirée.");
  const { error } = await supabase.from("exercises").upsert({
    id: exercise.id, owner_id: user.id, name: exercise.name, muscle_group: exercise.muscleGroup, category: exercise.category, equipment: exercise.equipment,
  });
  if (error) throw error;
}

export async function deleteCloudExercise(id: string) {
  if (!supabase) return;
  const { error } = await supabase.from("exercises").delete().eq("id", id);
  if (error) throw error;
}

