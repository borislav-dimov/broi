import type { Tabs } from 'expo-router/js-tabs';
import { BarChart3, Home, ReceiptText, ScanLine, UserRound, type LucideIcon } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassPressable } from '@/components/ui/GlassPressable';
import type { BlurTargetRef } from '@/components/ui/GlassSurface';
import { LensTrack } from '@/components/ui/LensTrack';
import { Text } from '@/components/ui/Text';
import { brand } from '@/config/brand';
import { useT, type TKey } from '@/lib/i18n';
import { space, useColors } from '@/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

// Scan is not in the bar: it is the round glass button beside it.
const tabs: Record<string, { icon: LucideIcon; label: TKey }> = {
  index: { icon: Home, label: 'tabs.home' },
  receipts: { icon: ReceiptText, label: 'tabs.receipts' },
  insights: { icon: BarChart3, label: 'tabs.insights' },
  profile: { icon: UserRound, label: 'tabs.profile' },
};

export const TAB_BAR_HEIGHT = 64;

/** Floating glass tab bar with a round glass Scan button beside it. */
export function GlassTabBar({ state, navigateToTab, blurTarget }: TabBarProps & { blurTarget?: BlurTargetRef }) {
  const c = useColors();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const routes = state.routes.filter((r) => tabs[r.name]);
  const current = state.routes[state.index]?.name ?? 'index';
  const scan = state.routes.find((r) => r.name === 'scan');

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, space.md) }]}>
      <LensTrack
        role="tab"
        height={TAB_BAR_HEIGHT}
        blurTarget={blurTarget}
        accessibilityLabel={brand.name}
        value={current}
        style={styles.bar}
        onChange={(name) => {
          const route = routes.find((r) => r.name === name);
          if (route) navigateToTab(route.key);
        }}
        items={routes.map((r) => {
          const meta = tabs[r.name]!;
          const Icon = meta.icon;
          return {
            value: r.name,
            label: t(meta.label),
            render: (selected) => (
              <>
                <Icon size={23} color={c.text} strokeWidth={selected ? 2.1 : 1.7} />
                <Text variant="caption" style={{ color: c.text, fontWeight: selected ? '600' : '500' }} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  {t(meta.label)}
                </Text>
              </>
            ),
          };
        })}
      />
      <GlassPressable
        haptic
        blurTarget={blurTarget}
        accessibilityLabel={t('tabs.scan')}
        accessibilityState={{ selected: current === 'scan' }}
        onPress={() => scan && navigateToTab(scan.key)}
        contentStyle={styles.scan}
      >
        <ScanLine size={26} color={c.text} strokeWidth={current === 'scan' ? 2.2 : 1.8} />
      </GlassPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.lg, right: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  bar: { flex: 1 },
  scan: { width: TAB_BAR_HEIGHT, height: TAB_BAR_HEIGHT },
});
