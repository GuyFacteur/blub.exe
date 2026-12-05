import { useId } from "react";

type Props = { size?: number; className?: string; level?: number };

const palettes = [
  { light: "#B9FBFF", mid: "#43D1E6", deep: "#168DB9", fin: "#E6FFFF", tail: "#23A9CA", accent: "#2DC7E0" },
  { light: "#FFF0C8", mid: "#FFAA54", deep: "#E9574F", fin: "#FFF4DE", tail: "#F87951", accent: "#FFD16E" },
  { light: "#E9E0FF", mid: "#9B8AF8", deep: "#4E55AE", fin: "#F4EEFF", tail: "#8270EC", accent: "#5BE5FF" },
];

function adornment(level: number, accent: string, dark: string) {
  switch (level) {
    case 1: return <g><path d="M37 32 48 20l10 8-7 11 8 8-9 12 7 11-12 9C31 66 27 48 37 32Z" fill="#F5FFFF" fillOpacity=".78" stroke="white" strokeWidth="2"/><path d="m37 39 8 5-6 7 7 6M49 25l5 8-6 5" stroke={accent} strokeWidth="2" strokeLinecap="round"/></g>;
    case 2: return <g><path d="m42 31 8 5-5 7 8 4-5 9 8 5M99 24l-7 8 7 6-7 8" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><circle cx="74" cy="19" r="3" fill={accent}/></g>;
    case 3: return <g><circle cx="39" cy="26" r="4" fill="white"/><circle cx="47" cy="20" r="2" fill={accent}/><path d="M62 15c7-5 15-6 22-4" stroke="white" strokeWidth="3" strokeLinecap="round"/></g>;
    case 4: return <g><path d="M47 24c8-12 25-16 39-12l-4 9-12 4-12-3-7 6Z" fill={accent} stroke="white" strokeWidth="2"/></g>;
    case 5: return <g><circle cx="90" cy="42" r="13" fill="#B9F7FF" fillOpacity=".35" stroke="white" strokeWidth="3"/><circle cx="90" cy="42" r="9" stroke={accent} strokeWidth="2"/><path d="M101 43h8" stroke="white" strokeWidth="2"/></g>;
    case 6: return <g><path d="M43 21c16 8 31 7 48-1l1 7c-18 8-34 9-50 1Z" fill={accent} stroke="white" strokeWidth="1.5"/><path d="m88 27 9 3-7 4" fill={accent}/></g>;
    case 7: return <g><path d="m25 37 5-7 5 7-5 7Z" fill="#FFF2A5"/><path d="m64 13 3-6 3 6 6 3-6 3-3 6-3-6-6-3Z" fill="white"/><circle cx="112" cy="27" r="3" fill={accent}/></g>;
    case 8: return <g><circle cx="49" cy="20" r="4" fill="#D9FFFF" stroke={accent} strokeWidth="1.5"/><circle cx="27" cy="54" r="3" fill="#D9FFFF" stroke={accent} strokeWidth="1.5"/><circle cx="61" cy="7" r="2" fill="white"/></g>;
    case 9: return <g><path d="M49 22c14-8 29-8 43-1" stroke={accent} strokeWidth="5" strokeLinecap="round"/><path d="M50 22c14-8 29-8 43-1" stroke="white" strokeOpacity=".8" strokeWidth="1.4" strokeLinecap="round"/></g>;
    case 10: return <g><path d="M58 14c6-7 13-9 20-7l4 5-8 2-5 6-7-2Z" fill="#FFCE68" stroke="white" strokeWidth="1.5"/><circle cx="84" cy="11" r="3" fill="#FF8A63"/></g>;
    case 11: return <g><path d="M53 18 49 9l8 5 5-9 4 11 8-8-1 12" stroke="#55D6A4" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="48" cy="8" r="3" fill="#FFAA74"/></g>;
    case 12: return <g><path d="M53 21c-3-7 1-13 8-12 5 1 4 6 2 9l-3 6" stroke="white" strokeWidth="3" strokeLinecap="round"/><circle cx="63" cy="24" r="3" fill={accent} stroke="white"/></g>;
    case 13: return <g><path d="m52 14-8 13h8l-5 12 15-18h-9l5-7Z" fill="#FFE06E" stroke="white" strokeWidth="1.5"/><path d="m24 52-5 8h5l-3 7 9-11h-5l3-4Z" fill="#FFE06E"/></g>;
    case 14: return <g><circle cx="67" cy="17" r="12" stroke="#FFE78A" strokeWidth="2" strokeDasharray="3 3"/><path d="m67 1 2 5m13 7 5 2m-39 0 5-2" stroke="#FFE78A" strokeWidth="2" strokeLinecap="round"/></g>;
    case 15: return <g><path d="M45 23c15 7 31 5 48-3l1 7c-17 9-34 11-49 2Z" fill="#243D69" stroke="white" strokeWidth="1.5"/><path d="m91 26 10 2-7 5" fill="#243D69" stroke="white"/></g>;
    case 16: return <g><path d="M81 35c8-3 17 1 21 9l-11 13c-8 1-14-4-15-11Z" fill="#173E58" stroke="white" strokeWidth="2"/><path d="M84 40 95 50" stroke={accent} strokeWidth="2"/></g>;
    case 17: return <g><path d="M48 73c10 6 26 8 38 3l-2 10c-12 5-25 3-35-3Z" fill={accent} stroke="white" strokeWidth="1.5"/><path d="m61 76 6 4 6-5" stroke="white" strokeWidth="2"/></g>;
    case 18: return <g><path d="M75 31h29c5 0 8 4 8 9v9c0 5-3 8-8 8H78l-8-12Z" fill="#124E72" fillOpacity=".78" stroke={accent} strokeWidth="3"/><path d="M82 40h20" stroke="white" strokeWidth="2"/></g>;
    case 19: return <g><circle cx="78" cy="48" r="42" stroke="white" strokeOpacity=".82" strokeWidth="3"/><path d="M47 76c10 8 28 13 44 8" stroke={accent} strokeWidth="4" strokeLinecap="round"/></g>;
    case 20: return <g><path d="M36 56c-13 7-18 17-11 26 7 7 17 3 23-5M55 75c-7 14-2 19 7 16 6-2 7-8 5-13" fill={accent} fillOpacity=".4" stroke="white" strokeWidth="2"/><circle cx="34" cy="78" r="2" fill="white"/></g>;
    case 21: return <g><path d="m46 24 11-24 13 16 13-15 9 24Z" fill="#7652C6" stroke="white" strokeWidth="2"/><path d="m53 15 38 0" stroke="#F7D87D" strokeWidth="4"/></g>;
    case 22: return <g><path d="m49 25-7-14 17 10m23 2 7-15-17 11" fill="#F7A05D" stroke="white" strokeWidth="2" strokeLinejoin="round"/><path d="m46 13 4 4m34-1 4-4" stroke="#FFE6A5" strokeWidth="2"/></g>;
    case 23: return <g><path d="M45 40a25 25 0 0 1 47-8" stroke={dark} strokeWidth="6"/><rect x="41" y="37" width="13" height="20" rx="5" fill={accent} stroke="white" strokeWidth="2"/><rect x="85" y="28" width="13" height="20" rx="5" fill={accent} stroke="white" strokeWidth="2"/></g>;
    case 24: return <g><path d="m54 23 5-13 9 8 9-10 5 14 12-5-3 17H48l-4-16Z" fill="#FFD66F" stroke="white" strokeWidth="2"/><circle cx="59" cy="15" r="2" fill="white"/><circle cx="77" cy="13" r="2" fill="white"/></g>;
    case 25: return <g><path d="M72 34h36l-7 18H79l-9-9Z" fill="#123A64" fillOpacity=".8" stroke={accent} strokeWidth="3"/><path d="m81 41 16 0" stroke="white" strokeWidth="2"/><circle cx="75" cy="57" r="2" fill="#FF55D8"/></g>;
    case 26: return <g><ellipse cx="68" cy="14" rx="25" ry="7" stroke="#FFE77E" strokeWidth="3"/><path d="m43 14-5 5m55-5 5 5" stroke="white" strokeWidth="2"/><circle cx="47" cy="12" r="2" fill="#FFE77E"/></g>;
    case 27: return <g><path d="m48 28 8-18 7 13 8-20 6 18 10-12 2 21" fill="#B9F8FF" fillOpacity=".65" stroke="white" strokeWidth="2" strokeLinejoin="round"/><path d="m60 23 3-10m14 7 2-8" stroke={accent} strokeWidth="2"/></g>;
    case 28: return <g><path d="M43 39c-18-11-27-5-24 9 3 12 16 17 31 12M61 71c-16 17-11 25-1 20 7-3 10-11 9-17" stroke="white" strokeWidth="4" strokeLinecap="round"/><path d="M39 42c-9-4-13-1-12 5" stroke={accent} strokeWidth="3" strokeLinecap="round"/></g>;
    case 29: return <g><path d="M45 17c13-10 30-12 48-5" stroke="#FF7FA4" strokeWidth="3" strokeLinecap="round"/><path d="M48 21c13-8 27-9 42-4" stroke="#FFE779" strokeWidth="3" strokeLinecap="round"/><path d="M53 25c12-6 23-6 34-2" stroke="#67E6B5" strokeWidth="3" strokeLinecap="round"/></g>;
    case 30: return <g><ellipse cx="70" cy="48" rx="53" ry="18" transform="rotate(-20 70 48)" stroke="#D9B6FF" strokeWidth="2"/><circle cx="24" cy="27" r="4" fill="#FFE991" stroke="white"/><path d="m62 9 3-7 3 7 7 3-7 3-3 7-3-7-7-3Z" fill="white"/><circle cx="112" cy="69" r="3" fill="#5CF4FF"/></g>;
    default: return null;
  }
}

