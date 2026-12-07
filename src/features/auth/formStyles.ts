import { StyleSheet } from 'react-native';
import { space } from '@/theme';

export const formStyles = StyleSheet.create({
  content: { paddingTop: 110 },
  fields: { gap: space.lg, marginTop: space.xl },
  link: { alignSelf: 'flex-start', paddingVertical: space.sm },
  switch: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space.xl },
  body: { marginTop: space.sm },
});
