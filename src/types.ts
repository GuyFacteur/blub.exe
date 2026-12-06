export type Exercise = {
  id: string;
  name: string;
  muscleGroup: string;
  category: string;
  equipment: string;
};

export type TrainingSet = {
  id: string;
  reps: number;
  weight: number;
  completed?: boolean;
  rpe?: number;
  notes?: string;
};

export type WorkoutExercise = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup?: string;
  note?: string;
  sets: TrainingSet[];
};

export type Workout = {
  id: string;
  title: string;
  startedAt: string;
  endedAt?: string;
  notes?: string;
  exercises: WorkoutExercise[];
};

export type DailyLog = {
  date: string;
  bodyWeight?: number;
  calories?: number;
  steps?: number;
};

export type Page = "home" | "lab" | "workout" | "history" | "datarium" | "progress" | "family";

