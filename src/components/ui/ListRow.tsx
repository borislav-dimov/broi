import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { space, useColors } from '@/theme';
import { SpringPressable } from './SpringPressable';
import { Text } from './Text';

type Props = {
  label: string;
  value?: string;
  icon?: LucideIcon;
  /** Colour of the rounded icon tile, as in iOS Settings. */
  iconColor?: string;
  onPress?: () => void;
  /** Centred red action row (Log out, Delete account). */
  destructive?: boolean;
  busy?: boolean;
  last?: boolean;
};

const TILE = 30;

/** iOS Settings-style grouped row: icon tile, label, grey value, chevron, inset separator. */
export function ListRow({ label, value, icon: Icon, iconColor, onPress, destructive, busy, last }: Props) {
  const c = useColors();
  const inset = space.lg + (Icon ? TILE + space.md : 0);
  return (
    <SpringPressable
      pressedScale={0.985}
      onPress={onPress}
      disabled={!onPress || busy}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      accessibilityState={{ busy: !!busy }}
      style={[styles.row, destructive && styles.center]}
    >
      {Icon && (
        <View style={[styles.tile, { backgroundColor: iconColor ?? c.accent }]}>
          <Icon size={18} color="#FFFFFF" strokeWidth={2.1} />
        </View>
      )}
      {busy ? (
        <ActivityIndicator color={destructive ? c.danger : c.textSecondary} />
      ) : (
        <Text color={destructive ? 'danger' : 'text'} style={!destructive && styles.label} numberOfLines={1}>
          {label}
        </Text>
      )}
      {!destructive && (
        <View style={styles.right}>
          {value && (
            <Text color="textSecondary" numberOfLines={1}>
              {value}
            </Text>
          )}
          {onPress && <ChevronRight size={20} color={c.textSecondary} strokeWidth={2} />}
        </View>
      )}
      {!last && <View style={[styles.separator, { left: inset, backgroundColor: c.border }]} />}
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.md, paddingHorizontal: space.lg },
  center: { justifyContent: 'center' },
  tile: { width: TILE, height: TILE, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.xs, maxWidth: '55%' },
  separator: { position: 'absolute', right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
});
