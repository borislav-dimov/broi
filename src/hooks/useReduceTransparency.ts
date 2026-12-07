import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** iOS "Reduce Transparency": glass turns opaque, as Glisse does. Always false on Android. */
export function useReduceTransparency(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceTransparencyEnabled().then(setOn).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setOn);
    return () => sub.remove();
  }, []);
  return on;
}
