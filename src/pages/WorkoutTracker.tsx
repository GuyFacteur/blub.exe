import { useMemo, useState } from "react";
import { ArrowLeft, ArrowDown, ArrowUp, Check, ChevronDown, Dumbbell, Plus, Trash2, X } from "lucide-react";
import type { Exercise, TrainingSet, Workout, WorkoutExercise } from "../types";
import { formatDate, formatWeight } from "../lib/format";
import { effectiveSets } from "../lib/aquarium";
import WorkoutTimer from "../components/WorkoutTimer";

type Props = { draft: Workout; exercises: Exercise[]; workouts: Workout[]; onChange: (draft: Workout) => void; onSave: (workout: Workout) => void; onCancel: () => void };

const nameKey = (name: string) => name.trim().toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function previousExerciseFor(workouts: Workout[], draft: Workout, exercise: WorkoutExercise) {
  const before = new Date(draft.startedAt).getTime();
  const history = workouts
    .filter((workout) => workout.id !== draft.id && workout.endedAt && new Date(workout.startedAt).getTime() < before)
    .sort((a, b) => (b.endedAt ?? b.startedAt).localeCompare(a.endedAt ?? a.startedAt));
  for (const workout of history) {
    const previous = workout.exercises.find((item) =>
      (exercise.exerciseId && item.exerciseId === exercise.exerciseId) || nameKey(item.exerciseName) === nameKey(exercise.exerciseName));
    if (previous?.sets.some((set) => set.reps > 0)) return previous;
  }
  return undefined;
}

function previousLoad(set?: TrainingSet) {
  if (!set || set.weight <= 0) return "";
  return String(set.weight);
}

function previousLine(sets: TrainingSet[]) {
  const completed = sets.filter((set) => set.reps > 0).slice(0, 5);
  if (!completed.length) return "";
  return completed.map((set) => `${set.weight > 0 ? `${set.weight} kg × ` : ""}${set.reps}`).join(" · ");
}

