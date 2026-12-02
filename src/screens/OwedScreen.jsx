import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, Alert, ScrollView, Platform,
} from '../web/react-native';
import { useFocusEffect } from '../web/navigation';
import { Ionicons } from '../web/Ionicons';
import DateTimePicker from '../web/DateTimePicker';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  getLoans, addLoan, updateLoan, deleteLoan, markLoanSettled, addLoanPayment, getLoanBalance, getLoanPayments,
} from '../db/database';
import { formatMoney, todayISO, formatDateDisplay } from '../utils/format';

export default function OwedScreen() {
  const { currency, decimals, refresh, accounts } = useApp();
  const { theme } = useTheme();
  const [tab, setTab] = useState('lent');
  const [loans, setLoans] = useState([]);
  const [loanBalances, setLoanBalances] = useState({});
  const [modalVisible, setModalVisible] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [editId, setEditId] = useState(null);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [direction, setDirection] = useState('lent');
  const [person, setPerson] = useState('');
  const [principal, setPrincipal] = useState('');
  const [accountId, setAccountId] = useState(null);
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayISO());
  const [showPaymentDatePicker, setShowPaymentDatePicker] = useState(false);
  const [loanPayments, setLoanPayments] = useState([]);
  const [loanBalance, setLoanBalance] = useState(0);

  const load = useCallback(async () => {
    const data = await getLoans();
    setLoans(data);
    // Compute the real remaining balance (principal minus payments) for
    // every loan so list cards don't just show the raw principal.
    const balances = {};
    for (const l of data) {
      balances[l.id] = await getLoanBalance(l.id);
    }
    setLoanBalances(balances);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = loans.filter((l) => l.direction === tab);

  const openAdd = () => {
    setEditId(null);
    setDirection('lent');
    setPerson('');
    setPrincipal('');
    setAccountId(accounts[0]?.id || null);
    setDueDate('');
    setNote('');
    setModalVisible(true);
  };

  const openEdit = (l) => {
    setEditId(l.id);
    setDirection(l.direction);
    setPerson(l.person);
    setPrincipal(String(l.principal));
    setAccountId(l.account_id);
    setDueDate(l.due_date || '');
    setNote(l.note || '');
    setModalVisible(true);
  };

  const closeModal = () => setModalVisible(false);

  const save = async () => {
    if (!person.trim()) { Alert.alert('Name required'); return; }
    const princ = parseFloat(principal);
    if (!princ || princ <= 0) { Alert.alert('Invalid amount', 'Principal must be greater than 0'); return; }
    if (!accountId) { Alert.alert('Account required', 'Please select an account'); return; }

    if (editId) {
      await updateLoan(editId, { direction, person: person.trim(), principal: princ, accountId, dueDate: dueDate || null, note: note || null, status: 'open' });
    } else {
      await addLoan({ direction, person: person.trim(), principal: princ, accountId, dueDate: dueDate || null, note: note || null });
    }
    setModalVisible(false);
    load();
    refresh();
  };

  const remove = (id) => {
    Alert.alert('Delete loan', 'This will remove the loan and all its payment history. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteLoan(id); load(); refresh(); } },
    ]);
  };

  const openDetail = async (l) => {
    setSelectedLoan(l);
    const [balance, payments] = await Promise.all([
      getLoanBalance(l.id),
      getLoanPayments(l.id),
    ]);
    setLoanBalance(balance);
    setLoanPayments(payments);
    setDetailModalVisible(true);
  };

  const openPaymentModal = () => {
    setPaymentAmount('');
    setPaymentNote('');
    setPaymentDate(todayISO());
    setPaymentModalVisible(true);
  };

  const closePaymentModal = () => setPaymentModalVisible(false);

  const savePayment = async () => {
    const amt = parseFloat(paymentAmount);
    if (!amt || amt <= 0) { Alert.alert('Invalid amount', 'Payment amount must be greater than 0'); return; }

    await addLoanPayment(selectedLoan.id, amt, paymentDate, paymentNote);
    setPaymentModalVisible(false);

    // Refresh the detail view
    const [balance, payments] = await Promise.all([
      getLoanBalance(selectedLoan.id),
      getLoanPayments(selectedLoan.id),
    ]);
    setLoanBalance(balance);
    setLoanPayments(payments);

    load();
    refresh();
  };

  const settleLoan = async () => {
    await markLoanSettled(selectedLoan.id);
    setDetailModalVisible(false);
    load();
    refresh();
    Alert.alert('Loan settled', 'This loan has been marked as settled.');
  };

  const isSettled = selectedLoan?.status === 'settled';

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.tabRow, { backgroundColor: theme.cardAlt }]}>
        <TouchableOpacity style={[styles.tab, tab === 'lent' && { backgroundColor: theme.income }]} onPress={() => setTab('lent')}>
          <Text style={[styles.tabText, { color: theme.textDim }, tab === 'lent' && styles.tabTextActive]}>Owed to Me</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'borrowed' && { backgroundColor: theme.expense }]} onPress={() => setTab('borrowed')}>
          <Text style={[styles.tabText, { color: theme.textDim }, tab === 'borrowed' && styles.tabTextActive]}>I Owe</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 110 }}>
        {filtered.map((l) => {
          const balanceColor = l.direction === 'lent' ? theme.income : theme.expense;
          const remaining = l.status === 'settled' ? 0 : (loanBalances[l.id] ?? l.principal);
          return (
            <TouchableOpacity
              key={l.id}
              style={[styles.card, { backgroundColor: theme.card }]}
              onPress={() => openDetail(l)}
              onLongPress={() => remove(l.id)}
              activeOpacity={0.85}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardLeft}>
                  <View style={[styles.iconWrap, { backgroundColor: balanceColor + '26' }]}>
                    <Ionicons name={l.direction === 'lent' ? 'hand-left' : 'hand-right'} size={22} color={balanceColor} />
                  </View>
                  <View>
                    <Text style={[styles.name, { color: theme.text }]}>{l.person}</Text>
                    <Text style={[styles.details, { color: theme.textDim }]}>
                      {l.direction === 'lent' ? 'Lent' : 'Borrowed'} · {l.account_name || 'No account'}
                    </Text>
                  </View>
                </View>
                <View style={styles.statusBadge}>
                  <Text style={[styles.statusText, { color: l.status === 'settled' ? theme.income : theme.textDim }]}>
                    {l.status === 'settled' ? 'Settled' : 'Open'}
                  </Text>
                </View>
              </View>
              <View style={styles.cardFooter}>
                <View>
                  <Text style={[styles.balanceLabel, { color: theme.textDim }]}>Remaining</Text>
                  <Text style={[styles.balance, { color: balanceColor }]}>
                    {formatMoney(remaining, currency, decimals)}
                  </Text>
                </View>
                {l.due_date && (
                  <View style={styles.dueDate}>
                    <Ionicons name="calendar-outline" size={14} color={theme.textDim} />
                    <Text style={[styles.dueText, { color: theme.textDim }]}>{formatDateDisplay(l.due_date)}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
        <Text style={[styles.hint, { color: theme.textFaint }]}>Tap to view details, long-press to delete.</Text>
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
                {editId ? 'Edit Loan' : 'New Loan'}
              </Text>
              <View style={[styles.directionRow, { backgroundColor: theme.cardAlt }]}>
                <TouchableOpacity
                  style={[styles.directionBtn, direction === 'lent' && { backgroundColor: theme.income }]}
                  onPress={() => setDirection('lent')}
                >
                  <Text style={[styles.directionText, { color: theme.textDim }, direction === 'lent' && styles.directionTextActive]}>Lent (Owed to Me)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.directionBtn, direction === 'borrowed' && { backgroundColor: theme.expense }]}
                  onPress={() => setDirection('borrowed')}
                >
                  <Text style={[styles.directionText, { color: theme.textDim }, direction === 'borrowed' && styles.directionTextActive]}>Borrowed (I Owe)</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
                placeholder="Person's name"
                placeholderTextColor={theme.textFaint}
                value={person}
                onChangeText={setPerson}
              />
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
                placeholder="Principal amount"
                placeholderTextColor={theme.textFaint}
                keyboardType="decimal-pad"
                value={principal}
                onChangeText={setPrincipal}
              />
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
              <Text style={[styles.label, { color: theme.textDim }]}>Due Date (optional)</Text>
              <TouchableOpacity style={[styles.dateBtn, { backgroundColor: theme.cardAlt }]} onPress={() => setShowDatePicker(true)}>
                <Ionicons name="calendar-outline" size={18} color={theme.textDim} />
                <Text style={[styles.dateText, { color: theme.text }]}>{dueDate ? formatDateDisplay(dueDate) : 'Select date'}</Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={dueDate ? new Date(dueDate + 'T00:00:00') : new Date()}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selected) => {
                    setShowDatePicker(false);
                    if (selected) setDueDate(selected.toISOString().slice(0, 10));
                  }}
                />
              )}
              <Text style={[styles.label, { color: theme.textDim }]}>Note (optional)</Text>
              <TextInput
                style={[styles.noteInput, { backgroundColor: theme.cardAlt, color: theme.text }]}
                placeholder="e.g. lent for car repair"
                placeholderTextColor={theme.textFaint}
                value={note}
                onChangeText={setNote}
                multiline
              />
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

      {/* Detail Modal */}
      <Modal
        visible={detailModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <ScrollView>
              <View style={styles.detailHeader}>
                <Text style={[styles.detailTitle, { color: theme.text }]}>{selectedLoan?.person}</Text>
                <Text style={[styles.detailSubtitle, { color: theme.textDim }]}>
                  {selectedLoan?.direction === 'lent' ? 'Owed to you' : 'You owe'}
                </Text>
              </View>

              <View style={[styles.balanceCard, { backgroundColor: theme.cardAlt }]}>
                <Text style={[styles.balanceCardLabel, { color: theme.textDim }]}>Remaining Balance</Text>
                <Text style={[styles.balanceCardAmount, { color: selectedLoan?.direction === 'lent' ? theme.income : theme.expense }]}>
                  {formatMoney(loanBalance, currency, decimals)}
                </Text>
                <Text style={[styles.balanceCardSub, { color: theme.textFaint }]}>
                  of {formatMoney(selectedLoan?.principal || 0, currency, decimals)} principal
                </Text>
              </View>

              {!isSettled && loanBalance > 0 && (
                <TouchableOpacity style={[styles.addPaymentBtn, { backgroundColor: theme.primary }]} onPress={openPaymentModal}>
                  <Ionicons name="add-circle" size={20} color="#fff" />
                  <Text style={styles.addPaymentText}>Add Payment</Text>
                </TouchableOpacity>
              )}

              <Text style={[styles.sectionTitle, { color: theme.text }]}>Payment History</Text>
              {loanPayments.length === 0 ? (
                <Text style={[styles.emptyText, { color: theme.textDim }]}>No payments yet.</Text>
              ) : (
                loanPayments.map((p) => (
                  <View key={p.id} style={[styles.paymentItem, { backgroundColor: theme.cardAlt }]}>
                    <View>
                      <Text style={[styles.paymentAmount, { color: p.type === 'income' ? theme.income : theme.expense }]}>
                        {p.type === 'income' ? '+' : '-'}{formatMoney(p.amount, currency, decimals)}
                      </Text>
                      <Text style={[styles.paymentDate, { color: theme.textDim }]}>{formatDateDisplay(p.date)}</Text>
                    </View>
                    {p.note && <Text style={[styles.paymentNote, { color: theme.textFaint }]}>{p.note}</Text>}
                  </View>
                ))
              )}

              {!isSettled && loanBalance <= 0 && (
                <TouchableOpacity style={[styles.settleBtn, { backgroundColor: theme.income }]} onPress={settleLoan}>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={styles.settleText}>Mark as Settled</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity style={styles.closeDetailBtn} onPress={() => setDetailModalVisible(false)}>
                <Text style={[styles.closeDetailText, { color: theme.textDim }]}>Close</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Payment Modal */}
      <Modal
        visible={paymentModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closePaymentModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Add Payment</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="Payment amount"
              placeholderTextColor={theme.textFaint}
              keyboardType="decimal-pad"
              value={paymentAmount}
              onChangeText={setPaymentAmount}
            />
            <Text style={[styles.label, { color: theme.textDim }]}>Date</Text>
            <TouchableOpacity style={[styles.dateBtn, { backgroundColor: theme.cardAlt }]} onPress={() => setShowPaymentDatePicker(true)}>
              <Ionicons name="calendar-outline" size={18} color={theme.textDim} />
              <Text style={[styles.dateText, { color: theme.text }]}>{formatDateDisplay(paymentDate)}</Text>
            </TouchableOpacity>
            {showPaymentDatePicker && (
              <DateTimePicker
                value={new Date(paymentDate + 'T00:00:00')}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(event, selected) => {
                  setShowPaymentDatePicker(false);
                  if (selected) setPaymentDate(selected.toISOString().slice(0, 10));
                }}
              />
            )}
            <Text style={[styles.label, { color: theme.textDim }]}>Note (optional)</Text>
            <TextInput
              style={[styles.noteInput, { backgroundColor: theme.cardAlt, color: theme.text }]}
              placeholder="e.g. partial payment"
              placeholderTextColor={theme.textFaint}
              value={paymentNote}
              onChangeText={setPaymentNote}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closePaymentModal}>
                <Text style={[styles.cancelText, { color: theme.textDim }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: theme.primary }]} onPress={savePayment}>
                <Text style={styles.saveText}>Add Payment</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabRow: { flexDirection: 'row', margin: 14, borderRadius: 16, padding: 4 },
  tab: { flex: 1, paddingVertical: 11, borderRadius: 13, alignItems: 'center' },
  tabText: { fontWeight: '700' },
  tabTextActive: { color: '#fff' },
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
    width: 44, height: 44, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center',
  },
  name: { fontSize: 15, fontWeight: '700' },
  details: { fontSize: 12, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  cardFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)',
  },
  balanceLabel: { fontSize: 11, fontWeight: '600' },
  balance: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  dueDate: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
  },
  dueText: { fontSize: 12, fontWeight: '600' },
  hint: { fontSize: 12, textAlign: 'center', marginTop: 6 },
  fab: {
    position: 'absolute', right: 20, bottom: 90, width: 58, height: 58, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center', elevation: 6,
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalBox: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, maxHeight: '90%' },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  directionRow: { flexDirection: 'row', borderRadius: 16, padding: 4, marginBottom: 12 },
  directionBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  directionText: { fontWeight: '700' },
  directionTextActive: { color: '#fff' },
  input: { borderWidth: 1.5, borderRadius: 14, padding: 13, fontSize: 15, marginBottom: 12, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '700', marginTop: 12 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 9, paddingHorizontal: 14,
    borderRadius: 20, borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  dateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 14, borderRadius: 14, marginTop: 6,
  },
  dateText: { fontSize: 14, fontWeight: '600' },
  noteInput: {
    borderRadius: 14, padding: 14, minHeight: 60, textAlignVertical: 'top', marginTop: 6,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 18, marginBottom: 10 },
  cancelBtn: { padding: 10 },
  cancelText: { fontWeight: '700' },
  saveBtn: { padding: 10, paddingHorizontal: 22, borderRadius: 12 },
  saveText: { color: '#fff', fontWeight: '800' },
  detailHeader: { alignItems: 'center', marginBottom: 16 },
  detailTitle: { fontSize: 22, fontWeight: '800' },
  detailSubtitle: { fontSize: 14, fontWeight: '600', marginTop: 4 },
  balanceCard: {
    borderRadius: 16, padding: 18, alignItems: 'center', marginBottom: 16,
  },
  balanceCardLabel: { fontSize: 13, fontWeight: '600' },
  balanceCardAmount: { fontSize: 28, fontWeight: '800', marginTop: 4 },
  balanceCardSub: { fontSize: 12, marginTop: 2 },
  addPaymentBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    padding: 14, borderRadius: 14, marginBottom: 16,
  },
  addPaymentText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 12 },
  emptyText: { fontSize: 14, textAlign: 'center', paddingVertical: 20 },
  paymentItem: {
    borderRadius: 12, padding: 14, marginBottom: 8,
  },
  paymentAmount: { fontSize: 16, fontWeight: '800' },
  paymentDate: { fontSize: 12, marginTop: 2 },
  paymentNote: { fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  settleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    padding: 14, borderRadius: 14, marginTop: 16, marginBottom: 8,
  },
  settleText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  closeDetailBtn: { padding: 14, alignItems: 'center', marginTop: 8 },
  closeDetailText: { fontWeight: '700' },
});