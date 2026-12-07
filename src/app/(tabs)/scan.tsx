import { ScanLine } from 'lucide-react-native';
import { View } from 'react-native';
import { TAB_BAR_HEIGHT } from '@/components/navigation/GlassTabBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Text } from '@/components/ui/Text';
import { useT } from '@/lib/i18n';
import { space } from '@/theme';

// Placeholder: camera capture and OCR arrive in a later milestone.
export default function Scan() {
  const { t } = useT();
  return (
    <ScreenContainer scroll={false} contentStyle={{ paddingBottom: TAB_BAR_HEIGHT + space.xxl }}>
      <Text variant="title" accessibilityRole="header">
        {t('scan.title')}
      </Text>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <EmptyState icon={ScanLine} title={`${t('scan.placeholder.title')} · ${t('common.comingSoon')}`} body={t('scan.placeholder.body')} />
      </View>
    </ScreenContainer>
  );
}
