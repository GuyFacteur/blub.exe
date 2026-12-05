import { useMemo, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, BarChart3, CalendarDays, Trophy } from "lucide-react";
import type { Exercise, Workout } from "../types";
import { formatDate, formatWeight, workoutVolume } from "../lib/format";

type Props = { workouts: Workout[]; exercises: Exercise[] };

type Point = { date: string; label: string; weight: number; reps: number; volume: number };
function Chart({ points, mode }: { points: Point[]; mode: "weight" | "volume" | "reps" }) {
  if (!points.length) return <div className="chart-placeholder"><Activity size={21} /><span>Les graphiques apparaîtront après tes premières séances.</span></div>;
  const W = 680, H = 230, pad = { top: 16, right: 12, bottom: 38, left: 48 };
  const value = (point: Point) => mode === "weight" ? point.weight : mode === "volume" ? point.volume : point.reps;
  const vals = points.map(value);
  const min = Math.min(...vals), max = Math.max(...vals), range = max - min || max || 1;
  const coords = points.map((point, index) => ({
    x: pad.left + (points.length === 1 ? (W - pad.left - pad.right) / 2 : index * (W - pad.left - pad.right) / (points.length - 1)),
    y: pad.top + (H - pad.top - pad.bottom) - (value(point) - min) / range * (H - pad.top - pad.bottom), point,
  }));
  const path = coords.map((point, index) => `${index ? "L" : "M"}${point.x},${point.y}`).join(" ");
  const area = `${path} L${coords.at(-1)!.x},${H - pad.bottom} L${coords[0].x},${H - pad.bottom} Z`;
  const ticks = Array.from({ length: 4 }, (_, index) => min + range * index / 3);
  return <svg className="progress-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={mode === "weight" ? "Évolution de la charge maximale" : mode === "volume" ? "Évolution du volume par séance" : "Évolution des répétitions par séance"}>
    <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#b5f36d" stopOpacity=".23"/><stop offset="100%" stopColor="#b5f36d" stopOpacity="0"/></linearGradient></defs>
    {ticks.map((tick, index) => { const y = H - pad.bottom - index * (H - pad.top - pad.bottom) / 3; return <g key={index}><line x1={pad.left} x2={W - pad.right} y1={y} y2={y} className="chart-gridline"/><text x={pad.left - 9} y={y + 4} textAnchor="end" className="chart-axis-label">{Math.round(tick)}</text></g>; })}
    <path d={area} fill="url(#chartFill)"/><path d={path} fill="none" className="chart-line" strokeLinecap="round" strokeLinejoin="round"/>
    {coords.map((point, index) => <g key={`${point.point.date}-${index}`}><circle className="chart-point" cx={point.x} cy={point.y} r="4"/><text x={point.x} y={H - 12} textAnchor="middle" className="chart-axis-label">{point.point.label}</text><title>{formatDate(point.point.date)} · {mode === "weight" ? formatWeight(point.point.weight) : mode === "volume" ? `${Math.round(point.point.volume)} kg` : `${point.point.reps} reps`}</title></g>)}
  </svg>;
}

