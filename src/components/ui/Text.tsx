import { Text as RNText, type TextProps } from 'react-native';
import { type as typeScale, useColors, type Colors, type TypeVariant, tabular } from '@/theme';

type Props = TextProps & { variant?: TypeVariant; color?: keyof Colors; numeric?: boolean };

export function Text({ variant = 'body', color = 'text', numeric, style, ...rest }: Props) {
  const c = useColors();
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      style={[typeScale[variant], { color: c[color] }, numeric && tabular, style]}
      {...rest}
    />
  );
}
