import { useMemo, useState } from "react";
import { ArrowRight, CalendarDays, ChevronRight, Clock3, Dumbbell, Search, Trash2, X } from "lucide-react";
import type { Workout } from "../types";
import { formatDate, formatWeight, workoutDuration, workoutSetCount, workoutVolume } from "../lib/format";

type Props = { workouts: Workout[]; onEdit?: (workout: Workout) => void; onDelete?: (workout: Workout) => void };

export default function History({ workouts, onEdit, onDelete }: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Workout | null>(null);
  const visible = useMemo(() => [...workouts].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).filter((workout) => `${workout.title} ${workout.exercises.map((item) => item.exerciseName).join(" ")}`.toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr"))), [workouts, query]);
  const grouped = visible.reduce<Record<string, Workout[]>>((groups, workout) => {
    const key = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(workout.startedAt));
    groups[key] = [...(groups[key] ?? []), workout]; return groups;
  }, {});

  return <div className="page-enter">
    <section className="page-heading-row"><div><div className="eyebrow"><span className="eyebrow-line" /> CARNET DU LAB'O</div><h1>Carnet du Lab'O <span>des séances.</span></h1><p className="page-intro">Tout ton parcours, séance après séance.</p></div><div className="history-total"><strong>{workouts.length}</strong><span>séance{workouts.length > 1 ? "s" : ""}<br />enregistrée{workouts.length > 1 ? "s" : ""}</span></div></section>
    <div className="history-toolbar"><div className="history-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une séance ou un exercice…" aria-label="Rechercher dans l’historique" /></div><span className="toolbar-count">{visible.length} résultat{visible.length !== 1 ? "s" : ""}</span></div>
    {visible.length ? <div className="history-groups">{Object.entries(grouped).map(([month, items]) => <section className="history-group" key={month}><div className="group-title"><CalendarDays size={15} /><h2>{month}</h2><span>{items.length}</span></div><div className="history-list">{items.map((workout) => <button className="history-card" key={workout.id} onClick={() => setSelected(workout)}>
      <span className="history-calendar"><strong>{new Intl.DateTimeFormat("fr-FR", { day: "2-digit" }).format(new Date(workout.startedAt))}</strong><small>{new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(new Date(workout.startedAt)).replace(".", "")}</small></span>
      <span className="history-info"><strong>{workout.title}</strong><small>{workout.exercises.map((item) => item.exerciseName).slice(0, 3).join(" · ") || "Séance sans exercice"}{workout.exercises.length > 3 ? ` +${workout.exercises.length - 3}` : ""}</small></span>
      <span className="history-meta"><span><Dumbbell size={14} /> {workoutSetCount(workout)} séries</span><span><Clock3 size={14} /> {workoutDuration(workout)} min</span></span>
      <span className="history-volume">{formatWeight(workoutVolume(workout))}</span><ChevronRight size={17} className="history-chevron" />
    </button>)}</div></section>)}</div> : <div className="empty-state"><div className="empty-plus"><CalendarDays size={19} /></div><strong>{query ? "Aucun résultat" : "Pas encore de séance"}</strong><span>{query ? "Essaie un autre mot-clé." : "Tes entraînements terminés apparaîtront ici."}</span></div>}

    {selected && <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}><section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={(event) => event.stopPropagation()}>
      <div className="modal-top"><div><div className="eyebrow">DÉTAIL DE LA SÉANCE</div><h2 id="detail-title">{selected.title}</h2><span>{formatDate(selected.startedAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span></div><button className="icon-button" onClick={() => setSelected(null)} aria-label="Fermer"><X size={18} /></button></div>
      <div className="modal-stats"><div><strong>{selected.exercises.length}</strong><span>exercices</span></div><div><strong>{workoutSetCount(selected)}</strong><span>séries</span></div><div><strong>{formatWeight(workoutVolume(selected))}</strong><span>volume</span></div><div><strong>{workoutDuration(selected)} min</strong><span>durée</span></div></div>
      <div className="detail-exercises">{selected.exercises.map((exercise) => <div className="detail-exercise" key={exercise.id}><div className="detail-exercise-title"><strong>{exercise.exerciseName}</strong><span>{exercise.sets.length} séries</span></div><div className="detail-set-head"><span>SÉRIE</span><span>CHARGE</span><span>REPS</span><span>RIR</span></div>{exercise.sets.map((set, index) => <div className="detail-set" key={set.id}><span>{index + 1}</span><span>{formatWeight(set.weight)}</span><span>{set.reps}</span><span>{set.rpe === undefined ? "—" : 10 - set.rpe}</span></div>)}</div>)}</div>
      {selected.notes && <div className="detail-note"><span>NOTES</span><p>{selected.notes}</p></div>}
      <div className="modal-actions">{onDelete && <button className="button button-danger" onClick={() => { onDelete(selected); setSelected(null); }}><Trash2 size={15} /> Supprimer</button>}{onEdit && <button className="button button-primary" onClick={() => { onEdit(selected); setSelected(null); }}>Modifier la séance <ArrowRight size={15} /></button>}{!onDelete && !onEdit && <button className="button button-subtle" onClick={() => setSelected(null)}>Fermer</button>}</div>
    </section></div>}
  </div>;
}
