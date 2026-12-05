import { useId, type CSSProperties } from "react";

export type MetricPoint = { date: string; value?: number };
type Props = { title: string; subtitle: string; unit: string; points: MetricPoint[]; color: string; kind: "line" | "bar" };

const dayLabel = (date: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(new Date(`${date}T12:00:00`)).replace(".", "").slice(0, 2);

export default function MetricChart({ title, subtitle, unit, points, color, kind }: Props) {
  const fillId = useId().replace(/:/g, "");
  const values = points.filter((point) => point.value !== undefined);
  const max = Math.max(1, ...values.map((point) => point.value ?? 0));

  return <article className="panel metric-chart-card" style={{ "--metric-accent": color } as CSSProperties}>
    <div className="metric-chart-heading"><div><div className="eyebrow">{subtitle}</div><h2>{title}</h2></div><span className="metric-chart-unit">{unit}</span></div>
    {kind === "line" && values.length ? (() => {
      const W = 520, H = 180, pad = { top: 12, right: 12, bottom: 30, left: 44 };
      const rawValues = values.map((point) => point.value ?? 0);
      const min = Math.max(0, Math.min(...rawValues) - (Math.max(...rawValues) - Math.min(...rawValues) || 1) * .15);
      const range = Math.max(1, max - min);
      const coords = values.map((point, index) => ({
        x: pad.left + (values.length === 1 ? (W - pad.left - pad.right) / 2 : index * (W - pad.left - pad.right) / (values.length - 1)),
        y: pad.top + (max - (point.value ?? 0)) / range * (H - pad.top - pad.bottom),
        point,
      }));
      const path = coords.map((point, index) => `${index ? "L" : "M"}${point.x},${point.y}`).join(" ");
      const area = `${path} L${coords.at(-1)!.x},${H - pad.bottom} L${coords[0].x},${H - pad.bottom} Z`;
      const ticks = [min, (min + max) / 2, max];
      return <svg className="metric-line-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} sur les derniers jours`}>
        <defs><linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".28"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
        {ticks.map((tick, index) => { const y = H - pad.bottom - index * (H - pad.top - pad.bottom) / 2; return <g key={index}><line x1={pad.left} x2={W - pad.right} y1={y} y2={y} className="metric-grid-line"/><text x={pad.left - 8} y={y + 4} textAnchor="end" className="metric-axis-label">{tick.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}</text></g>; })}
        <path d={area} fill={`url(#${fillId})`}/><path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        {coords.map(({ x, y, point }, index) => <g key={`${point.date}-${index}`}><circle cx={x} cy={y} r="4" fill={color} stroke="white" strokeWidth="2"/><text x={x} y={H - 8} textAnchor="middle" className="metric-axis-label">{dayLabel(point.date)}</text><title>{point.date} · {point.value?.toLocaleString("fr-FR")} {unit}</title></g>)}
      </svg>;
    })() : kind === "bar" && values.length ? <div className="metric-bars" role="img" aria-label={`${title} sur les 14 derniers jours`}>
      {points.map((point) => <div className="metric-bar-day" key={point.date} title={`${point.date} · ${point.value === undefined ? "aucune saisie" : `${point.value.toLocaleString("fr-FR")} ${unit}`}`}>
        <div className="metric-bar-track"><span style={{ height: `${point.value === undefined ? 0 : Math.max(3, (point.value / max) * 100)}%`, background: color }}/></div><small>{dayLabel(point.date)}</small>
      </div>)}
    </div> : <div className="metric-chart-empty"><span>Aucune donnée pour l’instant</span><small>Les relevés du Datarium rempliront ce graphique.</small></div>}
  </article>;
}
