import { Eye, EyeOff } from 'lucide-react-native';
import { useState, type ComponentRef, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useT } from '@/lib/i18n';
import { space, type as typeScale, useColors } from '@/theme';
import { GlassSurface } from './GlassSurface';
import { Text } from './Text';

export type TextFieldRef = ComponentRef<typeof TextInput>;
type Props = TextInputProps & { label: string; error?: string; hint?: string; password?: boolean; ref?: Ref<TextFieldRef> };

export function TextField({ label, error, hint, password, style, onFocus, onBlur, ref, ...rest }: Props) {
  const c = useColors();
  const { t } = useT();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const borderColor = error ? c.danger : focused ? c.accent : 'transparent';

  return (
    <View style={styles.wrap}>
      <Text variant="footnote" color="textSecondary" style={styles.label}>
        {label}
      </Text>
      <GlassSurface radius={18} shadow={false} style={[styles.field, { borderColor }]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={c.textSecondary}
          selectionColor={c.accent}
          secureTextEntry={password && hidden}
          autoCapitalize={password ? 'none' : rest.autoCapitalize}
          autoCorrect={!password}
          maxFontSizeMultiplier={1.6}
          onFocus={(e) => (setFocused(true), onFocus?.(e))}
          onBlur={(e) => (setFocused(false), onBlur?.(e))}
          style={[typeScale.body, styles.input, { color: c.text }, style]}
          {...rest}
        />
        {password && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={t(hidden ? 'auth.showPassword' : 'auth.hidePassword')}
            hitSlop={10}
            style={styles.eye}
          >
            {hidden ? <Eye size={20} color={c.textSecondary} /> : <EyeOff size={20} color={c.textSecondary} />}
          </Pressable>
        )}
      </GlassSurface>
      {(error || hint) && (
        <Text variant="footnote" color={error ? 'danger' : 'textSecondary'} accessibilityLiveRegion="polite" style={styles.msg}>
          {error ?? hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { marginLeft: 2 },
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, minHeight: 52 },
  input: { flex: 1, paddingHorizontal: space.lg, paddingVertical: 14 },
  eye: { paddingHorizontal: space.lg, height: 52, justifyContent: 'center' },
  msg: { marginLeft: 2 },
});
