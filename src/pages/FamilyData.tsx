import { useEffect, useMemo, useState } from "react";
import { Activity, CalendarDays, Clock3, Dumbbell, Footprints, RefreshCw, Scale, Utensils } from "lucide-react";
import { loadSharedProfileData, type SharedProfile, type SharedProfileSnapshot } from "../data/cloud";
import type { DailyLog, Workout } from "../types";
import { formatLogDate } from "../lib/aquarium";
import { formatWeight, workoutDuration, workoutSetCount, workoutVolume } from "../lib/format";

type Props = { profiles: SharedProfile[] };
type Entry =
  | { kind: "datarium"; date: string; profile: string; log: DailyLog }
  | { kind: "workout"; date: string; profile: string; workout: Workout };

function localDateKey(value: string) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function displayProfileName(profile: SharedProfile) {
  return profile.displayName === "Mon espace" ? "Ton frère" : profile.displayName;
}

function logSummary(log: DailyLog) {
  const values = [
    log.bodyWeight === undefined ? null : { icon: Scale, label: `${log.bodyWeight.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg` },
    log.calories === undefined ? null : { icon: Utensils, label: `${log.calories.toLocaleString("fr-FR")} kcal` },
    log.steps === undefined ? null : { icon: Footprints, label: `${log.steps.toLocaleString("fr-FR")} pas` },
  ].filter((value): value is NonNullable<typeof value> => value !== null);
  return values;
}

function WorkoutDetails({ workout }: { workout: Workout }) {
  return <>
    <div className="family-workout-meta"><span><Dumbbell size={13}/>{workoutSetCount(workout)} séries</span><span><Activity size={13}/>{formatWeight(workoutVolume(workout))}</span><span><Clock3 size={13}/>{workoutDuration(workout)} min</span></div>
    {workout.exercises.length > 0 && <div className="family-exercises">{workout.exercises.map((exercise) => <div className="family-exercise" key={exercise.id}>
      <strong>{exercise.exerciseName}</strong>
      <span>{exercise.sets.map((set, index) => `S${index + 1} · ${formatWeight(set.weight)} × ${set.reps}${set.rpe === undefined ? "" : ` · RPE ${set.rpe}`}`).join("   /   ")}</span>
      {exercise.note && <small>{exercise.note}</small>}
    </div>)}</div>}
    {workout.notes && <p className="family-workout-notes">{workout.notes}</p>}
  </>;
}

export default function FamilyData({ profiles }: Props) {
  const [snapshots, setSnapshots] = useState<SharedProfileSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void Promise.all(profiles.map((profile) => loadSharedProfileData(profile.id)))
      .then((data) => { if (active) setSnapshots(data); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Les données partagées n’ont pas pu être chargées."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [profiles, refreshKey]);

  const entries = useMemo(() => snapshots.flatMap((snapshot): Entry[] => [
    ...snapshot.dailyLogs.map((log) => ({ kind: "datarium" as const, date: log.date, profile: displayProfileName(snapshot), log })),
    ...snapshot.workouts.map((workout) => ({ kind: "workout" as const, date: localDateKey(workout.startedAt), profile: displayProfileName(snapshot), workout })),
  ]).sort((a, b) => b.date.localeCompare(a.date) || (a.kind === "workout" && b.kind === "workout" ? b.workout.startedAt.localeCompare(a.workout.startedAt) : a.kind === "workout" ? -1 : 1)), [snapshots]);

  const grouped = useMemo(() => entries.reduce<Record<string, Entry[]>>((result, entry) => {
    result[entry.date] = [...(result[entry.date] ?? []), entry];
    return result;
  }, {}), [entries]);

  const workoutCount = snapshots.reduce((sum, snapshot) => sum + snapshot.workouts.length, 0);
  const datariumCount = snapshots.reduce((sum, snapshot) => sum + snapshot.dailyLogs.length, 0);
  const profileTitle = snapshots.map(displayProfileName).join(" · ") || "Ton frère";

  return <div className="page-enter family-data-page">
    <section className="page-heading-row family-heading">
      <div><div className="eyebrow"><span className="eyebrow-line"/> AQUARIUM PARTAGÉ</div><h1>Le suivi de ton frère <span>au jour le jour.</span></h1><p className="page-intro">Ses relevés du Datarium et ses séances, réunis par date en lecture seule.</p></div>
      <button className="button button-subtle family-refresh" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}><RefreshCw size={15} className={loading ? "family-refreshing" : ""}/>{loading ? "Actualisation…" : "Actualiser"}</button>
    </section>

    <section className="panel family-overview">
      <div className="family-overview-title"><span className="family-avatar"><Activity size={20}/></span><div><small>ESPACE EN LECTURE SEULE</small><strong>{profileTitle}</strong></div></div>
      <div className="family-overview-stats"><div><strong>{workoutCount}</strong><span>séance{workoutCount === 1 ? "" : "s"}</span></div><div><strong>{datariumCount}</strong><span>jour{datariumCount === 1 ? "" : "s"} renseigné{datariumCount === 1 ? "" : "s"}</span></div></div>
    </section>

    {error ? <div className="empty-state family-empty"><div className="empty-plus"><CalendarDays size={19}/></div><strong>Le suivi n’a pas pu se charger</strong><span>{error}</span><button className="button button-primary" onClick={() => setRefreshKey((key) => key + 1)}>Réessayer</button></div>
      : loading ? <div className="empty-state family-empty"><div className="empty-plus"><RefreshCw size={19}/></div><strong>Chargement de ses données…</strong><span>Récupération des séances et des relevés datés.</span></div>
        : entries.length ? <div className="family-timeline">{Object.entries(grouped).map(([date, dayEntries]) => <section className="family-day" key={date}>
          <div className="family-day-heading"><span className="family-date-icon"><CalendarDays size={16}/></span><h2>{formatLogDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h2><span className="family-day-count">{dayEntries.length} entrée{dayEntries.length === 1 ? "" : "s"}</span></div>
          <div className="family-day-entries">{dayEntries.map((entry) => entry.kind === "datarium" ? <article className="panel family-entry family-datarium-entry" key={`${entry.profile}-${entry.date}-datarium`}>
            <div className="family-entry-icon"><Scale size={17}/></div><div className="family-entry-body"><div className="family-entry-heading"><div><small>DATARIUM · {entry.profile.toLocaleUpperCase("fr-FR")}</small><strong>Repères de la journée</strong></div></div><div className="family-log-metrics">{logSummary(entry.log).map(({ icon: Icon, label }) => <span key={label}><Icon size={14}/>{label}</span>)}</div></div>
          </article> : <article className="panel family-entry family-workout-entry" key={entry.workout.id}>
            <div className="family-entry-icon"><Dumbbell size={17}/></div><div className="family-entry-body"><div className="family-entry-heading"><div><small>SÉANCE · {entry.profile.toLocaleUpperCase("fr-FR")}</small><strong>{entry.workout.title}</strong></div><span className="family-workout-time">{new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(entry.workout.startedAt))}</span></div><WorkoutDetails workout={entry.workout}/></div>
          </article>)}</div>
        </section>)}</div> : <div className="empty-state family-empty"><div className="empty-plus"><CalendarDays size={19}/></div><strong>Aucune donnée pour le moment</strong><span>Ses relevés et ses séances apparaîtront ici dès qu’ils seront synchronisés.</span></div>}
  </div>;
}

