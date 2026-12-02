import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from '../web/react-native';
import { Ionicons } from '../web/Ionicons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { formatMoney, formatDateDisplay } from '../utils/format';
import { deleteTransaction } from '../db/database';

export default function TransactionRow({ item, onPress, onDeleted }) {
  const { currency, decimals, refresh } = useApp();
  const { theme } = useTheme();
  const isExpense = item.type === 'expense';
  const isTransfer = !!item.is_transfer;
  const accent = isTransfer ? theme.primary : (item.category_color || theme.primary);

  // Skipped by budgets: an explicit per-payment override wins, otherwise the category's flag applies.
  let notInBudget = false;
  if (isExpense && !isTransfer && !item.is_loan) {
    if (item.budget_exclude === true) notInBudget = true;
    else if (item.budget_exclude === false) notInBudget = false;
    else notInBudget = !!item.category_excluded;
  }

  const onLongPressTransfer = () => {
    if (!isTransfer) return;
    Alert.alert('Delete transfer', 'This will remove both sides of this transfer. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(item.id);
          refresh?.();
          onDeleted?.();
        },
      },
    ]);
  };

  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: theme.border }]}
      onPress={() => (isTransfer ? undefined : onPress?.(item))}
      onLongPress={isTransfer ? onLongPressTransfer : undefined}
      activeOpacity={0.7}
    >
      <View style={[styles.iconWrap, { backgroundColor: accent + '26' }]}>
        <Ionicons
          name={isTransfer ? 'swap-horizontal' : (item.category_icon || 'pricetag-outline')}
          size={20}
          color={accent}
        />
      </View>
      <View style={styles.middle}>
        <Text style={[styles.category, { color: theme.text }]}>
          {isTransfer ? 'Transfer' : (item.category_name || 'Uncategorized')}
        </Text>
        <Text style={[styles.sub, { color: theme.textDim }]}>{item.account_name} · {formatDateDisplay(item.date)}</Text>
        {notInBudget && <Text style={[styles.tag, { color: theme.warn }]}>Not in budget</Text>}
        {!!item.note && <Text style={[styles.note, { color: theme.textFaint }]} numberOfLines={1}>{item.note}</Text>}
      </View>
      <Text style={[styles.amount, { color: isTransfer ? theme.primary : (isExpense ? theme.expense : theme.income) }]}>
        {isExpense ? '-' : '+'}{formatMoney(item.amount, currency, decimals)}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  middle: { flex: 1 },
  category: { fontSize: 15, fontWeight: '700' },
  sub: { fontSize: 12, marginTop: 2 },
  tag: { fontSize: 11, fontWeight: '800', marginTop: 2 },
  note: { fontSize: 12, marginTop: 2, fontStyle: 'italic' },
  amount: { fontSize: 15, fontWeight: '800' },
});