import React, { useCallback, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert,
} from '../web/react-native';
import { useFocusEffect } from '../web/navigation';
import { Ionicons } from '../web/Ionicons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  getBudgets, upsertBudget, getCategorySpending, getOverallSpending, getBudgetExcludedSpending,
} from '../db/database';
import {
  formatMoney, currentMonth, monthLabel, addMonths, daysInMonth, todayISO,
} from '../utils/format';
import ProgressBar from '../components/ProgressBar';

function SectionTitle({ icon, color, children }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[styles.sectionTitle, { color }]}>{children}</Text>
    </View>
  );
}

// "₹X left · ₹Y/day for N days left" (or "Over budget by ₹X")
function BudgetFooter({ spent, budget, month, currency, decimals, theme }) {
  const left = budget - spent;
  const money = (v) => formatMoney(v, currency, decimals);

  if (left < 0) {
    return (
      <Text style={[styles.footerText, { color: theme.expense }]}>
        Over budget by {money(-left)}
      </Text>
    );
  }

  const nowMonth = currentMonth();
  const leftColor = spent / budget >= 0.8 ? theme.warn : theme.income;

  if (month < nowMonth) {
    return (
      <Text style={[styles.footerText, { color: theme.textDim }]}>
        <Text style={{ color: leftColor, fontWeight: '800' }}>{money(left)} left</Text>
        {' · month ended'}
      </Text>
    );
  }

  const totalDays = daysInMonth(month);
  const isCurrent = month === nowMonth;
  const daysLeft = isCurrent ? totalDays - Number(todayISO().slice(8, 10)) + 1 : totalDays;
  const perDay = left / Math.max(daysLeft, 1);
  const dayWord = daysLeft === 1 ? 'day' : 'days';

  return (
    <Text style={[styles.footerText, { color: theme.textDim }]}>
      <Text style={{ color: leftColor, fontWeight: '800' }}>{money(left)} left</Text>
      {` · ${money(perDay)}/day ${isCurrent ? 'for' : 'over'} ${daysLeft} ${dayWord}${isCurrent ? ' left' : ''}`}
    </Text>
  );
}

