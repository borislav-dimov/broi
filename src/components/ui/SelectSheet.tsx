import { Check } from 'lucide-react-native';
import { FlatList, StyleSheet } from 'react-native';
import { space, useColors } from '@/theme';
import { BottomSheet } from './BottomSheet';
import { SpringPressable } from './SpringPressable';
import { Text } from './Text';

export type Option<V extends string> = { value: V; label: string };

type Props<V extends string> = {
  visible: boolean;
  title: string;
  options: Option<V>[];
  value: V | null;
  onSelect: (v: V) => void;
  onClose: () => void;
};

export function SelectSheet<V extends string>({ visible, title, options, value, onSelect, onClose }: Props<V>) {
  const c = useColors();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <FlatList
        data={options}
        keyExtractor={(o) => o.value}
        renderItem={({ item }) => {
          const selected = item.value === value;
          return (
            <SpringPressable
              pressedScale={0.99}
              haptic
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => {
                onSelect(item.value);
                onClose();
              }}
              style={[styles.row, { borderBottomColor: c.border }]}
            >
              <Text style={styles.label}>{item.label}</Text>
              {selected && <Check size={20} color={c.accent} />}
            </SpringPressable>
          );
        }}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: space.xl,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: { flex: 1 },
});
