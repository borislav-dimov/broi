import { CameraView } from 'expo-camera';
import { X, Zap, ZapOff } from 'lucide-react-native';
import { useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SpringPressable } from '@/components/ui/SpringPressable';
import { Text } from '@/components/ui/Text';
import { useT } from '@/lib/i18n';
import { space } from '@/theme';

/**
 * Full-screen in-app camera. Replaces the system camera app, which on Android can kill
 * our process while it is open, so the app restarted on Home after taking the photo.
 */
export function ReceiptCamera({ visible, onClose, onPhoto }: { visible: boolean; onClose: () => void; onPhoto: (uri: string) => void }) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const cam = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [torch, setTorch] = useState(false);

  const shoot = async () => {
    if (!cam.current || busy) return;
    setBusy(true);
    try {
      const pic = await cam.current.takePictureAsync({ quality: 0.8, shutterSound: false });
      if (pic?.uri) onPhoto(pic.uri);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        {/* Mounted only while open: one camera preview at a time. */}
        {visible && <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="back" autofocus="on" enableTorch={torch} onCameraReady={() => setReady(true)} />}
        <View style={[styles.top, { paddingTop: insets.top + space.md }]}>
          <Round label={t('common.cancel')} onPress={onClose}>
            <X size={24} color="#fff" />
          </Round>
          <Round label={t('scan.torch')} onPress={() => setTorch((v) => !v)}>
            {torch ? <Zap size={22} color="#FFD60A" /> : <ZapOff size={22} color="#fff" />}
          </Round>
        </View>
        <View style={styles.frame} pointerEvents="none" />
        <View style={[styles.bottom, { paddingBottom: insets.bottom + space.xl }]}>
          <Text variant="callout" style={styles.hint}>
            {t('scan.hint')}
          </Text>
          <SpringPressable haptic onPress={shoot} disabled={!ready || busy} accessibilityRole="button" accessibilityLabel={t('scan.shutter')} pressedScale={0.92} style={styles.shutter}>
            <View style={styles.shutterInner}>{busy && <ActivityIndicator color="#111" />}</View>
          </SpringPressable>
        </View>
      </View>
    </Modal>
  );
}

function Round({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <SpringPressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.round}>
      {children}
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.xl },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  frame: { flex: 1, margin: space.xl, borderRadius: 24, borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  bottom: { alignItems: 'center', gap: space.lg },
  hint: { color: '#fff', textAlign: 'center', paddingHorizontal: space.xl },
  shutter: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
