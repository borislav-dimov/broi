import * as Haptics from 'expo-haptics';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { motion, useColors } from '@/theme';
import { GlassSurface, type BlurTargetRef } from './GlassSurface';

export type LensItem<V extends string> = { value: V; label: string; render: (selected: boolean) => ReactNode };

type Props<V extends string> = {
  items: LensItem<V>[];
  /** A value not in items (e.g. a screen reached elsewhere) hides the selection. */
  value: V | string;
  onChange: (v: V) => void;
  height: number;
  role: 'tab' | 'radio';
  accessibilityLabel: string;
  blurTarget?: BlurTargetRef;
  /** glass: floating bar. flat: gray track with a solid thumb (in-content segmented control). */
  surface?: 'glass' | 'flat';
  style?: StyleProp<ViewStyle>;
};

const PAD = 4;

/**
 * A row of choices whose selection is a pill that grows slightly while held. Tap to pick, or drag
 * the pill along the row; it glides to the item under the finger without overshoot.
 */
export function LensTrack<V extends string>({ items, value, onChange, height, role, accessibilityLabel, blurTarget, surface = 'glass', style }: Props<V>) {
  const c = useColors();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const n = items.length;
  const itemW = width / n;
  const found = items.findIndex((i) => i.value === value);
  const index = Math.max(0, found);

  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const held = useSharedValue(0);
  const dragging = useSharedValue(0);

  useEffect(() => {
    w.set(itemW);
    if (!dragging.get()) x.set(reduced ? index * itemW : withSpring(index * itemW, motion.move));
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
      held.set(reduced ? 1 : withSpring(1, motion.press));
    },
    onActivate: (e) => {
      const i = Math.max(0, Math.min(n - 1, Math.floor(e.x / w.get())));
      x.set(reduced ? i * w.get() : withSpring(i * w.get(), motion.move));
      scheduleOnRN(select, i);
    },
    onFinalize: () => {
      if (!dragging.get()) held.set(reduced ? 0 : withSpring(0, motion.press));
    },
  });

  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-14, 14],
    onActivate: () => {
      dragging.set(1);
      held.set(reduced ? 1 : withSpring(1, motion.press));
    },
    onUpdate: (e) => {
      x.set(Math.max(0, Math.min((n - 1) * w.get(), e.x - w.get() / 2)));
    },
    onDeactivate: (e) => {
      const i = Math.max(0, Math.min(n - 1, Math.floor(e.x / w.get())));
      dragging.set(0);
      x.set(reduced ? i * w.get() : withSpring(i * w.get(), motion.move));
      held.set(reduced ? 0 : withSpring(0, motion.press));
      scheduleOnRN(select, i);
    },
  });

  const gesture = useCompetingGestures(pan, tap);

  const lensStyle = useAnimatedStyle(() => {
    return { transform: [{ translateX: x.get() }, { scale: 1 + held.get() * 0.04 }] };
  });
  const rowH = height - PAD * 2;
  const flat = surface === 'flat';
  const Track = flat ? View : GlassSurface;

  return (
    <Track radius={999} blurTarget={blurTarget} style={[{ height, padding: PAD }, flat && { backgroundColor: c.field, borderRadius: 999 }, style]}>
      <GestureDetector gesture={gesture}>
        <View
          style={styles.row}
          accessibilityRole={role === 'tab' ? 'tablist' : 'radiogroup'}
          accessibilityLabel={accessibilityLabel}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        >
          {width > 0 && found >= 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.lens,
                { width: itemW, height: rowH, backgroundColor: flat ? c.surface : c.lensRest },
                flat && { boxShadow: '0px 1px 4px rgba(17,19,24,0.12)' },
                lensStyle,
              ]}
            />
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
    </Track>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row' },
  lens: { position: 'absolute', left: 0, top: 0, borderRadius: 999 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