export default function WorkoutTracker({ draft, exercises, workouts, onChange, onSave, onCancel }: Props) {
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const isEditing = Boolean(draft.endedAt);
  const enteredSets = draft.exercises.flatMap((exercise) => exercise.sets).filter((set) => set.completed !== false && set.reps >= 1);
  const effectiveSetCount = effectiveSets(draft);
  const invalidSet = draft.exercises.some((exercise) => exercise.sets.some((set) => set.completed !== false && (set.reps < 1 || set.weight < 0 || (set.rpe !== undefined && (set.rpe < 1 || set.rpe > 10)))));
  const sessionVolume = enteredSets.reduce((total, set) => total + set.weight * set.reps, 0);
  const matches = useMemo(() => exercises.filter((exercise) => `${exercise.name} ${exercise.muscleGroup}`.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr"))), [exercises, search]);

  const addExercise = () => {
    const exercise = exercises.find((item) => item.id === selectedId);
    if (!exercise) return;
    const newExercise: WorkoutExercise = {
      id: crypto.randomUUID(), exerciseId: exercise.id, exerciseName: exercise.name, muscleGroup: exercise.muscleGroup,
      sets: [{ id: crypto.randomUUID(), reps: 0, weight: 0, completed: false }],
    };
    onChange({ ...draft, exercises: [...draft.exercises, newExercise] });
    setSelectedId(""); setSearch("");
  };
  const changeSet = (exerciseId: string, setId: string, field: "reps" | "weight" | "rir", value: string) => {
    const parsed = value === "" ? 0 : Number(value);
    if (!Number.isFinite(parsed)) return;
    const next = draft.exercises.map((exercise) => exercise.id !== exerciseId ? exercise : {
      ...exercise, sets: exercise.sets.map((set) => {
        if (set.id !== setId) return set;
        if (field === "rir") return { ...set, rpe: value === "" ? undefined : 10 - parsed };
        if (field === "weight") return { ...set, weight: parsed };
        return { ...set, reps: parsed };
      }),
    });
    onChange({ ...draft, exercises: next });
  };
  const toggleSet = (exerciseId: string, setId: string) => onChange({ ...draft, exercises: draft.exercises.map((exercise) => exercise.id !== exerciseId ? exercise : {
    ...exercise, sets: exercise.sets.map((set) => set.id === setId ? { ...set, completed: set.completed === false } : set),
  }) });
  const changeWorkoutExerciseNote = (exerciseId: string, note: string) => onChange({ ...draft, exercises: draft.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, note } : exercise) });
  const moveExercise = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.exercises.length) return;
    const reordered = [...draft.exercises];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    onChange({ ...draft, exercises: reordered });
  };
  const addSet = (exerciseId: string) => onChange({ ...draft, exercises: draft.exercises.map((exercise) => {
    if (exercise.id !== exerciseId) return exercise;
    return { ...exercise, sets: [...exercise.sets, { id: crypto.randomUUID(), reps: 0, weight: 0, completed: false }] };
  }) });
  const removeSet = (exerciseId: string, setId: string) => onChange({ ...draft, exercises: draft.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, sets: exercise.sets.filter((set) => set.id !== setId) } : exercise) });
  const removeExercise = (exerciseId: string) => onChange({ ...draft, exercises: draft.exercises.filter((exercise) => exercise.id !== exerciseId) });

  return <div className="tracker page-enter">
    <div className="tracker-topline"><button className="back-button" onClick={onCancel}><ArrowLeft size={16} /> Retour</button><div className="tracker-topline-status">{!isEditing && <WorkoutTimer startedAt={draft.startedAt} className="tracker-workout-timer"/>}<span className="live-pill"><span /> {isEditing ? "MODIFICATION" : "SÉANCE EN COURS"}</span></div></div>
    <div className="tracker-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> {isEditing ? "AJUSTER TES REPÈRES" : "À TOI DE JOUER"}</div><input className="workout-title-input" value={draft.title} onChange={(event) => onChange({ ...draft, title: event.target.value })} aria-label="Nom de la séance" maxLength={70} placeholder="Nom de la séance"/><p className="tracker-date">{formatDate(draft.startedAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p></div></div>
    <div className="tracker-layout">
      <div className="tracker-main">
        {draft.exercises.length ? <div className="tracker-exercises">
          {draft.exercises.map((exercise, exerciseIndex) => {
            const previous = previousExerciseFor(workouts, draft, exercise);
            const previousSummary = previous ? previousLine(previous.sets) : "";
            return <article className="exercise-card" key={exercise.id}>
              <header className="exercise-card-heading"><div className="exercise-number">{String(exerciseIndex + 1).padStart(2, "0")}</div><div className="exercise-card-title"><h3>{exercise.exerciseName}</h3><span>{exercise.muscleGroup ?? exercises.find((item) => item.id === exercise.exerciseId)?.muscleGroup ?? "Exercice"}</span>{previousSummary && <small className="previous-performance">Dernière fois : {previousSummary}</small>}</div><div className="exercise-card-actions"><button className="icon-button" onClick={() => moveExercise(exerciseIndex, -1)} disabled={exerciseIndex === 0} aria-label="Monter l’exercice"><ArrowUp size={15}/></button><button className="icon-button" onClick={() => moveExercise(exerciseIndex, 1)} disabled={exerciseIndex === draft.exercises.length - 1} aria-label="Descendre l’exercice"><ArrowDown size={15}/></button><button className="icon-button danger-hover" onClick={() => removeExercise(exercise.id)} aria-label={`Supprimer ${exercise.exerciseName}`}><Trash2 size={16} /></button></div></header>
              <div className="set-table"><div className="set-head"><span>#</span><span>CHARGE <small>KG</small></span><span>REPS</span><span>RIR</span><span>✓</span><span /></div>
                {exercise.sets.map((set, index) => {
                  const previousSet = previous?.sets[index];
                  const isComplete = set.completed !== false;
                  return <div className={`set-row ${isComplete ? "set-row-complete" : ""}`} key={set.id}><span className="set-number">{String(index + 1).padStart(2, "0")}</span>
                    <label className="number-input"><input aria-label={`Série ${index + 1}, charge`} type="number" min="0" step="0.5" inputMode="decimal" placeholder={previousLoad(previousSet)} value={set.weight || ""} onChange={(event) => changeSet(exercise.id, set.id, "weight", event.target.value)} /><span>kg</span></label>
                    <label className="number-input"><input aria-label={`Série ${index + 1}, répétitions`} type="number" min="1" step="1" inputMode="numeric" placeholder={previousSet?.reps ? String(previousSet.reps) : "—"} value={set.reps || ""} onChange={(event) => changeSet(exercise.id, set.id, "reps", event.target.value)} /></label>
                    <label className="number-input rir-input"><input aria-label={`Série ${index + 1}, répétitions en réserve`} type="number" min="0" max="10" step="0.5" inputMode="decimal" placeholder={previousSet?.rpe === undefined ? "—" : String(10 - previousSet.rpe)} value={set.rpe === undefined ? "" : 10 - set.rpe} onChange={(event) => changeSet(exercise.id, set.id, "rir", event.target.value)} /></label>
                    <button className={`set-complete ${isComplete ? "active" : ""}`} onClick={() => toggleSet(exercise.id, set.id)} aria-label={isComplete ? `Série ${index + 1} effectuée` : `Valider la série ${index + 1}`} aria-pressed={isComplete}>{isComplete && <Check size={16}/>}</button>
                    <button className="icon-button set-remove" onClick={() => removeSet(exercise.id, set.id)} aria-label={`Supprimer la série ${index + 1}`}><X size={14} /></button>
                  </div>;
                })}
                <div className="set-table-footer"><span>Volume validé : <strong>{formatWeight(exercise.sets.filter((set) => set.completed !== false && set.reps > 0).reduce((sum, set) => sum + set.weight * set.reps, 0))}</strong></span><button className="add-set" onClick={() => addSet(exercise.id)}><Plus size={14} /> Ajouter une série</button></div>
              </div>
              <label className="exercise-note"><span>NOTE TECHNIQUE</span><input value={exercise.note ?? ""} onChange={(event) => changeWorkoutExerciseNote(exercise.id, event.target.value)} placeholder="Tempo, ressenti, consignes…" maxLength={180} /></label>
            </article>;
          })}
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
      <aside className="tracker-aside"><div className="session-summary"><div className="eyebrow">BILAN RAPIDE</div><h3>{draft.title || "Ta séance"}</h3><div className="summary-compact"><span><strong>{draft.exercises.length}</strong> exo{draft.exercises.length > 1 ? "s" : ""}</span><span><strong>{effectiveSetCount}</strong> série{effectiveSetCount > 1 ? "s" : ""} effective{effectiveSetCount > 1 ? "s" : ""}</span><span><strong>{formatWeight(sessionVolume)}</strong> volume</span></div>{invalidSet && <p className="set-validation">Une série cochée doit avoir au moins 1 répétition.</p>}<button className="button button-primary finish-button" onClick={() => onSave(draft)} disabled={enteredSets.length === 0 || invalidSet}><Check size={17} />{isEditing ? "Enregistrer" : "Terminer la séance"}</button><button className="cancel-session" onClick={onCancel}>Retour au Lab’O</button></div></aside>
    </div>
  </div>;
}