export default function BudgetsScreen() {
  const { categories, currency, decimals, refresh } = useApp();
  const { theme } = useTheme();
  const [month, setMonth] = useState(currentMonth());
  const [budgets, setBudgets] = useState([]);
  const [overallSpent, setOverallSpent] = useState(0);
  const [excludedSpent, setExcludedSpent] = useState(0);
  const [categorySpent, setCategorySpent] = useState({});
  const [modalVisible, setModalVisible] = useState(false);
  const [editScope, setEditScope] = useState('overall');
  const [editCategoryId, setEditCategoryId] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editMode, setEditMode] = useState('forward');
  const [editHasBudget, setEditHasBudget] = useState(false);
  const [editStartMonth, setEditStartMonth] = useState(null);
  const reqRef = useRef(0);

  // Categories flagged "exclude from budget" (e.g. Family Support) don't get a budget row.
  const budgetCategories = categories.filter((c) => c.type === 'expense' && !c.exclude_from_budget);

  const load = useCallback(async () => {
    const id = ++reqRef.current;
    const cats = categories.filter((c) => c.type === 'expense' && !c.exclude_from_budget);
    const [bgts, overall, excluded, spentList] = await Promise.all([
      getBudgets(month),
      getOverallSpending(month),
      getBudgetExcludedSpending(month),
      Promise.all(cats.map((c) => getCategorySpending(c.id, month))),
    ]);
    if (id !== reqRef.current) return; // a newer load (different month) superseded this one
    const spentMap = {};
    cats.forEach((c, i) => { spentMap[c.id] = spentList[i]; });
    setBudgets(bgts);
    setOverallSpent(overall);
    setExcludedSpent(excluded);
    setCategorySpent(spentMap);
  }, [month, categories]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const overallBudget = budgets.find((b) => b.scope === 'overall');
  const categoryBudgets = budgets.filter((b) => b.scope === 'category');

  const shiftMonth = (delta) => setMonth((m) => addMonths(m, delta));

  const openModal = (scope, categoryId, budget) => {
    setEditScope(scope);
    setEditCategoryId(categoryId);
    setEditAmount(budget ? String(budget.amount) : '');
    setEditHasBudget(!!budget);
    setEditStartMonth(budget ? budget.start_month : null);
    setEditMode('forward');
    setModalVisible(true);
  };

  const closeModal = () => setModalVisible(false);

  const saveBudget = async () => {
    const amt = parseFloat(editAmount);
    if (!amt || amt <= 0) {
      Alert.alert('Invalid amount', 'Enter an amount greater than 0, or tap Remove to clear this budget.');
      return;
    }

    // A single category's budget shouldn't exceed the overall monthly budget.
    if (editScope === 'category' && overallBudget && amt > overallBudget.amount) {
      Alert.alert(
        'Budget too high',
        `A category budget can't exceed your overall monthly budget of ${formatMoney(overallBudget.amount, currency, decimals)}.`
      );
      return;
    }

    // ...and the overall budget shouldn't drop below an existing category budget.
    if (editScope === 'overall') {
      const visibleIds = new Set(budgetCategories.map((c) => c.id));
      const tooHigh = categoryBudgets.filter((b) => visibleIds.has(b.category_id) && b.amount > amt);
      if (tooHigh.length > 0) {
        Alert.alert(
          'Budget too low',
          `${tooHigh.length} category budget${tooHigh.length > 1 ? 's are' : ' is'} higher than ${formatMoney(amt, currency, decimals)}. Lower ${tooHigh.length > 1 ? 'those' : 'it'} first.`
        );
        return;
      }
    }

    await upsertBudget({ scope: editScope, categoryId: editCategoryId, month, amount: amt, mode: editMode });
    setModalVisible(false);
    await load();
    refresh();
  };

  const removeBudget = async () => {
    await upsertBudget({ scope: editScope, categoryId: editCategoryId, month, amount: 0, mode: editMode });
    setModalVisible(false);
    await load();
    refresh();
  };

  const modeHint = editMode === 'forward'
    ? `Applies from ${monthLabel(month)} onward, until you change it again.`
    : `Applies to ${monthLabel(month)} only, then goes back to the previous amount.`;

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.bg }]} contentContainerStyle={{ padding: 14, paddingBottom: 100 }}>
      <View style={styles.monthNav}>
        <TouchableOpacity onPress={() => shiftMonth(-1)} style={[styles.navBtn, { backgroundColor: theme.cardAlt }]}>
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.monthLabel, { color: theme.text }]}>{monthLabel(month)}</Text>
        <TouchableOpacity onPress={() => shiftMonth(1)} style={[styles.navBtn, { backgroundColor: theme.cardAlt }]}>
          <Ionicons name="chevron-forward" size={20} color={theme.text} />
        </TouchableOpacity>
      </View>

      <SectionTitle icon="wallet-outline" color={theme.text}>Overall Budget</SectionTitle>
      <TouchableOpacity
        style={[styles.budgetCard, { backgroundColor: theme.card, borderColor: theme.border }]}
        onPress={() => openModal('overall', null, overallBudget)}
        activeOpacity={0.85}
      >
        {overallBudget ? (
          <>
            <View style={styles.budgetHeaderRow}>
              <Text style={[styles.budgetName, { color: theme.text }]}>Overall</Text>
              <Text style={[styles.budgetAmounts, { color: theme.text }]}>
                {formatMoney(overallSpent, currency, decimals)} / {formatMoney(overallBudget.amount, currency, decimals)}
              </Text>
            </View>
            <ProgressBar percent={overallSpent / overallBudget.amount} />
            <View style={styles.footerWrap}>
              <BudgetFooter
                spent={overallSpent}
                budget={overallBudget.amount}
                month={month}
                currency={currency}
                decimals={decimals}
                theme={theme}
              />
            </View>
          </>
        ) : (
          <Text style={[styles.addBudgetText, { color: theme.primary }]}>+ Set overall monthly budget</Text>
        )}
        {excludedSpent > 0 && (
          <View style={[styles.noteRow, { borderTopColor: theme.border }]}>
            <Ionicons name="help-circle-outline" size={14} color={theme.textFaint} />
            <Text style={[styles.noteText, { color: theme.textFaint }]}>
              {formatMoney(excludedSpent, currency, decimals)} in excluded categories isn't counted here.
            </Text>
          </View>
        )}
      </TouchableOpacity>

      <SectionTitle icon="pricetag-outline" color={theme.text}>Per-Category Budgets</SectionTitle>
      {budgetCategories.map((c) => {
        const b = categoryBudgets.find((bg) => bg.category_id === c.id);
        const spent = categorySpent[c.id] || 0;
        return (
          <TouchableOpacity
            key={c.id}
            style={[styles.budgetCard, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => openModal('category', c.id, b)}
            activeOpacity={0.85}
          >
            <View style={[styles.budgetHeaderRow, !b && { marginBottom: 0 }]}>
              <View style={styles.catNameRow}>
                <View style={[styles.catIconWrap, { backgroundColor: c.color + '26' }]}>
                  <Ionicons name={c.icon} size={15} color={c.color} />
                </View>
                <Text style={[styles.budgetName, { color: theme.text }]}>{c.name}</Text>
              </View>
              {b ? (
                <Text style={[styles.budgetAmounts, { color: theme.text }]}>
                  {formatMoney(spent, currency, decimals)} / {formatMoney(b.amount, currency, decimals)}
                </Text>
              ) : (
                <Text style={[styles.addBudgetText, { color: theme.primary }]}>+ Set budget</Text>
              )}
            </View>
            {b && <ProgressBar percent={spent / b.amount} />}
            {b && (
              <View style={styles.footerWrap}>
                <BudgetFooter
                  spent={spent}
                  budget={b.amount}
                  month={month}
                  currency={currency}
                  decimals={decimals}
                  theme={theme}
                />
              </View>
            )}
          </TouchableOpacity>
        );
      })}
      <Text style={[styles.hint, { color: theme.textFaint }]}>
        Tap a budget to edit or remove it. Budgets carry forward to later months until you change them.
      </Text>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <View style={styles.modalTitleRow}>
              <Ionicons name={editScope === 'overall' ? 'wallet-outline' : 'pricetag-outline'} size={18} color={theme.text} />
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editScope === 'overall' ? 'Overall Monthly Budget' : 'Category Budget'}
              </Text>
            </View>
            <Text style={[styles.modalHint, { color: theme.textDim }]}>
              {monthLabel(month)}
              {editHasBudget && editStartMonth && editStartMonth !== month ? ` · currently carried over from ${monthLabel(editStartMonth)}` : ''}
            </Text>
            {editScope === 'category' && overallBudget && (
              <Text style={[styles.modalHint, { color: theme.textDim }]}>
                Must be {formatMoney(overallBudget.amount, currency, decimals)} or less (your overall budget).
              </Text>
            )}
            <TextInput
              style={[styles.modalInput, { borderColor: theme.border, color: theme.text }]}
              keyboardType="decimal-pad"
              placeholder="Amount"
              placeholderTextColor={theme.textFaint}
              value={editAmount}
              onChangeText={setEditAmount}
              autoFocus
            />

            <View style={[styles.segment, { backgroundColor: theme.cardAlt }]}>
              <TouchableOpacity
                style={[styles.segmentBtn, editMode === 'forward' && { backgroundColor: theme.primary }]}
                onPress={() => setEditMode('forward')}
              >
                <Text style={[styles.segmentText, { color: theme.textDim }, editMode === 'forward' && { color: '#fff' }]}>This & following</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentBtn, editMode === 'single' && { backgroundColor: theme.primary }]}
                onPress={() => setEditMode('single')}
              >
                <Text style={[styles.segmentText, { color: theme.textDim }, editMode === 'single' && { color: '#fff' }]}>Only this month</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.modeHint, { color: theme.textFaint }]}>{modeHint}</Text>

            <View style={styles.modalActions}>
              {editHasBudget && (
                <TouchableOpacity style={styles.modalRemoveBtn} onPress={removeBudget}>
                  <Text style={[styles.modalRemoveText, { color: theme.expense }]}>Remove</Text>
                </TouchableOpacity>
              )}
              <View style={{ flex: 1 }} />
              <TouchableOpacity style={styles.modalCancelBtn} onPress={closeModal}>
                <Text style={[styles.modalCancelText, { color: theme.textDim }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSaveBtn, { backgroundColor: theme.primary }]} onPress={saveBudget}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  monthNav: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16, marginBottom: 10 },
  navBtn: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  monthLabel: { fontSize: 17, fontWeight: '800' },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 18, marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  budgetCard: { borderRadius: 18, padding: 16, marginBottom: 10, borderWidth: 1 },
  budgetHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  catNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  catIconWrap: { width: 26, height: 26, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  budgetName: { fontSize: 14, fontWeight: '700' },
  budgetAmounts: { fontSize: 13, fontWeight: '700' },
  addBudgetText: { fontWeight: '700', fontSize: 13 },
  footerWrap: { marginTop: 9 },
  footerText: { fontSize: 12, fontWeight: '600' },
  noteRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 12, paddingTop: 10, borderTopWidth: 1,
  },
  noteText: { fontSize: 11, fontWeight: '600', flexShrink: 1 },
  hint: { fontSize: 12, textAlign: 'center', marginTop: 8, lineHeight: 18 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 30 },
  modalBox: { borderRadius: 20, padding: 22, maxWidth: 480, width: '100%', alignSelf: 'center' },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalHint: { fontSize: 12, fontWeight: '600', marginBottom: 10 },
  modalInput: { borderWidth: 1.5, borderRadius: 14, padding: 14, fontSize: 16, fontWeight: '600' },
  segment: { flexDirection: 'row', borderRadius: 14, padding: 4, marginTop: 14 },
  segmentBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  segmentText: { fontSize: 12, fontWeight: '800' },
  modeHint: { fontSize: 11, fontWeight: '600', marginTop: 8, lineHeight: 16 },
  modalActions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  modalRemoveBtn: { padding: 10, paddingLeft: 0 },
  modalRemoveText: { fontWeight: '800' },
  modalCancelBtn: { padding: 10 },
  modalCancelText: { fontWeight: '700' },
  modalSaveBtn: { padding: 10, paddingHorizontal: 22, borderRadius: 12 },
  modalSaveText: { color: '#fff', fontWeight: '800' },
});