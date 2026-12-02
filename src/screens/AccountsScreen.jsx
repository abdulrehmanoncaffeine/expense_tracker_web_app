import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, Alert, ScrollView,
} from '../web/react-native';
import { useFocusEffect } from '../web/navigation';
import { Ionicons } from '../web/Ionicons';
import { LinearGradient } from '../web/LinearGradient';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  getAllAccountBalances, addAccount, updateAccount, deleteAccount,
} from '../db/database';
import { formatMoney } from '../utils/format';
import { ACCENT_GRADIENTS } from '../theme/theme';

export default function AccountsScreen({ navigation }) {
  const { currency, decimals, refresh } = useApp();
  const { theme } = useTheme();
  const [accounts, setAccounts] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState('');
  const [startingBalance, setStartingBalance] = useState('');

  const load = useCallback(async () => {
    setAccounts(await getAllAccountBalances());
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openAdd = () => {
    setEditId(null); setName(''); setStartingBalance(''); setModalVisible(true);
  };

  const openEdit = (a) => {
    setEditId(a.id); setName(a.name); setStartingBalance(String(a.starting_balance)); setModalVisible(true);
  };

  const closeModal = () => setModalVisible(false);

  const save = async () => {
    if (!name.trim()) { Alert.alert('Name required'); return; }
    const bal = parseFloat(startingBalance) || 0;
    if (editId) {
      await updateAccount(editId, name.trim(), bal);
    } else {
      await addAccount(name.trim(), bal);
    }
    setModalVisible(false);
    load();
    refresh();
  };

  const remove = (id) => {
    Alert.alert('Delete account', 'Transactions linked to this account will remain but show no account. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteAccount(id); load(); refresh(); } },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 110 }}>
        {accounts.length >= 2 && (
          <TouchableOpacity
            style={[styles.transferBtn, { backgroundColor: theme.cardAlt, borderColor: theme.primary }]}
            onPress={() => navigation.navigate('Transfer')}
            activeOpacity={0.85}
          >
            <Ionicons name="swap-horizontal" size={20} color={theme.primary} />
            <Text style={[styles.transferBtnText, { color: theme.primary }]}>Transfer Money Between Accounts</Text>
          </TouchableOpacity>
        )}
        {accounts.map((a, i) => (
          <TouchableOpacity key={a.id} onPress={() => openEdit(a)} onLongPress={() => remove(a.id)} activeOpacity={0.85}>
            <LinearGradient
              colors={ACCENT_GRADIENTS[i % ACCENT_GRADIENTS.length]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.card}
            >
              <View>
                <Text style={styles.name}>{a.name}</Text>
                <Text style={styles.sub}>Starting: {formatMoney(a.starting_balance, currency, decimals)}</Text>
              </View>
              <Text style={styles.balance}>
                {formatMoney(a.balance, currency, decimals)}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        ))}
        <Text style={[styles.hint, { color: theme.textFaint }]}>Tap to edit, long-press to delete.</Text>
      </ScrollView>
      <TouchableOpacity style={[styles.fab, { backgroundColor: theme.primary }]} onPress={openAdd}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>{editId ? 'Edit Account' : 'New Account'}</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="Account name"
              placeholderTextColor={theme.textFaint}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="Starting balance"
              placeholderTextColor={theme.textFaint}
              keyboardType="decimal-pad"
              value={startingBalance}
              onChangeText={setStartingBalance}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closeModal}>
                <Text style={[styles.cancelText, { color: theme.textDim }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: theme.primary }]} onPress={save}>
                <Text style={styles.saveText}>Save</Text>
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
  transferBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: 16, borderWidth: 1.5, paddingVertical: 13, marginBottom: 14,
  },
  transferBtnText: { fontWeight: '800', fontSize: 14 },
  card: {
    borderRadius: 20, padding: 18, marginBottom: 12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 3,
  },
  name: { fontSize: 15, fontWeight: '800', color: '#fff' },
  sub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 3 },
  balance: { fontSize: 17, fontWeight: '800', color: '#fff' },
  hint: { fontSize: 12, textAlign: 'center', marginTop: 6 },
  fab: {
    position: 'absolute', right: 20, bottom: 90, width: 58, height: 58, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center', elevation: 6,
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 30 },
  modalBox: { borderRadius: 20, padding: 22 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  input: { borderWidth: 1.5, borderRadius: 14, padding: 13, fontSize: 15, marginBottom: 12, fontWeight: '600' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 6 },
  cancelBtn: { padding: 10 },
  cancelText: { fontWeight: '700' },
  saveBtn: { padding: 10, paddingHorizontal: 22, borderRadius: 12 },
  saveText: { color: '#fff', fontWeight: '800' },
});