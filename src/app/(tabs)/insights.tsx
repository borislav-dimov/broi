import { BarChart3 } from 'lucide-react-native';
import { View } from 'react-native';
import { TAB_BAR_HEIGHT } from '@/components/navigation/GlassTabBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Text } from '@/components/ui/Text';
import { useT } from '@/lib/i18n';
import { space } from '@/theme';

// Placeholder: analytics arrive in a later milestone.
export default function Insights() {
  const { t } = useT();
  return (
    <ScreenContainer scroll={false} contentStyle={{ paddingBottom: TAB_BAR_HEIGHT + space.xxl }}>
      <Text variant="title" accessibilityRole="header">
        {t('insights.title')}
      </Text>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <EmptyState icon={BarChart3} title={t('insights.empty.title')} body={`${t('insights.empty.body')} ${t('common.comingSoon')}.`} />
      </View>
    </ScreenContainer>
  );
}
