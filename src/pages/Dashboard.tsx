import { ArrowDownRight, ArrowRight, ArrowUpRight, Clock3, Flame, Layers3, Plus, Trophy } from "lucide-react";
import type { Exercise, Page, Workout } from "../types";
import { formatDate, formatWeight, getWeekStart, workoutDuration, workoutSetCount, workoutVolume } from "../lib/format";
import Blub from "../components/Blub";

type Props = { workouts: Workout[]; exercises: Exercise[]; onStart?: () => void; onNavigate: (page: Page) => void; hasDraft: boolean };

export default function Dashboard({ workouts, exercises, onStart, onNavigate, hasDraft }: Props) {
  const sorted = [...workouts].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const weekStart = getWeekStart(new Date());
  const weekWorkouts = workouts.filter((workout) => new Date(workout.startedAt) >= weekStart);
  const volume = workouts.reduce((sum, workout) => sum + workoutVolume(workout), 0);
  const previousVolume = workouts.filter((workout) => new Date(workout.startedAt) < weekStart && new Date(workout.startedAt) >= new Date(weekStart.getTime() - 7 * 86400000)).reduce((sum, workout) => sum + workoutVolume(workout), 0);
  const currentVolume = weekWorkouts.reduce((sum, workout) => sum + workoutVolume(workout), 0);
  const volumeTrend = previousVolume > 0 ? Math.round(((currentVolume - previousVolume) / previousVolume) * 100) : null;
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart); date.setDate(weekStart.getDate() + index);
    const total = workouts.filter((workout) => new Date(workout.startedAt).toDateString() === date.toDateString()).length;
    return { label: new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(date).replace(".", ""), total, today: date.toDateString() === new Date().toDateString() };
  });
  const maxBars = Math.max(1, ...week.map((day) => day.total));
  const recent = sorted.slice(0, 3);
  const totalSets = workouts.reduce((sum, workout) => sum + workoutSetCount(workout), 0);
  const prs = exercises.map((exercise) => {
    const best = workouts.flatMap((workout) => workout.exercises.filter((item) => item.exerciseId === exercise.id).flatMap((item) => item.sets.map((set) => ({ weight: set.weight, date: workout.startedAt })))).sort((a, b) => b.weight - a.weight)[0];
    return best ? { exercise, ...best } : null;
  }).filter((item) => item !== null).sort((a, b) => b.weight - a.weight).slice(0, 3);

  return <div className="dashboard page-enter">
    <section className="welcome-row">
      <div className="dashboard-welcome"><div className="eyebrow"><span className="eyebrow-line" /> BLUB.EXE · TON AQUARIUM SPORTIF</div><div className="welcome-hero"><div className="mascot-orb"><Blub size={86} className="hero-fish" /></div><div><h1>Salut, <span>on nage vers tes objectifs.</span></h1><p className="page-intro">Chaque entraînement fait des vagues. Voici ton activité en un coup d’œil.</p></div></div></div>
      {onStart && <button className="button button-primary hero-button" onClick={onStart}><Plus size={18} /> {hasDraft ? "Reprendre ma séance" : "Démarrer une séance"}<ArrowRight size={16} /></button>}
    </section>

    <section className="stats-grid" aria-label="Indicateurs">
      <article className="stat-card"><div className="stat-heading"><span>SÉANCES AU TOTAL</span><div className="stat-icon"><DumbbellIcon /></div></div><div className="stat-value">{workouts.length}<small> séances</small></div><div className="stat-foot">{totalSets} séries enregistrées</div></article>
      <article className="stat-card"><div className="stat-heading"><span>VOLUME SOULEVÉ</span><div className="stat-icon"><Layers3 size={18} /></div></div><div className="stat-value">{volume >= 1000 ? `${(volume / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })}` : volume.toLocaleString("fr-FR")}<small> {volume >= 1000 ? "t" : "kg"}</small></div><div className="stat-foot">cumul de tes entraînements</div></article>
      <article className="stat-card"><div className="stat-heading"><span>CETTE SEMAINE</span><div className="stat-icon"><Flame size={18} /></div></div><div className="stat-value">{weekWorkouts.length}<small> séances</small></div><div className="stat-foot">depuis lundi</div></article>
      <article className="stat-card"><div className="stat-heading"><span>DERNIÈRE SÉANCE</span><div className="stat-icon"><Clock3 size={18} /></div></div><div className="stat-value stat-last">{sorted[0] ? formatDate(sorted[0].startedAt, { day: "numeric", month: "short" }) : "—"}</div><div className="stat-foot">{sorted[0] ? sorted[0].title : "Prêt pour la première"}</div></article>
    </section>

    <section className="dashboard-columns">
      <article className="panel activity-panel">
        <div className="panel-heading"><div><div className="eyebrow">TON RYTHME</div><h2>Cette semaine</h2></div><span className="chart-total"><strong>{weekWorkouts.length}</strong><small> séance{weekWorkouts.length > 1 ? "s" : ""}</small></span></div>
        <div className="weekly-chart" aria-label="Séances par jour de la semaine">
          {week.map((day) => <div className="week-day" key={day.label}>
            <div className="bar-track"><span className={`bar-fill ${day.today ? "today" : ""} ${day.total ? "has-value" : ""}`} style={{ height: `${Math.max(day.total ? 24 : 5, (day.total / maxBars) * 100)}%` }} title={`${day.total} séance(s)`}>{day.total > 0 ? day.total : ""}</span></div>
            <span className={`day-label ${day.today ? "today-label" : ""}`}>{day.label}</span>
          </div>)}
        </div>
        <div className="chart-foot"><span>Volume cette semaine</span><strong>{formatWeight(currentVolume)}</strong>{volumeTrend !== null && <span className={`trend ${volumeTrend >= 0 ? "positive" : "negative"}`}>{volumeTrend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(volumeTrend)}%</span>}</div>
      </article>

      <article className="panel record-panel">
        <div className="panel-heading"><div><div className="eyebrow">TES REPÈRES</div><h2>Meilleures charges</h2></div><Trophy className="heading-icon" size={19} /></div>
        {prs.length ? <div className="record-list">{prs.map(({ exercise, weight, date }, index) => <div className="record-row" key={exercise.id}><div className={`rank rank-${index + 1}`}>0{index + 1}</div><div className="record-copy"><strong>{exercise.name}</strong><small>{exercise.muscleGroup} · {formatDate(date, { day: "numeric", month: "short" })}</small></div><span className="record-weight">{formatWeight(weight)}</span></div>)}</div> : <div className="empty-record"><div className="empty-trophy"><Blub size={45} /></div><strong>Blub attend ton premier record</strong><span>Enregistre une séance et il gardera un œil sur tes meilleures charges.</span>{onStart && <button onClick={onStart}>Démarrer une séance <ArrowRight size={14} /></button>}</div>}
      </article>
    </section>

    <section className="panel recent-panel">
      <div className="panel-heading"><div><div className="eyebrow">GARDER LE CAP</div><h2>Séances récentes</h2></div><button className="text-button" onClick={() => onNavigate("history")}>Tout l’historique <ArrowRight size={15} /></button></div>
      {recent.length ? <div className="recent-list">{recent.map((workout) => <button className="recent-row" key={workout.id} onClick={() => onNavigate("history")}>
        <span className="recent-date"><strong>{new Intl.DateTimeFormat("fr-FR", { day: "2-digit" }).format(new Date(workout.startedAt))}</strong><small>{new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(new Date(workout.startedAt)).replace(".", "")}</small></span>
        <span className="recent-title"><strong>{workout.title}</strong><small>{workout.exercises.length} exercice{workout.exercises.length !== 1 ? "s" : ""} · {workoutSetCount(workout)} séries</small></span>
        <span className="recent-volume">{formatWeight(workoutVolume(workout))}</span>
        <span className="recent-duration">{workoutDuration(workout)} min</span><ArrowRight className="recent-arrow" size={16} />
      </button>)}</div> : <div className="empty-recent"><span className="empty-plus"><Blub size={34} /></span><div><strong>Blub garde une place pour ta séance</strong><small>Ton aquarium se remplira au fil de tes entraînements.</small></div>{onStart && <button className="button button-subtle" onClick={onStart}>Commencer <ArrowRight size={14} /></button>}</div>}
    </section>
  </div>;
}

function DumbbellIcon() { return <span className="mini-dumbbell">Ⅱ</span>; }
