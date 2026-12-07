import type { Tabs } from 'expo-router/js-tabs';
import { BarChart3, Home, ReceiptText, ScanLine, UserRound, type LucideIcon } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BlurTargetRef } from '@/components/ui/GlassSurface';
import { LensTrack } from '@/components/ui/LensTrack';
import { Text } from '@/components/ui/Text';
import { brand } from '@/config/brand';
import { useT, type TKey } from '@/lib/i18n';
import { space, useColors } from '@/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const tabs: Record<string, { icon: LucideIcon; label: TKey }> = {
  index: { icon: Home, label: 'tabs.home' },
  receipts: { icon: ReceiptText, label: 'tabs.receipts' },
  scan: { icon: ScanLine, label: 'tabs.scan' },
  insights: { icon: BarChart3, label: 'tabs.insights' },
  profile: { icon: UserRound, label: 'tabs.profile' },
};

export const TAB_BAR_HEIGHT = 66;

/** Floating glass tab bar (Glisse TabBar): the selection lifts into a lens while held or dragged. */
export function GlassTabBar({ state, navigateToTab, blurTarget }: TabBarProps & { blurTarget?: BlurTargetRef }) {
  const c = useColors();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const routes = state.routes.filter((r) => tabs[r.name]);
  const current = state.routes[state.index]?.name ?? 'index';

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, space.md) }]}>
      <LensTrack
        role="tab"
        height={TAB_BAR_HEIGHT}
        blurTarget={blurTarget}
        accessibilityLabel={brand.name}
        value={current}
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
            render: (selected) => {
              const tint = selected ? c.accent : c.text;
              if (r.name === 'scan') {
                return (
                  <View style={[styles.scan, { backgroundColor: c.fill }]}>
                    <Icon size={22} color={c.onFill} strokeWidth={2} />
                  </View>
                );
              }
              return (
                <>
                  <Icon size={22} color={tint} strokeWidth={selected ? 2.1 : 1.8} />
                  <Text variant="caption" style={{ color: tint }} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                    {t(meta.label)}
                  </Text>
                </>
              );
            },
          };
        })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.md, right: space.md },
  scan: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
