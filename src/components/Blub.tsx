import { useId } from "react";

type Props = { size?: number; className?: string };

export default function Blub({ size = 56, className = "" }: Props) {
  const id = useId().replace(/:/g, "");
  const body = `blub-body-${id}`;
  const fin = `blub-fin-${id}`;
  const shine = `blub-shine-${id}`;

  return (
    <svg className={`blub-fish ${className}`} width={size} height={size * 0.75} viewBox="0 0 128 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={body} x1="27" y1="17" x2="107" y2="79" gradientUnits="userSpaceOnUse">
          <stop stopColor="#B9FBFF" />
          <stop offset=".38" stopColor="#43D1E6" />
          <stop offset="1" stopColor="#168DB9" />
        </linearGradient>
        <linearGradient id={fin} x1="48" y1="20" x2="74" y2="67" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E6FFFF" stopOpacity=".9" />
          <stop offset="1" stopColor="#45C7D9" stopOpacity=".58" />
        </linearGradient>
        <radialGradient id={shine} cx="0" cy="0" r="1" gradientTransform="matrix(36 0 0 25 49 34)" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" stopOpacity=".76" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="68" cy="83" rx="33" ry="6" fill="#176E93" fillOpacity=".15" />
      <path d="M35 44C24 34 15 31 8 34c4 7 4 16 0 24 9 2 18-1 28-10l-1-4Z" fill="#23A9CA" />
      <path d="M31 48c0-19 17-34 40-34 20 0 35 9 45 27l11-12v40l-12-11c-9 17-24 26-44 26-23 0-40-16-40-36Z" fill={`url(#${body})`} stroke="#E8FFFF" strokeOpacity=".88" strokeWidth="3" />
      <path d="M48 22c8 2 16 9 18 18-8 7-11 17-9 28-15-3-24-11-25-22 0-11 6-20 16-24Z" fill={`url(#${fin})`} stroke="#D6FCFF" strokeOpacity=".72" strokeWidth="2" />
      <path d="M68 19c-6 10-7 19-4 27 9-5 18-7 28-6-3-11-11-18-24-21Z" fill={`url(#${fin})`} fillOpacity=".74" />
      <path d="M44 35c14-13 36-17 52-7-13-3-27 0-38 9-8 7-12 17-12 28-8-7-9-19-2-30Z" fill={`url(#${shine})`} />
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
