import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Stop } from 'react-native-svg';

import { useColors } from './themeStore';

// 글 둘레를 별자리처럼 별과 선으로 이은 테두리.
// seed 가 바뀌면 별자리가 달라지고, ratio(0~1)만큼 별이 차례로 밝아진다.
const SPILL = 16; // 빛 번짐이 잘리지 않게 그림을 사방으로 넓힌 만큼
export const FRAME = 28; // 별이 흩어지는 띠의 폭. 글은 이보다 안쪽에 둔다.

const styles = StyleSheet.create({ svg: { position: 'absolute', left: -SPILL, top: -SPILL } });

function build(w, h, seed) {
  let s = (seed * 7919 + 13) % 2147483647;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 5; i++) rnd();

  // 밝은 별은 드물고 흐린 별이 많다
  const star = (x, y) => {
    const m = rnd() ** 2.4;
    // 눈을 가늘게 떴을 때 보이는 것처럼 길이도 각도도 제각각인 가는 빛줄기
    const rays = m > 0.12 ? Array.from({ length: 4 + Math.floor(rnd() * 4) }, () => [rnd() * 360, 0.35 + rnd() ** 2 * 1.1]) : [];
    return { x, y, m, rays, hue: Math.floor(rnd() * 3), sx: 0.82 + rnd() * 0.36, tilt: rnd() * 180 };
  };

  // 바깥 변을 따라 걸으며 별을 놓는다. 두세 개가 바짝 모이기도 하고 한참 비기도 한다.
  const stars = [];
  const walk = (len, place) => {
    let t = 6 + rnd() * 16;
    let depth = 7 + rnd() * 14;
    while (t < len - 26) {
      stars.push(star(...place(t, depth)));
      t += rnd() < 0.38 ? 11 + rnd() * 20 : 52 + rnd() ** 1.5 * 150;
      depth = Math.max(9, Math.min(FRAME - 5, depth + (rnd() - 0.5) * 26));
    }
  };
  walk(w, (t, d) => [t, d]);
  walk(h, (t, d) => [w - d, t]);
  walk(w, (t, d) => [w - t, h - d]);
  walk(h, (t, d) => [d, h - t]);

  const links = stars.map(() => 0.13 + rnd() * 0.2);

  // 선에 걸리지 않는 잔별
  const dust = Array.from({ length: 46 }, () => {
    const d = rnd() * FRAME;
    const side = rnd() * (w + h) * 2;
    const [x, y] =
      side < w ? [side, d] : side < w + h ? [w - d, side - w] : side < w * 2 + h ? [side - w - h, h - d] : [d, side - w * 2 - h];
    return { x, y, r: 0.3 + rnd() * 0.45, o: 0.15 + rnd() * 0.45 };
  });
  return { stars, links, dust };
}

// 중심에서 위로 뻗는 바늘 같은 빛줄기
const needle = (len) => `M-0.42 0 L0 ${-len} L0.42 0 Z`;

export default function Constellation({ width, height, seed = 1, ratio = 0 }) {
  const colors = useColors();
  const { stars, links, dust } = useMemo(() => build(width, height, seed), [width, height, seed]);
  const lit = Math.ceil(stars.length * Math.min(1, ratio));

  return (
    <Svg
      width={width + SPILL * 2}
      height={height + SPILL * 2}
      viewBox={`${-SPILL} ${-SPILL} ${width + SPILL * 2} ${height + SPILL * 2}`}
      style={styles.svg}
      pointerEvents="none"
    >
      <Defs>
        {colors.stars.map((c, i) => (
          <RadialGradient key={i} id={`glow${i}`} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={c} stopOpacity="0.9" />
            <Stop offset="0.2" stopColor={c} stopOpacity="0.45" />
            <Stop offset="0.45" stopColor={c} stopOpacity="0.1" />
            <Stop offset="1" stopColor={c} stopOpacity="0" />
          </RadialGradient>
        ))}
      </Defs>
      {dust.map((p, i) => (
        <Circle key={`d${i}`} cx={p.x} cy={p.y} r={p.r} fill={colors.stars[0]} fillOpacity={p.o} />
      ))}
      {stars.map((a, i) => {
        const b = stars[(i + 1) % stars.length];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const from = 3 + a.m * 6;
        const to = 3 + b.m * 6;
        if (len < from + to + 2) return null;
        const ux = (b.x - a.x) / len;
        const uy = (b.y - a.y) / len;
        return (
          <Line
            key={`l${i}`}
            x1={a.x + ux * from}
            y1={a.y + uy * from}
            x2={b.x - ux * to}
            y2={b.y - uy * to}
            stroke={colors.stars[0]}
            strokeOpacity={links[i]}
            strokeWidth={0.7}
          />
        );
      })}
      {stars.map((p, i) => {
        const on = i < lit;
        const c = colors.stars[p.hue];
        return (
          <G key={`s${i}`} transform={`translate(${p.x} ${p.y})`} opacity={on ? 1 : 0.55}>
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
      })}
    </Svg>
  );
}
