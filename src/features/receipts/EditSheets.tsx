import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { TextField } from '@/components/ui/TextField';
import { useEditItem, useEditTotal } from '@/features/receipts/api';
import { errorKey } from '@/lib/errors';
import { useT } from '@/lib/i18n';
import { minorToInput, parseAmount } from '@/lib/money';
import { space } from '@/theme';
import type { ReceiptDetail, ReceiptItem } from '@/types/db';

// shortcut: amounts are entered with 2 decimals, fine for EUR/BGN/USD; add per-currency digits for JPY-like currencies.

/** Fix a misread line: name, quantity and line total, or remove it. */
export function ItemSheet({ receipt, item, onClose }: { receipt: ReceiptDetail; item: ReceiptItem | null; onClose: () => void }) {
  const { t } = useT();
  const edit = useEditItem(receipt);
  const [shown, setShown] = useState<ReceiptItem | null>(null);
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [bad, setBad] = useState<'name' | 'qty' | 'price' | null>(null);
  // Load the tapped line into the form when the sheet opens.
  if (item && item !== shown) {
    setShown(item);
    setName(item.name_original);
    setQty(String(Number(item.quantity)));
    setPrice(minorToInput(item.total_price_minor));
    setBad(null);
  }
  const fail = (e: unknown) => Alert.alert(t(errorKey(e)));

  const save = () => {
    if (!item) return;
    const quantity = Number(qty.replace(',', '.'));
    const total = parseAmount(price);
    if (!name.trim()) return setBad('name');
    if (!(quantity > 0 && quantity < 1e6)) return setBad('qty');
    if (total === null) return setBad('price');
    edit.mutate({ item, patch: { name_original: name.trim().slice(0, 300), quantity, total_price_minor: total } }, { onSuccess: onClose, onError: fail });
  };
  const remove = () =>
    item &&
    Alert.alert(t('receipt.removeItem'), item.name_original, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('receipt.removeItem'), style: 'destructive', onPress: () => edit.mutate({ item, patch: null }, { onSuccess: onClose, onError: fail }) },
    ]);

  return (
    <BottomSheet visible={!!item} title={t('receipt.editItem')} onClose={onClose}>
      <View style={styles.body}>
        <TextField label={t('receipt.itemName')} value={name} onChangeText={(v) => (setName(v), setBad(null))} error={bad === 'name' ? t('validation.required') : undefined} />
        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField label={t('receipt.quantity')} value={qty} onChangeText={(v) => (setQty(v), setBad(null))} keyboardType="decimal-pad" error={bad === 'qty' ? t('validation.quantity') : undefined} />
          </View>
          <View style={styles.flex}>
            <TextField label={`${t('receipt.lineTotal')} (${receipt.currency})`} value={price} onChangeText={(v) => (setPrice(v), setBad(null))} keyboardType="decimal-pad" error={bad === 'price' ? t('validation.amount') : undefined} />
          </View>
        </View>
        <PrimaryButton title={t('common.save')} onPress={save} loading={edit.isPending} />
        <PrimaryButton title={t('receipt.removeItem')} variant="destructive" onPress={remove} disabled={edit.isPending} />
      </View>
    </BottomSheet>
  );
}

/** Fix the receipt total. */
export function TotalSheet({ receipt, visible, onClose }: { receipt: ReceiptDetail; visible: boolean; onClose: () => void }) {
  const { t } = useT();
  const edit = useEditTotal();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [bad, setBad] = useState(false);
  if (visible !== open) {
    setOpen(visible);
    if (visible) {
      setText(minorToInput(receipt.total_minor));
      setBad(false);
    }
  }
  const save = () => {
    const total = parseAmount(text);
    if (total === null) return setBad(true);
    edit.mutate({ id: receipt.id, total }, { onSuccess: onClose, onError: (e) => Alert.alert(t(errorKey(e))) });
  };
  return (
    <BottomSheet visible={visible} title={t('receipt.editTotal')} onClose={onClose}>
      <View style={styles.body}>
        <TextField label={`${t('receipt.total')} (${receipt.currency})`} value={text} onChangeText={(v) => (setText(v), setBad(false))} keyboardType="decimal-pad" error={bad ? t('validation.amount') : undefined} autoFocus />
        <PrimaryButton title={t('common.save')} onPress={save} loading={edit.isPending} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: space.xl, gap: space.lg, paddingTop: space.sm },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
});
