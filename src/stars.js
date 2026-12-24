import { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';

// 테두리와 밤하늘이 함께 쓰는 별빛

export function random(seed) {
  let s = (seed * 7919 + 13) % 2147483647;
  const next = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 5; i++) next();
  return next;
}

// 밝은 별은 드물고 흐린 별이 많다. m 이 밝기(0~1).
export function makeStar(rnd, x, y) {
  const m = rnd() ** 2.4;
  // 눈을 가늘게 떴을 때 보이는 것처럼 길이도 각도도 제각각인 가는 빛줄기
  const rays = m > 0.12 ? Array.from({ length: 4 + Math.floor(rnd() * 4) }, () => [rnd() * 360, 0.35 + rnd() ** 2 * 1.1]) : [];
  return { x, y, m, rays, hue: Math.floor(rnd() * 3), sx: 0.82 + rnd() * 0.36, tilt: rnd() * 180 };
}

export function GlowDefs({ palette }) {
  return (
    <Defs>
      {palette.map((c, i) => (
        <RadialGradient key={i} id={`glow${i}`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={c} stopOpacity="0.9" />
          <Stop offset="0.2" stopColor={c} stopOpacity="0.45" />
          <Stop offset="0.45" stopColor={c} stopOpacity="0.1" />
          <Stop offset="1" stopColor={c} stopOpacity="0" />
        </RadialGradient>
      ))}
    </Defs>
  );
}

// 중심에서 위로 뻗는 바늘 같은 빛줄기
const needle = (len) => `M-0.42 0 L0 ${-len} L0.42 0 Z`;

export function Star({ star: p, palette, on = true, dim = 0.55 }) {
  const c = palette[p.hue];
  return (
    <G transform={`translate(${p.x} ${p.y})`} opacity={on ? 1 : dim}>
      <G transform={`rotate(${p.tilt}) scale(${p.sx} 1)`}>
        <Circle cx="0" cy="0" r={(4 + p.m * 9) * (on ? 1.4 : 1)} fill={`url(#glow${p.hue})`} />
      </G>
      {p.rays.map(([deg, k], j) => (
        <G key={j} transform={`rotate(${deg})`}>
          <Path d={needle((3 + p.m * 8) * k * (on ? 1.3 : 1))} fill={c} fillOpacity={0.5} />
        </G>
      ))}
      <Circle cx="0" cy="0" r={0.6 + p.m * 0.95} fill={c} />
    </G>
  );
}
