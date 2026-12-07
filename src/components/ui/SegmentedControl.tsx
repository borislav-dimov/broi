import { LensTrack } from './LensTrack';
import { Text } from './Text';

type Props<V extends string> = {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  accessibilityLabel: string;
};

/** One of 2–5 options side by side, under a thumb that lifts into a lens (Glisse SegmentedControl). */
export function SegmentedControl<V extends string>({ options, value, onChange, accessibilityLabel }: Props<V>) {
  return (
    <LensTrack
      role="radio"
      surface="flat"
      height={40}
      value={value}
      onChange={onChange}
      accessibilityLabel={accessibilityLabel}
      items={options.map((o) => ({
        ...o,
        render: (selected) => (
          <Text variant="callout" color={selected ? 'text' : 'textSecondary'} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {o.label}
          </Text>
        ),
      }))}
    />
  );
}