export default function Progress({ workouts, exercises }: Props) {
  const [exerciseId, setExerciseId] = useState("all");
  const [metric, setMetric] = useState<"weight" | "volume" | "reps">("weight");
  const sorted = useMemo(() => [...workouts].sort((a, b) => a.startedAt.localeCompare(b.startedAt)), [workouts]);
  const points = useMemo(() => sorted.flatMap((workout) => {
    const items = workout.exercises.filter((item) => exerciseId === "all" || item.exerciseId === exerciseId);
    const sets = items.flatMap((item) => item.sets);
    if (!sets.length) return [];
    return [{ date: workout.startedAt, label: new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(workout.startedAt)).replace(".", ""), weight: Math.max(...sets.map((set) => set.weight)), reps: Math.max(...sets.map((set) => set.reps)), volume: sets.reduce((sum, set) => sum + set.weight * set.reps, 0) }];
  }), [sorted, exerciseId]);
  const maxWeight = points.length ? Math.max(...points.map((point) => point.weight)) : 0;
  const latest = points.at(-1);
  const progress = points.length > 1 ? Math.round(((points.at(-1)!.weight - points[0].weight) / Math.max(1, points[0].weight)) * 100) : null;
  const totalVolume = sorted.reduce((sum, workout) => sum + (exerciseId === "all" ? workoutVolume(workout) : workout.exercises.filter((item) => item.exerciseId === exerciseId).reduce((exerciseTotal, item) => exerciseTotal + item.sets.reduce((setTotal, set) => setTotal + set.weight * set.reps, 0), 0)), 0);
  const label = exerciseId === "all" ? "Tous les exercices" : exercises.find((exercise) => exercise.id === exerciseId)?.name ?? "Exercice";

  return <div className="page-enter">
    <section className="page-heading-row"><div><div className="eyebrow"><span className="eyebrow-line" /> REGARDER LE CHEMIN PARCOURU</div><h1>Ta progression <span>en clair.</span></h1><p className="page-intro">Des repères concrets pour voir tes efforts porter leurs fruits.</p></div><label className="progress-filter"><CalendarDays size={15} /><select value={exerciseId} onChange={(event) => setExerciseId(event.target.value)}><option value="all">Tous les exercices</option>{exercises.map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}</select></label></section>
    <section className="progress-stats"><article className="progress-stat"><div><span>MEILLEURE CHARGE</span><Trophy size={17} /></div><strong>{formatWeight(maxWeight)}</strong><small>{label}</small></article><article className="progress-stat"><div><span>VOLUME CUMULÉ</span><BarChart3 size={17} /></div><strong>{formatWeight(totalVolume)}</strong><small>sur {workouts.length} séance{workouts.length !== 1 ? "s" : ""}</small></article><article className="progress-stat"><div><span>TENDANCE DE CHARGE</span>{progress === null ? <Activity size={17} /> : progress >= 0 ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}</div><strong>{progress === null ? "—" : `${progress > 0 ? "+" : ""}${progress}%`}</strong><small>{points.length > 1 ? `${points.length} séances comparées` : "Encore quelques séances"}</small></article></section>
    <section className="panel progress-chart-panel"><div className="panel-heading"><div><div className="eyebrow">ÉVOLUTION DANS LE TEMPS</div><h2>{metric === "weight" ? "Charge maximale par séance" : metric === "volume" ? "Volume par séance" : "Répétitions par séance"}</h2></div><div className="chart-toggle" role="group" aria-label="Choisir le graphique"><button className={metric === "weight" ? "selected" : ""} onClick={() => setMetric("weight")}>Charge</button><button className={metric === "volume" ? "selected" : ""} onClick={() => setMetric("volume")}>Volume</button><button className={metric === "reps" ? "selected" : ""} onClick={() => setMetric("reps")}>Reps</button></div></div><div className="progress-chart"><Chart points={points} mode={metric}/></div><div className="chart-legend"><span><i/> {metric === "weight" ? "Charge la plus élevée (kg)" : metric === "volume" ? "Volume soulevé (kg × reps)" : "Répétitions maximales par séance"}</span><small>{latest ? `Dernière séance · ${formatDate(latest.date)}` : "Aucune donnée pour cette sélection"}</small></div></section>
    <section className="panel performance-panel"><div className="panel-heading"><div><div className="eyebrow">TES DERNIERS REPÈRES</div><h2>Historique de performance</h2></div></div>{points.length ? <div className="performance-list">{[...points].reverse().slice(0, 8).map((point, index) => <div className="performance-row" key={`${point.date}-${index}`}><span className="performance-date">{formatDate(point.date, { day: "numeric", month: "short", year: "numeric" })}</span><span className="performance-bars"><i style={{ width: `${Math.max(4, point.weight / Math.max(maxWeight, 1) * 100)}%` }}/></span><strong>{formatWeight(point.weight)}</strong><span className="performance-reps">jusqu’à {point.reps} reps</span><span className="performance-volume">{Math.round(point.volume).toLocaleString("fr-FR")} kg vol.</span></div>)}</div> : <div className="empty-state compact-empty"><div className="empty-plus"><Activity size={19}/></div><strong>Encore quelques données</strong><span>Enregistre une séance avec des séries pour commencer à comparer tes performances.</span></div>}</section>
  </div>;
}
