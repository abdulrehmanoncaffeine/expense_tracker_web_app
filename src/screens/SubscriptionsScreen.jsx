import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, Alert, ScrollView, Platform,
} from '../web/react-native';
import { useFocusEffect } from '../web/navigation';
import { Ionicons } from '../web/Ionicons';
import DateTimePicker from '../web/DateTimePicker';
import { LinearGradient } from '../web/LinearGradient';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  getSubscriptions, addSubscription, updateSubscription, deleteSubscription, toggleSubscriptionActive,
  confirmSubscriptionPayment, getUnpaidSubscriptionsForMonth,
} from '../db/database';
import { formatMoney, todayISO, formatDateDisplay, currentMonth, monthLabel } from '../utils/format';

export default function SubscriptionsScreen() {
  const { currency, decimals, refresh, categories, accounts } = useApp();
  const { theme } = useTheme();
  const [subscriptions, setSubscriptions] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [accountId, setAccountId] = useState(null);
  const [billingDay, setBillingDay] = useState('1');
  const [active, setActive] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pendingMonthsModal, setPendingMonthsModal] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [unpaidMonths, setUnpaidMonths] = useState([]);

  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const load = useCallback(async () => {
    setSubscriptions(await getSubscriptions());
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openAdd = () => {
    setEditId(null);
    setName('');
    setAmount('');
    setCategoryId(expenseCategories[0]?.id || null);
    setAccountId(accounts[0]?.id || null);
    setBillingDay('1');
    setActive(true);
    setModalVisible(true);
  };

  const openEdit = (s) => {
    setEditId(s.id);
    setName(s.name);
    setAmount(String(s.amount));
    setCategoryId(s.category_id);
    setAccountId(s.account_id);
    setBillingDay(String(s.billing_day));
    setActive(s.active === 1);
    setModalVisible(true);
  };

  const closeModal = () => setModalVisible(false);

  const save = async () => {
    if (!name.trim()) { Alert.alert('Name required'); return; }
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { Alert.alert('Invalid amount', 'Amount must be greater than 0'); return; }
    const day = parseInt(billingDay, 10);
    if (day < 1 || day > 31) { Alert.alert('Invalid day', 'Billing day must be between 1 and 31'); return; }

    if (editId) {
      await updateSubscription(editId, { name: name.trim(), amount: amt, categoryId, accountId, billingDay: day, active });
    } else {
      await addSubscription({ name: name.trim(), amount: amt, categoryId, accountId, billingDay: day, active });
    }
    setModalVisible(false);
    load();
    refresh();
  };

  const remove = (id) => {
    Alert.alert('Delete subscription', 'This will remove the subscription and its payment history. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteSubscription(id); load(); refresh(); } },
    ]);
  };

  const toggleActive = async (id) => {
    await toggleSubscriptionActive(id);
    load();
    refresh();
  };

  const openPendingMonths = async (sub) => {
    setSelectedSubscription(sub);

    // A subscription can't owe a payment for a month before it existed.
    // Compare YYYY-MM strings lexicographically against created_at so a
    // subscription created this month never gets flagged for last month
    // or the month before, even though it has no payment record for them.
    const subCreatedMonth = (sub.created_at || '').slice(0, 7);

    const months = [];
    const today = new Date();
    for (let i = 0; i < 3; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push(monthStr);
    }

    const unpaid = [];
    for (const month of months) {
      if (subCreatedMonth && month < subCreatedMonth) continue;
      const monthSubs = await getUnpaidSubscriptionsForMonth(month);
      const isUnpaid = monthSubs.find((s) => s.id === sub.id);
      if (isUnpaid) {
        unpaid.push(month);
      }
    }

    setUnpaidMonths(unpaid);
    if (unpaid.length > 0) {
      setPendingMonthsModal(true);
    } else {
      Alert.alert('No pending payments', 'This subscription has no unpaid months.');
    }
  };

  const confirmMonthPayment = async (month) => {
    if (!selectedSubscription) return;
    await confirmSubscriptionPayment(selectedSubscription.id, month);
    setPendingMonthsModal(false);
    load();
    refresh();
    Alert.alert('Payment confirmed', 'The subscription has been added as an expense.');
  };

  const activeSubs = subscriptions.filter((s) => s.active === 1);
  const totalMonthly = activeSubs.reduce((sum, s) => sum + s.amount, 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 110 }}>
        {/* Total card */}
        <LinearGradient
          colors={theme.gradientHeader}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.totalCard}
        >
          <Text style={styles.totalLabel}>Monthly Total</Text>
          <Text style={styles.totalAmount}>{formatMoney(totalMonthly, currency, decimals)}/mo</Text>
          <Text style={styles.totalSub}>Across {activeSubs.length} active subscription{activeSubs.length !== 1 ? 's' : ''}</Text>
        </LinearGradient>

        {subscriptions.map((s) => (
          <TouchableOpacity
            key={s.id}
            style={[styles.card, { backgroundColor: theme.card }]}
            onPress={() => openEdit(s)}
            onLongPress={() => remove(s.id)}
            activeOpacity={0.85}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardLeft}>
                <View style={[styles.iconWrap, { backgroundColor: (s.category_color || theme.primary) + '26' }]}>
                  <Ionicons name={s.category_icon || 'pricetag-outline'} size={20} color={s.category_color || theme.primary} />
                </View>
                <View>
                  <Text style={[styles.name, { color: theme.text }]}>{s.name}</Text>
                  <Text style={[styles.details, { color: theme.textDim }]}>
                    Day {s.billing_day} · {s.category_name || 'Uncategorized'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => toggleActive(s.id)} style={styles.toggleBtn}>
                <Ionicons
                  name={s.active === 1 ? 'toggle' : 'toggle-outline'}
                  size={28}
                  color={s.active === 1 ? theme.income : theme.textDim}
                />
              </TouchableOpacity>
            </View>
            <View style={styles.cardFooter}>
              <Text style={[styles.amount, { color: theme.expense }]}>
                {formatMoney(s.amount, currency, decimals)}
              </Text>
              <TouchableOpacity
                style={[styles.pendingBtn, { backgroundColor: theme.cardAlt }]}
                onPress={() => openPendingMonths(s)}
              >
                <Ionicons name="time-outline" size={16} color={theme.warn} />
                <Text style={[styles.pendingText, { color: theme.warn }]}>View Pending</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))}
        <Text style={[styles.hint, { color: theme.textFaint }]}>Tap to edit, long-press to delete.</Text>
      </ScrollView>

      <TouchableOpacity style={[styles.fab, { backgroundColor: theme.primary }]} onPress={openAdd}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Add/Edit Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <ScrollView>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editId ? 'Edit Subscription' : 'New Subscription'}
              </Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
                placeholder="Subscription name"
                placeholderTextColor={theme.textFaint}
                value={name}
                onChangeText={setName}
              />
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
                placeholder="Amount"
                placeholderTextColor={theme.textFaint}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
              <Text style={[styles.label, { color: theme.textDim }]}>Category</Text>
              <View style={styles.chipsWrap}>
                {expenseCategories.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.chip,
                      { borderColor: c.color, backgroundColor: theme.cardAlt },
                      categoryId === c.id && { backgroundColor: c.color },
                    ]}
                    onPress={() => setCategoryId(c.id)}
                  >
                    <Ionicons name={c.icon} size={16} color={categoryId === c.id ? '#fff' : c.color} />
                    <Text style={[styles.chipText, { color: theme.text }, categoryId === c.id && { color: '#fff' }]}>{c.name}</Text>
                  </TouchableOpacity>
                ))}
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
              <Text style={[styles.label, { color: theme.textDim }]}>Billing Day (1-31)</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
                placeholder="1"
                placeholderTextColor={theme.textFaint}
                keyboardType="number-pad"
                value={billingDay}
                onChangeText={setBillingDay}
                maxLength={2}
              />
              <View style={styles.activeRow}>
                <Text style={[styles.label, { color: theme.textDim, marginTop: 0 }]}>Active</Text>
                <TouchableOpacity onPress={() => setActive(!active)}>
                  <Ionicons name={active ? 'toggle' : 'toggle-outline'} size={28} color={active ? theme.income : theme.textDim} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={closeModal}>
                  <Text style={[styles.cancelText, { color: theme.textDim }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.saveBtn, { backgroundColor: theme.primary }]} onPress={save}>
                  <Text style={styles.saveText}>Save</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Pending Months Modal */}
      <Modal
        visible={pendingMonthsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingMonthsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Pending Payments</Text>
            <Text style={[styles.modalSubtitle, { color: theme.textDim }]}>
              {selectedSubscription?.name} has unpaid months:
            </Text>
            {unpaidMonths.map((month) => (
              <TouchableOpacity
                key={month}
                style={[styles.monthItem, { backgroundColor: theme.cardAlt }]}
                onPress={() => confirmMonthPayment(month)}
              >
                <Text style={[styles.monthText, { color: theme.text }]}>{monthLabel(month)}</Text>
                <Ionicons name="chevron-forward" size={20} color={theme.primary} />
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.closeBtn} onPress={() => setPendingMonthsModal(false)}>
              <Text style={[styles.closeText, { color: theme.textDim }]}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  totalCard: {
    borderRadius: 22, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 3,
  },
  totalLabel: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },
  totalAmount: { fontSize: 32, fontWeight: '800', color: '#fff', marginTop: 4 },
  totalSub: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  card: {
    borderRadius: 18, padding: 16, marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  cardLeft: {
    flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1,
  },
  iconWrap: {
    width: 42, height: 42, borderRadius: 15,
    justifyContent: 'center', alignItems: 'center',
  },
  name: { fontSize: 15, fontWeight: '700' },
  details: { fontSize: 12, marginTop: 2 },
  toggleBtn: { padding: 4 },
  cardFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)',
  },
  amount: { fontSize: 17, fontWeight: '800' },
  pendingBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10,
  },
  pendingText: { fontSize: 12, fontWeight: '700' },
  hint: { fontSize: 12, textAlign: 'center', marginTop: 6 },
  fab: {
    position: 'absolute', right: 20, bottom: 90, width: 58, height: 58, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center', elevation: 6,
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalBox: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, maxHeight: '90%' },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  modalSubtitle: { fontSize: 13, fontWeight: '600', marginBottom: 12 },
  input: { borderWidth: 1.5, borderRadius: 14, padding: 13, fontSize: 15, marginBottom: 12, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '700', marginTop: 12 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 9, paddingHorizontal: 14,
    borderRadius: 20, borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  activeRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 16, marginBottom: 12,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 18, marginBottom: 10 },
  cancelBtn: { padding: 10 },
  cancelText: { fontWeight: '700' },
  saveBtn: { padding: 10, paddingHorizontal: 22, borderRadius: 12 },
  saveText: { color: '#fff', fontWeight: '800' },
  monthItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 14, borderRadius: 14, marginBottom: 8,
  },
  monthText: { fontSize: 15, fontWeight: '700' },
  closeBtn: { padding: 14, alignItems: 'center', marginTop: 8 },
  closeText: { fontWeight: '700' },
});