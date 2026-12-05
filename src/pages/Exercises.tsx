import { useMemo, useState, type FormEvent } from "react";
import { Dumbbell, Filter, Plus, Search, SlidersHorizontal, Trash2, X } from "lucide-react";
import type { Exercise } from "../types";

type Props = { exercises: Exercise[]; onSave?: (exercise: Exercise) => void; onDelete?: (exercise: Exercise) => void };
const muscleGroups = ["Tous", "Pectoraux", "Dos", "Épaules", "Biceps", "Triceps", "Quadriceps", "Jambes", "Fessiers", "Abdominaux"];
const emptyForm = { name: "", muscleGroup: "Pectoraux", category: "Polyarticulaire", equipment: "Barre" };

export default function Exercises({ exercises, onSave, onDelete }: Props) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("Tous");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [modal, setModal] = useState(false);
  const [formError, setFormError] = useState("");
  const filtered = useMemo(() => exercises.filter((exercise) => (group === "Tous" || exercise.muscleGroup === group) && `${exercise.name} ${exercise.muscleGroup} ${exercise.equipment}`.toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr"))).sort((a, b) => a.name.localeCompare(b.name, "fr")), [exercises, group, query]);
  const openNew = () => { setEditing(null); setForm(emptyForm); setFormError(""); setModal(true); };
  const openEdit = (exercise: Exercise) => { setEditing(exercise); setForm({ name: exercise.name, muscleGroup: exercise.muscleGroup, category: exercise.category, equipment: exercise.equipment }); setFormError(""); setModal(true); };
  const submit = (event: FormEvent) => {
    event.preventDefault(); const name = form.name.trim(); if (!name) return;
    if (exercises.some((exercise) => exercise.id !== editing?.id && exercise.name.localeCompare(name, "fr", { sensitivity: "base" }) === 0)) { setFormError("Un exercice porte déjà ce nom dans ta bibliothèque."); return; }
    if (!onSave) return;
    onSave({ id: editing?.id ?? crypto.randomUUID(), ...form, name }); setModal(false);
  };
  const usedGroups = new Set(exercises.map((exercise) => exercise.muscleGroup));

  return <div className="page-enter">
    <section className="page-heading-row"><div><div className="eyebrow"><span className="eyebrow-line" /> TON CARNET D’EXERCICES</div><h1>Bibliothèque <span>d’exercices.</span></h1><p className="page-intro">Tes mouvements favoris, prêts à retrouver en séance.</p></div>{onSave && <button className="button button-primary" onClick={openNew}><Plus size={17} /> Nouvel exercice</button>}</section>
    <div className="library-overview"><div className="library-count"><div className="library-icon"><Dumbbell size={19} /></div><div><strong>{exercises.length}</strong><span>exercices dans ta bibliothèque</span></div></div><div className="muscle-chips">{[...usedGroups].slice(0, 5).map((item) => <span className="muscle-chip" key={item}>{item}</span>)}</div></div>
    <div className="library-toolbar"><div className="history-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un mouvement…" aria-label="Rechercher un exercice" /></div><label className="filter-select"><Filter size={15} /><select value={group} onChange={(event) => setGroup(event.target.value)} aria-label="Filtrer par groupe musculaire">{muscleGroups.map((item) => <option key={item} value={item}>{item === "Tous" ? "Tous les groupes" : item}</option>)}</select></label><span className="toolbar-count">{filtered.length} exercice{filtered.length !== 1 ? "s" : ""}</span></div>
    {filtered.length ? <div className="exercise-library-grid">{filtered.map((exercise) => <article className="library-card" key={exercise.id}><div className="library-card-top"><span className="library-card-icon"><Dumbbell size={18} /></span>{onSave && <button className="icon-button" onClick={() => openEdit(exercise)} aria-label={`Modifier ${exercise.name}`}><SlidersHorizontal size={16} /></button>}</div><h3>{exercise.name}</h3><div className="library-card-tags"><span>{exercise.muscleGroup}</span><span>{exercise.category}</span></div><div className="library-card-foot"><span>{exercise.equipment}</span>{onDelete && <button className="icon-button danger-hover" onClick={() => onDelete(exercise)} aria-label={`Supprimer ${exercise.name}`}><Trash2 size={15} /></button>}</div></article>)}</div> : <div className="empty-state"><div className="empty-plus"><Dumbbell size={19} /></div><strong>Aucun exercice trouvé</strong><span>Essaie un autre filtre ou crée un nouvel exercice.</span>{onSave && <button className="button button-subtle" onClick={openNew}><Plus size={15} /> Créer un exercice</button>}</div>}
    {modal && onSave && <div className="modal-backdrop" role="presentation" onClick={() => setModal(false)}><section className="form-modal" role="dialog" aria-modal="true" aria-labelledby="exercise-modal-title" onClick={(event) => event.stopPropagation()}><div className="modal-top"><div><div className="eyebrow">BIBLIOTHÈQUE</div><h2 id="exercise-modal-title">{editing ? "Modifier l’exercice" : "Nouvel exercice"}</h2><span>Renseigne quelques détails pour le retrouver facilement.</span></div><button className="icon-button" onClick={() => setModal(false)} aria-label="Fermer"><X size={18} /></button></div><form onSubmit={submit} className="exercise-form"><label>Nom du mouvement<input autoFocus required maxLength={70} value={form.name} onChange={(event) => { setForm({ ...form, name: event.target.value }); setFormError(""); }} placeholder="Ex. Développé incliné" /></label>{formError && <p className="form-error" role="alert">{formError}</p>}<div className="form-row"><label>Groupe musculaire<select value={form.muscleGroup} onChange={(event) => setForm({ ...form, muscleGroup: event.target.value })}>{muscleGroups.filter((item) => item !== "Tous").map((item) => <option key={item}>{item}</option>)}</select></label><label>Catégorie<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{["Polyarticulaire", "Isolation", "Mobilité", "Cardio"].map((item) => <option key={item}>{item}</option>)}</select></label></div><label>Matériel<input maxLength={45} value={form.equipment} onChange={(event) => setForm({ ...form, equipment: event.target.value })} placeholder="Barre, haltères, poids du corps…" /></label><div className="modal-actions"><button type="button" className="button button-subtle" onClick={() => setModal(false)}>Annuler</button><button type="submit" className="button button-primary"><Plus size={15} />{editing ? "Enregistrer" : "Créer l’exercice"}</button></div></form></section></div>}
  </div>;
}