export default function Blub({ size = 56, className = "", level }: Props) {
  const id = useId().replace(/:/g, "");
  const body = `blub-body-${id}`;
  const fin = `blub-fin-${id}`;
  const shine = `blub-shine-${id}`;
  const currentLevel = level === undefined ? 0 : Math.max(1, Math.min(30, Math.floor(level)));
  const palette = palettes[currentLevel >= 21 ? 2 : currentLevel >= 11 ? 1 : 0];
  const accessory = currentLevel ? adornment(currentLevel, palette.accent, palette.deep) : null;

  return (
    <svg className={`blub-fish ${currentLevel ? `blub-level-${currentLevel}` : ""} ${className}`} width={size} height={size * 0.75} viewBox="0 0 128 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={body} x1="27" y1="17" x2="107" y2="79" gradientUnits="userSpaceOnUse">
          <stop stopColor={palette.light} />
          <stop offset=".38" stopColor={palette.mid} />
          <stop offset="1" stopColor={palette.deep} />
        </linearGradient>
        <linearGradient id={fin} x1="48" y1="20" x2="74" y2="67" gradientUnits="userSpaceOnUse">
          <stop stopColor={palette.fin} stopOpacity=".9" />
          <stop offset="1" stopColor={palette.tail} stopOpacity=".58" />
        </linearGradient>
        <radialGradient id={shine} cx="0" cy="0" r="1" gradientTransform="matrix(36 0 0 25 49 34)" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" stopOpacity=".76" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="68" cy="83" rx="33" ry="6" fill={palette.deep} fillOpacity=".15" />
      <path d="M35 44C24 34 15 31 8 34c4 7 4 16 0 24 9 2 18-1 28-10l-1-4Z" fill={palette.tail} />
      <path d={`M31 48c0-19 17-34 40-34 20 0 35 9 45 27l11-12v40l-12-11c-9 17-24 26-44 26-23 0-40-16-40-36Z`} fill={`url(#${body})`} stroke="#E8FFFF" strokeOpacity=".88" strokeWidth="3" />
      <path d="M48 22c8 2 16 9 18 18-8 7-11 17-9 28-15-3-24-11-25-22 0-11 6-20 16-24Z" fill={`url(#${fin})`} stroke="#D6FCFF" strokeOpacity=".72" strokeWidth="2" />
      <path d="M68 19c-6 10-7 19-4 27 9-5 18-7 28-6-3-11-11-18-24-21Z" fill={`url(#${fin})`} fillOpacity=".74" />
      <path d="M44 35c14-13 36-17 52-7-13-3-27 0-38 9-8 7-12 17-12 28-8-7-9-19-2-30Z" fill={`url(#${shine})`} />
      {accessory}
      <circle cx="94" cy="43" r="8" fill="white" />
      <circle cx="96" cy="44" r="4.5" fill="#124E72" />
      <circle cx="97.5" cy="42.5" r="1.6" fill="white" />
      <path d="M111 56c-3 3-7 4-11 3" stroke="#0B6587" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M53 69c5 4 11 6 18 6" stroke="#E7FFFF" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round" />
      <circle cx="24" cy="23" r="5" fill="#D7FBFF" fillOpacity=".92" stroke="#73D8E9" strokeWidth="1.5" />
      <circle cx="14" cy="13" r="2.4" fill="#E7FFFF" fillOpacity=".9" />
    </svg>
  );
}
