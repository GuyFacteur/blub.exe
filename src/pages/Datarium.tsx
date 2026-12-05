import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarDays, Footprints, Scale, Utensils } from "lucide-react";
import MetricChart, { type MetricPoint } from "../components/MetricChart";
import { formatLogDate, getLocalDateKey } from "../lib/aquarium";
import type { DailyLog } from "../types";

type Props = { logs: DailyLog[]; onSave: (log: DailyLog) => void; readOnly: boolean };
type FormValues = { bodyWeight: string; calories: string; steps: string };
const emptyForm = (): FormValues => ({ bodyWeight: "", calories: "", steps: "" });
const toForm = (log?: DailyLog): FormValues => ({
  bodyWeight: log?.bodyWeight === undefined ? "" : String(log.bodyWeight),
  calories: log?.calories === undefined ? "" : String(log.calories),
  steps: log?.steps === undefined ? "" : String(log.steps),
});

function makeLastDays(logs: DailyLog[], count: number): MetricPoint[] {
  const byDate = new Map(logs.map((log) => [log.date, log]));
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() - (count - index - 1));
    return { date: getLocalDateKey(date) };
  }).map((point) => ({ ...point, value: byDate.get(point.date)?.bodyWeight }));
}

export default function Datarium({ logs, onSave, readOnly }: Props) {
  const [date, setDate] = useState(getLocalDateKey(new Date()));
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);
  const selectedLog = logs.find((log) => log.date === date);

  useEffect(() => { setForm(toForm(selectedLog)); setFormError(""); setSaved(false); }, [date]);

  const recent = useMemo(() => [...logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14), [logs]);
  const byDate = useMemo(() => new Map(logs.map((log) => [log.date, log])), [logs]);
  const days = useMemo(() => {
    const result: string[] = [];
    for (let offset = 13; offset >= 0; offset -= 1) { const day = new Date(); day.setHours(12, 0, 0, 0); day.setDate(day.getDate() - offset); result.push(getLocalDateKey(day)); }
    return result;
  }, [logs]);
  const caloriePoints = days.map((day) => ({ date: day, value: byDate.get(day)?.calories }));
  const stepPoints = days.map((day) => ({ date: day, value: byDate.get(day)?.steps }));
  const weightPoints = makeLastDays(logs, 14).filter((point) => point.value !== undefined);
  const weighings = logs.filter((log) => log.bodyWeight !== undefined).sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight = weighings.at(-1);
  const previousWeight = weighings.at(-2);
  const weightTrend = latestWeight && previousWeight ? Number((latestWeight.bodyWeight! - previousWeight.bodyWeight!).toFixed(1)) : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const bodyWeight = form.bodyWeight === "" ? undefined : Number(form.bodyWeight);
    const calories = form.calories === "" ? undefined : Number(form.calories);
    const steps = form.steps === "" ? undefined : Number(form.steps);
    if (bodyWeight === undefined && calories === undefined && steps === undefined) { setFormError("Renseigne au moins une mesure pour enregistrer ta journée."); return; }
    onSave({ date, bodyWeight, calories, steps }); setSaved(true); setFormError("");
  };

  return <div className="page-enter datarium-page">
    <section className="page-heading-row datarium-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> TON JOURNAL DE BORD</div><h1>Datarium <span>des données.</span></h1><p className="page-intro">Quelques repères quotidiens pour lire ton rythme et son évolution.</p></div><div className="datarium-current-date"><CalendarDays size={16}/><span>{formatLogDate(getLocalDateKey(new Date()), { weekday: "long", day: "numeric", month: "long" })}</span></div></section>

    <section className="datarium-layout">
      <form className="panel datarium-form" onSubmit={submit}>
        <div className="datarium-form-heading"><div><div className="eyebrow">UNE JOURNÉE À LA FOIS</div><h2>Mon relevé</h2></div><label className="log-date-picker"><CalendarDays size={15}/><input aria-label="Date du relevé" type="date" value={date} onChange={(event) => setDate(event.target.value)} max={getLocalDateKey(new Date())} /></label></div>
        <label className="metric-field"><span className="metric-field-icon"><Scale size={18}/></span><span className="metric-field-copy"><strong>Poids du corps</strong><small>PDC mesuré ce jour, en kg</small></span><input aria-label="Poids du corps en kilogrammes" type="number" min="20" max="350" step="0.1" inputMode="decimal" placeholder="—" value={form.bodyWeight} disabled={readOnly} onChange={(event) => setForm((current) => ({ ...current, bodyWeight: event.target.value }))}/><em>kg</em></label>
        <label className="metric-field"><span className="metric-field-icon"><Utensils size={18}/></span><span className="metric-field-copy"><strong>Calories consommées</strong><small>Total de la journée</small></span><input aria-label="Calories consommées" type="number" min="0" max="20000" step="1" inputMode="numeric" placeholder="—" value={form.calories} disabled={readOnly} onChange={(event) => setForm((current) => ({ ...current, calories: event.target.value }))}/><em>kcal</em></label>
        <label className="metric-field"><span className="metric-field-icon"><Footprints size={18}/></span><span className="metric-field-copy"><strong>Nombre de pas</strong><small>Pas comptés dans la journée</small></span><input aria-label="Nombre de pas" type="number" min="0" max="100000" step="1" inputMode="numeric" placeholder="—" value={form.steps} disabled={readOnly} onChange={(event) => setForm((current) => ({ ...current, steps: event.target.value }))}/><em>pas</em></label>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <div className="datarium-form-footer"><small>{readOnly ? "Espace en lecture seule." : "Tu peux compléter ou corriger les mesures de la journée."}</small><button className="button button-primary" disabled={readOnly}><CalendarDays size={16}/>{saved ? "Relevé enregistré" : "Enregistrer ma journée"}</button></div>
      </form>

      <div className="datarium-side-stats">
        <article className="panel datarium-stat-card"><span><Scale size={16}/> DERNIER PDC</span><strong>{latestWeight ? `${latestWeight.bodyWeight!.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg` : "—"}</strong><small>{latestWeight ? formatLogDate(latestWeight.date, { day: "numeric", month: "long" }) : "Aucun poids saisi"}</small></article>
        <article className="panel datarium-stat-card"><span><Footprints size={16}/> PAS DU JOUR</span><strong>{selectedLog?.steps?.toLocaleString("fr-FR") ?? "—"}</strong><small>{selectedLog?.steps !== undefined ? "mesurés pour cette date" : "Pas encore renseignés"}</small></article>
        <article className="panel datarium-stat-card"><span>{weightTrend === null || weightTrend === 0 ? <Scale size={16}/> : weightTrend > 0 ? <ArrowUpRight size={16}/> : <ArrowDownRight size={16}/>} TENDANCE PDC</span><strong>{weightTrend === null ? "—" : `${weightTrend > 0 ? "+" : ""}${weightTrend.toLocaleString("fr-FR")} kg`}</strong><small>{weightTrend === null ? "Deux relevés pour comparer" : "par rapport au relevé précédent"}</small></article>
      </div>
    </section>

    <section className="datarium-charts" aria-label="Évolution des données quotidiennes">
      <MetricChart title="Poids du corps" subtitle="ÉVOLUTION DU PDC" unit="kg" points={weightPoints} color="#ffb356" kind="line"/>
      <MetricChart title="Calories consommées" subtitle="ÉNERGIE JOURNALIÈRE" unit="kcal" points={caloriePoints} color="#ff7594" kind="bar"/>
      <MetricChart title="Nombre de pas" subtitle="ACTIVITÉ QUOTIDIENNE" unit="pas" points={stepPoints} color="#57c99a" kind="bar"/>
    </section>

    <section className="panel datarium-history"><div className="panel-heading"><div><div className="eyebrow">TES DERNIERS RELEVÉS</div><h2>Les 14 dernières journées renseignées</h2></div><span className="chart-total"><strong>{recent.length}</strong><small> jour{recent.length > 1 ? "s" : ""}</small></span></div>{recent.length ? <div className="datarium-history-list">{recent.map((log) => <div className="datarium-history-row" key={log.date}><strong>{formatLogDate(log.date, { weekday: "short", day: "numeric", month: "short" })}</strong><span>{log.bodyWeight === undefined ? "—" : `${log.bodyWeight.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg`}</span><span>{log.calories === undefined ? "—" : `${log.calories.toLocaleString("fr-FR")} kcal`}</span><span>{log.steps === undefined ? "—" : `${log.steps.toLocaleString("fr-FR")} pas`}</span></div>)}</div> : <div className="metric-chart-empty"><span>Ton Datarium attend ses premières mesures.</span><small>Enregistre une journée pour commencer à comparer tes courbes.</small></div>}</section>
  </div>;
}
