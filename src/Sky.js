import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { GlowDefs, makeStar, random, Star } from './stars';
import { useColors } from './themeStore';

// 달 둘레의 별밭. (cx, cy) 를 중심으로 반지름 moon 안쪽은 비워 둔다.
export default function Sky({ width, height, cx, cy, moon, style }) {
  const colors = useColors();
  const { stars, dust } = useMemo(() => {
    const rnd = random(41);
    // 자리를 여러 번 뽑아 이미 있는 별과 너무 붙지 않는 곳에 놓는다
    const placed = [];
    const spot = (gap) => {
      for (let i = 0; i < 40; i++) {
        const x = 8 + rnd() * (width - 16);
        const y = 8 + rnd() * (height - 16);
        const d = Math.hypot(x - cx, y - cy);
        if (x > width - 72 && y < 64) continue; // 테마 버튼 자리
        // 달빛에 가려 가까울수록 별이 드물다
        if (d < moon + 14 || rnd() > (d - moon) / (moon * 0.6)) continue;
        if (placed.some(([a, b]) => Math.hypot(a - x, b - y) < gap)) continue;
        placed.push([x, y]);
        return [x, y];
      }
      return null;
    };
    const some = (n, gap) => Array.from({ length: n }, () => spot(gap)).filter(Boolean);
    return {
      stars: some(17, 34).map(([x, y]) => makeStar(rnd, x, y)),
      dust: some(80, 5).map(([x, y]) => ({ x, y, r: 0.3 + rnd() ** 2 * 0.6, o: 0.15 + rnd() * 0.5 })),
    };
  }, [width, height, cx, cy, moon]);

  return (
    <Svg width={width} height={height} style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <GlowDefs palette={colors.skyStars} />
      {dust.map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={p.r} fill={colors.skyStars[0]} fillOpacity={p.o} />
      ))}
      {stars.map((p, i) => (
        <Star key={i} star={p} palette={colors.skyStars} on={p.m > 0.3} dim={0.7} />
      ))}
    </Svg>
  );
}
