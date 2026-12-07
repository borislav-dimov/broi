import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { motion } from '@/theme';
import { GlassSurface, type BlurTargetRef, type GlassVariant } from './GlassSurface';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const LIGHT = 160; // diameter of the light under the finger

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

/** Pressable glass: lights up under the finger and grows slightly, settling without overshoot. */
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
  const scale = useSharedValue(1);
  const growTo = useSharedValue(1.04);
  const light = useSharedValue(0);
  const lx = useSharedValue(0);
  const ly = useSharedValue(0);

  const body = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const lightStyle = useAnimatedStyle(() => ({
    opacity: light.get(),
    transform: [{ translateX: lx.get() - LIGHT / 2 }, { translateY: ly.get() - LIGHT / 2 }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={4}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        // Grow by ~4pt whatever the size: small glass grows more, wide glass barely.
        growTo.set(1 + Math.max(0.015, Math.min(0.06, 8 / Math.max(width, height, 1))));
      }}
      onPressIn={(e: GestureResponderEvent) => {
        lx.set(e.nativeEvent.locationX);
        ly.set(e.nativeEvent.locationY);
        light.set(withTiming(1, { duration: 120 }));
        if (!reduced) scale.set(withSpring(growTo.get(), motion.press));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        light.set(withTiming(0, { duration: 220 }));
        scale.set(reduced ? 1 : withSpring(1, motion.press));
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
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.3} />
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
