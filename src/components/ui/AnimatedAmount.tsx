import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { formatMoney } from '@/lib/money';
import type { TypeVariant } from '@/theme';
import { Text } from './Text';

type Props = { minor: number; currency: string; language: string; variant?: TypeVariant };

/** Counts up to the value in integer minor units (no float drift); static when reduce-motion is on. */
export function AnimatedAmount({ minor, currency, language, variant = 'display' }: Props) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const from = useRef(shown);

  useEffect(() => {
    if (reduced) return;
    const start = Date.now();
    const a = from.current;
    let raf = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / 450);
      const eased = 1 - (1 - p) ** 3;
      const v = Math.round(a + (minor - a) * eased);
      from.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [minor, reduced]);

  const final = formatMoney(minor, currency, language);
  return (
    <Text variant={variant} numeric adjustsFontSizeToFit numberOfLines={1} accessibilityLabel={final}>
      {reduced ? final : formatMoney(shown, currency, language)}
    </Text>
  );
}
