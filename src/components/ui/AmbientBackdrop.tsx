import { StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useColors } from '@/theme';

/**
 * Soft colour behind the glass. Liquid Glass shows what it bends and frosts, so over a flat page
 * it reads as a bare outline (Glisse: "glass needs something behind it").
 */
export function AmbientBackdrop() {
  const c = useColors();
  const { width, height } = useWindowDimensions();
  const blobs = [
    { id: 'a', color: c.backdropA, cx: 0.1, cy: 0.04, r: 0.75, o: 0.42 },
    { id: 'b', color: c.backdropB, cx: 0.95, cy: 0.3, r: 0.65, o: 0.26 },
    { id: 'c', color: c.backdropC, cx: 0.2, cy: 0.95, r: 0.7, o: 0.2 },
  ];
  return (
    <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        {blobs.map((b) => (
          <RadialGradient key={b.id} id={`blob${b.id}`} cx={b.cx * width} cy={b.cy * height} r={b.r * width} gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor={b.color} stopOpacity={b.o} />
            <Stop offset="100%" stopColor={b.color} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect width={width} height={height} fill={c.background} />
      {blobs.map((b) => (
        <Rect key={b.id} width={width} height={height} fill={`url(#blob${b.id})`} />
      ))}
    </Svg>
  );
}
