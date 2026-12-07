import * as Haptics from 'expo-haptics';
import { useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GlassSurface, type BlurTargetRef, type GlassVariant } from './GlassSurface';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const LIGHT = 160; // diameter of the light under the finger
const press = { damping: 16, stiffness: 380, mass: 0.6 };
const flex = { damping: 7, stiffness: 170, mass: 0.7 }; // underdamped: the glass wobbles back

type Props = Omit<PressableProps, 'style' | 'children'> & {
  /** Layout of the pressable (flex, margins, alignment). */
  style?: StyleProp<ViewStyle>;
  /** The glass itself: size, padding, content direction. */
  contentStyle?: StyleProp<ViewStyle>;
  radius?: number;
  variant?: GlassVariant;
  tint?: string;
  haptic?: boolean;
  blurTarget?: BlurTargetRef;
  children: ReactNode;
};

/**
 * Interactive glass (Glisse's `interactive`): lights up under the finger, grows, stretches along
 * a drag and squashes across it, follows the finger a little, and flexes back on release.
 */
export function GlassPressable({
  style,
  contentStyle,
  radius = 999,
  variant,
  tint,
  haptic,
  blurTarget,
  children,
  disabled,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: Props) {
  const reduced = useReducedMotion();
  const grow = useSharedValue(0);
  const growBy = useSharedValue(0.05);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const light = useSharedValue(0);
  const lx = useSharedValue(0);
  const ly = useSharedValue(0);
  const start = useRef<{ x: number; y: number } | null>(null);

  const body = useAnimatedStyle(() => {
    const ax = Math.abs(dx.value);
    const ay = Math.abs(dy.value);
    const g = 1 + grow.value * growBy.value;
    const sx = 1 + Math.min(0.1, ax / 500) - Math.min(0.05, ay / 900);
    const sy = 1 + Math.min(0.1, ay / 500) - Math.min(0.05, ax / 900);
    return {
      transform: [
        { translateX: Math.max(-8, Math.min(8, dx.value * 0.12)) },
        { translateY: Math.max(-8, Math.min(8, dy.value * 0.12)) },
        { scaleX: g * sx },
        { scaleY: g * sy },
      ],
    };
  });
  const lightStyle = useAnimatedStyle(() => ({
    opacity: light.value,
    transform: [{ translateX: lx.value - LIGHT / 2 }, { translateY: ly.value - LIGHT / 2 }],
  }));

  const release = () => {
    start.current = null;
    grow.set(reduced ? withTiming(0, { duration: 120 }) : withSpring(0, flex));
    dx.set(reduced ? 0 : withSpring(0, flex));
    dy.set(reduced ? 0 : withSpring(0, flex));
    light.set(withTiming(0, { duration: 320 }));
  };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={4}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        // Grow by ~6pt whatever the size: small glass grows more, wide glass barely.
        growBy.set(Math.max(0.02, Math.min(0.1, 12 / Math.max(width, height, 1))));
      }}
      onPressIn={(e: GestureResponderEvent) => {
        const { locationX, locationY, pageX, pageY } = e.nativeEvent;
        start.current = { x: pageX, y: pageY };
        lx.set(locationX);
        ly.set(locationY);
        light.set(withTiming(1, { duration: 140 }));
        grow.set(reduced ? withTiming(1, { duration: 120 }) : withSpring(1, press));
        onPressIn?.(e);
      }}
      onTouchMove={(e) => {
        if (!start.current || reduced) return;
        const { pageX, pageY, locationX, locationY } = e.nativeEvent;
        dx.set(pageX - start.current.x);
        dy.set(pageY - start.current.y);
        lx.set(locationX);
        ly.set(locationY);
      }}
      onPressOut={(e) => {
        release();
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.(e);
      }}
      style={[style, disabled && styles.disabled, body]}
      {...rest}
    >
      <GlassSurface
        variant={variant}
        radius={radius}
        tint={tint}
        blurTarget={blurTarget}
        style={[styles.surface, contentStyle]}
        overlay={
          <Animated.View style={[styles.light, lightStyle]}>
            <Svg width={LIGHT} height={LIGHT}>
              <Defs>
                <RadialGradient id="press" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.45} />
                  <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect width={LIGHT} height={LIGHT} fill="url(#press)" />
            </Svg>
          </Animated.View>
        }
      >
        {children}
      </GlassSurface>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  surface: { alignItems: 'center', justifyContent: 'center' },
  light: { position: 'absolute', left: 0, top: 0, width: LIGHT, height: LIGHT },
  disabled: { opacity: 0.45 },
});
