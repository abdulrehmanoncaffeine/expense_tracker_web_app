import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl,
} from '../web/react-native';
import { Ionicons } from '../web/Ionicons';
import { LinearGradient } from '../web/LinearGradient';
import { useFocusEffect } from '../web/navigation';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { getAllAccountBalances, getTransactions } from '../db/database';
import { formatMoney } from '../utils/format';
import { ACCENT_GRADIENTS } from '../theme/theme';
import TransactionRow from '../components/TransactionRow';

export default function HomeScreen({ navigation }) {
  const { currency, decimals, refresh } = useApp();
  const { theme } = useTheme();
  const [accounts, setAccounts] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const [accs, txs] = await Promise.all([
      getAllAccountBalances(),
      getTransactions({ limit: 6 }),
    ]);
    setAccounts(accs);
    setRecent(txs);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  const onRefresh = async () => {
    setLoading(true);
    await load();
    refresh();
    setLoading(false);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={theme.primary} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.balanceCard, { backgroundColor: theme.cardBg || theme.card, borderColor: theme.border, borderWidth: 1 }]}>
        <View style={styles.balanceHeaderRow}>
          <Text style={[styles.balanceLabel, { color: theme.textDim }]}>Total Balance</Text>
        </View>
        <Text style={[styles.balanceValue, { color: theme.text }]}>{formatMoney(totalBalance, currency, decimals)}</Text>
        
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: theme.primary }]}
            onPress={() => navigation.navigate('AddTransaction', { type: 'expense' })}
            activeOpacity={0.8}
          >
            <Ionicons name="remove-circle-outline" size={20} color="#fff" />
            <Text style={styles.actionText}>Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#10B981' }]}
            onPress={() => navigation.navigate('AddTransaction', { type: 'income' })}
            activeOpacity={0.8}
          >
            <Ionicons name="add-circle-outline" size={20} color="#fff" />
            <Text style={styles.actionText}>Income</Text>
          </TouchableOpacity>
        </View>
        {accounts.length >= 2 && (
          <TouchableOpacity
            style={[styles.transferLink]}
            onPress={() => navigation.navigate('Transfer')}
            activeOpacity={0.7}
          >
            <Ionicons name="swap-horizontal" size={16} color={theme.primary} />
            <Text style={[styles.transferLinkText, { color: theme.primary }]}>Transfer between accounts</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.rowBetween}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Accounts</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.accountsWrap}>
        {accounts.map((a, i) => (
          <TouchableOpacity
            key={a.id}
            onPress={() => navigation.navigate('Accounts')}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={ACCENT_GRADIENTS[i % ACCENT_GRADIENTS.length]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.accountCard}
            >
              <Text style={styles.accountName}>{a.name}</Text>
              <Text style={styles.accountBalance}>
                {formatMoney(a.balance, currency, decimals)}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={[styles.addAccountCard, { backgroundColor: theme.cardAlt }]}
          onPress={() => navigation.navigate('Accounts')}
        >
          <Ionicons name="add" size={26} color={theme.primary} />
          <Text style={{ color: theme.textDim, fontSize: 12, fontWeight: '600' }}>Manage</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.rowBetween}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Activity</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Ledger')}>
          <Text style={[styles.linkText, { color: theme.primary }]}>See all</Text>
        </TouchableOpacity>
      </View>
      <View style={[styles.recentWrap, { backgroundColor: theme.card }]}>
        {recent.length === 0 && (
          <Text style={[styles.emptyText, { color: theme.textDim }]}>No transactions yet. Add your first one above!</Text>
        )}
        {recent.map((t) => (
          <TransactionRow
            key={t.id}
            item={t}
            onPress={(item) => navigation.navigate('AddTransaction', { editId: item.id })}
            onDeleted={load}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  balanceCard: {
    margin: 16, borderRadius: 24, padding: 24,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  balanceHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLabel: { fontSize: 13, fontWeight: '700' },
  balanceValue: { fontSize: 36, fontWeight: '800', marginTop: 6, letterSpacing: -0.5 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 12, borderRadius: 16, gap: 6,
  },
  actionText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  transferLink: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14,
  },
  transferLinkText: { fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 17, fontWeight: '800', marginLeft: 16, marginTop: 12 },
  rowBetween: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginRight: 16,
  },
  linkText: { fontSize: 13, marginTop: 12, fontWeight: '700' },
  accountsWrap: { paddingHorizontal: 12, marginTop: 10, gap: 12, paddingRight: 24 },
  accountCard: {
    borderRadius: 20, padding: 16, minWidth: 150, marginHorizontal: 4,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 3,
  },
  addAccountCard: {
    borderRadius: 20, padding: 16, minWidth: 90, marginHorizontal: 4,
    justifyContent: 'center', alignItems: 'center', gap: 4,
  },
  accountName: { fontSize: 13, color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
  accountBalance: { fontSize: 19, fontWeight: '800', color: '#fff', marginTop: 6 },
  recentWrap: { marginTop: 8, marginBottom: 24, borderRadius: 20, marginHorizontal: 12, overflow: 'hidden' },
  emptyText: { padding: 24, textAlign: 'center' },
});