import { useEffect, useState } from "react";
import { Activity, ArrowRight, Award, Flame, Footprints, LockKeyhole, Scale, Sparkles, Trophy, Utensils } from "lucide-react";
import Blub from "../components/Blub";
import EvolutionSprite from "../components/EvolutionSprite";
import WorkoutTimer from "../components/WorkoutTimer";
import { getBlubEvolution } from "../data/evolutions";
import { calculateXp, effectiveSets, getLocalDateKey, levelThreshold } from "../lib/aquarium";
import { formatWeight, getWeekStart, workoutVolume } from "../lib/format";
import type { DailyLog, Page, Workout } from "../types";

type Props = { workouts: Workout[]; onStart?: () => void; onNavigate: (page: Page) => void; hasDraft: boolean; draftTitle?: string; draftStartedAt?: string; dailyLogs: DailyLog[]; xp: ReturnType<typeof calculateXp>; levelScope: string };

export default function Dashboard({ workouts, onStart, onNavigate, hasDraft, draftTitle, draftStartedAt, dailyLogs, xp, levelScope }: Props) {
  const [displayLevel, setDisplayLevel] = useState(xp.level);
  const [meterFillOverride, setMeterFillOverride] = useState<number | null>(null);
  const [isLevelingUp, setIsLevelingUp] = useState(false);
  const [celebrationLevel, setCelebrationLevel] = useState<number | null>(null);

  useEffect(() => {
    const storageKey = `blub:last-seen-level:${levelScope}`;
    let previousLevel: number | null = null;
    try {
      const savedLevel = window.localStorage.getItem(storageKey);
      if (savedLevel !== null && Number.isFinite(Number(savedLevel))) previousLevel = Number(savedLevel);
      window.localStorage.setItem(storageKey, String(xp.level));
    } catch { /* The leveling display still works when storage is unavailable. */ }

    if (previousLevel !== null && xp.level > previousLevel) {
      setDisplayLevel(previousLevel);
      setMeterFillOverride(1);
      setIsLevelingUp(true);
      setCelebrationLevel(null);
      const revealTimer = window.setTimeout(() => {
        setDisplayLevel(xp.level);
        setIsLevelingUp(false);
        setCelebrationLevel(xp.level);
      }, 950);
      const resetMeterTimer = window.setTimeout(() => setMeterFillOverride(null), 1350);
      const dismissTimer = window.setTimeout(() => setCelebrationLevel(null), 4400);
      return () => {
        window.clearTimeout(revealTimer);
        window.clearTimeout(resetMeterTimer);
        window.clearTimeout(dismissTimer);
      };
    }

    setDisplayLevel(xp.level);
    setMeterFillOverride(null);
    setIsLevelingUp(false);
    setCelebrationLevel(null);
  }, [levelScope, xp.level]);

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
  const displayedEvolution = getBlubEvolution(displayLevel);
  const shownProgress = meterFillOverride ?? xp.progress;

  return <div className="dashboard page-enter aquahub-page">
    {hasDraft && draftStartedAt && onStart && <section className="panel resume-workout-banner" aria-label="Séance en cours">
      <div className="resume-workout-copy"><span className="resume-workout-icon"><Activity size={20}/></span><div><div className="resume-workout-eyebrow"><span/> SÉANCE EN COURS</div><strong>{draftTitle?.trim() || "Ta séance"}</strong><small>Ton entraînement est sauvegardé sur cet appareil.</small></div></div>
      <div className="resume-workout-actions"><WorkoutTimer startedAt={draftStartedAt} className="resume-workout-timer"/><button className="button button-primary" onClick={onStart}>Reprendre la séance <ArrowRight size={15}/></button></div>
    </section>}
    <section className="hub-overview-grid">
      <div className="hub-level-column">
      <article className="panel hub-level-panel level-widget">
        <img className="level-widget-background" src="./images/aquahub-widget-bg.png" alt="" />
        <div className={`level-widget-content ${isLevelingUp ? "is-leveling-up" : ""}`}>
          <div className="level-widget-stage">
            <div className={`level-widget-fish ${isLevelingUp ? "is-leveling-up" : ""}`}><EvolutionSprite level={displayLevel} className="level-widget-fish-art" /></div>
            <div className="level-widget-profile"><strong>Blub</strong><span>{displayedEvolution.name}</span><div className="level-widget-level">Lv. <b>{displayLevel}</b></div></div>
          </div>
          <section className="level-widget-gauge" aria-label="Expérience de Blub">
            <div className="level-widget-gauge-heading"><strong>EXP</strong><span>{xp.level < 30 ? `${xp.currentXp.toLocaleString("fr-FR")} / ${xp.neededXp.toLocaleString("fr-FR")} XP` : "Niveau maximum"}</span></div>
            <div className="level-widget-meter" role="progressbar" aria-label={`Progression de Blub vers le niveau ${Math.min(30, displayLevel + 1)}`} aria-valuenow={xp.level < 30 ? meterFillOverride === 1 ? xp.neededXp : xp.currentXp : xp.neededXp} aria-valuemin={0} aria-valuemax={Math.max(1, xp.neededXp)}>
              <span className="level-widget-meter-track" />
              <span className="level-widget-meter-fill" style={{ width: `${shownProgress * 86.8}%` }}>
                <i className="level-widget-meter-bubble meter-bubble-one" />
                <i className="level-widget-meter-bubble meter-bubble-two" />
                <i className="level-widget-meter-bubble meter-bubble-three" />
              </span>
              <span className="level-widget-meter-sheen" />
              <span className="level-widget-meter-reef meter-reef-left" aria-hidden="true"><i/><i/><b/><em/></span>
              <span className="level-widget-meter-reef meter-reef-right" aria-hidden="true"><i/><i/><b/><em/></span>
            </div>
            <div className="level-widget-gauge-footer"><span>{xp.totalXp.toLocaleString("fr-FR")} XP cumulés</span><span>+{xp.todayXp.toLocaleString("fr-FR")} XP aujourd’hui</span></div>
          </section>
          <button className="level-widget-link" onClick={() => onNavigate("progress")}>Ouvrir le BlubOdex <ArrowRight size={13}/></button>
        </div>
        {celebrationLevel !== null && <div className="level-up-celebration" role="status" aria-live="polite"><Sparkles size={16}/><span><strong>BLUB A ÉVOLUÉ !</strong><small>{getBlubEvolution(celebrationLevel).name}</small></span><Sparkles size={16}/></div>}
      </article>

      <article className="panel daily-summary-panel">
        <div className="panel-heading"><div><div className="eyebrow">DATARIUM</div><h2>Mes repères du jour</h2></div><button className="text-button" onClick={() => onNavigate("datarium")}>Compléter <ArrowRight size={14}/></button></div>
        <div className="daily-summary-grid">
          <div><Scale size={17}/><span>Poids du corps</span><strong>{today?.bodyWeight === undefined ? "—" : `${today.bodyWeight.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg`}</strong></div>
          <div><Utensils size={17}/><span>Calories</span><strong>{today?.calories === undefined ? "—" : `${today.calories.toLocaleString("fr-FR")} kcal`}</strong></div>
          <div><Footprints size={17}/><span>Pas</span><strong>{today?.steps === undefined ? "—" : today.steps.toLocaleString("fr-FR")}</strong></div>
        </div>
      </article>
      </div>

    <section className="stats-grid hub-training-stats" aria-label="Bilan sportif hebdomadaire">
      <article className="stat-card"><div className="stat-heading"><span>SÉANCES CETTE SEMAINE</span><div className="stat-icon"><Activity size={18}/></div></div><div className="stat-value">{weekly.length}<small> séances</small></div><div className="stat-foot">validées depuis lundi</div></article>
      <article className="stat-card"><div className="stat-heading"><span>SÉRIES EFFECTIVES</span><div className="stat-icon"><Award size={18}/></div></div><div className="stat-value">{weeklySets}<small> séries</small></div><div className="stat-foot">sur la semaine</div></article>
      <article className="stat-card"><div className="stat-heading"><span>VOLUME SOULEVÉ</span><div className="stat-icon"><Flame size={18}/></div></div><div className="stat-value">{weeklyVolume >= 1000 ? `${(weeklyVolume / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })}` : weeklyVolume.toLocaleString("fr-FR")}<small> {weeklyVolume >= 1000 ? "t" : "kg"}</small></div><div className="stat-foot">cette semaine</div></article>
    </section>
    </section>

    <section className="hub-grid">
      <article className="panel xp-rules-panel"><div className="panel-heading"><div><div className="eyebrow">XP · COMMENT ÇA MARCHE</div><h2>Les efforts qui font grandir Blub</h2></div><Trophy size={19} className="heading-icon"/></div>
        <div className="xp-rule-list">
          <div><span className="xp-rule-icon"><Activity size={16}/></span><strong>Séance terminée</strong><small>+8 XP, puis +1 par série effective (20 maximum).</small></div>
          <div><span className="xp-rule-icon"><Trophy size={16}/></span><strong>Nouveau record personnel</strong><small>+4 XP par exercice amélioré, après une première référence.</small></div>
          <div><span className="xp-rule-icon"><Scale size={16}/></span><strong>Journal Datarium</strong><small>+2 XP par donnée renseignée : PDC, calories et pas.</small></div>
          <div><span className="xp-rule-icon"><Footprints size={16}/></span><strong>Pas quotidiens</strong><small>+3 XP à 5 000 pas, puis +2 à 8 000 et 10 000.</small></div>
        </div>
        <p className="xp-rule-note">Une saisie modifiée le même jour ne rapporte pas une seconde fois les points de la donnée.</p>
      </article>

      <article className="panel evolution-preview-panel"><div className="panel-heading"><div><div className="eyebrow">BLUBODEX · COLLECTION DE BLUB</div><h2>Les apparences découvertes</h2></div><button className="text-button" onClick={() => onNavigate("progress")}>Explorer <ArrowRight size={14}/></button></div>
        <div className="evolution-preview-current"><div className="evolution-preview-orb"><EvolutionSprite level={xp.level} decorative/></div><div><small>APPARENCE ACTUELLE</small><strong>{xp.name}</strong><span>Niveau {xp.level} / 30</span></div></div>
        <div className="evolution-next-card"><div className="locked-look" aria-hidden="true"><LockKeyhole size={20}/></div><div><small>PROCHAINE APPARENCE</small><strong>{xp.level < 30 ? "?" : "Collection complète"}</strong><span>{xp.level < 30 ? `${Math.max(0, nextLevelXp - xp.totalXp).toLocaleString("fr-FR")} XP restants` : "Blub est au sommet."}</span></div></div>
        <div className="evolution-milestone-list" aria-label="Prochains paliers">{nextMilestones.map((stage) => <div key={stage} className={stage === nextEvolution ? "active" : ""}><LockKeyhole size={15}/><span>Niv. {stage}</span><small>{levelThreshold(stage).toLocaleString("fr-FR")} XP</small></div>)}</div>
      </article>
    </section>

    <section className="panel recent-panel hub-recent-panel"><div className="panel-heading"><div><div className="eyebrow">GARDER LE CAP</div><h2>Séances récentes</h2></div><button className="text-button" onClick={() => onNavigate("history")}>Tout l’historique <ArrowRight size={15}/></button></div>{recent.length ? <div className="recent-list">{recent.map((workout) => <div className="recent-row" key={workout.id}><span className="recent-date"><strong>{new Intl.DateTimeFormat("fr-FR", { day: "2-digit" }).format(new Date(workout.startedAt))}</strong><small>{new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(new Date(workout.startedAt)).replace(".", "")}</small></span><span className="recent-title"><strong>{workout.title}</strong><small>{workout.exercises.length} exercice{workout.exercises.length !== 1 ? "s" : ""} · {effectiveSets(workout)} séries effectives</small></span><span className="recent-volume">{formatWeight(workoutVolume(workout))}</span></div>)}</div> : <div className="empty-recent"><span className="empty-plus"><Blub size={36} level={xp.level}/></span><div><strong>Ton premier entraînement t’attend</strong><small>Le Lab’O garde tes séries et tes records.</small></div>{onStart && <button className="button button-subtle" onClick={hasDraft ? onStart : () => onNavigate("lab")}>{hasDraft ? "Reprendre" : "Commencer"} <ArrowRight size={14}/></button>}</div>}</section>
  </div>;
}

