import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Clock3, Dumbbell, Plus, Save, Trash2, X } from "lucide-react";
import type { Exercise, Workout, WorkoutExercise } from "../types";
import { formatDate, formatWeight } from "../lib/format";

type Props = { draft: Workout; exercises: Exercise[]; onChange: (draft: Workout) => void; onSave: (workout: Workout) => void; onCancel: () => void };

export default function WorkoutTracker({ draft, exercises, onChange, onSave, onCancel }: Props) {
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const isEditing = Boolean(draft.endedAt);
  const setCount = draft.exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
  const invalidSet = draft.exercises.some((exercise) => exercise.sets.some((set) => !Number.isInteger(set.reps) || set.reps < 1 || set.weight < 0 || (set.rpe !== undefined && (set.rpe < 1 || set.rpe > 10))));
  const sessionVolume = draft.exercises.reduce((total, exercise) => total + exercise.sets.reduce((sum, set) => sum + set.weight * set.reps, 0), 0);
  const matches = useMemo(() => exercises.filter((exercise) => `${exercise.name} ${exercise.muscleGroup}`.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr"))), [exercises, search]);

  useEffect(() => {
    const update = () => setElapsed(Math.max(0, Math.floor(((draft.endedAt ? new Date(draft.endedAt).getTime() : Date.now()) - new Date(draft.startedAt).getTime()) / 1000)));
    update(); const timer = window.setInterval(update, 1000); return () => window.clearInterval(timer);
  }, [draft.startedAt]);

  const addExercise = () => {
    const exercise = exercises.find((item) => item.id === selectedId);
    if (!exercise) return;
    const newExercise: WorkoutExercise = {
      id: crypto.randomUUID(), exerciseId: exercise.id, exerciseName: exercise.name, muscleGroup: exercise.muscleGroup,
      sets: [{ id: crypto.randomUUID(), reps: 8, weight: 0 }],
    };
    onChange({ ...draft, exercises: [...draft.exercises, newExercise] });
    setSelectedId(""); setSearch("");
  };
  const changeSet = (exerciseId: string, setId: string, field: "reps" | "weight" | "rpe", value: string) => {
    const parsed = value === "" ? 0 : Number(value);
    if (!Number.isFinite(parsed)) return;
    const next = draft.exercises.map((exercise) => exercise.id !== exerciseId ? exercise : {
      ...exercise, sets: exercise.sets.map((set) => {
        if (set.id !== setId) return set;
        if (field === "rpe" && value === "") return { ...set, rpe: undefined };
        if (field === "weight") return { ...set, weight: parsed };
        if (field === "reps") return { ...set, reps: parsed };
        return { ...set, rpe: parsed };
      }),
    });
    onChange({ ...draft, exercises: next });
  };
  const changeWorkoutExerciseNote = (exerciseId: string, note: string) => onChange({ ...draft, exercises: draft.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, note } : exercise) });
  const addSet = (exerciseId: string) => onChange({ ...draft, exercises: draft.exercises.map((exercise) => {
    if (exercise.id !== exerciseId) return exercise;
    const previous = exercise.sets.at(-1);
    return { ...exercise, sets: [...exercise.sets, { id: crypto.randomUUID(), reps: previous?.reps ?? 8, weight: previous?.weight ?? 0, rpe: previous?.rpe }] };
  }) });
  const removeSet = (exerciseId: string, setId: string) => onChange({ ...draft, exercises: draft.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, sets: exercise.sets.filter((set) => set.id !== setId) } : exercise) });
  const removeExercise = (exerciseId: string) => onChange({ ...draft, exercises: draft.exercises.filter((exercise) => exercise.id !== exerciseId) });
  const formatTimer = (seconds: number) => `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return <div className="tracker page-enter">
    <div className="tracker-topline"><button className="back-button" onClick={onCancel}><ArrowLeft size={16} /> Retour</button><span className="live-pill"><span /> {isEditing ? "MODIFICATION" : "SÉANCE EN COURS"}</span></div>
    <div className="tracker-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> {isEditing ? "AJUSTER TES REPÈRES" : "À TOI DE JOUER"}</div><input className="workout-title-input" value={draft.title} onChange={(event) => onChange({ ...draft, title: event.target.value })} aria-label="Nom de la séance" maxLength={70} placeholder="Nom de la séance"/><p className="tracker-date">{formatDate(draft.startedAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p></div><div className="timer-card"><Clock3 size={16} /><span>{formatTimer(elapsed)}</span><small>{isEditing ? "durée" : "temps écoulé"}</small></div></div>
    <div className="tracker-layout">
      <div className="tracker-main">
        {draft.exercises.length ? <div className="tracker-exercises">
          {draft.exercises.map((exercise, exerciseIndex) => <article className="exercise-card" key={exercise.id}>
            <header className="exercise-card-heading"><div className="exercise-number">{String(exerciseIndex + 1).padStart(2, "0")}</div><div className="exercise-card-title"><h3>{exercise.exerciseName}</h3><span>{exercises.find((item) => item.id === exercise.exerciseId)?.muscleGroup ?? "Exercice"}</span></div><button className="icon-button danger-hover" onClick={() => removeExercise(exercise.id)} aria-label={`Supprimer ${exercise.exerciseName}`}><Trash2 size={17} /></button></header>
            <div className="set-table"><div className="set-head"><span>SÉRIE</span><span>CHARGE <small>KG</small></span><span>REPS</span><span>RPE <small>OPT.</small></span><span /></div>
              {exercise.sets.map((set, index) => <div className="set-row" key={set.id}><span className="set-number">{String(index + 1).padStart(2, "0")}</span>
                <label className="number-input"><input aria-label={`Série ${index + 1}, charge`} type="number" min="0" step="0.5" inputMode="decimal" value={set.weight} onChange={(event) => changeSet(exercise.id, set.id, "weight", event.target.value)} /><span>kg</span></label>
                <label className="number-input"><input aria-label={`Série ${index + 1}, répétitions`} type="number" min="1" step="1" inputMode="numeric" value={set.reps} onChange={(event) => changeSet(exercise.id, set.id, "reps", event.target.value)} /></label>
                <label className="number-input rpe-input"><input aria-label={`Série ${index + 1}, RPE`} type="number" min="1" max="10" step="0.5" inputMode="decimal" placeholder="—" value={set.rpe ?? ""} onChange={(event) => changeSet(exercise.id, set.id, "rpe", event.target.value)} /></label>
                <button className="icon-button set-remove" onClick={() => removeSet(exercise.id, set.id)} aria-label={`Supprimer la série ${index + 1}`}><X size={15} /></button>
              </div>)}
              <button className="add-set" onClick={() => addSet(exercise.id)}><Plus size={14} /> Ajouter une série</button>
            </div>
            <label className="exercise-note"><span>NOTE EXERCICE</span><input value={exercise.note ?? ""} onChange={(event) => changeWorkoutExerciseNote(exercise.id, event.target.value)} placeholder="Tempo, ressenti, consignes…" maxLength={180} /></label>
          </article>)}
        </div> : <div className="tracker-empty"><div className="empty-plus"><Dumbbell size={19} /></div><strong>Ta séance commence ici</strong><span>Ajoute un exercice, puis enregistre tes séries au fil de l’entraînement.</span></div>}

        <div className="add-exercise-panel">
          <div className="add-exercise-heading"><div className="add-exercise-icon"><Plus size={18} /></div><div><h3>Ajouter un exercice</h3><p>Choisis dans ta bibliothèque</p></div></div>
          <div className="exercise-picker"><input value={search || exercises.find((item) => item.id === selectedId)?.name || ""} onFocus={() => { if (selectedId) { setSelectedId(""); setSearch(""); } }} onChange={(event) => { setSearch(event.target.value); setSelectedId(""); }} placeholder="Rechercher un exercice…" aria-label="Rechercher un exercice"/><ChevronDown className="picker-chevron" size={17} />
            {search && <div className="picker-results" role="listbox">{matches.slice(0, 7).map((exercise) => <button key={exercise.id} role="option" aria-selected={selectedId === exercise.id} onClick={() => { setSelectedId(exercise.id); setSearch(""); }}><span><strong>{exercise.name}</strong><small>{exercise.muscleGroup} · {exercise.equipment}</small></span><Plus size={15} /></button>)}{matches.length === 0 && <span className="picker-empty">Aucun exercice correspondant.</span>}</div>}
          </div>
          <button className="button button-subtle add-exercise-button" onClick={addExercise} disabled={!selectedId}><Plus size={16} /> Ajouter</button>
        </div>
        <label className="session-notes"><span>NOTES DE SÉANCE</span><textarea rows={3} value={draft.notes ?? ""} onChange={(event) => onChange({ ...draft, notes: event.target.value })} placeholder="Comment s’est passée ta séance ?" maxLength={500} /></label>
      </div>
      <aside className="tracker-aside"><div className="session-summary"><div className="eyebrow">RÉCAPITULATIF</div><h3>Ta séance</h3><div className="summary-stat"><span>Exercices</span><strong>{draft.exercises.length}</strong></div><div className="summary-stat"><span>Séries</span><strong>{setCount}</strong></div><div className="summary-stat"><span>Volume estimé</span><strong>{formatWeight(sessionVolume)}</strong></div><div className="summary-divider"/><div className="summary-tip"><span className="tip-dot"/><p>Prends le temps qu’il te faut. Chaque série est enregistrée automatiquement.</p></div>{invalidSet && setCount > 0 && <p className="set-validation">Vérifie les reps (1 minimum) et le RPE (de 1 à 10).</p>}<button className="button button-primary finish-button" onClick={() => onSave(draft)} disabled={setCount === 0 || invalidSet}><Check size={17} />{isEditing ? "Enregistrer les modifications" : "Terminer la séance"}</button><button className="cancel-session" onClick={onCancel}>Retour au tableau</button></div><div className="tracker-save-hint"><Save size={14} /><span>Brouillon enregistré automatiquement sur cet appareil.</span></div></aside>
    </div>
  </div>;
}
