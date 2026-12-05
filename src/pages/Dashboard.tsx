import { Activity, ArrowRight, Award, Flame, Footprints, Scale, Sparkles, Trophy, Utensils } from "lucide-react";
import Blub from "../components/Blub";
import { calculateXp, effectiveSets, evolutions, getLocalDateKey, levelThreshold } from "../lib/aquarium";
import { formatWeight, getWeekStart, workoutVolume } from "../lib/format";
import type { DailyLog, Page, Workout } from "../types";

type Props = { workouts: Workout[]; onStart?: () => void; onNavigate: (page: Page) => void; hasDraft: boolean; dailyLogs: DailyLog[]; xp: ReturnType<typeof calculateXp> };

export default function Dashboard({ workouts, onStart, onNavigate, hasDraft, dailyLogs, xp }: Props) {
  const todayKey = getLocalDateKey(new Date());
  const today = dailyLogs.find((log) => log.date === todayKey);
  const weekStart = getWeekStart(new Date());
  const weekly = workouts.filter((workout) => Boolean(workout.endedAt) && new Date(workout.endedAt!) >= weekStart);
  const weeklyVolume = weekly.reduce((sum, workout) => sum + workoutVolume(workout), 0);
  const weeklySets = weekly.reduce((sum, workout) => sum + effectiveSets(workout), 0);
  const nextLevelXp = xp.level < 30 ? levelThreshold(xp.level + 1) : xp.totalXp;
  const nextEvolution = Math.min(30, xp.level + 1);
  const nextMilestones = [xp.level + 1, xp.level + 3, xp.level + 6, 10, 20, 30].filter((level, index, list) => level > xp.level && level <= 30 && list.indexOf(level) === index).slice(0, 5);
  const recent = [...workouts].filter((workout) => Boolean(workout.endedAt)).sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 3);

  return <div className="dashboard page-enter aquahub-page">
    <section className="welcome-row aquahub-hero">
      <div className="aquahub-welcome"><div className="eyebrow"><span className="eyebrow-line" /> TON AQUARIUM · TON PARCOURS</div><div className="welcome-hero"><div className="mascot-orb"><Blub size={92} level={xp.level} className="hero-fish"/></div><div><h1>AquaHUB <span>— ton espace vivant.</span></h1><p className="page-intro">Chaque entraînement et chaque repère font grandir Blub avec toi.</p></div></div></div>
      {onStart && <button className="button button-primary hero-button" onClick={onStart}><span>{hasDraft ? "Reprendre ma séance" : "Lancer une séance"}</span><ArrowRight size={16}/></button>}
    </section>

    <section className="hub-overview-grid">
      <article className="panel hub-level-panel">
        <div className="hub-level-top"><div><div className="eyebrow"><Sparkles size={13}/> BLUB ÉVOLUE</div><h2>Niveau {xp.level} <span>· {xp.name}</span></h2></div><div className="hub-level-fish"><Blub size={72} level={xp.level}/></div></div>
        <div className="xp-progress-meta"><strong>{xp.totalXp.toLocaleString("fr-FR")} XP</strong><span>{xp.level < 30 ? `${xp.currentXp} / ${xp.neededXp} XP` : "Niveau maximum"}</span></div>
        <div className="xp-progress-track" role="progressbar" aria-label="Progression vers le prochain niveau" aria-valuenow={Math.round(xp.progress * 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${xp.progress * 100}%` }}/></div>
        <div className="xp-progress-footer"><span>{xp.level < 30 ? `${Math.max(0, nextLevelXp - xp.totalXp)} XP avant ${evolutions[nextEvolution - 1]}` : "Blub a atteint son évolution finale."}</span><span>+{xp.todayXp} XP aujourd’hui</span></div>
        <button className="text-button hub-link" onClick={() => onNavigate("progress")}>Voir le bloc EvoLution <ArrowRight size={14}/></button>
      </article>

      <article className="panel daily-summary-panel">
        <div className="panel-heading"><div><div className="eyebrow">DATARIUM</div><h2>Mes repères du jour</h2></div><button className="text-button" onClick={() => onNavigate("datarium")}>Compléter <ArrowRight size={14}/></button></div>
        <div className="daily-summary-grid">
          <div><Scale size={17}/><span>Poids du corps</span><strong>{today?.bodyWeight === undefined ? "—" : `${today.bodyWeight.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg`}</strong></div>
          <div><Utensils size={17}/><span>Calories</span><strong>{today?.calories === undefined ? "—" : `${today.calories.toLocaleString("fr-FR")} kcal`}</strong></div>
          <div><Footprints size={17}/><span>Pas</span><strong>{today?.steps === undefined ? "—" : today.steps.toLocaleString("fr-FR")}</strong></div>
        </div>
      </article>
    </section>

    <section className="stats-grid hub-training-stats" aria-label="Bilan sportif hebdomadaire">
      <article className="stat-card"><div className="stat-heading"><span>SÉANCES CETTE SEMAINE</span><div className="stat-icon"><Activity size={18}/></div></div><div className="stat-value">{weekly.length}<small> séances</small></div><div className="stat-foot">validées depuis lundi</div></article>
      <article className="stat-card"><div className="stat-heading"><span>SÉRIES EFFECTIVES</span><div className="stat-icon"><Award size={18}/></div></div><div className="stat-value">{weeklySets}<small> séries</small></div><div className="stat-foot">sur la semaine</div></article>
      <article className="stat-card"><div className="stat-heading"><span>VOLUME SOULEVÉ</span><div className="stat-icon"><Flame size={18}/></div></div><div className="stat-value">{weeklyVolume >= 1000 ? `${(weeklyVolume / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })}` : weeklyVolume.toLocaleString("fr-FR")}<small> {weeklyVolume >= 1000 ? "t" : "kg"}</small></div><div className="stat-foot">cette semaine</div></article>
    </section>

    <section className="hub-grid">
      <article className="panel xp-rules-panel"><div className="panel-heading"><div><div className="eyebrow">XP · COMMENT ÇA MARCHE</div><h2>Les efforts qui font grandir Blub</h2></div><Trophy size={19} className="heading-icon"/></div>
        <div className="xp-rule-list">
          <div><span className="xp-rule-icon"><Activity size={16}/></span><strong>Séance terminée</strong><small>+25 XP et +3 XP par série effective, jusqu’à 10 séries.</small></div>
          <div><span className="xp-rule-icon"><Trophy size={16}/></span><strong>Nouveau record personnel</strong><small>+20 XP par exercice amélioré : charge ou reps à charge égale.</small></div>
          <div><span className="xp-rule-icon"><Scale size={16}/></span><strong>Journal Datarium</strong><small>+5 XP par donnée renseignée : PDC, calories et pas.</small></div>
          <div><span className="xp-rule-icon"><Footprints size={16}/></span><strong>Pas quotidiens</strong><small>+10 XP à 5 000 pas, puis +5 à 8 000 et 10 000.</small></div>
        </div>
        <p className="xp-rule-note">Une saisie modifiée le même jour ne rapporte pas une seconde fois les points de la donnée.</p>
      </article>

      <article className="panel evolution-preview-panel"><div className="panel-heading"><div><div className="eyebrow">CODEX D’ÉVOLUTION</div><h2>30 formes pour Blub</h2></div><button className="text-button" onClick={() => onNavigate("progress")}>Explorer <ArrowRight size={14}/></button></div>
        <div className="evolution-preview-current"><div className="evolution-preview-orb"><Blub size={100} level={xp.level}/></div><div><small>APPARENCE ACTUELLE</small><strong>{xp.name}</strong><span>Niveau {xp.level} / 30</span></div></div>
        <div className="evolution-next-card"><div className="locked-look"><Blub size={45} level={nextEvolution}/></div><div><small>PROCHAINE APPARENCE</small><strong>{xp.level < 30 ? evolutions[nextEvolution - 1] : "Collection complète"}</strong><span>{xp.level < 30 ? `${Math.max(0, nextLevelXp - xp.totalXp)} XP restants` : "Blub est au sommet."}</span></div></div>
        <div className="evolution-milestone-list" aria-label="Prochains paliers">{nextMilestones.map((stage) => <div key={stage} className={stage === nextEvolution ? "active" : ""}><Blub size={38} level={stage}/><span>Niv. {stage}</span></div>)}</div>
      </article>
    </section>

    <section className="panel recent-panel hub-recent-panel"><div className="panel-heading"><div><div className="eyebrow">GARDER LE CAP</div><h2>Séances récentes</h2></div><button className="text-button" onClick={() => onNavigate("history")}>Tout l’historique <ArrowRight size={15}/></button></div>{recent.length ? <div className="recent-list">{recent.map((workout) => <div className="recent-row" key={workout.id}><span className="recent-date"><strong>{new Intl.DateTimeFormat("fr-FR", { day: "2-digit" }).format(new Date(workout.startedAt))}</strong><small>{new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(new Date(workout.startedAt)).replace(".", "")}</small></span><span className="recent-title"><strong>{workout.title}</strong><small>{workout.exercises.length} exercice{workout.exercises.length !== 1 ? "s" : ""} · {effectiveSets(workout)} séries effectives</small></span><span className="recent-volume">{formatWeight(workoutVolume(workout))}</span></div>)}</div> : <div className="empty-recent"><span className="empty-plus"><Blub size={36} level={xp.level}/></span><div><strong>Ton premier entraînement t’attend</strong><small>Le Lab’O garde tes séries et tes records.</small></div>{onStart && <button className="button button-subtle" onClick={onStart}>{hasDraft ? "Reprendre" : "Commencer"} <ArrowRight size={14}/></button>}</div>}</section>
  </div>;
}
