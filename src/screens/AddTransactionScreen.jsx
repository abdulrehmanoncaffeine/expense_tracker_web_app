import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, Platform, Switch,
} from '../web/react-native';
import { Ionicons } from '../web/Ionicons';
import DateTimePicker from '../web/DateTimePicker';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  addTransaction, updateTransaction, deleteTransaction, getTransactions,
} from '../db/database';
import { todayISO, formatDateDisplay } from '../utils/format';
import { suggestCategoryIds, learnCategoryMapping } from '../utils/categorysuggest';

const MAX_SUGGESTIONS = 3;

/**
 * Safely evaluates a math string (e.g., "150+450") and returns a clean number.
 */
function evaluateMath(expression) {
  try {
    // Strip out everything except numbers, decimals, and basic math operators
    const sanitized = String(expression).replace(/[^0-9+\-*/.]/g, '');
    if (!sanitized) return 0;
    
    // Safely evaluate the sanitized string
    const result = new Function(`return ${sanitized}`)();
    return isFinite(result) && result > 0 ? parseFloat(result.toFixed(2)) : 0;
  } catch (e) {
    return 0;
  }
}

export default function AddTransactionScreen({ route, navigation }) {
  const { categories, accounts, refresh } = useApp();
  const { theme } = useTheme();
  const editId = route.params?.editId;
  const [type, setType] = useState(route.params?.type || 'expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [accountId, setAccountId] = useState(accounts[0]?.id || null);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  // Per-payment budget exclusion. `excludeTouched` = the user (or a saved override) has taken
  // control; until then the switch simply follows the selected category's setting.
  const [excludeFromBudget, setExcludeFromBudget] = useState(false);
  const [excludeTouched, setExcludeTouched] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === type);
  const typeColor = type === 'expense' ? theme.expense : theme.income;
  const selectedCategory = categories.find((c) => c.id === categoryId);
  const categoryExcluded = !!selectedCategory?.exclude_from_budget;

  // Rank categories by how well the note text matches them. This runs
  // entirely on-device (no network/AI call) so it works offline just like
  // the rest of the app.
  const suggestedIds = useMemo(
    () => suggestCategoryIds(note, filteredCategories).slice(0, MAX_SUGGESTIONS),
    [note, filteredCategories],
  );
  const suggestedCategories = suggestedIds
    .map((id) => filteredCategories.find((c) => c.id === id))
    .filter(Boolean);
  const suggestedIdSet = new Set(suggestedCategories.map((c) => c.id));
  const otherCategories = filteredCategories.filter((c) => !suggestedIdSet.has(c.id));
  const hasSuggestions = suggestedCategories.length > 0;

  useEffect(() => {
    if (!categoryId && filteredCategories.length > 0) {
      setCategoryId(filteredCategories[0].id);
    }
  }, [type, categories]);

  // Follow the category's budget setting until the user overrides it.
  useEffect(() => {
    if (!excludeTouched) setExcludeFromBudget(categoryExcluded);
  }, [categoryExcluded, excludeTouched]);

  useEffect(() => {
    if (editId) {
      (async () => {
        const txs = await getTransactions({});
        const tx = txs.find((t) => t.id === editId);
        if (tx) {
          setType(tx.type);
          setAmount(String(tx.amount));
          setCategoryId(tx.category_id);
          setAccountId(tx.account_id);
          setDate(tx.date);
          setNote(tx.note || '');
          if (tx.budget_exclude === true || tx.budget_exclude === false) {
            setExcludeFromBudget(tx.budget_exclude);
            setExcludeTouched(true);
          } else {
            setExcludeTouched(false);
          }
        }
      })();
    }
  }, [editId]);

  useEffect(() => {
    if (!accountId && accounts.length > 0) setAccountId(accounts[0].id);
  }, [accounts]);

  // Picking a category by hand hands control back to that category's default.
  const chooseCategory = (id) => {
    setCategoryId(id);
    setExcludeTouched(false);
  };

  const onSave = async () => {
    // Replaced parseFloat with our safe math evaluator
    const numAmount = evaluateMath(amount);
    
    if (!numAmount || numAmount <= 0) {
      Alert.alert('Invalid amount', 'Please enter an amount greater than 0.');
      return;
    }
    if (!categoryId) {
      Alert.alert('Missing category', 'Please choose a category.');
      return;
    }
    if (!accountId) {
      Alert.alert('Missing account', 'Please choose an account.');
      return;
    }

    // Trigger the learning loop so the app remembers custom notes
    learnCategoryMapping(note, categoryId);

    // Only store an override when it differs from what the category would do anyway.
    let budgetExclude = null;
    if (type === 'expense' && excludeFromBudget !== categoryExcluded) {
      budgetExclude = excludeFromBudget;
    }

    const payload = { type, amount: numAmount, categoryId, accountId, date, note, budgetExclude };
    if (editId) {
      await updateTransaction(editId, payload);
    } else {
      await addTransaction(payload);
    }
    refresh();
    navigation.goBack();
  };

  const onDelete = () => {
    Alert.alert('Delete transaction', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(editId);
          refresh();
          navigation.goBack();
        },
      },
    ]);
  };

  let budgetSub;
  if (excludeFromBudget === categoryExcluded) {
    if (categoryExcluded) budgetSub = 'Following this category: not counted in budgets.';
    else budgetSub = 'Counts toward your monthly budgets.';
  } else if (excludeFromBudget) {
    budgetSub = 'Skipped by budgets for this payment only.';
  } else {
    budgetSub = 'Counted in budgets for this payment, even though its category is excluded.';
  }

  const renderCategoryChip = (c) => (
    <TouchableOpacity
      key={c.id}
      style={[
        styles.chip,
        { borderColor: c.color, backgroundColor: theme.cardAlt },
        categoryId === c.id && { backgroundColor: c.color },
      ]}
      onPress={() => chooseCategory(c.id)}
    >
      <Ionicons name={c.icon} size={16} color={categoryId === c.id ? '#fff' : c.color} />
      <Text style={[styles.chipText, { color: theme.text }, categoryId === c.id && { color: '#fff' }]}>{c.name}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 16 }}>
      <View style={[styles.typeSwitch, { backgroundColor: theme.cardAlt }]}>
        <TouchableOpacity
          style={[styles.typeBtn, type === 'expense' && { backgroundColor: theme.expense }]}
          onPress={() => { setType('expense'); setCategoryId(null); setExcludeTouched(false); }}
        >
          <Text style={[styles.typeText, { color: theme.textDim }, type === 'expense' && styles.typeTextActive]}>Expense</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.typeBtn, type === 'income' && { backgroundColor: theme.income }]}
          onPress={() => { setType('income'); setCategoryId(null); setExcludeTouched(false); }}
        >
          <Text style={[styles.typeText, { color: theme.textDim }, type === 'income' && styles.typeTextActive]}>Income</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.label, { color: theme.textDim }]}>Amount</Text>
      <View style={[styles.amountInputWrap, { borderBottomColor: theme.border }]}>
        <TextInput
          style={[styles.amountInput, { color: typeColor }]}
          keyboardType="default"
          placeholder="0.00"
          placeholderTextColor={theme.textFaint}
          value={amount}
          onChangeText={setAmount}
          onBlur={() => {
            // Auto-calculate immediately when the user taps away from the input
            const calculated = evaluateMath(amount);
            if (calculated > 0) setAmount(String(calculated));
          }}
        />
        <TouchableOpacity 
          style={styles.calcIconWrap}
          activeOpacity={0.6}
          onPress={() => {
            const calculated = evaluateMath(amount);
            if (calculated > 0) setAmount(String(calculated));
          }}
        >
          <Ionicons name="calculator-outline" size={24} color={theme.textDim} />
        </TouchableOpacity>
      </View>

      <Text style={[styles.label, { color: theme.textDim }]}>Note (optional)</Text>
      <TextInput
        style={[styles.noteInput, { backgroundColor: theme.cardAlt, color: theme.text }]}
        placeholder="e.g. groceries at Robinsons — we'll suggest a category for you"
        placeholderTextColor={theme.textFaint}
        value={note}
        onChangeText={setNote}
        multiline
      />

      {hasSuggestions && (
        <View style={styles.suggestHeaderRow}>
          <Ionicons name="sparkles-outline" size={14} color={theme.warn} />
          <Text style={[styles.suggestLabel, { color: theme.warn }]}>Suggested for you</Text>
        </View>
      )}
      {hasSuggestions && (
        <View style={styles.chipsWrap}>
          {suggestedCategories.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={[
                styles.chip,
                styles.suggestedChip,
                { borderColor: theme.warn, backgroundColor: theme.cardAlt },
                categoryId === c.id && { backgroundColor: c.color, borderColor: c.color },
              ]}
              onPress={() => chooseCategory(c.id)}
            >
              <Ionicons name={c.icon} size={16} color={categoryId === c.id ? '#fff' : c.color} />
              <Text style={[styles.chipText, { color: theme.text }, categoryId === c.id && { color: '#fff' }]}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text style={[styles.label, { color: theme.textDim }]}>{hasSuggestions ? 'All Categories' : 'Category'}</Text>
      <View style={styles.chipsWrap}>
        {(hasSuggestions ? otherCategories : filteredCategories).map(renderCategoryChip)}
        {filteredCategories.length === 0 && (
          <Text style={[styles.emptyText, { color: theme.textDim }]}>No categories yet — add one in Settings → Categories.</Text>
        )}
      </View>

      <Text style={[styles.label, { color: theme.textDim }]}>Account</Text>
      <View style={styles.chipsWrap}>
        {accounts.map((a) => (
          <TouchableOpacity
            key={a.id}
            style={[styles.chip, { borderColor: theme.primary, backgroundColor: theme.cardAlt }, accountId === a.id && { backgroundColor: theme.primary }]}
            onPress={() => setAccountId(a.id)}
          >
            <Text style={[styles.chipText, { color: theme.text }, accountId === a.id && { color: '#fff' }]}>{a.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {type === 'expense' && (
        <View style={[styles.switchRow, { backgroundColor: theme.cardAlt }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.switchTitle, { color: theme.text }]}>Don't count in budget</Text>
            <Text style={[styles.switchSub, { color: theme.textDim }]}>{budgetSub}</Text>
          </View>
          <Switch
            value={excludeFromBudget}
            onValueChange={(v) => { setExcludeFromBudget(v); setExcludeTouched(true); }}
            trackColor={{ false: theme.border, true: theme.primary }}
            thumbColor="#fff"
          />
        </View>
      )}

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
            if (selected) {
              const year = selected.getFullYear();
              const month = String(selected.getMonth() + 1).padStart(2, '0');
              const day = String(selected.getDate()).padStart(2, '0');
              setDate(`${year}-${month}-${day}`);
            }
          }}
        />
      )}

      <TouchableOpacity style={[styles.saveBtn, { backgroundColor: typeColor }]} onPress={onSave}>
        <Text style={styles.saveText}>{editId ? 'Update' : 'Save'} Transaction</Text>
      </TouchableOpacity>

      {editId && (
        <TouchableOpacity style={styles.deleteBtn} onPress={onDelete}>
          <Text style={[styles.deleteText, { color: theme.expense }]}>Delete Transaction</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  typeSwitch: { flexDirection: 'row', borderRadius: 16, padding: 4, marginBottom: 20 },
  typeBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  typeText: { fontWeight: '700' },
  typeTextActive: { color: '#fff' },
  label: { fontSize: 13, marginTop: 16, marginBottom: 6, fontWeight: '700' },
  amountInputWrap: {
    position: 'relative',
    borderBottomWidth: 2,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  amountInput: {
    width: '100%',
    fontSize: 36, 
    fontWeight: '800', 
    borderBottomWidth: 0,
    outlineStyle: 'none', 
    paddingRight: 40,
  },
  calcIconWrap: {
    position: 'absolute',
    right: 4,
    bottom: 12,
    padding: 4,
  },
  noteInput: {
    borderRadius: 14, padding: 14, minHeight: 60, textAlignVertical: 'top',
  },
  suggestHeaderRow: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 18, marginBottom: 6,
  },
  suggestLabel: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
  suggestedChip: { borderWidth: 2 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 9, paddingHorizontal: 14,
    borderRadius: 20, borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  switchRow: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, marginTop: 18,
  },
  switchTitle: { fontSize: 14, fontWeight: '800' },
  switchSub: { fontSize: 12, marginTop: 3, lineHeight: 17 },
  dateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 14, borderRadius: 14,
  },
  dateText: { fontSize: 14, fontWeight: '600' },
  saveBtn: { padding: 17, borderRadius: 18, marginTop: 28, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  deleteBtn: { padding: 14, marginTop: 12, alignItems: 'center' },
  deleteText: { fontWeight: '700' },
  emptyText: { fontSize: 13 },
});