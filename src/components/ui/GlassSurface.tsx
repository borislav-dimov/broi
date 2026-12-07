import { BlurView } from 'expo-blur';
import { useId, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useReduceTransparency } from '@/hooks/useReduceTransparency';
import { isIOS, useColors, useScheme } from '@/theme';

export type GlassVariant = 'regular' | 'clear';
export type BlurTargetRef = RefObject<ComponentRef<typeof View> | null>;

type Props = ViewProps & {
  /** regular frosts so content reads over anything; clear lets the backdrop through. */
  variant?: GlassVariant;
  /** Corner radius; the glass takes its shape from it (999 = capsule, half the size = lens). */
  radius?: number;
  /** Overrides the glass tint, e.g. the fill colour of a filled button. */
  tint?: string;
  shadow?: boolean;
  /**
   * Android only: a BlurTargetView with the content behind this glass. It must be a sibling,
   * never an ancestor. Without one, Android glass is tinted but not blurred.
   */
  blurTarget?: BlurTargetRef;
  /** Drawn inside the glass's clip, above the tint (e.g. the press light). */
  overlay?: ReactNode;
};

/**
 * Liquid Glass material, after Glisse: frosted backdrop, tint, a rim lit from the top-left and
 * a soft shadow. Turns opaque under iOS "Reduce Transparency".
 */
export function GlassSurface({
  variant = 'regular',
  radius = 24,
  tint,
  shadow = true,
  blurTarget,
  overlay,
  style,
  children,
  onLayout,
  ...rest
}: Props) {
  const c = useColors();
  const scheme = useScheme();
  const opaque = useReduceTransparency();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const r = size.height ? Math.min(radius, size.height / 2, size.width / 2) : radius;
  const blurs = !opaque && (isIOS || !!blurTarget);
  const fill = opaque
    ? (tint ?? c.glassOpaque)
    : (tint ?? (blurs ? (variant === 'clear' ? c.glassClear : c.glassRegular) : variant === 'clear' ? c.glassRegular : c.glassFallback));

  return (
    <View
      style={[{ borderRadius: r }, shadow && { boxShadow: c.glassShadow }, style]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width !== size.width || height !== size.height) setSize({ width, height });
        onLayout?.(e);
      }}
      {...rest}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden' }]}>
        {blurs && (
          <BlurView
            intensity={variant === 'clear' ? 20 : 45}
            tint={scheme === 'dark' ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
            {...(isIOS ? null : { blurMethod: 'dimezisBlurViewSdk31Plus' as const, blurTarget })}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
        {overlay}
      </View>
      {!opaque && <GlassRim width={size.width} height={size.height} radius={r} />}
      {children}
    </View>
  );
}

/** The lit rim: a bright specular edge top-left and bottom-right, a dim band between, a top sheen. */
export function GlassRim({ width, height, radius, strength = 1 }: { width: number; height: number; radius: number; strength?: number }) {
  const c = useColors();
  const dark = useScheme() === 'dark';
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (!width || !height) return null;
  const r = Math.min(radius, height / 2, width / 2);
  return (
    <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={`rim${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={c.rimBright} stopOpacity={strength} />
          <Stop offset="40%" stopColor={c.rimDim} stopOpacity={strength} />
          <Stop offset="70%" stopColor={c.rimDim} stopOpacity={strength} />
          <Stop offset="100%" stopColor={c.rimBright} stopOpacity={0.65 * strength} />
        </LinearGradient>
        <LinearGradient id={`sheen${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={(dark ? 0.07 : 0.2) * strength} />
          <Stop offset="55%" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} rx={r} fill={`url(#sheen${id})`} />
      <Rect x={0.5} y={0.5} width={width - 1} height={height - 1} rx={Math.max(0, r - 0.5)} fill="none" stroke={c.rimEdge} strokeWidth={1} />
      <Rect x={1.25} y={1.25} width={width - 2.5} height={height - 2.5} rx={Math.max(0, r - 1.25)} fill="none" stroke={`url(#rim${id})`} strokeWidth={1.25} />
    </Svg>
  );
}
