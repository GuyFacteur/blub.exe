import { Activity, CalendarDays, Dumbbell, Layers3, LockKeyhole, Trophy } from "lucide-react";
import EvolutionSprite from "../components/EvolutionSprite";
import { BLUB_EVOLUTIONS, getBlubEvolution } from "../data/evolutions";
import { effectiveSets, formatLogDate, levelThreshold } from "../lib/aquarium";
import { formatWeight, getWeekStart, workoutVolume } from "../lib/format";
import type { Exercise, Workout } from "../types";

type Props = { workouts: Workout[]; exercises: Exercise[]; level: number; totalXp: number };

export default function Evolution({ workouts, exercises, level, totalXp }: Props) {
  const currentEvolution = getBlubEvolution(level);
  const now = new Date();
  const weekStart = getWeekStart(now);
  const blockStart = new Date(now); blockStart.setHours(0, 0, 0, 0); blockStart.setDate(blockStart.getDate() - 27);
  const completed = workouts.filter((workout) => Boolean(workout.endedAt));
  const weekly = completed.filter((workout) => new Date(workout.endedAt!) >= weekStart);
  const block = completed.filter((workout) => new Date(workout.endedAt!) >= blockStart);
  const weeklyVolume = weekly.reduce((sum, workout) => sum + workoutVolume(workout), 0);
  const blockSetCount = block.reduce((sum, workout) => sum + effectiveSets(workout), 0);
  const weeklyEffectiveSets = weekly.reduce((sum, workout) => sum + effectiveSets(workout), 0);
  const muscleMap = new Map<string, { sets: number; volume: number }>();

  block.forEach((workout) => workout.exercises.forEach((item) => {
    const group = item.muscleGroup ?? exercises.find((exercise) => exercise.id === item.exerciseId)?.muscleGroup ?? "Autres";
    const effective = item.sets.filter((set) => set.reps >= 1 && (set.rpe === undefined || set.rpe >= 6));
    if (!effective.length) return;
    const current = muscleMap.get(group) ?? { sets: 0, volume: 0 };
    current.sets += effective.length;
    current.volume += effective.reduce((sum, set) => sum + set.weight * set.reps, 0);
    muscleMap.set(group, current);
  }));

  const muscles = [...muscleMap.entries()].map(([name, values]) => ({ name, ...values })).sort((a, b) => b.sets - a.sets);
  const maxSets = Math.max(1, ...muscles.map((muscle) => muscle.sets));
  const weekLabel = `${formatLogDate(`${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, "0")}-${String(weekStart.getDate()).padStart(2, "0")}`)} → ${formatLogDate(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`)}`;

  return <div className="page-enter evolution-page">
    <section className="page-heading-row"><div><div className="eyebrow"><span className="eyebrow-line" /> LE BLOC ACTUEL · 4 SEMAINES GLISSANTES</div><h1>EvoLution <span>de tes repères.</span></h1><p className="page-intro">Le volume de tes séances et les groupes musculaires travaillés sur ton bloc en cours.</p></div><div className="evolution-level-chip"><Trophy size={17}/><span>Niveau {level} · {currentEvolution.name}</span></div></section>

    <section className="progress-stats evolution-stats">
      <article className="progress-stat"><div><span>SÉANCES DU BLOC</span><CalendarDays size={17}/></div><strong>{block.length}</strong><small>sur les 4 dernières semaines</small></article>
      <article className="progress-stat"><div><span>SÉRIES EFFECTIVES</span><Dumbbell size={17}/></div><strong>{blockSetCount}</strong><small>{weeklyEffectiveSets} cette semaine · RIR ≤ 4 si renseigné</small></article>
      <article className="progress-stat"><div><span>VOLUME CUMULÉ</span><Layers3 size={17}/></div><strong>{formatWeight(weeklyVolume)}</strong><small>cette semaine · {weekLabel}</small></article>
      <article className="progress-stat"><div><span>GROUPES MUSCULAIRES</span><Activity size={17}/></div><strong>{muscles.length}</strong><small>dans les séances du bloc</small></article>
    </section>

    <section className="evolution-layout">
      <article className="panel muscle-volume-panel"><div className="panel-heading"><div><div className="eyebrow">RÉPARTITION DU BLOC</div><h2>Séries effectives par muscle</h2></div><span className="chart-total"><strong>{blockSetCount}</strong><small> séries</small></span></div>
        {muscles.length ? <div className="muscle-volume-list">{muscles.map((muscle) => <div className="muscle-volume-row" key={muscle.name}><div className="muscle-volume-label"><strong>{muscle.name}</strong><span>{muscle.sets} série{muscle.sets !== 1 ? "s" : ""} · {formatWeight(muscle.volume)}</span></div><div className="muscle-volume-track"><span style={{ width: `${muscle.sets / maxSets * 100}%` }}/></div></div>)}</div> : <div className="empty-state compact-empty"><span className="empty-plus"><Activity size={19}/></span><strong>Le bloc commence ici</strong><span>Les séries renseignées dans tes séances apparaîtront par groupe musculaire.</span></div>}
      </article>

      <article className="panel evolution-mascot-panel"><div className="eyebrow">BLUB GRANDIT AVEC TOI</div><div className="evolution-mascot-orb"><EvolutionSprite level={level} className="evolution-current-fish" decorative/></div><h2>Niveau {level} <span>· {currentEvolution.name}</span></h2><p>{totalXp.toLocaleString("fr-FR")} XP gagnés au fil de tes données et de tes entraînements.</p><small>La collection complète se trouve dans le BlubOdex.</small></article>
    </section>
    <section className="panel evolution-codex"><div className="panel-heading"><div><div className="eyebrow">BLUBODEX · COLLECTION DE BLUB</div><h2>BlubOdex</h2></div><span className="chart-total"><strong>{level}</strong><small> / 30 découvertes</small></span></div><div className="evolution-codex-grid">{BLUB_EVOLUTIONS.map(({ level: stage, name }) => { const unlocked = stage <= level; return <article className={`evolution-codex-card ${unlocked ? "unlocked" : "locked"} ${stage === level ? "current" : ""}`} key={stage}><span className="evolution-codex-number">{String(stage).padStart(2, "0")}</span><div className={`evolution-codex-fish ${unlocked ? "" : "is-hidden"}`}>{unlocked ? <EvolutionSprite level={stage} loading="lazy" decorative/> : <span className="evolution-codex-locked-art" aria-label="Apparence verrouillée"><LockKeyhole size={21}/></span>}</div><strong>{unlocked ? name : "?"}</strong><small>{unlocked ? stage === level ? "Blub aujourd’hui" : "Découverte" : `${levelThreshold(stage).toLocaleString("fr-FR")} XP`}</small></article>; })}</div></section>
    <p className="evolution-note">Une série est comptée comme effective si elle a au moins une répétition, a été validée et reste à 4 répétitions en réserve ou moins lorsqu’un RIR est saisi.</p>
  </div>;
}
