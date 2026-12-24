import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useColors } from './themeStore';

// 오늘 외운 만큼 차오르는 달. ratio 0 = 가는 초승달, 1 = 보름달.
const R = 100;

// 왼쪽에 남은 그늘
function shade(f) {
  const k = 1 - 2 * f;
  const rx = Math.max(0.01, Math.abs(k) * R);
  return `M 0 -102 A 102 102 0 0 0 0 102 A ${rx} 102 0 0 ${k > 0 ? 0 : 1} 0 -102 Z`;
}

// 달의 바다: [x, y, 가로, 세로, 진하기]. 가장자리는 번져서 사라진다.
const SEAS = [
  [-36, -34, 46, 40, 0.62],
  [2, -44, 34, 24, 0.42],
  [34, -22, 34, 30, 0.55],
  [52, 8, 24, 32, 0.4],
  [-56, 14, 32, 48, 0.5],
  [-18, 26, 36, 24, 0.34],
  [-10, 66, 11, 10, 0.4],
];

export default function Moon({ size, ratio, glow = false }) {
  const colors = useColors();
  const f = 0.08 + 0.92 * Math.min(1, Math.max(0, ratio || 0));
  const full = f >= 0.999;
  // 그늘의 경계를 얇게 여러 겹 겹쳐 부드럽게
  const n = size > 100 ? 44 : 12; // 작은 달은 겹을 줄여 가볍게 그린다
  const layers = full ? [] : Array.from({ length: n }, (_, i) => Math.max(0.005, Math.min(0.995, f + (i - (n - 1) / 2) * (0.114 / n))));
  const v = glow ? 150 : 102;
  return (
    <Svg width={size} height={size} viewBox={`${-v} ${-v} ${v * 2} ${v * 2}`}>
      <Defs>
        <RadialGradient id="halo" gradientUnits="userSpaceOnUse" cx={(1 - f) * 46} cy="0" r={150 - (1 - f) * 46}>
          <Stop offset="0.5" stopColor={colors.moon} stopOpacity={colors.haloOpacity * (0.45 + 0.55 * f)} />
          <Stop offset="0.75" stopColor={colors.moon} stopOpacity={colors.haloOpacity * 0.3} />
          <Stop offset="1" stopColor={colors.moon} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="face" gradientUnits="userSpaceOnUse" cx="30" cy="-24" r="150">
          <Stop offset="0" stopColor={colors.moon} />
          <Stop offset="0.6" stopColor={colors.moonMid} />
          <Stop offset="1" stopColor={colors.moonEdge} />
        </RadialGradient>
        <RadialGradient id="sea" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={colors.moonSea} stopOpacity="0.5" />
          <Stop offset="0.55" stopColor={colors.moonSea} stopOpacity="0.36" />
          <Stop offset="1" stopColor={colors.moonSea} stopOpacity="0" />
        </RadialGradient>
        <ClipPath id="disc">
          <Circle cx="0" cy="0" r={R} />
        </ClipPath>
      </Defs>
      {glow && <Rect x={-150} y={-150} width={300} height={300} fill="url(#halo)" />}
      <G clipPath="url(#disc)">
        <Circle cx="0" cy="0" r={R} fill="url(#face)" />
        {size > 60 && SEAS.map(([x, y, rx, ry, o], i) => <Ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="url(#sea)" fillOpacity={o} />)}
        {layers.map((s, i) => (
          <Path key={i} d={shade(s)} fill={colors.moonDark} fillOpacity={n > 12 ? 0.1 : 0.32} />
        ))}
      </G>
    </Svg>
  );
}
