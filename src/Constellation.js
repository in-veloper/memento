import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { GlowDefs, makeStar, random, Star } from './stars';
import { useColors } from './themeStore';

// 글 둘레를 별자리처럼 별과 선으로 이은 테두리.
// seed 가 바뀌면 별자리가 달라지고, ratio(0~1)만큼 별이 차례로 밝아진다.
const SPILL = 16; // 빛 번짐이 잘리지 않게 그림을 사방으로 넓힌 만큼
export const FRAME = 28; // 별이 흩어지는 띠의 폭. 글은 이보다 안쪽에 둔다.

const styles = StyleSheet.create({ svg: { position: 'absolute', left: -SPILL, top: -SPILL } });

function build(w, h, seed) {
  const rnd = random(seed);

  // 네 귀퉁이에 별을 두고, 그 사이를 걸으며 별을 놓는다. 간격은 들쭉날쭉해도
  // 선은 두 귀퉁이를 잇는 줄에서 조금씩만 벗어나 네모난 모양이 흐트러지지 않는다.
  const inset = () => 11 + rnd() * 6;
  const corners = [
    [inset(), inset()],
    [w - inset(), inset()],
    [w - inset(), h - inset()],
    [inset(), h - inset()],
  ];
  const stars = [];
  corners.forEach(([x1, y1], i) => {
    const [x2, y2] = corners[(i + 1) % 4];
    const len = Math.hypot(x2 - x1, y2 - y1);
    stars.push(makeStar(rnd, x1, y1));
    let t = 24 + rnd() * 90;
    while (t < len - 24) {
      const k = t / len;
      const sway = (rnd() - 0.5) * 12;
      const flat = i % 2 === 0; // 가로 변이면 위아래로, 세로 변이면 좌우로 흔든다
      stars.push(makeStar(rnd, x1 + (x2 - x1) * k + (flat ? 0 : sway), y1 + (y2 - y1) * k + (flat ? sway : 0)));
      t += rnd() < 0.3 ? 20 + rnd() * 18 : 56 + rnd() ** 1.5 * 140;
    }
  });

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
      <GlowDefs palette={colors.stars} />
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
      {stars.map((p, i) => (
        <Star key={`s${i}`} star={p} palette={colors.stars} on={i < lit} />
      ))}
    </Svg>
  );
}
