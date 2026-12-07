import * as Haptics from 'expo-haptics';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useColors } from '@/theme';
import { GlassRim, GlassSurface, type BlurTargetRef } from './GlassSurface';

export type LensItem<V extends string> = { value: V; label: string; render: (selected: boolean) => ReactNode };

type Props<V extends string> = {
  items: LensItem<V>[];
  value: V;
  onChange: (v: V) => void;
  height: number;
  role: 'tab' | 'radio';
  accessibilityLabel: string;
  blurTarget?: BlurTargetRef;
  style?: StyleProp<ViewStyle>;
};

const PAD = 4;
const lift = { damping: 15, stiffness: 300, mass: 0.6 };
const settle = { damping: 11, stiffness: 200, mass: 0.7 }; // a small overshoot as the lens lands

/**
 * A row of choices on glass whose selection is a thumb that lifts into a clear lens while held
 * (Glisse's TabBar / SegmentedControl). Tap to pick; drag to slide the lens, which stretches
 * with its speed and lands on the item under the finger.
 */
export function LensTrack<V extends string>({ items, value, onChange, height, role, accessibilityLabel, blurTarget, style }: Props<V>) {
  const c = useColors();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const n = items.length;
  const itemW = width / n;
  const index = Math.max(0, items.findIndex((i) => i.value === value));

  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const held = useSharedValue(0);
  const stretch = useSharedValue(0);
  const dragging = useSharedValue(0);

  useEffect(() => {
    w.set(itemW);
    if (!dragging.get()) x.set(reduced ? index * itemW : withSpring(index * itemW, settle));
  }, [index, itemW, reduced, w, x, dragging]);

  const select = (i: number) => {
    const v = items[i]?.value;
    if (v !== undefined && v !== value) {
      Haptics.selectionAsync();
      onChange(v);
    }
  };

  const tap = useTapGesture({
    onBegin: () => {
      held.set(reduced ? 1 : withSpring(1, lift));
    },
    onActivate: (e) => {
      const i = Math.max(0, Math.min(n - 1, Math.floor(e.x / w.get())));
      x.set(reduced ? i * w.get() : withSpring(i * w.get(), settle));
      scheduleOnRN(select, i);
    },
    onFinalize: () => {
      if (!dragging.get()) held.set(reduced ? 0 : withSpring(0, lift));
    },
  });

  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-14, 14],
    onActivate: () => {
      dragging.set(1);
      held.set(reduced ? 1 : withSpring(1, lift));
    },
    onUpdate: (e) => {
      x.set(Math.max(0, Math.min((n - 1) * w.get(), e.x - w.get() / 2)));
      if (!reduced) stretch.set(Math.min(0.3, Math.abs(e.velocityX) / 2600));
    },
    onDeactivate: (e) => {
      const i = Math.max(0, Math.min(n - 1, Math.floor(e.x / w.get())));
      dragging.set(0);
      x.set(reduced ? i * w.get() : withSpring(i * w.get(), settle));
      stretch.set(reduced ? 0 : withSpring(0, settle));
      held.set(reduced ? 0 : withSpring(0, lift));
      scheduleOnRN(select, i);
    },
  });

  const gesture = useCompetingGestures(pan, tap);

  const lensStyle = useAnimatedStyle(() => {
    const grow = 1 + held.get() * 0.16;
    return {
      transform: [
        { translateX: x.get() },
        { scaleX: grow * (1 + stretch.get()) },
        { scaleY: grow * (1 - stretch.get() * 0.35) },
      ],
    };
  });
  const restStyle = useAnimatedStyle(() => ({ opacity: 1 - held.get() }));
  const heldStyle = useAnimatedStyle(() => ({ opacity: held.get() }));
  const rowH = height - PAD * 2;

  return (
    <GlassSurface radius={999} blurTarget={blurTarget} style={[{ height, padding: PAD }, style]}>
      <GestureDetector gesture={gesture}>
        <View
          style={styles.row}
          accessibilityRole={role === 'tab' ? 'tablist' : 'radiogroup'}
          accessibilityLabel={accessibilityLabel}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        >
          {width > 0 && (
            <Animated.View pointerEvents="none" style={[styles.lens, { width: itemW, height: rowH }, lensStyle]}>
              <Animated.View style={[StyleSheet.absoluteFill, styles.round, { backgroundColor: c.lensRest }, restStyle]} />
              <Animated.View style={[StyleSheet.absoluteFill, styles.round, { backgroundColor: c.glassClear, boxShadow: c.glassShadow }, heldStyle]}>
                <GlassRim width={itemW} height={rowH} radius={rowH / 2} strength={1.2} />
              </Animated.View>
            </Animated.View>
          )}
          {items.map((item, i) => (
            <View
              key={item.value}
              accessible
              accessibilityRole={role}
              accessibilityLabel={item.label}
              accessibilityState={{ selected: i === index }}
              accessibilityActions={[{ name: 'activate' }]}
              onAccessibilityAction={() => select(i)}
              style={styles.item}
            >
              {item.render(i === index)}
            </View>
          ))}
        </View>
      </GestureDetector>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row' },
  lens: { position: 'absolute', left: 0, top: 0 },
  round: { borderRadius: 999 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
