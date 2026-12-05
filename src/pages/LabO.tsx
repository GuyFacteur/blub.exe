import { ArrowRight, CheckCircle2, Dumbbell, Play, RotateCcw } from "lucide-react";
import { plannedSetCount, repRangeLabel, trainingBlock, type PlannedSession } from "../data/trainingBlock";

type Props = {
  hasDraft: boolean;
  draftTitle?: string;
  onStart: (session: PlannedSession) => void;
  onResume: () => void;
};

export default function LabO({ hasDraft, draftTitle, onStart, onResume }: Props) {
  const totalSets = trainingBlock.sessions.reduce((total, session) => total + plannedSetCount(session), 0);

  return <div className="page-enter lab-page">
    <section className="page-heading-row lab-heading">
      <div>
        <div className="eyebrow"><span className="eyebrow-line" /> TON PROGRAMME · 3 SÉANCES</div>
        <h1>Le Lab'O <span>et ton nouveau bloc.</span></h1>
        <p className="page-intro">Tes séances sont prêtes. Choisis le jour, puis renseigne les charges et les répétitions réalisées.</p>
      </div>
      <div className="lab-block-chip"><Dumbbell size={17}/><span>{trainingBlock.name}</span></div>
    </section>

    <section className="lab-block-summary panel">
      <div className="lab-summary-icon"><CheckCircle2 size={20}/></div>
      <div className="lab-summary-copy"><strong>Bloc 01 · Upper / Lower</strong><span>UPPER · LOWER · UPPER2</span></div>
      <div className="lab-summary-stat"><strong>{trainingBlock.sessions.length}</strong><span>séances</span></div>
      <div className="lab-summary-stat"><strong>{totalSets}</strong><span>séries prévues</span></div>
    </section>

    {hasDraft && <aside className="lab-draft-banner"><div><RotateCcw size={17}/><span><strong>Une séance est déjà en cours</strong><small>{draftTitle || "Brouillon enregistré sur cet appareil"}</small></span></div><button className="button button-subtle" onClick={onResume}>Reprendre <ArrowRight size={14}/></button></aside>}

    <section className="lab-session-grid" aria-label="Séances du bloc">
      {trainingBlock.sessions.map((session, index) => <article className="lab-session-card panel" key={session.id}>
        <header className="lab-session-header">
          <div className="lab-session-number">0{index + 1}</div>
          <div><div className="eyebrow">BLOC 01 · SÉANCE 0{index + 1}</div><h2>{session.name}</h2><p>{session.focus}</p></div>
        </header>
        <div className="lab-exercise-list">
          {session.exercises.map((exercise, exerciseIndex) => <div className="lab-exercise-row" key={`${session.id}-${exercise.name}-${exerciseIndex}`}>
            <span className="lab-exercise-index">{String(exerciseIndex + 1).padStart(2, "0")}</span>
            <div className="lab-exercise-name"><strong>{exercise.name}</strong><small>{exercise.muscleGroup}</small></div>
            <span className="lab-exercise-sets">{exercise.sets} ×</span>
            <span className="lab-exercise-reps">{repRangeLabel(exercise)}</span>
          </div>)}
        </div>
        <footer className="lab-session-footer"><span>{plannedSetCount(session)} séries prévues</span><button className="button button-primary" onClick={() => onStart(session)}><Play size={14} fill="currentColor"/> Démarrer {session.name.replace("Séance ", "")}</button></footer>
      </article>)}
    </section>
  </div>;
}
