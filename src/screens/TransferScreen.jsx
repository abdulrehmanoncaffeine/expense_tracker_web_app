import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, Platform,
} from '../web/react-native';
import { Ionicons } from '../web/Ionicons';
import DateTimePicker from '../web/DateTimePicker';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { addTransfer, getAllAccountBalances } from '../db/database';
import { todayISO, formatDateDisplay, formatMoney } from '../utils/format';

export default function TransferScreen({ navigation }) {
  const { accounts, currency, decimals, refresh } = useApp();
  const { theme } = useTheme();

  const [balances, setBalances] = useState({});
  const [fromAccountId, setFromAccountId] = useState(accounts[0]?.id || null);
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id || accounts[0]?.id || null);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const withBalances = await getAllAccountBalances();
      const map = {};
      withBalances.forEach((a) => { map[a.id] = a.balance; });
      setBalances(map);
    })();
  }, []);

  useEffect(() => {
    if (!fromAccountId && accounts.length > 0) setFromAccountId(accounts[0].id);
    if (!toAccountId && accounts.length > 0) {
      const other = accounts.find((a) => a.id !== accounts[0]?.id);
      setToAccountId(other ? other.id : accounts[0].id);
    }
  }, [accounts]);

  const toOptions = accounts.filter((a) => a.id !== fromAccountId);

  const onSave = async () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      Alert.alert('Invalid amount', 'Please enter an amount greater than 0.');
      return;
    }
    if (!fromAccountId || !toAccountId) {
      Alert.alert('Missing account', 'Please choose both a source and destination account.');
      return;
    }
    if (fromAccountId === toAccountId) {
      Alert.alert('Same account', 'Please choose two different accounts.');
      return;
    }
    setSaving(true);
    try {
      await addTransfer({ fromAccountId, toAccountId, amount: numAmount, date, note });
      refresh();
      navigation.goBack();
    } catch (e) {
      Alert.alert('Transfer failed', String(e.message || e));
    }
    setSaving(false);
  };

  if (accounts.length < 2) {
    return (
      <View style={[styles.emptyWrap, { backgroundColor: theme.bg }]}>
        <Ionicons name="swap-horizontal-outline" size={48} color={theme.textFaint} />
        <Text style={[styles.emptyTitle, { color: theme.text }]}>Need a second account</Text>
        <Text style={[styles.emptyText, { color: theme.textDim }]}>
          You need at least two accounts to transfer money between them. Add another account first.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 16 }}>
      <Text style={[styles.label, { color: theme.textDim }]}>Amount</Text>
      <TextInput
        style={[styles.amountInput, { color: theme.primary, borderBottomColor: theme.border }]}
        keyboardType="decimal-pad"
        placeholder="0.00"
        placeholderTextColor={theme.textFaint}
        value={amount}
        onChangeText={setAmount}
      />

      <Text style={[styles.label, { color: theme.textDim }]}>From</Text>
      <View style={styles.chipsWrap}>
        {accounts.map((a) => (
          <TouchableOpacity
            key={a.id}
            style={[
              styles.chip,
              { borderColor: theme.primary, backgroundColor: theme.cardAlt },
              fromAccountId === a.id && { backgroundColor: theme.primary },
            ]}
            onPress={() => {
              setFromAccountId(a.id);
              if (toAccountId === a.id) {
                const other = accounts.find((acc) => acc.id !== a.id);
                setToAccountId(other ? other.id : null);
              }
            }}
          >
            <Text style={[styles.chipText, { color: theme.text }, fromAccountId === a.id && { color: '#fff' }]}>
              {a.name}
            </Text>
            {balances[a.id] !== undefined && (
              <Text style={[styles.chipSub, { color: theme.textDim }, fromAccountId === a.id && { color: 'rgba(255,255,255,0.85)' }]}>
                {formatMoney(balances[a.id], currency, decimals)}
              </Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.arrowRow}>
        <Ionicons name="arrow-down-circle" size={26} color={theme.textFaint} />
      </View>

      <Text style={[styles.label, { color: theme.textDim }]}>To</Text>
      <View style={styles.chipsWrap}>
        {toOptions.map((a) => (
          <TouchableOpacity
            key={a.id}
            style={[
              styles.chip,
              { borderColor: theme.income, backgroundColor: theme.cardAlt },
              toAccountId === a.id && { backgroundColor: theme.income },
            ]}
            onPress={() => setToAccountId(a.id)}
          >
            <Text style={[styles.chipText, { color: theme.text }, toAccountId === a.id && { color: '#fff' }]}>
              {a.name}
            </Text>
            {balances[a.id] !== undefined && (
              <Text style={[styles.chipSub, { color: theme.textDim }, toAccountId === a.id && { color: 'rgba(255,255,255,0.85)' }]}>
                {formatMoney(balances[a.id], currency, decimals)}
              </Text>
            )}
          </TouchableOpacity>
        ))}
        {toOptions.length === 0 && (
          <Text style={[styles.emptyInlineText, { color: theme.textDim }]}>
            No other accounts available — add one first.
          </Text>
        )}
      </View>

      <Text style={[styles.label, { color: theme.textDim }]}>Date</Text>
      <TouchableOpacity style={[styles.dateBtn, { backgroundColor: theme.cardAlt }]} onPress={() => setShowDatePicker(true)}>
        <Ionicons name="calendar-outline" size={18} color={theme.textDim} />
        <Text style={[styles.dateText, { color: theme.text }]}>{formatDateDisplay(date)}</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <DateTimePicker
          value={new Date(date + 'T00:00:00')}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, selected) => {
            setShowDatePicker(false);
            if (selected) setDate(selected.toISOString().slice(0, 10));
          }}
        />
      )}

      <Text style={[styles.label, { color: theme.textDim }]}>Note (optional)</Text>
      <TextInput
        style={[styles.noteInput, { backgroundColor: theme.cardAlt, color: theme.text }]}
        placeholder="e.g. moving savings to checking"
        placeholderTextColor={theme.textFaint}
        value={note}
        onChangeText={setNote}
        multiline
      />

      <TouchableOpacity
        style={[styles.saveBtn, { backgroundColor: theme.primary }, saving && { opacity: 0.6 }]}
        onPress={onSave}
        disabled={saving}
      >
        <Ionicons name="swap-horizontal" size={18} color="#fff" />
        <Text style={styles.saveText}>{saving ? 'Transferring…' : 'Transfer'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, marginTop: 16, marginBottom: 6, fontWeight: '700' },
  amountInput: {
    fontSize: 36, fontWeight: '800', borderBottomWidth: 2, paddingVertical: 8,
  },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    alignItems: 'center', paddingVertical: 9, paddingHorizontal: 14,
    borderRadius: 16, borderWidth: 1.5, minWidth: 90,
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  chipSub: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  arrowRow: { alignItems: 'center', marginVertical: 6 },
  dateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 14, borderRadius: 14,
  },
  dateText: { fontSize: 14, fontWeight: '600' },
  noteInput: {
    borderRadius: 14, padding: 14, minHeight: 60, textAlignVertical: 'top',
  },
  saveBtn: {
    flexDirection: 'row', gap: 8, padding: 17, borderRadius: 18, marginTop: 28,
    alignItems: 'center', justifyContent: 'center',
  },
  saveText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  emptyInlineText: { fontSize: 13 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});